using System.ComponentModel.DataAnnotations;
using ArticlesApp.API.Models;

namespace ArticlesApp.API.DTOs;

public class BookUpsertRequest
{
    [Required, MaxLength(200)]
    public string Title { get; set; } = string.Empty;
    [MaxLength(300)]
    public string? Subtitle { get; set; }
    [MaxLength(4000)]
    public string? Description { get; set; }
    [MaxLength(500)]
    public string? CoverImageUrl { get; set; }
    [MaxLength(20)]
    public string? Isbn { get; set; }
    [MaxLength(200)]
    public string? Publisher { get; set; }
    [Range(1000, 3000)]
    public int? PublicationYear { get; set; }
    [MaxLength(10)]
    public string Language { get; set; } = "tr";
    public int? CategoryId { get; set; }
    public BookStatus Status { get; set; } = BookStatus.Draft;
}

public class ChapterUpsertRequest
{
    [Required, MaxLength(200)]
    public string Title { get; set; } = string.Empty;
    [Required, MaxLength(500_000)]
    public string Content { get; set; } = string.Empty;
    /// <summary>Position in the book (1-based). Appended at the end when omitted.</summary>
    public int? Order { get; set; }
}

public class ChapterOrderRequest
{
    [Required]
    public List<int> ChapterIds { get; set; } = new();
}

public class BookListItemResponse
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Subtitle { get; set; }
    public string Slug { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string? CoverImageUrl { get; set; }
    public string Language { get; set; } = "tr";
    public BookStatus Status { get; set; }
    public DateTime? PublishedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public int ChapterCount { get; set; }
    public int WordCount { get; set; }
    public int ViewCount { get; set; }
    public AuthorInfo Author { get; set; } = null!;
    public CategoryInfo? Category { get; set; }
}

public class ChapterListItemResponse
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public int Order { get; set; }
    public int WordCount { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class BookDetailResponse : BookListItemResponse
{
    public string? Isbn { get; set; }
    public string? Publisher { get; set; }
    public int? PublicationYear { get; set; }
    public DateTime CreatedAt { get; set; }
    public bool CanEdit { get; set; }
    public List<ChapterListItemResponse> Chapters { get; set; } = new();
}

public class ChapterResponse
{
    public int Id { get; set; }
    public int BookId { get; set; }
    public string BookTitle { get; set; } = string.Empty;
    public string BookSlug { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public int Order { get; set; }
    public int WordCount { get; set; }
    public int ReadingMinutes { get; set; }
    public DateTime UpdatedAt { get; set; }
    public bool CanEdit { get; set; }
    public ChapterListItemResponse? Previous { get; set; }
    public ChapterListItemResponse? Next { get; set; }
    public AuthorInfo Author { get; set; } = null!;
}

public class PagedResponse<T>
{
    public List<T> Items { get; set; } = new();
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalCount { get; set; }
    public int TotalPages => PageSize == 0 ? 0 : (int)Math.Ceiling(TotalCount / (double)PageSize);
}
