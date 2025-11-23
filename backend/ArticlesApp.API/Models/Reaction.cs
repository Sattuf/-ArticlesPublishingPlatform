namespace ArticlesApp.API.Models;

public class Reaction
{
    public int Id { get; set; }
    public int ArticleId { get; set; }
    public string UserId { get; set; } = string.Empty;
    public ReactionType Type { get; set; } = ReactionType.Like;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Navigation properties
    public virtual Article Article { get; set; } = null!;
    public virtual ApplicationUser User { get; set; } = null!;
}

public enum ReactionType
{
    Like = 1
}
