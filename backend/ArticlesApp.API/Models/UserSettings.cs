namespace ArticlesApp.API.Models;

/// <summary>
/// User settings model for storing user preferences
/// </summary>
public class UserSettings
{
    public int Id { get; set; }
    public string UserId { get; set; } = string.Empty;
    
    // Notification preferences
    public bool EmailNotifications { get; set; } = true;
    public bool ArticleNotifications { get; set; } = true;
    public bool CommentNotifications { get; set; } = true;
    
    // Security preferences
    public bool TwoFactorAuthEnabled { get; set; } = false;
    
    // Timestamps
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    
    // Navigation property
    public virtual ApplicationUser? User { get; set; }
}
