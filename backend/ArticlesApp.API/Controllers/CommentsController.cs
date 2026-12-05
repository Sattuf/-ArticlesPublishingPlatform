using ArticlesApp.API.Localization;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace ArticlesApp.API.Controllers;

[ApiController]
[Route("api/articles/{articleId}/[controller]")]
public class CommentsController : ControllerBase
{
    private readonly ICommentService _commentService;
    private readonly IArticleService _articleService;

    public CommentsController(ICommentService commentService, IArticleService articleService)
    {
        _commentService = commentService;
        _articleService = articleService;
    }

    [HttpGet]
    public async Task<IActionResult> GetComments(int articleId)
    {
        var viewerId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!await _articleService.CanViewArticleAsync(articleId, viewerId, User.IsInRole("Admin")))
        {
            return NotFound(new { message = L.T("Makale bulunamadı", "المقال غير موجود") });
        }

        var comments = await _commentService.GetArticleCommentsAsync(articleId);
        return Ok(comments);
    }

    [Authorize]
    [HttpPost]
    public async Task<IActionResult> CreateComment(int articleId, [FromBody] CreateCommentRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        if (!await _articleService.CanViewArticleAsync(articleId, userId, User.IsInRole("Admin")))
        {
            return NotFound(new { message = L.T("Makale bulunamadı", "المقال غير موجود") });
        }

        var (success, error, comment) = await _commentService.CreateCommentAsync(articleId, request, userId);

        if (!success)
        {
            return BadRequest(new { message = error });
        }

        return CreatedAtAction(nameof(GetComments), new { articleId }, comment);
    }
}

[ApiController]
[Route("api/[controller]")]
public class CommentsManagementController : ControllerBase
{
    private readonly ICommentService _commentService;
    private readonly IArticleService _articleService;

    public CommentsManagementController(ICommentService commentService, IArticleService articleService)
    {
        _commentService = commentService;
        _articleService = articleService;
    }

    [Authorize]
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteComment(int id)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var isAdmin = User.IsInRole("Admin");

        var (success, error) = await _commentService.DeleteCommentAsync(id, userId, isAdmin);

        if (!success)
        {
            return BadRequest(new { message = error });
        }

        return Ok(new { message = L.T("Yorum silindi", "تم حذف التعليق بنجاح") });
    }
}
