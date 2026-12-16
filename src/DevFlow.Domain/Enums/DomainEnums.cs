namespace DevFlow.Domain.Enums;

public enum OrganizationRole
{
    Owner = 1,
    Admin = 2,
    Member = 3,
    Guest = 4
}

public enum ProjectRole
{
    Manager = 1,
    Contributor = 2,
    Viewer = 3
}

public enum TaskPriority
{
    Low = 1,
    Medium = 2,
    High = 3,
    Urgent = 4
}

public enum ActivityType
{
    TaskCreated = 1,
    TaskUpdated = 2,
    TaskStatusChanged = 3,
    TaskAssigned = 4,
    CommentAdded = 5,
    ProjectCreated = 6,
    MemberJoined = 7
}
