using ArticlesApp.API.Localization;
using ArticlesApp.API.Models;
using System.ComponentModel.DataAnnotations;

namespace ArticlesApp.API.DTOs;

public class CreateArticleRequest
{
    [Required(ErrorMessageResourceType = typeof(ValidationMessages), ErrorMessageResourceName = nameof(ValidationMessages.TitleRequired))]
    [MaxLength(200, ErrorMessageResourceType = typeof(ValidationMessages), ErrorMessageResourceName = nameof(ValidationMessages.TitleMax))]
    public string Title { get; set; } = string.Empty;

    public string? Slug { get; set; }

    [Required(ErrorMessageResourceType = typeof(ValidationMessages), ErrorMessageResourceName = nameof(ValidationMessages.ContentRequired))]
    public string Content { get; set; } = string.Empty;

    [MaxLength(500, ErrorMessageResourceType = typeof(ValidationMessages), ErrorMessageResourceName = nameof(ValidationMessages.SummaryMax))]
    public string? Excerpt { get; set; }

    public int? CategoryId { get; set; }

    public List<string> Tags { get; set; } = new();

    public ArticleStatus Status { get; set; } = ArticleStatus.Draft;
    public ArticleVisibility Visibility { get; set; } = ArticleVisibility.Public;
    public bool IsFeatured { get; set; } = false;
    public int? SeriesId { get; set; }
    public int? SeriesOrder { get; set; }
}

public class UpdateArticleRequest
{
    [Required(ErrorMessageResourceType = typeof(ValidationMessages), ErrorMessageResourceName = nameof(ValidationMessages.TitleRequired))]
    [MaxLength(200, ErrorMessageResourceType = typeof(ValidationMessages), ErrorMessageResourceName = nameof(ValidationMessages.TitleMax))]
    public string Title { get; set; } = string.Empty;

    [Required(ErrorMessageResourceType = typeof(ValidationMessages), ErrorMessageResourceName = nameof(ValidationMessages.ContentRequired))]
    public string Content { get; set; } = string.Empty;

    [MaxLength(500, ErrorMessageResourceType = typeof(ValidationMessages), ErrorMessageResourceName = nameof(ValidationMessages.SummaryMax))]
    public string? Excerpt { get; set; }

    public int? CategoryId { get; set; }

    public List<string> Tags { get; set; } = new();

    public ArticleStatus? Status { get; set; }
    public ArticleVisibility? Visibility { get; set; }
    public bool? IsFeatured { get; set; }
    public int? SeriesId { get; set; }
    public int? SeriesOrder { get; set; }
}

public class UpdateArticleStatusRequest
{
    [Required]
    public ArticleStatus Status { get; set; }
    public ArticleVisibility Visibility { get; set; }
    public bool IsFeatured { get; set; }
}

public class ArticleResponse
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public string? Excerpt { get; set; }
    public ArticleStatus Status { get; set; }
    public ArticleVisibility Visibility { get; set; }
    public bool IsFeatured { get; set; }
    public DateTime? PublishedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public int ViewCount { get; set; }
    /// <summary>Tahmini okuma süresi (dakika, dakikada ~200 kelime).</summary>
    public int ReadingMinutes { get; set; }
    public int VersionNumber { get; set; }

    public AuthorInfo Author { get; set; } = null!;
    public CategoryInfo? Category { get; set; }
    public List<string> Tags { get; set; } = new();
    public int CommentsCount { get; set; }
    public int ReactionsCount { get; set; }
    public ArticleSeriesResponse? SeriesInfo { get; set; }
}

public class ArticleListItemResponse
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? Excerpt { get; set; }
    public ArticleStatus Status { get; set; }
    public ArticleVisibility Visibility { get; set; }
    public bool IsFeatured { get; set; }
    public DateTime? PublishedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public int ViewCount { get; set; }
    /// <summary>Tahmini okuma süresi (dakika, dakikada ~200 kelime).</summary>
    public int ReadingMinutes { get; set; }

    public AuthorInfo Author { get; set; } = null!;
    public CategoryInfo? Category { get; set; }
    public List<string> Tags { get; set; } = new();
    public int CommentsCount { get; set; }
    public int ReactionsCount { get; set; }
    public ArticleSeriesResponse? SeriesInfo { get; set; }
}

public class AuthorInfo
{
    public string Id { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
    public string? ProfilePictureUrl { get; set; }
    public string? Bio { get; set; }
    public DateTime? PromotedToAuthorAt { get; set; }
}

public class ArticleSeriesResponse
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public int Order { get; set; }
}

public class CategoryInfo
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
}

// Yapay zekâ servisleri için DTO
public class ArticleDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? Summary { get; set; }
    public string Content { get; set; } = string.Empty;
    public string? FeaturedImage { get; set; }
    public string AuthorId { get; set; } = string.Empty;
    public string AuthorName { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime? PublishedAt { get; set; }
    public int ViewCount { get; set; }
    public int LikeCount { get; set; }
    public int CommentCount { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}
