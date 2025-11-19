using ArticlesApp.API.DTOs;
using ArticlesApp.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ArticlesApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class VideoController : ControllerBase
{
    private readonly IVideoThumbnailService _videoService;
    private readonly ILogger<VideoController> _logger;

    public VideoController(
        IVideoThumbnailService videoService,
        ILogger<VideoController> logger)
    {
        _videoService = videoService;
        _logger = logger;
    }

    /// <summary>
    /// الحصول على صورة مصغرة للفيديو من رابط خارجي
    /// </summary>
    [HttpPost("thumbnail")]
    [Authorize(Roles = "Author,Admin")]
    public async Task<ActionResult<VideoThumbnailDto>> GetVideoThumbnail([FromBody] VideoThumbnailRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.VideoUrl))
                return BadRequest("رابط الفيديو مطلوب");

            var thumbnail = await _videoService.GetVideoThumbnailAsync(request.VideoUrl);
            
            if (thumbnail == null)
                return BadRequest("لم يتم التعرف على رابط الفيديو. يدعم النظام YouTube و Vimeo فقط.");

            return Ok(thumbnail);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على صورة الفيديو المصغرة");
            return StatusCode(500, "حدث خطأ أثناء معالجة الطلب");
        }
    }

    /// <summary>
    /// التحقق من نوع رابط الفيديو
    /// </summary>
    [HttpGet("validate")]
    public ActionResult<object> ValidateVideoUrl([FromQuery] string url)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(url))
                return BadRequest("رابط الفيديو مطلوب");

            var isYouTube = _videoService.IsYouTubeUrl(url);
            var isVimeo = _videoService.IsVimeoUrl(url);

            if (!isYouTube && !isVimeo)
                return Ok(new { isValid = false, message = "رابط غير مدعوم" });

            string? videoId = null;
            string? provider = null;

            if (isYouTube)
            {
                videoId = _videoService.ExtractYouTubeVideoId(url);
                provider = "YouTube";
            }
            else if (isVimeo)
            {
                videoId = _videoService.ExtractVimeoVideoId(url);
                provider = "Vimeo";
            }

            return Ok(new 
            { 
                isValid = !string.IsNullOrEmpty(videoId),
                provider,
                videoId
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في التحقق من رابط الفيديو");
            return StatusCode(500, "حدث خطأ أثناء التحقق");
        }
    }
}
