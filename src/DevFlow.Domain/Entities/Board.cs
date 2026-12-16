using DevFlow.Domain.Common;

namespace DevFlow.Domain.Entities;

public class Board : BaseEntity
{
    public Guid ProjectId { get; set; }
    public Project Project { get; set; } = null!;

    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsDefault { get; set; } = true;

    public ICollection<BoardColumn> Columns { get; set; } = new List<BoardColumn>();
}

public class BoardColumn : BaseEntity
{
    public Guid BoardId { get; set; }
    public Board Board { get; set; } = null!;

    public string Name { get; set; } = string.Empty;
    public int Position { get; set; }
    public string ColorHex { get; set; } = "#3B82F6";
    public bool IsDoneColumn { get; set; } = false;

    public ICollection<TaskItem> Tasks { get; set; } = new List<TaskItem>();
}
