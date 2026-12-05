using ArticlesApp.API.Localization;
using ArticlesApp.API.Data;
using ArticlesApp.API.Models;
using ArticlesApp.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace ArticlesApp.API.Controllers;

[ApiController]
[Route("api/articles/{articleId}/[controller]")]
[Authorize]
public class ReactionsController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IArticleService _articleService;

    public ReactionsController(ApplicationDbContext context, IArticleService articleService)
    {
        _context = context;
        _articleService = articleService;
    }

    [HttpPost]
    public async Task<IActionResult> ToggleReaction(int articleId)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;

        if (!await _articleService.CanViewArticleAsync(articleId, userId, User.IsInRole("Admin")))
        {
            return NotFound(new { message = L.T("Makale bulunamadı", "المقال غير موجود") });
        }

        var existingReaction = await _context.Reactions
            .FirstOrDefaultAsync(r => r.ArticleId == articleId && r.UserId == userId);

        if (existingReaction != null)
        {
            _context.Reactions.Remove(existingReaction);
            await _context.SaveChangesAsync();
            return Ok(new { message = "Reaction removed", liked = false });
        }

        var reaction = new Reaction
        {
            ArticleId = articleId,
            UserId = userId,
            Type = ReactionType.Like
        };

        _context.Reactions.Add(reaction);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Reaction added", liked = true });
    }

    [HttpGet]
    public async Task<IActionResult> GetReactionStatus(int articleId)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;

        if (!await _articleService.CanViewArticleAsync(articleId, userId, User.IsInRole("Admin")))
        {
            return NotFound(new { message = L.T("Makale bulunamadı", "المقال غير موجود") });
        }

        var hasReacted = await _context.Reactions
            .AnyAsync(r => r.ArticleId == articleId && r.UserId == userId);

        var totalReactions = await _context.Reactions
            .CountAsync(r => r.ArticleId == articleId);

        return Ok(new { liked = hasReacted, totalLikes = totalReactions });
    }
}
