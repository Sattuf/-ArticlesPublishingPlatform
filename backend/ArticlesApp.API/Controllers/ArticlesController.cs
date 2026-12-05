using ArticlesApp.API.Localization;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using ArticlesApp.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace ArticlesApp.API.Controllers;

/// <summary>
/// Makaleleri yöneten denetleyici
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
    /// Belirli bir yazarın makalelerini getirir
    /// </summary>
    /// <param name="authorId">Yazar kimliği</param>
    /// <param name="page">Sayfa numarası</param>
    /// <param name="pageSize">Sayfa başına öğe sayısı</param>
    /// <returns>Sayfalama bilgisiyle makale listesi</returns>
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
    /// Makale listesini filtreleme seçenekleriyle getirir
    /// </summary>
    /// <param name="page">Sayfa numarası</param>
    /// <param name="pageSize">Sayfa başına öğe sayısı</param>
    /// <param name="status">Makale durumu (isteğe bağlı)</param>
    /// <param name="authorId">Yazar kimliği (isteğe bağlı)</param>
    /// <param name="categoryId">Kategori kimliği (isteğe bağlı)</param>
    /// <param name="search">Arama metni (isteğe bağlı)</param>
    /// <returns>Filtrelenmiş makale listesi</returns>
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
    /// Kimliğe göre tek bir makaleyi getirir
    /// </summary>
    /// <param name="id">Makale kimliği</param>
    /// <returns>Makale verileri</returns>
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetArticleById(int id)
    {
        var article = await _articleService.GetVisibleArticleByIdAsync(id, ViewerId, IsAdmin);

        if (article == null)
        {
            return NotFound(new { message = L.T("Makale bulunamadı", "المقال غير موجود") });
        }

        return Ok(article);
    }

    /// <summary>
    /// Slug değerine göre tek bir makaleyi getirir
    /// </summary>
    /// <param name="slug">Makalenin metin kimliği (slug)</param>
    /// <returns>Makale verileri</returns>
    [HttpGet("slug/{slug}")]
    public async Task<IActionResult> GetArticleBySlug(string slug)
    {
        var article = await _articleService.GetVisibleArticleBySlugAsync(slug, ViewerId, IsAdmin);

        if (article == null)
        {
            return NotFound(new { message = L.T("Makale bulunamadı", "المقال غير موجود") });
        }

        return Ok(article);
    }

    /// <summary>
    /// Yeni makale oluşturur
    /// </summary>
    /// <param name="request">Yeni makale verileri</param>
    /// <returns>Oluşturulan makale</returns>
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
    /// Mevcut bir makaleyi günceller
    /// </summary>
    /// <param name="id">Makale kimliği</param>
    /// <param name="request">Güncellenmiş veriler</param>
    /// <returns>Güncellenmiş makale</returns>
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
    /// Makale durumunu günceller (yayın, taslak vb.)
    /// </summary>
    /// <param name="id">Makale kimliği</param>
    /// <param name="request">Yeni durum</param>
    /// <returns>Başarı mesajı</returns>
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

        return Ok(new { message = L.T("Makale durumu güncellendi", "تم تحديث حالة المقال بنجاح") });
    }

    /// <summary>
    /// Makaleyi siler
    /// </summary>
    /// <param name="id">Makale kimliği</param>
    /// <returns>Başarı mesajı</returns>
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

        return Ok(new { message = L.T("Makale silindi", "تم حذف المقال بنجاح") });
    }
}
