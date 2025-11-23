namespace ArticlesApp.API.DTOs;

/// <summary>
/// DTO for user settings
/// </summary>
public class UserSettingsDto
{
    public bool EmailNotifications { get; set; }
    public bool ArticleNotifications { get; set; }
    public bool CommentNotifications { get; set; }
    public bool TwoFactorAuthEnabled { get; set; }
}
