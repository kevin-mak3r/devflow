using System.Security.Claims;
using DevFlow.Application.DTOs;
using DevFlow.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace DevFlow.Api.Controllers;

[Authorize]
[ApiController]
[Route("api/[controller]")]
public class OrganizationsController : ControllerBase
{
    private readonly IOrganizationService _orgService;
    private readonly IDashboardService _dashboardService;

    public OrganizationsController(IOrganizationService orgService, IDashboardService dashboardService)
    {
        _orgService = orgService;
        _dashboardService = dashboardService;
    }

    [HttpGet]
    public async Task<ActionResult<List<OrganizationDto>>> GetUserOrganizations()
    {
        var userId = GetCurrentUserId();
        var orgs = await _orgService.GetUserOrganizationsAsync(userId);
        return Ok(orgs);
    }

    [HttpPost]
    public async Task<ActionResult<OrganizationDto>> CreateOrganization([FromBody] CreateOrganizationDto dto)
    {
        var userId = GetCurrentUserId();
        var org = await _orgService.CreateOrganizationAsync(userId, dto);
        return Ok(org);
    }

    [HttpGet("{orgId}/members")]
    public async Task<ActionResult<List<OrganizationMemberDto>>> GetMembers(Guid orgId)
    {
        var userId = GetCurrentUserId();
        var members = await _orgService.GetMembersAsync(userId, orgId);
        return Ok(members);
    }

    [HttpPost("{orgId}/members")]
    public async Task<ActionResult<OrganizationMemberDto>> AddMember(Guid orgId, [FromBody] AddOrganizationMemberDto dto)
    {
        var userId = GetCurrentUserId();
        var member = await _orgService.AddMemberAsync(userId, orgId, dto);
        return Ok(member);
    }

    [HttpGet("{orgId}/dashboard")]
    public async Task<ActionResult<DashboardSummaryDto>> GetDashboardMetrics(Guid orgId)
    {
        var userId = GetCurrentUserId();
        var metrics = await _dashboardService.GetDashboardMetricsAsync(userId, orgId);
        return Ok(metrics);
    }

    private Guid GetCurrentUserId()
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirstValue("sub");
        if (Guid.TryParse(sub, out var id)) return id;
        throw new UnauthorizedAccessException("Sesión no válida.");
    }
}
