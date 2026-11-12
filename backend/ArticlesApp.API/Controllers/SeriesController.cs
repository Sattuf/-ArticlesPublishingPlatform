using ArticlesApp.API.Data;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace ArticlesApp.API.Controllers;

/// <summary>
/// Controller لإدارة سلاسل المقالات
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class SeriesController : ControllerBase
{
    private const int MaxListedSeries = 100;

    private readonly ApplicationDbContext _context;

    public SeriesController(ApplicationDbContext context)
    {
        _context = context;
    }

    private string? ViewerId => User.FindFirstValue(ClaimTypes.NameIdentifier);
    private bool IsAdmin => User.IsInRole("Admin");

    /// <summary>
    /// الحصول على جميع السلاسل
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<List<SeriesResponse>>> GetAllSeries()
    {
        var series = await SeriesWithItems()
            .OrderByDescending(s => s.CreatedAt)
            .Take(MaxListedSeries)
            .ToListAsync();

        return series.Select(ToResponse).ToList();
    }

    /// <summary>
    /// الحصول على سلسلة محددة
    /// </summary>
    [HttpGet("{id}")]
    public async Task<ActionResult<SeriesResponse>> GetSeries(int id)
    {
        var series = await SeriesWithItems().FirstOrDefaultAsync(s => s.Id == id);

        if (series == null)
            return NotFound(new { message = "السلسلة غير موجودة" });

        return ToResponse(series);
    }

    /// <summary>
    /// الحصول على سلاسل مؤلف محدد
    /// </summary>
    [HttpGet("author/{authorId}")]
    public async Task<ActionResult<List<SeriesResponse>>> GetSeriesByAuthor(string authorId)
    {
        var series = await SeriesWithItems()
            .Where(s => s.AuthorId == authorId)
            .OrderByDescending(s => s.CreatedAt)
            .Take(MaxListedSeries)
            .ToListAsync();

        return series.Select(ToResponse).ToList();
    }

    /// <summary>
    /// إنشاء سلسلة جديدة
    /// </summary>
    [HttpPost]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<SeriesResponse>> CreateSeries([FromBody] SeriesRequest request)
    {
        var series = new ArticleSeries
        {
            Title = request.Title,
            Description = request.Description,
            AuthorId = ViewerId!
        };

        _context.ArticleSeries.Add(series);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetSeries), new { id = series.Id }, ToResponse(series));
    }

    /// <summary>
    /// تحديث سلسلة
    /// </summary>
    [HttpPut("{id}")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<IActionResult> UpdateSeries(int id, [FromBody] SeriesRequest request)
    {
        var series = await _context.ArticleSeries.FindAsync(id);
        if (series == null)
            return NotFound(new { message = "السلسلة غير موجودة" });

        if (series.AuthorId != ViewerId && !IsAdmin)
            return Forbid();

        series.Title = request.Title;
        series.Description = request.Description;
        await _context.SaveChangesAsync();

        return NoContent();
    }

    /// <summary>
    /// حذف سلسلة
    /// </summary>
    [HttpDelete("{id}")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<IActionResult> DeleteSeries(int id)
    {
        var series = await _context.ArticleSeries.FindAsync(id);
        if (series == null)
            return NotFound(new { message = "السلسلة غير موجودة" });

        if (series.AuthorId != ViewerId && !IsAdmin)
            return Forbid();

        _context.ArticleSeries.Remove(series);
        await _context.SaveChangesAsync();

        return NoContent();
    }

    private IQueryable<ArticleSeries> SeriesWithItems()
    {
        return _context.ArticleSeries
            .AsNoTracking()
            .Include(s => s.Items).ThenInclude(i => i.Article);
    }

    private SeriesResponse ToResponse(ArticleSeries series)
    {
        return new SeriesResponse
        {
            Id = series.Id,
            Title = series.Title,
            Description = series.Description,
            CreatedAt = series.CreatedAt,
            AuthorId = series.AuthorId,
            Items = series.Items
                .Where(i => CanView(i.Article))
                .OrderBy(i => i.Order)
                .Select(i => new SeriesItemResponse
                {
                    ArticleId = i.ArticleId,
                    Title = i.Article.Title,
                    Slug = i.Article.Slug,
                    Order = i.Order,
                    Status = i.Article.Status
                })
                .ToList()
        };
    }

    private bool CanView(Article article)
    {
        return IsAdmin
            || article.AuthorId == ViewerId
            || (article.Status == ArticleStatus.Published && article.Visibility == ArticleVisibility.Public);
    }
}
