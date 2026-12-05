using Microsoft.AspNetCore.Identity;

namespace ArticlesApp.API.Models;

public class ApplicationUser : IdentityUser
{
    public string? DisplayName { get; set; }
    public string? ProfilePictureUrl { get; set; }
    public string? Bio { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? LastLoginAt { get; set; }
    public DateTime? PromotedToAuthorAt { get; set; } // Yazarlığa yükseltilme tarihi
    
    // OAuth alanları
    public string? OAuthProvider { get; set; } // "Google", "Facebook", null for traditional
    public string? OAuthProviderId { get; set; } // Google User ID or other provider ID
    public bool IsOAuthUser { get; set; } = false; // OAuth ile kayıt olduysa true
    public bool HasPassword { get; set; } = true; // Yalnızca OAuth kullanan hesaplar için false

    // Gezinme özellikleri
    public virtual ICollection<Article> Articles { get; set; } = new List<Article>();
    public virtual ICollection<Comment> Comments { get; set; } = new List<Comment>();
    public virtual ICollection<Upload> Uploads { get; set; } = new List<Upload>();
    public virtual ICollection<ArticleSeries> ArticleSeries { get; set; } = new List<ArticleSeries>();
}
