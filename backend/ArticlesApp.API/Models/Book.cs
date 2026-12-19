using System.ComponentModel.DataAnnotations;

namespace ArticlesApp.API.Models;

/// <summary>
/// An academic book made of ordered chapters.
/// </summary>
public class Book
{
    public int Id { get; set; }

    [Required, MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(300)]
    public string? Subtitle { get; set; }

    [Required, MaxLength(250)]
    public string Slug { get; set; } = string.Empty;

    [MaxLength(4000)]
    public string? Description { get; set; }

    [MaxLength(500)]
    public string? CoverImageUrl { get; set; }

    [MaxLength(20)]
    public string? Isbn { get; set; }

    [MaxLength(200)]
    public string? Publisher { get; set; }

    public int? PublicationYear { get; set; }

    /// <summary>ISO language code of the content (tr, en, ar...).</summary>
    [MaxLength(10)]
    public string Language { get; set; } = "tr";

    [Required]
    public string AuthorId { get; set; } = string.Empty;

    public int? CategoryId { get; set; }

    public BookStatus Status { get; set; } = BookStatus.Draft;
    public DateTime? PublishedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public bool IsDeleted { get; set; }
    public int ViewCount { get; set; }

    public virtual ApplicationUser Author { get; set; } = null!;
    public virtual Category? Category { get; set; }
    public virtual ICollection<BookChapter> Chapters { get; set; } = new List<BookChapter>();
}

public enum BookStatus
{
    Draft = 0,
    Published = 1,
    Archived = 2
}

/// <summary>
/// One chapter of a book. Chapters are readable when their book is published.
/// </summary>
public class BookChapter
{
    public int Id { get; set; }
    public int BookId { get; set; }

    [Required, MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    /// <summary>Sanitised HTML.</summary>
    [Required]
    public string Content { get; set; } = string.Empty;

    public int Order { get; set; }
    public int WordCount { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public virtual Book Book { get; set; } = null!;
}
