using DevFlow.Application.DTOs;
using DevFlow.Application.Interfaces;
using DevFlow.Domain.Entities;
using DevFlow.Domain.Enums;
using DevFlow.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace DevFlow.Infrastructure.Services;

public class TaskService : ITaskService
{
    private readonly DevFlowDbContext _db;

    public TaskService(DevFlowDbContext db)
    {
        _db = db;
    }

    public async Task<TaskDetailDto> GetTaskByIdAsync(Guid userId, Guid taskId)
    {
        var task = await _db.Tasks
            .AsNoTracking()
            .Include(t => t.Project)
            .Include(t => t.CreatedByUser)
            .Include(t => t.Subtasks.OrderBy(s => s.Position))
            .Include(t => t.Comments.OrderBy(c => c.CreatedAtUtc))
                .ThenInclude(c => c.User)
            .Include(t => t.Assignments)
                .ThenInclude(a => a.User)
            .Include(t => t.TaskLabels)
                .ThenInclude(tl => tl.Label)
            .FirstOrDefaultAsync(t => t.Id == taskId)
            ?? throw new KeyNotFoundException("Tarea no encontrada.");

        var isMember = await _db.OrganizationMembers.AnyAsync(m => m.OrganizationId == task.Project.OrganizationId && m.UserId == userId);
        if (!isMember) throw new UnauthorizedAccessException("Acceso denegado a esta tarea.");

        return MapToDetailDto(task);
    }

    private async Task<bool> CanEditAsync(Guid userId, Project project)
    {
        var allowed = await _db.OrganizationMembers.AnyAsync(m =>
            m.OrganizationId == project.OrganizationId && m.UserId == userId &&
            (m.Role == OrganizationRole.Owner || m.Role == OrganizationRole.Admin || m.Role == OrganizationRole.Member));
        return allowed && !await _db.ProjectMembers.AnyAsync(m =>
            m.ProjectId == project.Id && m.UserId == userId && m.Role == ProjectRole.Viewer);
    }

    public async Task<TaskSummaryDto> CreateTaskAsync(Guid userId, Guid projectId, CreateTaskDto dto)
    {
        var project = await _db.Projects.FindAsync(projectId) ?? throw new KeyNotFoundException("Proyecto no encontrado.");
        var isMember = await CanEditAsync(userId, project);
        if (!isMember) throw new UnauthorizedAccessException("Acceso denegado al proyecto.");

        await RequireColumn(projectId, dto.ColumnId);
        var users = dto.AssigneeIds?.Distinct().ToArray() ?? Array.Empty<Guid>();
        if (users.Length > 0 && await _db.OrganizationMembers.CountAsync(m =>
            m.OrganizationId == project.OrganizationId && users.Contains(m.UserId)) != users.Length)
            throw new ArgumentException("Asignación no válida para esta organización.");
        var labels = dto.LabelIds?.Distinct().ToArray() ?? Array.Empty<Guid>();
        if (labels.Length > 0 && await _db.Labels.CountAsync(l =>
            l.OrganizationId == project.OrganizationId && labels.Contains(l.Id)) != labels.Length)
            throw new ArgumentException("Etiqueta no válida para esta organización.");

        var count = await _db.Tasks.CountAsync(t => t.ProjectId == projectId);
        var taskNumber = $"{project.Key}-{count + 1}";

        var maxPos = await _db.Tasks.Where(t => t.ColumnId == dto.ColumnId).MaxAsync(t => (int?)t.Position) ?? -1;

        var task = new TaskItem
        {
            ProjectId = projectId,
            ColumnId = dto.ColumnId,
            TaskNumber = taskNumber,
            Title = dto.Title.Trim(),
            Description = dto.Description?.Trim(),
            Priority = dto.Priority,
            DueDate = dto.DueDate,
            Position = maxPos + 1,
            CreatedByUserId = userId
        };

        if (dto.AssigneeIds != null && dto.AssigneeIds.Count > 0)
        {
            foreach (var uid in dto.AssigneeIds.Distinct())
            {
                task.Assignments.Add(new TaskAssignment { Task = task, UserId = uid });
            }
        }

        if (dto.LabelIds != null && dto.LabelIds.Count > 0)
        {
            foreach (var lid in dto.LabelIds.Distinct())
            {
                task.TaskLabels.Add(new TaskLabel { Task = task, LabelId = lid });
            }
        }

        _db.Tasks.Add(task);

        var activity = new ActivityLog
        {
            OrganizationId = project.OrganizationId,
            ProjectId = project.Id,
            TaskId = task.Id,
            UserId = userId,
            Action = "Tarea Creada",
            Details = $"Creó la tarea '{task.Title}' (#{task.TaskNumber})"
        };
        _db.ActivityLogs.Add(activity);

        await _db.SaveChangesAsync();

        return new TaskSummaryDto(
            task.Id,
            task.TaskNumber,
            task.Title,
            task.Priority,
            task.Position,
            task.DueDate,
            0,
            0,
            0,
            new List<UserSummaryDto>(),
            new List<LabelDto>()
        );
    }

