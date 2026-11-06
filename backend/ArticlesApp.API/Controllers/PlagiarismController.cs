using ArticlesApp.API.DTOs;
using ArticlesApp.API.Services.AI;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ArticlesApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[EnableRateLimiting("ai")]
public class PlagiarismController : ControllerBase
{
    private readonly IPlagiarismService _plagiarismService;
    private readonly ILogger<PlagiarismController> _logger;

    public PlagiarismController(
        IPlagiarismService plagiarismService,
        ILogger<PlagiarismController> logger)
    {
        _plagiarismService = plagiarismService;
        _logger = logger;
    }

    /// <summary>
    /// فحص الانتحال
    /// </summary>
    [HttpPost("check")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<PlagiarismReportDto>> CheckPlagiarism([FromBody] ContentRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest("İçerik boş");

            var report = await _plagiarismService.CheckPlagiarismAsync(request.Content);
            return Ok(report);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في فحص الانتحال");
            return StatusCode(500, "Kontrol sırasında hata oluştu");
        }
    }

    /// <summary>
    /// حساب التشابه بين نصين
    /// </summary>
    [HttpPost("similarity")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<double>> CalculateSimilarity([FromBody] SimilarityRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content1) || string.IsNullOrWhiteSpace(request.Content2))
                return BadRequest("İçerik boş");

            var similarity = await _plagiarismService.GetSimilarityScoreAsync(request.Content1, request.Content2);
            return Ok(new { similarity = similarity * 100 });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في حساب التشابه");
            return StatusCode(500, "Hesaplama sırasında hata oluştu");
        }
    }

    /// <summary>
    /// البحث عن مقالات مشابهة
    /// </summary>
    [HttpPost("find-similar")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<List<SimilarArticleDto>>> FindSimilarArticles(
        [FromBody] ContentRequest request,
        [FromQuery] int maxResults = 5)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest("İçerik boş");

            var similar = await _plagiarismService.FindSimilarArticlesAsync(request.Content, maxResults);
            return Ok(similar);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في البحث عن مقالات مشابهة");
            return StatusCode(500, "Arama sırasında hata oluştu");
        }
    }

    /// <summary>
    /// التحقق من أصالة المحتوى
    /// </summary>
    [HttpPost("is-original")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<bool>> IsOriginalContent(
        [FromBody] ContentRequest request,
        [FromQuery] double threshold = 0.85)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest("İçerik boş");

            var isOriginal = await _plagiarismService.IsOriginalContentAsync(request.Content, threshold);
            return Ok(new { isOriginal });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في التحقق من الأصالة");
            return StatusCode(500, "Doğrulama sırasında hata oluştu");
        }
    }
}

public class SimilarityRequest
{
    public string Content1 { get; set; } = string.Empty;
    public string Content2 { get; set; } = string.Empty;
}
