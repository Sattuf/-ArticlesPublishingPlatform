using ArticlesApp.API.DTOs;

namespace ArticlesApp.API.Services;

public interface ICommentService
{
    Task<(bool Success, string? Error, CommentResponse? Comment)> CreateCommentAsync(int articleId, CreateCommentRequest request, string userId, bool isAdmin);
    Task<(bool Success, string? Error)> DeleteCommentAsync(int commentId, string userId, bool isAdmin, string? articleAuthorId);
    Task<List<CommentResponse>> GetArticleCommentsAsync(int articleId);
}
