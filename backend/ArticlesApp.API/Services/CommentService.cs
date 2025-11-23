using ArticlesApp.API.Data;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using Microsoft.EntityFrameworkCore;

namespace ArticlesApp.API.Services;

public class CommentService : ICommentService
{
    private readonly ApplicationDbContext _context;

    public CommentService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<(bool Success, string? Error, CommentResponse? Comment)> CreateCommentAsync(
        int articleId, CreateCommentRequest request, string userId, bool isAdmin)
    {
        var article = await _context.Articles.FindAsync(articleId);
        if (article == null)
        {
            return (false, "Article not found", null);
        }

        // التحقق من أن المستخدم هو كاتب المقال أو مدير
        if (article.AuthorId != userId && !isAdmin)
        {
            return (false, "Only the article author or admin can comment", null);
        }

        if (request.ParentId.HasValue)
        {
            var parentComment = await _context.Comments.FindAsync(request.ParentId.Value);
            if (parentComment == null || parentComment.ArticleId != articleId)
            {
                return (false, "Parent comment not found", null);
            }
        }

        var comment = new Comment
        {
            ArticleId = articleId,
            UserId = userId,
            Content = request.Content,
            ParentId = request.ParentId
        };

        _context.Comments.Add(comment);
        await _context.SaveChangesAsync();

        var response = await GetCommentByIdAsync(comment.Id);
        return (true, null, response);
    }

    public async Task<(bool Success, string? Error)> DeleteCommentAsync(
        int commentId, string userId, bool isAdmin, string? articleAuthorId)
    {
        var comment = await _context.Comments.FindAsync(commentId);
        if (comment == null)
        {
            return (false, "Comment not found");
        }

        // Can delete if: owner, admin, or article author
        if (comment.UserId != userId && !isAdmin && comment.Article.AuthorId != articleAuthorId)
        {
            return (false, "You don't have permission to delete this comment");
        }

        _context.Comments.Remove(comment);
        await _context.SaveChangesAsync();
        return (true, null);
    }

    public async Task<List<CommentResponse>> GetArticleCommentsAsync(int articleId)
    {
        var comments = await _context.Comments
            .Include(c => c.User)
            .Include(c => c.Replies).ThenInclude(r => r.User)
            .Where(c => c.ArticleId == articleId && c.ParentId == null && !c.IsHidden)
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync();

        return comments.Select(MapToCommentResponse).ToList();
    }

    private async Task<CommentResponse?> GetCommentByIdAsync(int id)
    {
        var comment = await _context.Comments
            .Include(c => c.User)
            .FirstOrDefaultAsync(c => c.Id == id);

        return comment != null ? MapToCommentResponse(comment) : null;
    }

    private static CommentResponse MapToCommentResponse(Comment comment)
    {
        return new CommentResponse
        {
            Id = comment.Id,
            ArticleId = comment.ArticleId,
            Content = comment.Content,
            ParentId = comment.ParentId,
            IsHidden = comment.IsHidden,
            CreatedAt = comment.CreatedAt,
            User = new CommentUserInfo
            {
                Id = comment.User.Id,
                DisplayName = comment.User.DisplayName ?? comment.User.Email!
            },
            Replies = comment.Replies
                .Where(r => !r.IsHidden)
                .OrderBy(r => r.CreatedAt)
                .Select(MapToCommentResponse)
                .ToList()
        };
    }
}
