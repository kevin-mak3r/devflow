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
}