    public async Task<TaskDetailDto> UpdateTaskAsync(Guid userId, Guid taskId, UpdateTaskDto dto)
    {
        var task = await _db.Tasks
            .Include(t => t.Project)
            .Include(t => t.CreatedByUser)
            .Include(t => t.Subtasks.OrderBy(s => s.Position))
            .Include(t => t.Comments.OrderBy(c => c.CreatedAtUtc)).ThenInclude(c => c.User)
            .Include(t => t.Assignments).ThenInclude(a => a.User)
            .Include(t => t.TaskLabels).ThenInclude(tl => tl.Label)
            .FirstOrDefaultAsync(t => t.Id == taskId)
            ?? throw new KeyNotFoundException("Tarea no encontrada.");

        var isMember = await CanEditAsync(userId, task.Project);
        if (!isMember) throw new UnauthorizedAccessException("Acceso denegado a esta tarea.");

        if (dto.Title != null) task.Title = dto.Title.Trim();
        if (dto.Description != null) task.Description = dto.Description.Trim();
        if (dto.Priority.HasValue) task.Priority = dto.Priority.Value;
        if (dto.DueDate.HasValue) task.DueDate = dto.DueDate.Value;

        if (dto.ColumnId.HasValue && dto.ColumnId.Value != task.ColumnId)
        {
            await RequireColumn(task.ProjectId, dto.ColumnId.Value);
            task.ColumnId = dto.ColumnId.Value;
            if (dto.Position.HasValue) task.Position = dto.Position.Value;
        }
        else if (dto.Position.HasValue)
        {
            task.Position = dto.Position.Value;
        }

        task.UpdatedAtUtc = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return MapToDetailDto(task);
    }

