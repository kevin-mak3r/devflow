using DevFlow.Domain.Entities;
using DevFlow.Domain.Enums;
using DevFlow.Infrastructure.Security;
using FluentAssertions;
using Xunit;

namespace DevFlow.UnitTests;

public class SecurityUnitTests
{
    private readonly PasswordHasher _hasher = new();
    private readonly JwtTokenGenerator _jwt = new("Test_Security_Key_For_UnitTesting_Only_32_Chars!", "DevFlowApi", "DevFlowClient");

    [Fact]
    public void HashPassword_ShouldGenerateValidHash_AndVerifyCorrectly()
    {
        // Arrange
        var password = "TestFixtureOnly_42!";

        // Act
        var hash = _hasher.HashPassword(password);
        var isValid = _hasher.VerifyPassword(password, hash);
        var isInvalid = _hasher.VerifyPassword("WrongPassword", hash);

        // Assert
        hash.Should().NotBeNullOrWhiteSpace();
        isValid.Should().BeTrue();
        isInvalid.Should().BeFalse();
    }

    [Fact]
    public void GenerateToken_ShouldReturnNonEmptyJwtString()
    {
        // Arrange
        var user = new User
        {
            Id = Guid.NewGuid(),
            Email = "developer@devflow.local",
            FullName = "Principal Engineer"
        };

        // Act
        var token = _jwt.GenerateToken(user);

        // Assert
        token.Should().NotBeNullOrWhiteSpace();
        token.Split('.').Should().HaveCount(3); // Header.Payload.Signature
    }
}

public class DomainEntitiesTests
{
    [Fact]
    public void TaskItem_ShouldInitializeWithDefaults()
    {
        // Arrange & Act
        var task = new TaskItem
        {
            Title = "Task A",
            TaskNumber = "DEV-10"
        };

        // Assert
        task.Id.Should().NotBeEmpty();
        task.Priority.Should().Be(TaskPriority.Medium);
        task.CreatedAtUtc.Should().BeCloseTo(DateTime.UtcNow, TimeSpan.FromSeconds(5));
        task.Subtasks.Should().BeEmpty();
    }
}
