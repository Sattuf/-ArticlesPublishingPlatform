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
    /// تحليل سلوك المستخدم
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
            _logger.LogError(ex, "خطأ في تحليل سلوك المستخدم");
            return StatusCode(500, "Analiz sırasında hata oluştu");
        }
    }

    /// <summary>
    /// التنبؤ بالاتجاهات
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
            _logger.LogError(ex, "خطأ في التنبؤ بالاتجاهات");
            return StatusCode(500, "Tahmin sırasında hata oluştu");
        }
    }

    /// <summary>
    /// التنبؤ بأداء مقال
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
                return NotFound("Article not found");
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
            _logger.LogError(ex, "خطأ في التنبؤ بأداء المقال");
            return StatusCode(500, "Tahmin sırasında hata oluştu");
        }
    }

    /// <summary>
    /// الحصول على رؤى المحتوى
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
            _logger.LogError(ex, "خطأ في الحصول على الرؤى");
            return StatusCode(500, "Öngörüler alınırken hata oluştu");
        }
    }

    /// <summary>
    /// أهم الكلمات المفتاحية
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
            _logger.LogError(ex, "خطأ في الحصول على الكلمات المفتاحية");
            return StatusCode(500, "Kelimeler alınırken hata oluştu");
        }
    }
}
