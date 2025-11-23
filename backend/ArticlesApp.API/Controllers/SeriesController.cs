using ArticlesApp.API.Data;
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
    private readonly ApplicationDbContext _context;
    private readonly ILogger<SeriesController> _logger;

    public SeriesController(ApplicationDbContext context, ILogger<SeriesController> logger)
    {
        _context = context;
        _logger = logger;
    }

    /// <summary>
    /// الحصول على جميع السلاسل
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ArticleSeries>>> GetAllSeries()
    {
        try
        {
            var series = await _context.ArticleSeries
                .Include(s => s.Items).ThenInclude(i => i.Article)
                .OrderByDescending(s => s.CreatedAt)
                .ToListAsync();

            return Ok(series);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على السلاسل");
            return StatusCode(500, "حدث خطأ أثناء الحصول على السلاسل");
        }
    }

    /// <summary>
    /// الحصول على سلسلة محددة
    /// </summary>
    [HttpGet("{id}")]
    public async Task<ActionResult<ArticleSeries>> GetSeries(int id)
    {
        try
        {
            var series = await _context.ArticleSeries
                .Include(s => s.Items).ThenInclude(i => i.Article)
                .FirstOrDefaultAsync(s => s.Id == id);

            if (series == null)
                return NotFound("السلسلة غير موجودة");

            return Ok(series);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على السلسلة {SeriesId}", id);
            return StatusCode(500, "حدث خطأ أثناء الحصول على السلسلة");
        }
    }

    /// <summary>
    /// إنشاء سلسلة جديدة
    /// </summary>
    [HttpPost]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<ArticleSeries>> CreateSeries([FromBody] ArticleSeries series)
    {
        try
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userId))
                return Unauthorized();

            series.AuthorId = userId;
            series.CreatedAt = DateTime.UtcNow;

            _context.ArticleSeries.Add(series);
            await _context.SaveChangesAsync();

            return CreatedAtAction(nameof(GetSeries), new { id = series.Id }, series);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في إنشاء السلسلة");
            return StatusCode(500, "حدث خطأ أثناء إنشاء السلسلة");
        }
    }

    /// <summary>
    /// تحديث سلسلة
    /// </summary>
    [HttpPut("{id}")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<IActionResult> UpdateSeries(int id, [FromBody] ArticleSeries updatedSeries)
    {
        try
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var isAdmin = User.IsInRole("Admin");

            var series = await _context.ArticleSeries.FindAsync(id);
            if (series == null)
                return NotFound("السلسلة غير موجودة");

            // التحقق من الصلاحيات
            if (series.AuthorId != userId && !isAdmin)
                return Forbid();

            series.Title = updatedSeries.Title;
            series.Description = updatedSeries.Description;

            await _context.SaveChangesAsync();

            return NoContent();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في تحديث السلسلة {SeriesId}", id);
            return StatusCode(500, "حدث خطأ أثناء تحديث السلسلة");
        }
    }

    /// <summary>
    /// حذف سلسلة
    /// </summary>
    [HttpDelete("{id}")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<IActionResult> DeleteSeries(int id)
    {
        try
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var isAdmin = User.IsInRole("Admin");

            var series = await _context.ArticleSeries.FindAsync(id);
            if (series == null)
                return NotFound("السلسلة غير موجودة");

            // التحقق من الصلاحيات
            if (series.AuthorId != userId && !isAdmin)
                return Forbid();

            _context.ArticleSeries.Remove(series);
            await _context.SaveChangesAsync();

            return NoContent();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في حذف السلسلة {SeriesId}", id);
            return StatusCode(500, "حدث خطأ أثناء حذف السلسلة");
        }
    }

    /// <summary>
    /// الحصول على سلاسل مؤلف محدد
    /// </summary>
    [HttpGet("author/{authorId}")]
    public async Task<ActionResult<IEnumerable<ArticleSeries>>> GetSeriesByAuthor(string authorId)
    {
        try
        {
            var series = await _context.ArticleSeries
                .Include(s => s.Items).ThenInclude(i => i.Article)
                .Where(s => s.AuthorId == authorId)
                .OrderByDescending(s => s.CreatedAt)
                .ToListAsync();

            return Ok(series);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على سلاسل المؤلف {AuthorId}", authorId);
            return StatusCode(500, "حدث خطأ أثناء الحصول على السلاسل");
        }
    }
}
