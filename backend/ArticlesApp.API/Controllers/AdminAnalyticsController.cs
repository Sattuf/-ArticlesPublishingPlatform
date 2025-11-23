using ArticlesApp.API.DTOs.Analytics;
using ArticlesApp.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ArticlesApp.API.Controllers;

[ApiController]
[Route("api/admin/[controller]")]
[Authorize(Roles = "Admin")] // ✅ المدير فقط
public class AdminAnalyticsController : ControllerBase
{
    private readonly IAdminAnalyticsService _analyticsService;
    private readonly ILogger<AdminAnalyticsController> _logger;

    public AdminAnalyticsController(
        IAdminAnalyticsService analyticsService,
        ILogger<AdminAnalyticsController> logger)
    {
        _analyticsService = analyticsService;
        _logger = logger;
    }

    /// <summary>
    /// الحصول على إحصائيات Dashboard الكاملة - للمدير فقط
    /// </summary>
    [HttpGet("dashboard")]
    public async Task<ActionResult<DashboardStatsDto>> GetDashboard([FromQuery] int days = 30)
    {
        try
        {
            if (days < 1 || days > 365)
                return BadRequest("يجب أن يكون النطاق الزمني بين 1 و 365 يوم");

            var stats = await _analyticsService.GetDashboardStatsAsync(days);
            return Ok(stats);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على إحصائيات Dashboard");
            return StatusCode(500, "حدث خطأ أثناء الحصول على الإحصائيات");
        }
    }

    /// <summary>
    /// الحصول على مخطط نمو المستخدمين - للمدير فقط
    /// </summary>
    [HttpGet("user-growth")]
    public async Task<ActionResult<List<TrendChartDto>>> GetUserGrowth([FromQuery] int days = 30)
    {
        try
        {
            var chart = await _analyticsService.GetUserGrowthChartAsync(days);
            return Ok(chart);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على مخطط نمو المستخدمين");
            return StatusCode(500, "حدث خطأ أثناء الحصول على المخطط");
        }
    }

    /// <summary>
    /// الحصول على مخطط نمو المقالات - للمدير فقط
    /// </summary>
    [HttpGet("article-growth")]
    public async Task<ActionResult<List<TrendChartDto>>> GetArticleGrowth([FromQuery] int days = 30)
    {
        try
        {
            var chart = await _analyticsService.GetArticleGrowthChartAsync(days);
            return Ok(chart);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على مخطط نمو المقالات");
            return StatusCode(500, "حدث خطأ أثناء الحصول على المخطط");
        }
    }

    /// <summary>
    /// الحصول على مخطط التفاعل - للمدير فقط
    /// </summary>
    [HttpGet("engagement")]
    public async Task<ActionResult<List<TrendChartDto>>> GetEngagement([FromQuery] int days = 30)
    {
        try
        {
            var chart = await _analyticsService.GetEngagementChartAsync(days);
            return Ok(chart);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على مخطط التفاعل");
            return StatusCode(500, "حدث خطأ أثناء الحصول على المخطط");
        }
    }

    /// <summary>
    /// الحصول على أفضل الكتّاب - للمدير فقط
    /// </summary>
    [HttpGet("top-authors")]
    public async Task<ActionResult<List<TopAuthorDto>>> GetTopAuthors(
        [FromQuery] int count = 10,
        [FromQuery] int days = 30)
    {
        try
        {
            var authors = await _analyticsService.GetTopAuthorsAsync(count, days);
            return Ok(authors);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على أفضل الكتّاب");
            return StatusCode(500, "حدث خطأ أثناء الحصول على الكتّاب");
        }
    }

    /// <summary>
    /// الحصول على أفضل المقالات - للمدير فقط
    /// </summary>
    [HttpGet("top-articles")]
    public async Task<ActionResult<List<TopArticleDto>>> GetTopArticles(
        [FromQuery] int count = 10,
        [FromQuery] int days = 30)
    {
        try
        {
            var articles = await _analyticsService.GetTopArticlesAsync(count, days);
            return Ok(articles);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على أفضل المقالات");
            return StatusCode(500, "حدث خطأ أثناء الحصول على المقالات");
        }
    }

    /// <summary>
    /// الحصول على الرؤى الذكية - للمدير فقط
    /// </summary>
    [HttpGet("insights")]
    public async Task<ActionResult<List<InsightDto>>> GetInsights()
    {
        try
        {
            var insights = await _analyticsService.GetAdminInsightsAsync();
            return Ok(insights);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على الرؤى");
            return StatusCode(500, "حدث خطأ أثناء الحصول على الرؤى");
        }
    }
}
