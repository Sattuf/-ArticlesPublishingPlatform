using System.ComponentModel.DataAnnotations;

namespace ArticlesApp.API.Models;

public class Article
{
    public int Id { get; set; }

    [Required]
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [MaxLength(250)]
    public string Slug { get; set; } = string.Empty;

    [Required]
    public string Content { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? Excerpt { get; set; }

    [Required]
    public string AuthorId { get; set; } = string.Empty;

    public ArticleStatus Status { get; set; } = ArticleStatus.Draft;
    public ArticleVisibility Visibility { get; set; } = ArticleVisibility.Public;
    public bool IsFeatured { get; set; } = false;

    public DateTime? PublishedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public bool IsDeleted { get; set; } = false;
    public int VersionNumber { get; set; } = 1;
    public int ViewCount { get; set; } = 0;

    public int? CategoryId { get; set; }

    // Navigation properties
    public virtual ApplicationUser Author { get; set; } = null!;
    public virtual Category? Category { get; set; }
    public virtual ICollection<Comment> Comments { get; set; } = new List<Comment>();
    public virtual ICollection<ArticleTag> ArticleTags { get; set; } = new List<ArticleTag>();
    public virtual ICollection<Reaction> Reactions { get; set; } = new List<Reaction>();
    public virtual ICollection<ArticleSeriesItem> SeriesItems { get; set; } = new List<ArticleSeriesItem>();
}

public enum ArticleVisibility
{
    Public = 0,
    Private = 1
}

public enum ArticleStatus
{
    Draft = 0,
    InReview = 1,
    Published = 2,
    Archived = 3
}
