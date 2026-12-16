using DevFlow.Application.DTOs;
using DevFlow.Domain.Entities;

namespace DevFlow.Application.Interfaces;

public interface IJwtTokenGenerator
{
    string GenerateToken(User user);
}

public interface IPasswordHasher
{
    string HashPassword(string password);
    bool VerifyPassword(string password, string hash);
}

public interface IAuthService
{
    Task<AuthResponseDto> RegisterAsync(RegisterRequestDto dto);
    Task<AuthResponseDto> LoginAsync(LoginRequestDto dto);
    Task<UserDto> GetCurrentUserAsync(Guid userId);
}

public interface IOrganizationService
{
    Task<List<OrganizationDto>> GetUserOrganizationsAsync(Guid userId);
    Task<OrganizationDto> CreateOrganizationAsync(Guid userId, CreateOrganizationDto dto);
    Task<List<OrganizationMemberDto>> GetMembersAsync(Guid userId, Guid orgId);
    Task<OrganizationMemberDto> AddMemberAsync(Guid currentUserId, Guid orgId, AddOrganizationMemberDto dto);
}

public interface IProjectService
{
    Task<PagedResultDto<ProjectDto>> GetProjectsAsync(Guid userId, Guid orgId, string? search, string? status, int page, int pageSize);
    Task<ProjectDto> GetProjectByIdAsync(Guid userId, Guid projectId);
    Task<ProjectDto> CreateProjectAsync(Guid userId, Guid orgId, CreateProjectDto dto);
    Task<BoardDto> GetProjectBoardAsync(Guid userId, Guid projectId);
}

public interface ITaskService
{
    Task<TaskDetailDto> GetTaskByIdAsync(Guid userId, Guid taskId);
    Task<TaskSummaryDto> CreateTaskAsync(Guid userId, Guid projectId, CreateTaskDto dto);
    Task<TaskDetailDto> UpdateTaskAsync(Guid userId, Guid taskId, UpdateTaskDto dto);
    Task<bool> DeleteTaskAsync(Guid userId, Guid taskId);
    Task<SubtaskDto> AddSubtaskAsync(Guid userId, Guid taskId, CreateSubtaskDto dto);
    Task<SubtaskDto> ToggleSubtaskAsync(Guid userId, Guid subtaskId);
    Task<TaskCommentDto> AddCommentAsync(Guid userId, Guid taskId, AddCommentDto dto);
}

public interface IDashboardService
{
    Task<DashboardSummaryDto> GetDashboardMetricsAsync(Guid userId, Guid orgId);
}
