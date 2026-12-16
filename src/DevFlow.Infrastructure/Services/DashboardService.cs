using DevFlow.Application.DTOs;
using DevFlow.Application.Interfaces;
using DevFlow.Domain.Enums;
using DevFlow.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace DevFlow.Infrastructure.Services;

public class DashboardService : IDashboardService
{
    private readonly DevFlowDbContext _db;

    public DashboardService(DevFlowDbContext db)
    {
        _db = db;
    }

    public async Task<DashboardSummaryDto> GetDashboardMetricsAsync(Guid userId, Guid orgId)
    {
        var isMember = await _db.OrganizationMembers.AnyAsync(m => m.OrganizationId == orgId && m.UserId == userId);
        if (!isMember) throw new UnauthorizedAccessException("Acceso denegado a esta organización.");

        var totalProjects = await _db.Projects.CountAsync(p => p.OrganizationId == orgId);

        var tasksQuery = _db.Tasks
            .AsNoTracking()
            .Include(t => t.Column)
            .Where(t => t.Project.OrganizationId == orgId);

        var totalTasks = await tasksQuery.CountAsync();
        var completedTasks = await tasksQuery.CountAsync(t => t.Column.IsDoneColumn);
        var pendingTasks = totalTasks - completedTasks;
        var highPriorityTasks = await tasksQuery.CountAsync(t => t.Priority == TaskPriority.High || t.Priority == TaskPriority.Urgent);

        var recentProjects = await _db.Projects
            .AsNoTracking()
            .Include(p => p.Tasks)
            .Where(p => p.OrganizationId == orgId)
            .OrderByDescending(p => p.CreatedAtUtc)
            .Take(5)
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

        var recentActivities = await _db.ActivityLogs
            .AsNoTracking()
            .Include(a => a.User)
            .Where(a => a.OrganizationId == orgId)
            .OrderByDescending(a => a.CreatedAtUtc)
            .Take(10)
            .Select(a => new ActivityLogDto(
                a.Id,
                a.Action,
                a.Details,
                a.User.FullName,
                a.CreatedAtUtc
            ))
            .ToListAsync();

        return new DashboardSummaryDto(
            totalProjects,
            totalTasks,
            completedTasks,
            pendingTasks,
            highPriorityTasks,
            recentProjects,
            recentActivities
        );
    }
}
