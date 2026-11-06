using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using ArticlesApp.API.Services.AI;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using System.Security.Claims;

namespace ArticlesApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[EnableRateLimiting("ai")]
public class AIController : ControllerBase
{
    private readonly IAISearchService _searchService;
    private readonly IAIWritingAssistantService _writingAssistant;
    private readonly IRecommendationService _recommendationService;
    private readonly ILogger<AIController> _logger;

    public AIController(
        IAISearchService searchService,
        IAIWritingAssistantService writingAssistant,
        IRecommendationService recommendationService,
        ILogger<AIController> logger)
    {
        _searchService = searchService;
        _writingAssistant = writingAssistant;
        _recommendationService = recommendationService;
        _logger = logger;
    }

    #region Search APIs

    /// <summary>
    /// بحث دلالي ذكي
    /// </summary>
    [HttpGet("search")]
    public async Task<ActionResult<SearchResultsDto>> SemanticSearch(
        [FromQuery] string query,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(query))
                return BadRequest("يجب إدخال نص البحث");

            var results = await _searchService.SemanticSearchAsync(query, page, pageSize);
            return Ok(results);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في البحث الدلالي");
            return StatusCode(500, "حدث خطأ أثناء البحث");
        }
    }

    /// <summary>
    /// اقتراحات بحث ذكية
    /// </summary>
    [HttpGet("search/suggestions")]
    public async Task<ActionResult<List<string>>> GetSearchSuggestions([FromQuery] string query)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(query) || query.Length < 2)
                return Ok(new List<string>());

            var suggestions = await _searchService.GetSmartSuggestionsAsync(query);
            return Ok(suggestions);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على اقتراحات البحث");
            return StatusCode(500, "حدث خطأ أثناء الحصول على الاقتراحات");
        }
    }

    /// <summary>
    /// بحث متقدم مع فلاتر
    /// </summary>
    [HttpPost("search/advanced")]
    public async Task<ActionResult<SearchResultsDto>> AdvancedSearch([FromBody] AdvancedSearchDto searchParams)
    {
        try
        {
            var results = await _searchService.AdvancedSearchAsync(searchParams);
            return Ok(results);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في البحث المتقدم");
            return StatusCode(500, "حدث خطأ أثناء البحث المتقدم");
        }
    }

    /// <summary>
    /// استخراج الكلمات المفتاحية
    /// </summary>
    [HttpPost("extract-keywords")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<List<string>>> ExtractKeywords([FromBody] ContentRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest("المحتوى فارغ");

            var keywords = await _searchService.ExtractKeywordsAsync(request.Content);
            return Ok(keywords);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في استخراج الكلمات المفتاحية");
            return StatusCode(500, "حدث خطأ أثناء استخراج الكلمات المفتاحية");
        }
    }

    #endregion

    #region Writing Assistant APIs

    /// <summary>
    /// تحسين النص
    /// </summary>
    [HttpPost("writing/improve")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<string>> ImproveText([FromBody] ContentRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest("النص فارغ");

            var improved = await _writingAssistant.ImproveTextAsync(request.Content);
            return Ok(new { improvedText = improved });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في تحسين النص");
            return StatusCode(500, "حدث خطأ أثناء تحسين النص");
        }
    }

    /// <summary>
    /// توليد عناوين مقترحة
    /// </summary>
    [HttpPost("writing/generate-titles")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<List<string>>> GenerateTitles(
        [FromBody] ContentRequest request,
        [FromQuery] int count = 5)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest("المحتوى فارغ");

            var titles = await _writingAssistant.GenerateTitlesAsync(request.Content, count);
            return Ok(titles);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في توليد العناوين");
            return StatusCode(500, "حدث خطأ أثناء توليد العناوين");
        }
    }

    /// <summary>
    /// اقتراح tags للمقال
    /// </summary>
    [HttpPost("writing/suggest-tags")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<List<string>>> SuggestTags(
        [FromBody] ContentRequest request,
        [FromQuery] int count = 10)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest("المحتوى فارغ");

            var tags = await _writingAssistant.SuggestTagsAsync(request.Content, count);
            return Ok(tags);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في اقتراح التاجات");
            return StatusCode(500, "حدث خطأ أثناء اقتراح التاجات");
        }
    }

    /// <summary>
    /// تحليل قابلية القراءة
    /// </summary>
    [HttpPost("writing/analyze-readability")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<ReadabilityScoreDto>> AnalyzeReadability([FromBody] ContentRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest("المحتوى فارغ");

            var analysis = await _writingAssistant.AnalyzeReadabilityAsync(request.Content);
            return Ok(analysis);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في تحليل قابلية القراءة");
            return StatusCode(500, "حدث خطأ أثناء التحليل");
        }
    }

    /// <summary>
    /// توليد ملخص للمقال
    /// </summary>
    [HttpPost("writing/generate-summary")]
    [Authorize(Roles = "Reader,Author,Admin")]
    public async Task<ActionResult<string>> GenerateSummary(
        [FromBody] ContentRequest request,
        [FromQuery] int maxLength = 200)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest("المحتوى فارغ");

            var summary = await _writingAssistant.GenerateSummaryAsync(request.Content, maxLength);
            return Ok(new { summary });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في توليد الملخص");
            return StatusCode(500, "حدث خطأ أثناء توليد الملخص");
        }
    }

    /// <summary>
    /// فحص القواعد والإملاء
    /// </summary>
    [HttpPost("writing/check-grammar")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<GrammarCheckDto>> CheckGrammar([FromBody] ContentRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest("النص فارغ");

            var result = await _writingAssistant.CheckGrammarAsync(request.Content);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في فحص القواعد");
            return StatusCode(500, "حدث خطأ أثناء فحص القواعد");
        }
    }

    #endregion

    #region Recommendation APIs

    /// <summary>
    /// توصيات مخصصة للمستخدم
    /// </summary>
    [HttpGet("recommendations/personalized")]
    [Authorize]
    public async Task<ActionResult<List<ArticleDto>>> GetPersonalizedRecommendations([FromQuery] int count = 10)
    {
        try
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userId))
                return Unauthorized();

            var recommendations = await _recommendationService.GetPersonalizedRecommendationsAsync(userId, count);
            return Ok(recommendations);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على التوصيات المخصصة");
            return StatusCode(500, "حدث خطأ أثناء الحصول على التوصيات");
        }
    }

    /// <summary>
    /// مقالات مشابهة
    /// </summary>
    [HttpGet("recommendations/similar/{articleId}")]
    public async Task<ActionResult<List<ArticleDto>>> GetSimilarArticles(int articleId, [FromQuery] int count = 5)
    {
        try
        {
            var similar = await _recommendationService.GetSimilarArticlesAsync(articleId, count);
            return Ok(similar);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على المقالات المشابهة");
            return StatusCode(500, "حدث خطأ أثناء الحصول على المقالات المشابهة");
        }
    }

    /// <summary>
    /// المقالات الرائجة
    /// </summary>
    [HttpGet("recommendations/trending")]
    public async Task<ActionResult<List<ArticleDto>>> GetTrendingArticles([FromQuery] int count = 10)
    {
        try
        {
            var trending = await _recommendationService.GetTrendingArticlesAsync(count);
            return Ok(trending);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على المقالات الرائجة");
            return StatusCode(500, "حدث خطأ أثناء الحصول على المقالات الرائجة");
        }
    }

    /// <summary>
    /// تحديث تفضيلات المستخدم
    /// </summary>
    [HttpPost("recommendations/update-preferences")]
    [Authorize]
    public async Task<ActionResult> UpdateUserPreferences([FromBody] UserPreferenceRequest request)
    {
        try
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userId))
                return Unauthorized();

            await _recommendationService.UpdateUserPreferencesAsync(userId, request.ArticleId, request.Action);
            return Ok(new { message = "تم تحديث التفضيلات بنجاح" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في تحديث التفضيلات");
            return StatusCode(500, "حدث خطأ أثناء تحديث التفضيلات");
        }
    }

    #endregion
}

// Request DTOs
public class ContentRequest
{
    public string Content { get; set; } = string.Empty;
}

public class UserPreferenceRequest
{
    public int ArticleId { get; set; }
    public UserAction Action { get; set; }
}
