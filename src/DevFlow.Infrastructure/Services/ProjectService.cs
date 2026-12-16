using DevFlow.Application.DTOs;
using DevFlow.Application.Interfaces;
using DevFlow.Domain.Entities;
using DevFlow.Domain.Enums;
using DevFlow.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace DevFlow.Infrastructure.Services;

public class ProjectService : IProjectService
{
    private readonly DevFlowDbContext _db;

    public ProjectService(DevFlowDbContext db)
    {
        _db = db;
    }

    public async Task<PagedResultDto<ProjectDto>> GetProjectsAsync(Guid userId, Guid orgId, string? search, string? status, int page, int pageSize)
    {
        var isMember = await _db.OrganizationMembers.AnyAsync(m => m.OrganizationId == orgId && m.UserId == userId);
        if (!isMember) throw new UnauthorizedAccessException("Acceso denegado a esta organización.");

        var query = _db.Projects
            .AsNoTracking()
            .Include(p => p.Tasks)
            .Where(p => p.OrganizationId == orgId);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            query = query.Where(p => p.Name.ToLower().Contains(s) || p.Key.ToLower().Contains(s));
        }

        if (!string.IsNullOrWhiteSpace(status) && status != "All")
        {
            query = query.Where(p => p.Status.ToLower() == status.Trim().ToLower());
        }

        var total = await query.CountAsync();
        var items = await query
            .OrderByDescending(p => p.CreatedAtUtc)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(p => new ProjectDto(
                p.Id,
                p.OrganizationId,
                p.Name,
                p.Key,
                p.Description,
                p.Status,
                p.TargetDate,
                p.Tasks.Count,
                p.CreatedAtUtc
            ))
            .ToListAsync();

        return new PagedResultDto<ProjectDto>(items, total, page, pageSize);
    }

    public async Task<ProjectDto> GetProjectByIdAsync(Guid userId, Guid projectId)
    {
        var project = await _db.Projects
            .AsNoTracking()
            .Include(p => p.Tasks)
            .FirstOrDefaultAsync(p => p.Id == projectId)
            ?? throw new KeyNotFoundException("Proyecto no encontrado.");

        var isMember = await _db.OrganizationMembers.AnyAsync(m => m.OrganizationId == project.OrganizationId && m.UserId == userId);
        if (!isMember) throw new UnauthorizedAccessException("No tienes permisos para ver este proyecto.");

        return new ProjectDto(
            project.Id,
            project.OrganizationId,
            project.Name,
            project.Key,
            project.Description,
            project.Status,
            project.TargetDate,
            project.Tasks.Count,
            project.CreatedAtUtc
        );
    }

    public async Task<ProjectDto> CreateProjectAsync(Guid userId, Guid orgId, CreateProjectDto dto)
    {
        var isMember = await _db.OrganizationMembers.AnyAsync(m => m.OrganizationId == orgId && m.UserId == userId &&
            (m.Role == OrganizationRole.Owner || m.Role == OrganizationRole.Admin || m.Role == OrganizationRole.Member));
        if (!isMember) throw new UnauthorizedAccessException("Acceso denegado a esta organización.");

        var key = dto.Key.Trim().ToUpper();
        if (await _db.Projects.AnyAsync(p => p.OrganizationId == orgId && p.Key == key))
        {
            throw new InvalidOperationException($"Ya existe un proyecto con la clave '{key}' en esta organización.");
        }

        var project = new Project
        {
            OrganizationId = orgId,
            Name = dto.Name.Trim(),
            Key = key,
            Description = dto.Description?.Trim(),
            TargetDate = dto.TargetDate
        };
        _db.Projects.Add(project);

        var member = new ProjectMember
        {
            Project = project,
            UserId = userId,
            Role = ProjectRole.Manager
        };
        _db.ProjectMembers.Add(member);

        // Crear Board por defecto
        var board = new Board
        {
            Project = project,
            Name = "Kanban Board",
            IsDefault = true
        };
        _db.Boards.Add(board);

        _db.BoardColumns.AddRange(
            new BoardColumn { Board = board, Name = "Backlog", Position = 0, ColorHex = "#64748B" },
            new BoardColumn { Board = board, Name = "In Progress", Position = 1, ColorHex = "#3B82F6" },
            new BoardColumn { Board = board, Name = "In Review", Position = 2, ColorHex = "#F59E0B" },
            new BoardColumn { Board = board, Name = "Done", Position = 3, ColorHex = "#10B981", IsDoneColumn = true }
        );

        await _db.SaveChangesAsync();

        return new ProjectDto(project.Id, project.OrganizationId, project.Name, project.Key, project.Description, project.Status, project.TargetDate, 0, project.CreatedAtUtc);
    }

    public async Task<BoardDto> GetProjectBoardAsync(Guid userId, Guid projectId)
    {
        var project = await _db.Projects
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == projectId) ?? throw new KeyNotFoundException("Proyecto no encontrado.");

        var isMember = await _db.OrganizationMembers.AnyAsync(m => m.OrganizationId == project.OrganizationId && m.UserId == userId);
        if (!isMember) throw new UnauthorizedAccessException("Acceso denegado al proyecto.");

        var board = await _db.Boards
            .AsNoTracking()
            .Include(b => b.Columns.OrderBy(c => c.Position))
                .ThenInclude(c => c.Tasks.OrderBy(t => t.Position))
                    .ThenInclude(t => t.Assignments)
                        .ThenInclude(a => a.User)
            .Include(b => b.Columns)
                .ThenInclude(c => c.Tasks)
                    .ThenInclude(t => t.TaskLabels)
                        .ThenInclude(tl => tl.Label)
            .Include(b => b.Columns)
                .ThenInclude(c => c.Tasks)
                    .ThenInclude(t => t.Subtasks)
            .Include(b => b.Columns)
                .ThenInclude(c => c.Tasks)
                    .ThenInclude(t => t.Comments)
            .FirstOrDefaultAsync(b => b.ProjectId == projectId && b.IsDefault);

        if (board == null)
        {
            board = await _db.Boards
                .AsNoTracking()
                .Include(b => b.Columns.OrderBy(c => c.Position))
                .FirstOrDefaultAsync(b => b.ProjectId == projectId);
        }

        if (board == null) throw new KeyNotFoundException("El tablero Kanban no fue encontrado.");

        var columnsDto = board.Columns.OrderBy(c => c.Position).Select(c => new BoardColumnDto(
            c.Id,
            c.Name,
            c.Position,
            c.ColorHex,
            c.IsDoneColumn,
            c.Tasks.OrderBy(t => t.Position).Select(t => new TaskSummaryDto(
                t.Id,
                t.TaskNumber,
                t.Title,
                t.Priority,
                t.Position,
                t.DueDate,
                t.Subtasks.Count,
                t.Subtasks.Count(st => st.IsCompleted),
                t.Comments.Count,
                t.Assignments.Select(a => new UserSummaryDto(a.User.Id, a.User.FullName, a.User.Email, a.User.AvatarUrl)).ToList(),
                t.TaskLabels.Select(tl => new LabelDto(tl.Label.Id, tl.Label.Name, tl.Label.ColorHex)).ToList()
            )).ToList()
        )).ToList();

        return new BoardDto(board.Id, board.ProjectId, board.Name, columnsDto);
    }
}
