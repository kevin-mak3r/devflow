using System.Security.Claims;
using DevFlow.Application.DTOs;
using DevFlow.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DevFlow.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class TasksController : ControllerBase
{
    private readonly ITaskService _taskService;

    public TasksController(ITaskService taskService)
    {
        _taskService = taskService;
    }

    [HttpGet("{taskId}")]
    public async Task<ActionResult<TaskDetailDto>> GetTask(Guid taskId)
    {
        var userId = GetCurrentUserId();
        var task = await _taskService.GetTaskByIdAsync(userId, taskId);
        return Ok(task);
    }

    [HttpPatch("{taskId}")]
    public async Task<ActionResult<TaskDetailDto>> UpdateTask(Guid taskId, [FromBody] UpdateTaskDto dto)
    {
        var userId = GetCurrentUserId();
        var task = await _taskService.UpdateTaskAsync(userId, taskId, dto);
        return Ok(task);
    }

    [HttpDelete("{taskId}")]
    public async Task<IActionResult> DeleteTask(Guid taskId)
    {
        var userId = GetCurrentUserId();
        await _taskService.DeleteTaskAsync(userId, taskId);
        return NoContent();
    }

    [HttpPost("{taskId}/subtasks")]
    public async Task<ActionResult<SubtaskDto>> AddSubtask(Guid taskId, [FromBody] CreateSubtaskDto dto)
    {
        var userId = GetCurrentUserId();
        var subtask = await _taskService.AddSubtaskAsync(userId, taskId, dto);
        return Ok(subtask);
    }

    [HttpPatch("subtasks/{subtaskId}/toggle")]
    public async Task<ActionResult<SubtaskDto>> ToggleSubtask(Guid subtaskId)
    {
        var userId = GetCurrentUserId();
        var subtask = await _taskService.ToggleSubtaskAsync(userId, subtaskId);
        return Ok(subtask);
    }

    [HttpPost("{taskId}/comments")]
    public async Task<ActionResult<TaskCommentDto>> AddComment(Guid taskId, [FromBody] AddCommentDto dto)
    {
        var userId = GetCurrentUserId();
        var comment = await _taskService.AddCommentAsync(userId, taskId, dto);
        return Ok(comment);
    }

    private Guid GetCurrentUserId()
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (Guid.TryParse(sub, out var id)) return id;
        throw new UnauthorizedAccessException("Sesión no válida.");
    }
}
