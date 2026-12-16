using DevFlow.Application.DTOs;
using DevFlow.Application.Interfaces;
using DevFlow.Domain.Entities;
using DevFlow.Domain.Enums;
using DevFlow.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace DevFlow.Infrastructure.Services;

public class OrganizationService : IOrganizationService
{
    private readonly DevFlowDbContext _db;

    public OrganizationService(DevFlowDbContext db)
    {
        _db = db;
    }

    public async Task<List<OrganizationDto>> GetUserOrganizationsAsync(Guid userId)
    {
        var memberships = await _db.OrganizationMembers
            .AsNoTrackingWithIdentityResolution()
            .Include(m => m.Organization)
                .ThenInclude(o => o.Projects)
            .Include(m => m.Organization)
                .ThenInclude(o => o.Members)
            .Where(m => m.UserId == userId)
            .ToListAsync();

        return memberships.Select(m => new OrganizationDto(
            m.Organization.Id,
            m.Organization.Name,
            m.Organization.Slug,
            m.Organization.Description,
            m.Role.ToString(),
            m.Organization.Members.Count,
            m.Organization.Projects.Count
        )).ToList();
    }

    public async Task<OrganizationDto> CreateOrganizationAsync(Guid userId, CreateOrganizationDto dto)
    {
        var user = await _db.Users.FindAsync(userId) ?? throw new KeyNotFoundException("Usuario no encontrado.");

        var slug = dto.Slug.ToLower().Trim().Replace(" ", "-");
        if (await _db.Organizations.AnyAsync(o => o.Slug == slug))
        {
            slug = $"{slug}-{Guid.NewGuid().ToString()[..4]}";
        }

        var org = new Organization
        {
            Name = dto.Name.Trim(),
            Slug = slug,
            Description = dto.Description?.Trim()
        };
        _db.Organizations.Add(org);

        var member = new OrganizationMember
        {
            Organization = org,
            User = user,
            Role = OrganizationRole.Owner
        };
        _db.OrganizationMembers.Add(member);

        await _db.SaveChangesAsync();

        return new OrganizationDto(org.Id, org.Name, org.Slug, org.Description, OrganizationRole.Owner.ToString(), 1, 0);
    }

    public async Task<List<OrganizationMemberDto>> GetMembersAsync(Guid userId, Guid orgId)
    {
        var isMember = await _db.OrganizationMembers.AnyAsync(m => m.OrganizationId == orgId && m.UserId == userId);
        if (!isMember) throw new UnauthorizedAccessException("Acceso denegado a esta organización.");

        var members = await _db.OrganizationMembers
            .AsNoTracking()
            .Include(m => m.User)
            .Where(m => m.OrganizationId == orgId)
            .ToListAsync();

        return members.Select(m => new OrganizationMemberDto(
            m.Id,
            m.UserId,
            m.User.Email,
            m.User.FullName,
            m.User.JobTitle,
            m.Role
        )).ToList();
    }

    public async Task<OrganizationMemberDto> AddMemberAsync(Guid currentUserId, Guid orgId, AddOrganizationMemberDto dto)
    {
        var currentMember = await _db.OrganizationMembers
            .FirstOrDefaultAsync(m => m.OrganizationId == orgId && m.UserId == currentUserId);

        if (currentMember == null || (currentMember.Role != OrganizationRole.Owner && currentMember.Role != OrganizationRole.Admin))
        {
            throw new UnauthorizedAccessException("Solo administradores o dueños pueden agregar miembros.");
        }

        if (!Enum.IsDefined(dto.Role) || dto.Role == OrganizationRole.Owner)
            throw new ArgumentException("Rol de invitación no válido.");
        if (dto.Role == OrganizationRole.Admin && currentMember.Role != OrganizationRole.Owner)
            throw new UnauthorizedAccessException("Solo el propietario puede nombrar administradores.");

        var targetUser = await _db.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == dto.Email.ToLower());
        if (targetUser == null)
        {
            throw new KeyNotFoundException("No se encontró ningún usuario con ese correo electrónico.");
        }

        var exists = await _db.OrganizationMembers.AnyAsync(m => m.OrganizationId == orgId && m.UserId == targetUser.Id);
        if (exists)
        {
            throw new InvalidOperationException("El usuario ya pertenece a esta organización.");
        }

        var newMember = new OrganizationMember
        {
            OrganizationId = orgId,
            UserId = targetUser.Id,
            Role = dto.Role
        };
        _db.OrganizationMembers.Add(newMember);

        await _db.SaveChangesAsync();

        return new OrganizationMemberDto(
            newMember.Id,
            targetUser.Id,
            targetUser.Email,
            targetUser.FullName,
            targetUser.JobTitle,
            newMember.Role
        );
    }
}
