using ArticlesApp.API.DTOs;
using ArticlesApp.API.Services.AI;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ArticlesApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[EnableRateLimiting("ai")]
public class ContentModerationController : ControllerBase
{
    private readonly IContentModerationService _moderationService;
    private readonly ILogger<ContentModerationController> _logger;

    public ContentModerationController(
        IContentModerationService moderationService,
        ILogger<ContentModerationController> logger)
    {
        _moderationService = moderationService;
        _logger = logger;
    }

    /// <summary>
    /// مراقبة مقال
    /// </summary>
    [HttpPost("moderate-article")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<ModerationResultDto>> ModerateArticle([FromBody] ContentRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest("İçerik boş");

            var result = await _moderationService.ModerateArticleAsync(request.Content);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في مراقبة المقال");
            return StatusCode(500, "İçerik denetimi sırasında hata oluştu");
        }
    }

    /// <summary>
    /// مراقبة تعليق
    /// </summary>
    [HttpPost("moderate-comment")]
    [Authorize]
    public async Task<ActionResult<ModerationResultDto>> ModerateComment([FromBody] ContentRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest("Yorum boş");

            var result = await _moderationService.ModerateCommentAsync(request.Content);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في مراقبة التعليق");
            return StatusCode(500, "Yorum denetimi sırasında hata oluştu");
        }
    }

    /// <summary>
    /// فحص أمان المحتوى
    /// </summary>
    [HttpPost("check-safety")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<bool>> CheckContentSafety([FromBody] ContentRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest("İçerik boş");

            var isSafe = await _moderationService.IsContentSafeAsync(request.Content);
            return Ok(new { isSafe });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في فحص أمان المحتوى");
            return StatusCode(500, "Kontrol sırasında hata oluştu");
        }
    }

    /// <summary>
    /// تقييم جودة المحتوى
    /// </summary>
    [HttpPost("assess-quality")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<ContentQualityDto>> AssessContentQuality([FromBody] ContentRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest("İçerik boş");

            var quality = await _moderationService.AssessContentQualityAsync(request.Content);
            return Ok(quality);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في تقييم جودة المحتوى");
            return StatusCode(500, "Değerlendirme sırasında hata oluştu");
        }
    }

    /// <summary>
    /// كشف الكلمات المحظورة
    /// </summary>
    [HttpPost("detect-bad-words")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<List<string>>> DetectBadWords([FromBody] ContentRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest("İçerik boş");

            var badWords = await _moderationService.DetectBadWordsAsync(request.Content);
            return Ok(badWords);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في كشف الكلمات المحظورة");
            return StatusCode(500, "Tespit sırasında hata oluştu");
        }
    }
}
