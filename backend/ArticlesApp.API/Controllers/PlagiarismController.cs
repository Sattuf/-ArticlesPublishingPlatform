using ArticlesApp.API.Localization;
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
    /// İntihal denetimi yapar
    /// </summary>
    [HttpPost("check")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<PlagiarismReportDto>> CheckPlagiarism([FromBody] ContentRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest(L.T("İçerik boş", "المحتوى فارغ"));

            var report = await _plagiarismService.CheckPlagiarismAsync(request.Content);
            return Ok(report);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "İntihal denetiminde hata");
            return StatusCode(500, L.T("Denetim sırasında bir hata oluştu", "حدث خطأ أثناء الفحص"));
        }
    }

    /// <summary>
    /// İki metin arasındaki benzerliği hesaplar
    /// </summary>
    [HttpPost("similarity")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<double>> CalculateSimilarity([FromBody] SimilarityRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content1) || string.IsNullOrWhiteSpace(request.Content2))
                return BadRequest(L.T("İçerik boş", "المحتوى فارغ"));

            var similarity = await _plagiarismService.GetSimilarityScoreAsync(request.Content1, request.Content2);
            return Ok(new { similarity = similarity * 100 });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Benzerlik hesaplanırken hata");
            return StatusCode(500, L.T("Hesaplama sırasında bir hata oluştu", "حدث خطأ أثناء الحساب"));
        }
    }

    /// <summary>
    /// Benzer makaleleri arar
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
                return BadRequest(L.T("İçerik boş", "المحتوى فارغ"));

            var similar = await _plagiarismService.FindSimilarArticlesAsync(request.Content, maxResults);
            return Ok(similar);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Benzer makaleler aranırken hata");
            return StatusCode(500, L.T("Arama sırasında bir hata oluştu", "حدث خطأ أثناء البحث"));
        }
    }

    /// <summary>
    /// İçeriğin özgünlüğünü doğrular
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
                return BadRequest(L.T("İçerik boş", "المحتوى فارغ"));

            var isOriginal = await _plagiarismService.IsOriginalContentAsync(request.Content, threshold);
            return Ok(new { isOriginal });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Özgünlük doğrulanırken hata");
            return StatusCode(500, L.T("Doğrulama sırasında bir hata oluştu", "حدث خطأ أثناء التحقق"));
        }
    }
}

public class SimilarityRequest
{
    public string Content1 { get; set; } = string.Empty;
    public string Content2 { get; set; } = string.Empty;
}
