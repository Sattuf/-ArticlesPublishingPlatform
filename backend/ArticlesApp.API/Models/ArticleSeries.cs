using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ArticlesApp.API.Models;

public class ArticleSeries
{
    public int Id { get; set; }

    [Required]
    [MaxLength(256)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(1024)]
    public string? Description { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    // Yazara yabancı anahtar
    public string AuthorId { get; set; } = string.Empty;
    public ApplicationUser Author { get; set; } = null!;

    // Serideki makaleler için gezinme özelliği
    public ICollection<ArticleSeriesItem> Items { get; set; } = new List<ArticleSeriesItem>();
}

public class ArticleSeriesItem
{
    public int ArticleId { get; set; }
    public Article Article { get; set; } = null!;

    public int SeriesId { get; set; }
    public ArticleSeries Series { get; set; } = null!;

    // Makalenin serideki sırası (1-10)
    public int Order { get; set; }
}
