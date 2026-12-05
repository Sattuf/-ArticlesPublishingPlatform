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
    /// Makaleyi denetler
    /// </summary>
    [HttpPost("moderate-article")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<ModerationResultDto>> ModerateArticle([FromBody] ContentRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest(L.T("İçerik boş", "المحتوى فارغ"));

            var result = await _moderationService.ModerateArticleAsync(request.Content);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Makale denetlenirken hata");
            return StatusCode(500, L.T("İçerik denetlenirken bir hata oluştu", "حدث خطأ أثناء مراقبة المحتوى"));
        }
    }

    /// <summary>
    /// Yorumu denetler
    /// </summary>
    [HttpPost("moderate-comment")]
    [Authorize]
    public async Task<ActionResult<ModerationResultDto>> ModerateComment([FromBody] ContentRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest(L.T("Yorum boş olamaz", "التعليق فارغ"));

            var result = await _moderationService.ModerateCommentAsync(request.Content);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Yorum denetlenirken hata");
            return StatusCode(500, L.T("Yorum denetlenirken bir hata oluştu", "حدث خطأ أثناء مراقبة التعليق"));
        }
    }

    /// <summary>
    /// İçerik güvenliğini denetler
    /// </summary>
    [HttpPost("check-safety")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<bool>> CheckContentSafety([FromBody] ContentRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest(L.T("İçerik boş", "المحتوى فارغ"));

            var isSafe = await _moderationService.IsContentSafeAsync(request.Content);
            return Ok(new { isSafe });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "İçerik güvenliği denetlenirken hata");
            return StatusCode(500, L.T("Denetim sırasında bir hata oluştu", "حدث خطأ أثناء الفحص"));
        }
    }

    /// <summary>
    /// İçerik kalitesini değerlendirir
    /// </summary>
    [HttpPost("assess-quality")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<ContentQualityDto>> AssessContentQuality([FromBody] ContentRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest(L.T("İçerik boş", "المحتوى فارغ"));

            var quality = await _moderationService.AssessContentQualityAsync(request.Content);
            return Ok(quality);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "İçerik kalitesi değerlendirilirken hata");
            return StatusCode(500, L.T("Değerlendirme sırasında bir hata oluştu", "حدث خطأ أثناء التقييم"));
        }
    }

    /// <summary>
    /// Yasaklı kelimeleri tespit eder
    /// </summary>
    [HttpPost("detect-bad-words")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<List<string>>> DetectBadWords([FromBody] ContentRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Content))
                return BadRequest(L.T("İçerik boş", "المحتوى فارغ"));

            var badWords = await _moderationService.DetectBadWordsAsync(request.Content);
            return Ok(badWords);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Yasaklı kelimeler tespit edilirken hata");
            return StatusCode(500, L.T("Tespit sırasında bir hata oluştu", "حدث خطأ أثناء الكشف"));
        }
    }
}
