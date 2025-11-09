using System.ComponentModel.DataAnnotations;

namespace ArticlesApp.API.DTOs;

public class CreateCommentRequest
{
    [Required]
    [MaxLength(2000)]
    public string Content { get; set; } = string.Empty;

    public int? ParentId { get; set; }
}

public class CommentResponse
{
    public int Id { get; set; }
    public int ArticleId { get; set; }
    public string Content { get; set; } = string.Empty;
    public int? ParentId { get; set; }
    public bool IsHidden { get; set; }
    public DateTime CreatedAt { get; set; }

    public CommentUserInfo User { get; set; } = null!;
    public List<CommentResponse> Replies { get; set; } = new();
}

public class CommentUserInfo
{
    public string Id { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
}
