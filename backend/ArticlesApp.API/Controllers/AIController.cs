using ArticlesApp.API.Localization;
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
    /// Akıllı anlamsal arama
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
                return BadRequest(L.T("Arama metni girilmelidir", "يجب إدخال نص البحث"));

            var results = await _searchService.SemanticSearchAsync(query, page, pageSize);
            return Ok(results);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Anlamsal aramada hata");
            return StatusCode(500, L.T("Arama sırasında bir hata oluştu", "حدث خطأ أثناء البحث"));
        }
    }

    /// <summary>
    /// Akıllı arama önerileri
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
            _logger.LogError(ex, "Arama önerileri alınırken hata");
            return StatusCode(500, L.T("Öneriler alınırken bir hata oluştu", "حدث خطأ أثناء الحصول على الاقتراحات"));
        }
    }

    /// <summary>
    /// Filtreli gelişmiş arama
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
            _logger.LogError(ex, "Gelişmiş aramada hata");
            return StatusCode(500, L.T("Gelişmiş arama sırasında bir hata oluştu", "حدث خطأ أثناء البحث المتقدم"));
        }
    }

    /// <summary>
    /// Anahtar kelimeleri çıkarır
    /// </summary>
    [HttpPost("extract-keywords")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<List<string>>> ExtractKeywords([FromBody] ContentRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest(L.T("İçerik boş", "المحتوى فارغ"));

            var keywords = await _searchService.ExtractKeywordsAsync(request.Content);
            return Ok(keywords);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Anahtar kelimeler çıkarılırken hata");
            return StatusCode(500, L.T("Anahtar kelimeler çıkarılırken bir hata oluştu", "حدث خطأ أثناء استخراج الكلمات المفتاحية"));
        }
    }

    #endregion

    #region Writing Assistant APIs

    /// <summary>
    /// Metni iyileştirir
    /// </summary>
    [HttpPost("writing/improve")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<string>> ImproveText([FromBody] ContentRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest(L.T("Metin boş", "النص فارغ"));

            var improved = await _writingAssistant.ImproveTextAsync(request.Content);
            return Ok(new { improvedText = improved });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Metin iyileştirilirken hata");
            return StatusCode(500, L.T("Metin iyileştirilirken bir hata oluştu", "حدث خطأ أثناء تحسين النص"));
        }
    }

    /// <summary>
    /// Önerilen başlıklar üretir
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
                return BadRequest(L.T("İçerik boş", "المحتوى فارغ"));

            var titles = await _writingAssistant.GenerateTitlesAsync(request.Content, count);
            return Ok(titles);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Başlıklar üretilirken hata");
            return StatusCode(500, L.T("Başlıklar üretilirken bir hata oluştu", "حدث خطأ أثناء توليد العناوين"));
        }
    }

    /// <summary>
    /// Makale için etiket önerir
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
                return BadRequest(L.T("İçerik boş", "المحتوى فارغ"));

            var tags = await _writingAssistant.SuggestTagsAsync(request.Content, count);
            return Ok(tags);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Etiket önerilirken hata");
            return StatusCode(500, L.T("Etiketler önerilirken bir hata oluştu", "حدث خطأ أثناء اقتراح التاجات"));
        }
    }

    /// <summary>
    /// Okunabilirliği analiz eder
    /// </summary>
    [HttpPost("writing/analyze-readability")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<ReadabilityScoreDto>> AnalyzeReadability([FromBody] ContentRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest(L.T("İçerik boş", "المحتوى فارغ"));

            var analysis = await _writingAssistant.AnalyzeReadabilityAsync(request.Content);
            return Ok(analysis);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Okunabilirlik analizinde hata");
            return StatusCode(500, L.T("Analiz sırasında bir hata oluştu", "حدث خطأ أثناء التحليل"));
        }
    }

    /// <summary>
    /// Makale için özet oluşturur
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
                return BadRequest(L.T("İçerik boş", "المحتوى فارغ"));

            var summary = await _writingAssistant.GenerateSummaryAsync(request.Content, maxLength);
            return Ok(new { summary });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Özet oluşturulurken hata");
            return StatusCode(500, L.T("Özet oluşturulurken bir hata oluştu", "حدث خطأ أثناء توليد الملخص"));
        }
    }

    /// <summary>
    /// Dil bilgisi ve yazım denetimi yapar
    /// </summary>
    [HttpPost("writing/check-grammar")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<GrammarCheckDto>> CheckGrammar([FromBody] ContentRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest(L.T("Metin boş", "النص فارغ"));

            var result = await _writingAssistant.CheckGrammarAsync(request.Content);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Dil bilgisi denetiminde hata");
            return StatusCode(500, L.T("Dil bilgisi denetimi sırasında bir hata oluştu", "حدث خطأ أثناء فحص القواعد"));
        }
    }

    #endregion

    #region Recommendation APIs

    /// <summary>
    /// Kullanıcıya özel öneriler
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
            _logger.LogError(ex, "Kişisel öneriler alınırken hata");
            return StatusCode(500, L.T("Öneriler alınırken bir hata oluştu", "حدث خطأ أثناء الحصول على التوصيات"));
        }
    }

    /// <summary>
    /// Benzer makaleler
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
            _logger.LogError(ex, "Benzer makaleler alınırken hata");
            return StatusCode(500, L.T("Benzer makaleler alınırken bir hata oluştu", "حدث خطأ أثناء الحصول على المقالات المشابهة"));
        }
    }

    /// <summary>
    /// Popüler makaleler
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
            _logger.LogError(ex, "Popüler makaleler alınırken hata");
            return StatusCode(500, L.T("Popüler makaleler alınırken bir hata oluştu", "حدث خطأ أثناء الحصول على المقالات الرائجة"));
        }
    }


    #endregion
}

// İstek DTO'ları
public class ContentRequest
{
    public string Content { get; set; } = string.Empty;
}
