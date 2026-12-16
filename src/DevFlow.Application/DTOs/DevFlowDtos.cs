using DevFlow.Domain.Entities;
using DevFlow.Domain.Enums;

namespace DevFlow.Application.DTOs;

// Auth DTOs
public record RegisterRequestDto(string Email, string Password, string FullName, string? JobTitle);
public record LoginRequestDto(string Email, string Password);
public record AuthResponseDto(string Token, UserDto User);

public record UserDto(Guid Id, string Email, string FullName, string? JobTitle, string? AvatarUrl, DateTime CreatedAtUtc);

// Organization DTOs
public record CreateOrganizationDto(string Name, string Slug, string? Description);
public record OrganizationDto(Guid Id, string Name, string Slug, string? Description, string? Role, int MembersCount, int ProjectsCount);
public record AddOrganizationMemberDto(string Email, OrganizationRole Role);
public record OrganizationMemberDto(Guid Id, Guid UserId, string Email, string FullName, string? JobTitle, OrganizationRole Role);

// Team DTOs
public record CreateTeamDto(string Name, string? Description);
public record TeamDto(Guid Id, string Name, string? Description, int MemberCount);
public record AddTeamMemberDto(Guid UserId);

// Project DTOs
public record CreateProjectDto(string Name, string Key, string? Description, DateTime? TargetDate);
public record ProjectDto(Guid Id, Guid OrganizationId, string Name, string Key, string? Description, string Status, DateTime? TargetDate, int TasksCount, DateTime CreatedAtUtc);

// Board & Columns
public record BoardDto(Guid Id, Guid ProjectId, string Name, List<BoardColumnDto> Columns);
public record BoardColumnDto(Guid Id, string Name, int Position, string ColorHex, bool IsDoneColumn, List<TaskSummaryDto> Tasks);
public record CreateColumnDto(string Name, int Position, string ColorHex, bool IsDoneColumn);

// Tasks & Subtasks
public record CreateTaskDto(Guid ColumnId, string Title, string? Description, TaskPriority Priority, DateTime? DueDate, List<Guid>? AssigneeIds, List<Guid>? LabelIds);
public record UpdateTaskDto(string? Title, string? Description, TaskPriority? Priority, DateTime? DueDate, Guid? ColumnId, int? Position);
public record TaskSummaryDto(Guid Id, string TaskNumber, string Title, TaskPriority Priority, int Position, DateTime? DueDate, int SubtasksCount, int CompletedSubtasksCount, int CommentsCount, List<UserSummaryDto> Assignees, List<LabelDto> Labels);
public record TaskDetailDto(Guid Id, Guid ProjectId, Guid ColumnId, string TaskNumber, string Title, string? Description, TaskPriority Priority, int Position, DateTime? DueDate, DateTime CreatedAtUtc, UserSummaryDto CreatedBy, List<SubtaskDto> Subtasks, List<TaskCommentDto> Comments, List<UserSummaryDto> Assignees, List<LabelDto> Labels);

public record CreateSubtaskDto(string Title);
public record SubtaskDto(Guid Id, string Title, bool IsCompleted, int Position);

public record AddCommentDto(string Content);
public record TaskCommentDto(Guid Id, Guid UserId, string UserName, string? UserAvatar, string Content, DateTime CreatedAtUtc);

public record UserSummaryDto(Guid Id, string FullName, string Email, string? AvatarUrl);
public record LabelDto(Guid Id, string Name, string ColorHex);
public record CreateLabelDto(string Name, string ColorHex);

// Dashboard & Stats
public record DashboardSummaryDto(
    int TotalProjects,
    int TotalTasks,
    int CompletedTasks,
    int PendingTasks,
    int HighPriorityTasks,
    List<ProjectDto> RecentProjects,
    List<ActivityLogDto> RecentActivities
);

public record ActivityLogDto(Guid Id, string Action, string Details, string UserName, DateTime CreatedAtUtc);

public record PagedResultDto<T>(List<T> Items, int TotalCount, int PageNumber, int PageSize);
