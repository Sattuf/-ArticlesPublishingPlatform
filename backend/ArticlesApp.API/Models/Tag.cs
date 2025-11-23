using System.ComponentModel.DataAnnotations;

namespace ArticlesApp.API.Models;

public class Tag
{
    public int Id { get; set; }

    [Required]
    [MaxLength(50)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(60)]
    public string Slug { get; set; } = string.Empty;

    // Navigation properties
    public virtual ICollection<ArticleTag> ArticleTags { get; set; } = new List<ArticleTag>();
}

public class ArticleTag
{
    public int ArticleId { get; set; }
    public int TagId { get; set; }

    public virtual Article Article { get; set; } = null!;
    public virtual Tag Tag { get; set; } = null!;
}
