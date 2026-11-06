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
    /// توليد ملخص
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
                return BadRequest("İçerik boş");

            var summary = await _summarizationService.GenerateSummaryAsync(request.Content, maxSentences, provider);
            return Ok(summary);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في توليد الملخص");
            return StatusCode(500, "Özet oluşturulurken hata oluştu");
        }
    }

    /// <summary>
    /// استخراج النقاط الرئيسية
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
                return BadRequest("İçerik boş");

            var keyPoints = await _summarizationService.ExtractKeyPointsAsync(request.Content, maxPoints, provider);
            return Ok(keyPoints);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في استخراج النقاط الرئيسية");
            return StatusCode(500, "Çıkarım sırasında hata oluştu");
        }
    }

    /// <summary>
    /// توليد ملخص قصير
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
                return BadRequest("İçerik boş");

            var summary = await _summarizationService.GenerateShortSummaryAsync(request.Content, maxWords, provider);
            return Ok(new { summary });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في توليد الملخص القصير");
            return StatusCode(500, "Oluşturma sırasında hata oluştu");
        }
    }
}
