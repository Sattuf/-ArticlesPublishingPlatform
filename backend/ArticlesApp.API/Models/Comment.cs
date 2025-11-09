using System.ComponentModel.DataAnnotations;

namespace ArticlesApp.API.Models;

public class Comment
{
    public int Id { get; set; }

    [Required]
    public int ArticleId { get; set; }

    [Required]
    public string UserId { get; set; } = string.Empty;

    [Required]
    [MaxLength(2000)]
    public string Content { get; set; } = string.Empty;

    public int? ParentId { get; set; }
    public bool IsHidden { get; set; } = false;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    public virtual Article Article { get; set; } = null!;
    public virtual ApplicationUser User { get; set; } = null!;
    public virtual Comment? Parent { get; set; }
    public virtual ICollection<Comment> Replies { get; set; } = new List<Comment>();
}
