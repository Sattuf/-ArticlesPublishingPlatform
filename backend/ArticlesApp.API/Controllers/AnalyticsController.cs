using ArticlesApp.API.Localization;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Services;
using ArticlesApp.API.Services.AI;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace ArticlesApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AnalyticsController : ControllerBase
{
    private readonly IAnalyticsService _analyticsService;
    private readonly IArticleService _articleService;
    private readonly ILogger<AnalyticsController> _logger;

    public AnalyticsController(
        IAnalyticsService analyticsService,
        IArticleService articleService,
        ILogger<AnalyticsController> logger)
    {
        _analyticsService = analyticsService;
        _articleService = articleService;
        _logger = logger;
    }

    /// <summary>
    /// Kullanıcı davranışını analiz eder
    /// </summary>
    [HttpGet("user-behavior")]
    [Authorize]
    public async Task<ActionResult<UserBehaviorDto>> GetUserBehavior()
    {
        try
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userId))
                return Unauthorized();

            var behavior = await _analyticsService.AnalyzeUserBehaviorAsync(userId);
            return Ok(behavior);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Kullanıcı davranışı analiz edilirken hata");
            return StatusCode(500, L.T("Analiz sırasında bir hata oluştu", "حدث خطأ أثناء التحليل"));
        }
    }

    /// <summary>
    /// Eğilimleri tahmin eder
    /// </summary>
    [HttpGet("trends")]
    public async Task<ActionResult<List<TrendDto>>> GetTrends([FromQuery] int days = 7)
    {
        try
        {
            var trends = await _analyticsService.PredictTrendsAsync(days);
            return Ok(trends);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Eğilimler tahmin edilirken hata");
            return StatusCode(500, L.T("Tahmin sırasında bir hata oluştu", "حدث خطأ أثناء التنبؤ"));
        }
    }

    /// <summary>
    /// Bir makalenin performansını tahmin eder
    /// </summary>
    [HttpGet("article-performance/{articleId}")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<ArticlePerformanceDto>> PredictArticlePerformance(int articleId)
    {
        try
        {
            var viewerId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!await _articleService.CanViewArticleAsync(articleId, viewerId, User.IsInRole("Admin")))
            {
                return NotFound(L.T("Makale bulunamadı", "المقال غير موجود"));
            }

            var performance = await _analyticsService.PredictArticlePerformanceAsync(articleId);
            return Ok(performance);
        }
        catch (ArgumentException ex)
        {
            return NotFound(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Makale performansı tahmin edilirken hata");
            return StatusCode(500, L.T("Tahmin sırasında bir hata oluştu", "حدث خطأ أثناء التنبؤ"));
        }
    }

    /// <summary>
    /// İçerik önerilerini getirir
    /// </summary>
    [HttpGet("insights")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<List<ContentInsightDto>>> GetContentInsights()
    {
        try
        {
            var insights = await _analyticsService.GetContentInsightsAsync();
            return Ok(insights);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Öneriler alınırken hata");
            return StatusCode(500, L.T("Öneriler alınırken bir hata oluştu", "حدث خطأ أثناء الحصول على الرؤى"));
        }
    }

    /// <summary>
    /// En önemli anahtar kelimeler
    /// </summary>
    [HttpGet("top-keywords")]
    public async Task<ActionResult<Dictionary<string, int>>> GetTopKeywords([FromQuery] int days = 30)
    {
        try
        {
            var keywords = await _analyticsService.GetTopKeywordsAsync(days);
            return Ok(keywords);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Anahtar kelimeler alınırken hata");
            return StatusCode(500, L.T("Kelimeler alınırken bir hata oluştu", "حدث خطأ أثناء الحصول على الكلمات"));
        }
    }
}
