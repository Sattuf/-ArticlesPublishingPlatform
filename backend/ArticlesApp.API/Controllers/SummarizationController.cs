using ArticlesApp.API.DTOs;
using ArticlesApp.API.Services.AI;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ArticlesApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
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
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<SummaryDto>> GenerateSummary(
        [FromBody] ContentRequest request,
        [FromQuery] int maxSentences = 3)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest("المحتوى فارغ");

            var summary = await _summarizationService.GenerateSummaryAsync(request.Content, maxSentences);
            return Ok(summary);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في توليد الملخص");
            return StatusCode(500, "حدث خطأ أثناء توليد الملخص");
        }
    }

    /// <summary>
    /// استخراج النقاط الرئيسية
    /// </summary>
    [HttpPost("key-points")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<List<string>>> ExtractKeyPoints(
        [FromBody] ContentRequest request,
        [FromQuery] int maxPoints = 5)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest("المحتوى فارغ");

            var keyPoints = await _summarizationService.ExtractKeyPointsAsync(request.Content, maxPoints);
            return Ok(keyPoints);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في استخراج النقاط الرئيسية");
            return StatusCode(500, "حدث خطأ أثناء الاستخراج");
        }
    }

    /// <summary>
    /// توليد ملخص قصير
    /// </summary>
    [HttpPost("short-summary")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<string>> GenerateShortSummary(
        [FromBody] ContentRequest request,
        [FromQuery] int maxWords = 50)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest("المحتوى فارغ");

            var summary = await _summarizationService.GenerateShortSummaryAsync(request.Content, maxWords);
            return Ok(new { summary });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في توليد الملخص القصير");
            return StatusCode(500, "حدث خطأ أثناء التوليد");
        }
    }
}
