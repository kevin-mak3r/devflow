using DevFlow.Application.DTOs;
using DevFlow.Application.Interfaces;
using DevFlow.Domain.Entities;
using DevFlow.Domain.Enums;
using DevFlow.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace DevFlow.Infrastructure.Services;

public class AuthService : IAuthService
{
    private readonly DevFlowDbContext _db;
    private readonly IPasswordHasher _hasher;
    private readonly IJwtTokenGenerator _jwt;

    public AuthService(DevFlowDbContext db, IPasswordHasher hasher, IJwtTokenGenerator jwt)
    {
        _db = db;
        _hasher = hasher;
        _jwt = jwt;
    }

    public async Task<AuthResponseDto> RegisterAsync(RegisterRequestDto dto)
    {
        var existing = await _db.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower());
        if (existing != null)
        {
            throw new InvalidOperationException("El correo electrónico ya se encuentra registrado.");
        }

        var user = new User
        {
            Email = dto.Email.ToLower().Trim(),
            FullName = dto.FullName.Trim(),
            JobTitle = dto.JobTitle?.Trim(),
            PasswordHash = _hasher.HashPassword(dto.Password)
        };

        _db.Users.Add(user);

        // Crear una organización personal por defecto
        var defaultOrg = new Organization
        {
            Name = $"{user.FullName}'s Workspace",
            Slug = $"workspace-{Guid.NewGuid().ToString()[..8]}",
            Description = "Espacio de trabajo principal"
        };
        _db.Organizations.Add(defaultOrg);

        var member = new OrganizationMember
        {
            Organization = defaultOrg,
            User = user,
            Role = OrganizationRole.Owner
        };
        _db.OrganizationMembers.Add(member);

        // Crear un proyecto de muestra para onboarding inmediato
        var sampleProject = new Project
        {
            Organization = defaultOrg,
            Name = "DevFlow Roadmap",
            Key = "DEV",
            Description = "Proyecto inicial para gestionar entregables y sprints de DevFlow",
            Status = "Active"
        };
        _db.Projects.Add(sampleProject);

        var projMember = new ProjectMember
        {
            Project = sampleProject,
            User = user,
            Role = ProjectRole.Manager
        };
        _db.ProjectMembers.Add(projMember);

        // Board & Columnas Kanban estándar
        var board = new Board
        {
            Project = sampleProject,
            Name = "Kanban Principal",
            IsDefault = true
        };
        _db.Boards.Add(board);

        var colBacklog = new BoardColumn { Board = board, Name = "Backlog", Position = 0, ColorHex = "#64748B" };
        var colInProgress = new BoardColumn { Board = board, Name = "In Progress", Position = 1, ColorHex = "#3B82F6" };
        var colReview = new BoardColumn { Board = board, Name = "Review", Position = 2, ColorHex = "#F59E0B" };
        var colDone = new BoardColumn { Board = board, Name = "Done", Position = 3, ColorHex = "#10B981", IsDoneColumn = true };
        _db.BoardColumns.AddRange(colBacklog, colInProgress, colReview, colDone);

        // Tarea de bienvenida
        var task = new TaskItem
        {
            Project = sampleProject,
            Column = colInProgress,
            TaskNumber = "DEV-1",
            Title = "Explorar DevFlow Enterprise Management",
            Description = "Bienvenido a DevFlow. Puedes arrastrar tareas, agregar subtareas, comentarios y gestionar miembros.",
            Priority = TaskPriority.High,
            Position = 0,
            CreatedByUser = user,
            DueDate = DateTime.UtcNow.AddDays(3)
        };
        _db.Tasks.Add(task);

        var subtask1 = new Subtask { Task = task, Title = "Conectar base de datos local y DBeaver", IsCompleted = true, Position = 0 };
        var subtask2 = new Subtask { Task = task, Title = "Crear primer proyecto y columnas personalizadas", IsCompleted = false, Position = 1 };
        _db.Subtasks.AddRange(subtask1, subtask2);

        var comment = new TaskComment
        {
            Task = task,
            User = user,
            Content = "¡DevFlow inicializado con éxito! El sistema se encuentra conectado y listo para operar."
        };
        _db.TaskComments.Add(comment);

        var activity = new ActivityLog
        {
            Organization = defaultOrg,
            Project = sampleProject,
            Task = task,
            User = user,
            Action = "Inicialización",
            Details = "Se ha configurado la organización y el primer proyecto Kanban."
        };
        _db.ActivityLogs.Add(activity);

        await _db.SaveChangesAsync();

        var token = _jwt.GenerateToken(user);
        var userDto = new UserDto(user.Id, user.Email, user.FullName, user.JobTitle, user.AvatarUrl, user.CreatedAtUtc);

        return new AuthResponseDto(token, userDto);
    }

    public async Task<AuthResponseDto> LoginAsync(LoginRequestDto dto)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower());
        if (user == null || !user.IsActive || !_hasher.VerifyPassword(dto.Password, user.PasswordHash))
        {
            throw new UnauthorizedAccessException("Credenciales de acceso inválidas.");
        }

        var token = _jwt.GenerateToken(user);
        var userDto = new UserDto(user.Id, user.Email, user.FullName, user.JobTitle, user.AvatarUrl, user.CreatedAtUtc);

        return new AuthResponseDto(token, userDto);
    }

    public async Task<UserDto> GetCurrentUserAsync(Guid userId)
    {
        var user = await _db.Users.FindAsync(userId);
        if (user == null)
            throw new KeyNotFoundException("Usuario no encontrado.");

        return new UserDto(user.Id, user.Email, user.FullName, user.JobTitle, user.AvatarUrl, user.CreatedAtUtc);
    }
}
