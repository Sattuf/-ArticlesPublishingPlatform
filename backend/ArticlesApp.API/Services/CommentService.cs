using ArticlesApp.API.Data;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Middleware;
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
        int articleId, CreateCommentRequest request, string userId)
    {
        var content = request.Content.Trim();
        if (content.Length == 0)
        {
            return (false, "التعليق فارغ", null);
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
            Content = content,
            ParentId = request.ParentId
        };

        _context.Comments.Add(comment);
        await _context.SaveChangesAsync();

        var response = await GetCommentByIdAsync(comment.Id);
        return (true, null, response);
    }

    public async Task<(bool Success, string? Error)> DeleteCommentAsync(int commentId, string userId, bool isAdmin)
    {
        var comment = await _context.Comments
            .Include(c => c.Article)
            .FirstOrDefaultAsync(c => c.Id == commentId)
            ?? throw new KeyNotFoundException("Comment not found");

        if (comment.UserId != userId && comment.Article.AuthorId != userId && !isAdmin)
        {
            throw new ForbiddenException("You don't have permission to delete this comment");
        }

        // Replies are restricted by a foreign key, so the whole thread is removed together.
        var threads = await _context.Comments
            .Where(c => c.ArticleId == comment.ArticleId)
            .Select(c => new { c.Id, c.ParentId })
            .ToListAsync();

        var idsToDelete = new HashSet<int> { commentId };
        var pending = new Queue<int>(idsToDelete);
        while (pending.TryDequeue(out var parentId))
        {
            foreach (var reply in threads.Where(c => c.ParentId == parentId && idsToDelete.Add(c.Id)))
            {
                pending.Enqueue(reply.Id);
            }
        }

        _context.Comments.RemoveRange(await _context.Comments.Where(c => idsToDelete.Contains(c.Id)).ToListAsync());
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
                DisplayName = comment.User.DisplayName ?? "مستخدم"
            },
            Replies = comment.Replies
                .Where(r => !r.IsHidden)
                .OrderBy(r => r.CreatedAt)
                .Select(MapToCommentResponse)
                .ToList()
        };
    }
}
