using System.Net;
using System.Net.Http.Json;
using DevFlow.Application.DTOs;
using DevFlow.Domain.Entities;
using DevFlow.Domain.Enums;
using DevFlow.Infrastructure.Persistence;
using FluentAssertions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace DevFlow.IntegrationTests;

public class ApiIntegrationTests : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly WebApplicationFactory<Program> _factory;

    public ApiIntegrationTests(WebApplicationFactory<Program> factory)
    {
        _factory = factory.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");
            builder.UseSetting("Jwt:SecretKey", Convert.ToBase64String(System.Security.Cryptography.RandomNumberGenerator.GetBytes(48)));
            builder.ConfigureServices(services =>
            {
                // Un solo InMemory DbContext compartido por prueba
                var descriptors = services.Where(d => 
                    d.ServiceType == typeof(DbContextOptions<DevFlowDbContext>) || 
                    d.ServiceType == typeof(DevFlowDbContext)).ToList();
                
                foreach (var d in descriptors)
                {
                    services.Remove(d);
                }

                services.AddDbContext<DevFlowDbContext>(options =>
                {
                    options.UseInMemoryDatabase("DevFlow_IntegrationShared_Db");
                });
            });
        });
    }

    [Fact]
    public async Task Organizations_WithoutToken_ReturnsUnauthorized()
    {
        using var client = _factory.CreateClient();
        using var response = await client.GetAsync("/api/organizations");
        response.StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }

    [Fact]
    public async Task HealthEndpoint_ShouldReturnOkStatus()
    {
        // Arrange
        var client = _factory.CreateClient();

        // Act
        var response = await client.GetAsync("/health");

        // Assert
        response.StatusCode.Should().Be(HttpStatusCode.OK);
        var content = await response.Content.ReadAsStringAsync();
        content.Should().Contain("Healthy");
    }

    [Fact]
    public async Task RegisterAndLogin_ShouldReturnValidToken()
    {
        // Arrange
        var client = _factory.CreateClient();
        var uniqueEmail = $"tester_{Guid.NewGuid():N}@devflow.local";

        var registerDto = new RegisterRequestDto(uniqueEmail, "TestFixtureOnly_42!", "QA Engineer", "Automation QA");

        // Act - Register
        var registerResponse = await client.PostAsJsonAsync("/api/auth/register", registerDto);
        var registerContent = await registerResponse.Content.ReadAsStringAsync();
        
        // Assert
        registerResponse.StatusCode.Should().Be(HttpStatusCode.OK, because: registerContent);
        var authData = await registerResponse.Content.ReadFromJsonAsync<AuthResponseDto>();

        authData.Should().NotBeNull();
        authData!.Token.Should().NotBeNullOrWhiteSpace();
        authData.User.Email.Should().Be(uniqueEmail);

        // Act - Login
        var loginDto = new LoginRequestDto(uniqueEmail, "TestFixtureOnly_42!");
        var loginResponse = await client.PostAsJsonAsync("/api/auth/login", loginDto);
        var loginContent = await loginResponse.Content.ReadAsStringAsync();

        // Assert
        loginResponse.StatusCode.Should().Be(HttpStatusCode.OK, because: loginContent);
        var loginData = await loginResponse.Content.ReadFromJsonAsync<AuthResponseDto>();
        loginData.Should().NotBeNull();
        loginData!.Token.Should().NotBeNullOrWhiteSpace();
    }

    private async Task<(HttpClient Client, BoardDto Board)> OpenWorkspace()
    {
        var client = _factory.CreateClient();
        var registration = await client.PostAsJsonAsync("/api/auth/register",
            new RegisterRequestDto($"{Guid.NewGuid():N}@example.invalid", $"Qa!9{Guid.NewGuid():N}", "QA", null));
        var auth = await registration.EnsureSuccessStatusCode().Content.ReadFromJsonAsync<AuthResponseDto>();
        client.DefaultRequestHeaders.Authorization = new("Bearer", auth!.Token);
        var org = (await client.GetFromJsonAsync<OrganizationDto[]>("/api/organizations"))!.Single();
        var projects = await client.GetFromJsonAsync<PagedResultDto<ProjectDto>>($"/api/projects/by-org/{org.Id}");
        var board = await client.GetFromJsonAsync<BoardDto>($"/api/projects/{projects!.Items.Single().Id}/board");
        return (client, board!);
    }

    [Fact]
    public async Task TaskLifecycle_PersistsChanges()
    {
        var (client, board) = await OpenWorkspace();
        using var session = client;
        var created = await client.PostAsJsonAsync($"/api/projects/{board.ProjectId}/tasks",
            new { columnId = board.Columns.First().Id, title = "Review", priority = 2 });
        var task = await created.EnsureSuccessStatusCode().Content.ReadFromJsonAsync<TaskSummaryDto>();
        var path = $"/api/tasks/{task!.Id}";
        var sub = await client.PostAsJsonAsync(path + "/subtasks", new { title = "Check" });
        var item = await sub.EnsureSuccessStatusCode().Content.ReadFromJsonAsync<SubtaskDto>();
        (await client.PatchAsync($"/api/tasks/subtasks/{item!.Id}/toggle", null)).EnsureSuccessStatusCode();
        (await client.PostAsJsonAsync(path + "/comments", new { content = "Ready" })).EnsureSuccessStatusCode();
        var last = board.Columns.Last().Id;
        (await client.PatchAsJsonAsync(path, new { columnId = last })).EnsureSuccessStatusCode();
        var detail = await client.GetFromJsonAsync<TaskDetailDto>(path);
        detail!.ColumnId.Should().Be(last);
        detail.Comments.Single().Content.Should().Be("Ready");
        detail.Subtasks.Single().IsCompleted.Should().BeTrue();
        (await client.DeleteAsync(path)).StatusCode.Should().Be(HttpStatusCode.NoContent);
        (await client.GetAsync(path)).StatusCode.Should().Be(HttpStatusCode.NotFound);
    }

    [Theory]
    [InlineData("column")]
    [InlineData("assignee")]
    [InlineData("label")]
    public async Task CreateTask_RequiresValidWorkspaceReferences(string field)
    {
        var (client, board) = await OpenWorkspace();
        using var session = client;
        var result = await client.PostAsJsonAsync($"/api/projects/{board.ProjectId}/tasks", new {
            title = "Check", priority = 1,
            columnId = field == "column" ? Guid.NewGuid() : board.Columns.First().Id,
            assigneeIds = field == "assignee" ? new[] { Guid.NewGuid() } : null,
            labelIds = field == "label" ? new[] { Guid.NewGuid() } : null
        });
        result.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    [Fact]
    public async Task Move_RejectsColumnFromAnotherWorkspace()
    {
        var (client, board) = await OpenWorkspace();
        using var session = client;
        var (other, foreign) = await OpenWorkspace();
        using var second = other;
        var task = board.Columns.SelectMany(c => c.Tasks).First();
        var path = $"/api/tasks/{task.Id}";
        var move = await client.PatchAsJsonAsync(path, new { columnId = foreign.Columns.First().Id });
        move.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        (await other.GetAsync(path)).StatusCode.Should().Be(HttpStatusCode.Forbidden);
    }

    [Theory]
    [InlineData(1, 400)]
    [InlineData(99, 400)]
    [InlineData(4, 200)]
    [InlineData(3, 200)]
    [InlineData(2, 200)]
    public async Task Workspace_RolesControlWrites(int role, int expected)
    {
        var (owner, board) = await OpenWorkspace();
        using var session = owner;
        var (visitor, _) = await OpenWorkspace();
        using var second = visitor;
        var user = await visitor.GetFromJsonAsync<UserDto>("/api/auth/me");
        var org = (await owner.GetFromJsonAsync<OrganizationDto[]>("/api/organizations"))!.Single();
        var path = $"/api/organizations/{org.Id}";
        var invitation = await owner.PostAsJsonAsync(path + "/members", new { user!.Email, role });
        ((int)invitation.StatusCode).Should().Be(expected);
        if (expected != 200) return;

        (await visitor.GetAsync(path + "/dashboard")).EnsureSuccessStatusCode();
        (await visitor.GetFromJsonAsync<OrganizationMemberDto[]>(path + "/members"))!.Length.Should().Be(2);
        var escalation = await visitor.PostAsJsonAsync(path + "/members", new { user.Email, role = 2 });
        escalation.StatusCode.Should().Be(HttpStatusCode.Forbidden);
        var task = board.Columns.SelectMany(c => c.Tasks).First();
        var comment = await visitor.PostAsJsonAsync($"/api/tasks/{task.Id}/comments", new { content = "QA" });
        var project = await visitor.PostAsJsonAsync($"/api/projects/by-org/{org.Id}", new { name = "Review", key = "REV" });
        var status = role == 4 ? HttpStatusCode.Forbidden : HttpStatusCode.OK;
        comment.StatusCode.Should().Be(status);
        project.StatusCode.Should().Be(status);
    }

    [Fact]
    public async Task Organization_CreatorOwnsNewWorkspace()
    {
        var (client, _) = await OpenWorkspace();
        using var session = client;
        var created = await client.PostAsJsonAsync("/api/organizations", new { name = "QA", slug = $"qa-{Guid.NewGuid():N}" });
        var org = await created.EnsureSuccessStatusCode().Content.ReadFromJsonAsync<OrganizationDto>();
        org!.Role.Should().Be("Owner");
        (await client.GetFromJsonAsync<OrganizationDto[]>("/api/organizations"))!.Length.Should().Be(2);
    }

    [Fact]
    public async Task DisabledAccount_InvalidatesActiveSession()
    {
        var (client, _) = await OpenWorkspace();
        using var session = client;
        var user = await client.GetFromJsonAsync<UserDto>("/api/auth/me");
        using var scope = _factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DevFlowDbContext>();
        var account = await db.Users.SingleAsync(u => u.Id == user!.Id);
        account.IsActive = false;
        await db.SaveChangesAsync();
        (await client.GetAsync("/api/auth/me")).StatusCode.Should().Be(HttpStatusCode.Unauthorized);
    }
}
