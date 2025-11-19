using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using ArticlesApp.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace ArticlesApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ArticlesController : ControllerBase
{
    private readonly IArticleService _articleService;
    private readonly IAuditLogService _auditLogService;

    public ArticlesController(IArticleService articleService, IAuditLogService auditLogService)
    {
        _articleService = articleService;
        _auditLogService = auditLogService;
    }

    [HttpGet("author/{authorId}")]
    public async Task<IActionResult> GetArticlesByAuthor(
        string authorId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        var (articles, totalCount) = await _articleService.GetArticlesByAuthorIdAsync(
            authorId, page, pageSize);

        return Ok(new
        {
            articles,
            totalCount,
            page,
            pageSize,
            totalPages = (int)Math.Ceiling(totalCount / (double)pageSize)
        });
    }

    [HttpGet]
    public async Task<IActionResult> GetArticles(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] ArticleStatus? status = null,
        [FromQuery] string? authorId = null,
        [FromQuery] int? categoryId = null,
        [FromQuery] string? search = null)
    {
        var (articles, totalCount) = await _articleService.GetArticlesAsync(
            page, pageSize, status, authorId, categoryId, search);

        return Ok(new
        {
            articles,
            totalCount,
            page,
            pageSize,
            totalPages = (int)Math.Ceiling(totalCount / (double)pageSize)
        });
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetArticleById(int id)
    {
        var article = await _articleService.GetArticleByIdAsync(id, incrementView: true);

        if (article == null)
        {
            return NotFound(new { message = "Article not found" });
        }

        return Ok(article);
    }

    [HttpGet("slug/{slug}")]
    public async Task<IActionResult> GetArticleBySlug(string slug)
    {
        var article = await _articleService.GetArticleBySlugAsync(slug, incrementView: true);

        if (article == null)
        {
            return NotFound(new { message = "Article not found" });
        }

        return Ok(article);
    }

    [Authorize(Policy = "AuthorOrAdmin")]
    [HttpPost]
    public async Task<IActionResult> CreateArticle([FromBody] CreateArticleRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var (success, error, article) = await _articleService.CreateArticleAsync(request, userId);

        if (!success)
        {
            return BadRequest(new { message = error });
        }

        await _auditLogService.LogAsync(userId, "Create", "Article", article!.Id.ToString());

        return CreatedAtAction(nameof(GetArticleById), new { id = article.Id }, article);
    }

    [Authorize(Policy = "AuthorOrAdmin")]
    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateArticle(int id, [FromBody] UpdateArticleRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var isAdmin = User.IsInRole("Admin");

        var (success, error, article) = await _articleService.UpdateArticleAsync(id, request, userId, isAdmin);

        if (!success)
        {
            return BadRequest(new { message = error });
        }

        await _auditLogService.LogAsync(userId, "Update", "Article", id.ToString());

        return Ok(article);
    }

    [Authorize(Policy = "AuthorOrAdmin")]
    [HttpPut("{id}/status")]
    public async Task<IActionResult> UpdateArticleStatus(int id, [FromBody] UpdateArticleStatusRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var isAdmin = User.IsInRole("Admin");

        var (success, error) = await _articleService.UpdateArticleStatusAsync(id, request.Status, userId, isAdmin);

        if (!success)
        {
            return BadRequest(new { message = error });
        }

        await _auditLogService.LogAsync(userId, "UpdateStatus", "Article", id.ToString(), request.Status.ToString());

        return Ok(new { message = "Article status updated successfully" });
    }

    [Authorize(Policy = "AuthorOrAdmin")]
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteArticle(int id)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var isAdmin = User.IsInRole("Admin");

        var (success, error) = await _articleService.DeleteArticleAsync(id, userId, isAdmin);

        if (!success)
        {
            return BadRequest(new { message = error });
        }

        await _auditLogService.LogAsync(userId, "Delete", "Article", id.ToString());

        return Ok(new { message = "Article deleted successfully" });
    }
}
