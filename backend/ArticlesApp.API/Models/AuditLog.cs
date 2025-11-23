using System.ComponentModel.DataAnnotations;

namespace ArticlesApp.API.Models;

public class AuditLog
{
    public int Id { get; set; }

    [Required]
    public string ActorId { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string ActionType { get; set; } = string.Empty;

    [Required]
    [MaxLength(100)]
    public string ResourceType { get; set; } = string.Empty;

    public string? ResourceId { get; set; }

    public string? Data { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
