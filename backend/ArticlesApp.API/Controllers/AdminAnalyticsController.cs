using ArticlesApp.API.Localization;
using ArticlesApp.API.DTOs.Analytics;
using ArticlesApp.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ArticlesApp.API.Controllers;

[ApiController]
[Route("api/admin/[controller]")]
[Authorize(Roles = "Admin")] // Yalnızca yönetici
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
    /// Panelin tüm istatistiklerini getirir - yalnızca yönetici
    /// </summary>
    [HttpGet("dashboard")]
    public async Task<ActionResult<DashboardStatsDto>> GetDashboard([FromQuery] int days = 30)
    {
        try
        {
            if (days < 1 || days > 365)
                return BadRequest(L.T("Zaman aralığı 1 ile 365 gün arasında olmalıdır", "يجب أن يكون النطاق الزمني بين 1 و 365 يوم"));

            var stats = await _analyticsService.GetDashboardStatsAsync(days);
            return Ok(stats);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Panel istatistikleri alınırken hata");
            return StatusCode(500, L.T("İstatistikler alınırken bir hata oluştu", "حدث خطأ أثناء الحصول على الإحصائيات"));
        }
    }

    /// <summary>
    /// Kullanıcı artış grafiğini getirir - yalnızca yönetici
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
            _logger.LogError(ex, "Kullanıcı artış grafiği alınırken hata");
            return StatusCode(500, L.T("Grafik alınırken bir hata oluştu", "حدث خطأ أثناء الحصول على المخطط"));
        }
    }

    /// <summary>
    /// Makale artış grafiğini getirir - yalnızca yönetici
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
            _logger.LogError(ex, "Makale artış grafiği alınırken hata");
            return StatusCode(500, L.T("Grafik alınırken bir hata oluştu", "حدث خطأ أثناء الحصول على المخطط"));
        }
    }

    /// <summary>
    /// Etkileşim grafiğini getirir - yalnızca yönetici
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
            _logger.LogError(ex, "Etkileşim grafiği alınırken hata");
            return StatusCode(500, L.T("Grafik alınırken bir hata oluştu", "حدث خطأ أثناء الحصول على المخطط"));
        }
    }

    /// <summary>
    /// En iyi yazarları getirir - yalnızca yönetici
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
            _logger.LogError(ex, "En iyi yazarlar alınırken hata");
            return StatusCode(500, L.T("Yazarlar alınırken bir hata oluştu", "حدث خطأ أثناء الحصول على الكتّاب"));
        }
    }

    /// <summary>
    /// En iyi makaleleri getirir - yalnızca yönetici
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
            _logger.LogError(ex, "En iyi makaleler alınırken hata");
            return StatusCode(500, L.T("Makaleler alınırken bir hata oluştu", "حدث خطأ أثناء الحصول على المقالات"));
        }
    }

    /// <summary>
    /// Akıllı önerileri getirir - yalnızca yönetici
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
            _logger.LogError(ex, "Öneriler alınırken hata");
            return StatusCode(500, L.T("Öneriler alınırken bir hata oluştu", "حدث خطأ أثناء الحصول على الرؤى"));
        }
    }
}
