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
public class SummarizationController : ControllerBase
{
    private readonly ISummarizationService _summarizationService;
    private readonly ILogger<SummarizationController> _logger;

    public SummarizationController(
        ISummarizationService summarizationService,
        ILogger<SummarizationController> logger)
    {
        _summarizationService = summarizationService;
        _logger = logger;
    }

    /// <summary>
    /// Özet oluşturur
    /// </summary>
    [HttpPost("generate")]
    [Authorize(Roles = "Reader,Author,Admin")]
    public async Task<ActionResult<SummaryDto>> GenerateSummary(
        [FromBody] ContentRequest request,
        [FromQuery] int maxSentences = 3,
        [FromQuery] string? provider = null)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest(L.T("İçerik boş", "المحتوى فارغ"));

            var summary = await _summarizationService.GenerateSummaryAsync(request.Content, maxSentences, provider);
            return Ok(summary);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Özet oluşturulurken hata");
            return StatusCode(500, L.T("Özet oluşturulurken bir hata oluştu", "حدث خطأ أثناء توليد الملخص"));
        }
    }

    /// <summary>
    /// Ana noktaları çıkarır
    /// </summary>
    [HttpPost("key-points")]
    [Authorize(Roles = "Reader,Author,Admin")]
    public async Task<ActionResult<List<string>>> ExtractKeyPoints(
        [FromBody] ContentRequest request,
        [FromQuery] int maxPoints = 5,
        [FromQuery] string? provider = null)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest(L.T("İçerik boş", "المحتوى فارغ"));

            var keyPoints = await _summarizationService.ExtractKeyPointsAsync(request.Content, maxPoints, provider);
            return Ok(keyPoints);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ana noktalar çıkarılırken hata");
            return StatusCode(500, L.T("Çıkarma sırasında bir hata oluştu", "حدث خطأ أثناء الاستخراج"));
        }
    }

    /// <summary>
    /// Kısa özet oluşturur
    /// </summary>
    [HttpPost("short-summary")]
    [Authorize(Roles = "Reader,Author,Admin")]
    public async Task<ActionResult<string>> GenerateShortSummary(
        [FromBody] ContentRequest request,
        [FromQuery] int maxWords = 50,
        [FromQuery] string? provider = null)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest(L.T("İçerik boş", "المحتوى فارغ"));

            var summary = await _summarizationService.GenerateShortSummaryAsync(request.Content, maxWords, provider);
            return Ok(new { summary });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Kısa özet oluşturulurken hata");
            return StatusCode(500, L.T("Oluşturma sırasında bir hata oluştu", "حدث خطأ أثناء التوليد"));
        }
    }
}
