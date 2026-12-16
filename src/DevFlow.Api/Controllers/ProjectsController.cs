using System.Security.Claims;
using DevFlow.Application.DTOs;
using DevFlow.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DevFlow.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class ProjectsController : ControllerBase
{
    private readonly IProjectService _projectService;
    private readonly ITaskService _taskService;

    public ProjectsController(IProjectService projectService, ITaskService taskService)
    {
        _projectService = projectService;
        _taskService = taskService;
    }

    [HttpGet("by-org/{orgId}")]
    public async Task<ActionResult<PagedResultDto<ProjectDto>>> GetProjects(
        Guid orgId,
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        var userId = GetCurrentUserId();
        var projects = await _projectService.GetProjectsAsync(userId, orgId, search, status, page, pageSize);
        return Ok(projects);
    }

    [HttpGet("{projectId}")]
    public async Task<ActionResult<ProjectDto>> GetProject(Guid projectId)
    {
        var userId = GetCurrentUserId();
        var project = await _projectService.GetProjectByIdAsync(userId, projectId);
        return Ok(project);
    }

    [HttpPost("by-org/{orgId}")]
    public async Task<ActionResult<ProjectDto>> CreateProject(Guid orgId, [FromBody] CreateProjectDto dto)
    {
        var userId = GetCurrentUserId();
        var project = await _projectService.CreateProjectAsync(userId, orgId, dto);
        return Ok(project);
    }

    [HttpGet("{projectId}/board")]
    public async Task<ActionResult<BoardDto>> GetProjectBoard(Guid projectId)
    {
        var userId = GetCurrentUserId();
        var board = await _projectService.GetProjectBoardAsync(userId, projectId);
        return Ok(board);
    }

    [HttpPost("{projectId}/tasks")]
    public async Task<ActionResult<TaskSummaryDto>> CreateTask(Guid projectId, [FromBody] CreateTaskDto dto)
    {
        var userId = GetCurrentUserId();
        var task = await _taskService.CreateTaskAsync(userId, projectId, dto);
        return Ok(task);
    }

    private Guid GetCurrentUserId()
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (Guid.TryParse(sub, out var id)) return id;
        throw new UnauthorizedAccessException("Sesión no válida.");
    }
}
