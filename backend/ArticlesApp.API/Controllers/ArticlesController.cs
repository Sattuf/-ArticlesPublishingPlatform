using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using ArticlesApp.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace ArticlesApp.API.Controllers;

/// <summary>
/// Controller لإدارة المقالات
/// </summary>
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

    private string? ViewerId => User.FindFirstValue(ClaimTypes.NameIdentifier);
    private bool IsAdmin => User.IsInRole("Admin");

    /// <summary>
    /// الحصول على مقالات مؤلف محدد
    /// </summary>
    /// <param name="authorId">معرف المؤلف</param>
    /// <param name="page">رقم الصفحة</param>
    /// <param name="pageSize">عدد العناصر في الصفحة</param>
    /// <returns>قائمة المقالات مع معلومات الترقيم</returns>
    [HttpGet("author/{authorId}")]
    public async Task<IActionResult> GetArticlesByAuthor(
        string authorId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        (page, pageSize) = PaginationLimits.Normalize(page, pageSize);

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

    /// <summary>
    /// الحصول على قائمة المقالات مع إمكانية التصفية
    /// </summary>
    /// <param name="page">رقم الصفحة</param>
    /// <param name="pageSize">عدد العناصر في الصفحة</param>
    /// <param name="status">حالة المقال (اختياري)</param>
    /// <param name="authorId">معرف المؤلف (اختياري)</param>
    /// <param name="categoryId">معرف الفئة (اختياري)</param>
    /// <param name="search">نص البحث (اختياري)</param>
    /// <returns>قائمة المقالات المصفاة</returns>
    [HttpGet]
    public async Task<IActionResult> GetArticles(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        [FromQuery] ArticleStatus? status = null,
        [FromQuery] string? authorId = null,
        [FromQuery] int? categoryId = null,
        [FromQuery] string? search = null)
    {
        (page, pageSize) = PaginationLimits.Normalize(page, pageSize);

        var (articles, totalCount) = await _articleService.GetArticlesAsync(
            page, pageSize, status, authorId, categoryId, search, ViewerId, IsAdmin);

        return Ok(new
        {
            articles,
            totalCount,
            page,
            pageSize,
            totalPages = (int)Math.Ceiling(totalCount / (double)pageSize)
        });
    }

    /// <summary>
    /// الحصول على مقال محدد بواسطة المعرف
    /// </summary>
    /// <param name="id">معرف المقال</param>
    /// <returns>بيانات المقال</returns>
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetArticleById(int id)
    {
        var article = await _articleService.GetVisibleArticleByIdAsync(id, ViewerId, IsAdmin);

        if (article == null)
        {
            return NotFound(new { message = "Article not found" });
        }

        return Ok(article);
    }

    /// <summary>
    /// الحصول على مقال محدد بواسطة الـ slug
    /// </summary>
    /// <param name="slug">معرف المقال النصي</param>
    /// <returns>بيانات المقال</returns>
    [HttpGet("slug/{slug}")]
    public async Task<IActionResult> GetArticleBySlug(string slug)
    {
        var article = await _articleService.GetVisibleArticleBySlugAsync(slug, ViewerId, IsAdmin);

        if (article == null)
        {
            return NotFound(new { message = "Article not found" });
        }

        return Ok(article);
    }

    /// <summary>
    /// إنشاء مقال جديد
    /// </summary>
    /// <param name="request">بيانات المقال الجديد</param>
    /// <returns>المقال المُنشأ</returns>
    [Authorize(Policy = "AuthorOrAdmin")]
    [HttpPost]
    public async Task<IActionResult> CreateArticle([FromBody] CreateArticleRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var (success, error, article) = await _articleService.CreateArticleAsync(request, userId, IsAdmin);

        if (!success)
        {
            return BadRequest(new { message = error });
        }

        await _auditLogService.LogAsync(userId, "Create", "Article", article!.Id.ToString());

        return CreatedAtAction(nameof(GetArticleById), new { id = article.Id }, article);
    }

    /// <summary>
    /// تحديث مقال موجود
    /// </summary>
    /// <param name="id">معرف المقال</param>
    /// <param name="request">البيانات المحدثة</param>
    /// <returns>المقال المحدث</returns>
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

    /// <summary>
    /// تحديث حالة المقال (نشر، مسودة، إلخ)
    /// </summary>
    /// <param name="id">معرف المقال</param>
    /// <param name="request">الحالة الجديدة</param>
    /// <returns>رسالة نجاح</returns>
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

    /// <summary>
    /// حذف مقال
    /// </summary>
    /// <param name="id">معرف المقال</param>
    /// <returns>رسالة نجاح</returns>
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