    public async Task<bool> DeleteTaskAsync(Guid userId, Guid taskId)
    {
        var task = await _db.Tasks
            .Include(t => t.Project)
            .FirstOrDefaultAsync(t => t.Id == taskId)
            ?? throw new KeyNotFoundException("Tarea no encontrada.");

        var isMember = await CanEditAsync(userId, task.Project);
        if (!isMember) throw new UnauthorizedAccessException("Acceso denegado a esta tarea.");

        _db.Tasks.Remove(task);
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<SubtaskDto> AddSubtaskAsync(Guid userId, Guid taskId, CreateSubtaskDto dto)
    {
        var task = await _db.Tasks.Include(t => t.Project).FirstOrDefaultAsync(t => t.Id == taskId) ?? throw new KeyNotFoundException("Tarea no encontrada.");
        var isMember = await CanEditAsync(userId, task.Project);
        if (!isMember) throw new UnauthorizedAccessException("Acceso denegado.");

        var maxPos = await _db.Subtasks.Where(s => s.TaskId == taskId).MaxAsync(s => (int?)s.Position) ?? -1;

        var subtask = new Subtask
        {
            TaskId = taskId,
            Title = dto.Title.Trim(),
            IsCompleted = false,
            Position = maxPos + 1
        };
        _db.Subtasks.Add(subtask);
        await _db.SaveChangesAsync();

        return new SubtaskDto(subtask.Id, subtask.Title, subtask.IsCompleted, subtask.Position);
    }

    public async Task<SubtaskDto> ToggleSubtaskAsync(Guid userId, Guid subtaskId)
    {
        var subtask = await _db.Subtasks
            .Include(s => s.Task)
                .ThenInclude(t => t.Project)
            .FirstOrDefaultAsync(s => s.Id == subtaskId) ?? throw new KeyNotFoundException("Subtarea no encontrada.");

        var isMember = await CanEditAsync(userId, subtask.Task.Project);
        if (!isMember) throw new UnauthorizedAccessException("Acceso denegado.");

        subtask.IsCompleted = !subtask.IsCompleted;
        subtask.UpdatedAtUtc = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return new SubtaskDto(subtask.Id, subtask.Title, subtask.IsCompleted, subtask.Position);
    }

    public async Task<TaskCommentDto> AddCommentAsync(Guid userId, Guid taskId, AddCommentDto dto)
    {
        var task = await _db.Tasks.Include(t => t.Project).FirstOrDefaultAsync(t => t.Id == taskId) ?? throw new KeyNotFoundException("Tarea no encontrada.");
        var user = await _db.Users.FindAsync(userId) ?? throw new KeyNotFoundException("Usuario no encontrado.");

        var isMember = await CanEditAsync(userId, task.Project);
        if (!isMember) throw new UnauthorizedAccessException("Acceso denegado.");

        var comment = new TaskComment
        {
            TaskId = taskId,
            UserId = userId,
            Content = dto.Content.Trim()
        };
        _db.TaskComments.Add(comment);

        var activity = new ActivityLog
        {
            OrganizationId = task.Project.OrganizationId,
            ProjectId = task.ProjectId,
            TaskId = task.Id,
            UserId = userId,
            Action = "Comentario Agregado",
            Details = $"Comentó en la tarea #{task.TaskNumber}"
        };
        _db.ActivityLogs.Add(activity);

        await _db.SaveChangesAsync();

        return new TaskCommentDto(comment.Id, user.Id, user.FullName, user.AvatarUrl, comment.Content, comment.CreatedAtUtc);
    }

    private static TaskDetailDto MapToDetailDto(TaskItem task)
    {
        return new TaskDetailDto(
            task.Id,
            task.ProjectId,
            task.ColumnId,
            task.TaskNumber,
            task.Title,
            task.Description,
            task.Priority,
            task.Position,
            task.DueDate,
            task.CreatedAtUtc,
            new UserSummaryDto(task.CreatedByUser.Id, task.CreatedByUser.FullName, task.CreatedByUser.Email, task.CreatedByUser.AvatarUrl),
            task.Subtasks.OrderBy(s => s.Position).Select(s => new SubtaskDto(s.Id, s.Title, s.IsCompleted, s.Position)).ToList(),
            task.Comments.OrderBy(c => c.CreatedAtUtc).Select(c => new TaskCommentDto(c.Id, c.UserId, c.User.FullName, c.User.AvatarUrl, c.Content, c.CreatedAtUtc)).ToList(),
            task.Assignments.Select(a => new UserSummaryDto(a.User.Id, a.User.FullName, a.User.Email, a.User.AvatarUrl)).ToList(),
            task.TaskLabels.Select(tl => new LabelDto(tl.Label.Id, tl.Label.Name, tl.Label.ColorHex)).ToList()
        );
    }

    private async Task RequireColumn(Guid projectId, Guid columnId)
    {
        if (!await _db.BoardColumns.AnyAsync(c => c.Id == columnId && c.Board.ProjectId == projectId))
            throw new ArgumentException("Columna no válida para este proyecto.");
    }
}
