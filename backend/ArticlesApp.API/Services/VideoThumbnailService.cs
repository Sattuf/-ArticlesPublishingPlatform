using ArticlesApp.API.DTOs;
using System.Text.RegularExpressions;
using System.Text.Json;

namespace ArticlesApp.API.Services;

public class VideoThumbnailService : IVideoThumbnailService
{
    private readonly ILogger<VideoThumbnailService> _logger;
    private readonly HttpClient _httpClient;

    public VideoThumbnailService(
        ILogger<VideoThumbnailService> logger,
        IHttpClientFactory httpClientFactory)
    {
        _logger = logger;
        _httpClient = httpClientFactory.CreateClient();
    }

    public async Task<VideoThumbnailDto?> GetVideoThumbnailAsync(string videoUrl)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(videoUrl))
                return null;

            // YouTube
            if (IsYouTubeUrl(videoUrl))
            {
                return await GetYouTubeThumbnailAsync(videoUrl);
            }

            // Vimeo
            if (IsVimeoUrl(videoUrl))
            {
                return await GetVimeoThumbnailAsync(videoUrl);
            }

            return null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على صورة الفيديو المصغرة");
            return null;
        }
    }

    public bool IsYouTubeUrl(string url)
    {
        if (string.IsNullOrWhiteSpace(url))
            return false;

        return url.Contains("youtube.com", StringComparison.OrdinalIgnoreCase) ||
               url.Contains("youtu.be", StringComparison.OrdinalIgnoreCase);
    }

    public bool IsVimeoUrl(string url)
    {
        if (string.IsNullOrWhiteSpace(url))
            return false;

        return url.Contains("vimeo.com", StringComparison.OrdinalIgnoreCase);
    }

    public string? ExtractYouTubeVideoId(string url)
    {
        try
        {
            // Pattern 1: https://www.youtube.com/watch?v=VIDEO_ID
            var match = Regex.Match(url, @"(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})");
            if (match.Success)
                return match.Groups[1].Value;

            // Pattern 2: https://www.youtube.com/embed/VIDEO_ID
            match = Regex.Match(url, @"youtube\.com\/embed\/([a-zA-Z0-9_-]{11})");
            if (match.Success)
                return match.Groups[1].Value;

            // Pattern 3: https://www.youtube.com/v/VIDEO_ID
            match = Regex.Match(url, @"youtube\.com\/v\/([a-zA-Z0-9_-]{11})");
            if (match.Success)
                return match.Groups[1].Value;

            return null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في استخراج معرف فيديو YouTube");
            return null;
        }
    }

    public string? ExtractVimeoVideoId(string url)
    {
        try
        {
            // Pattern: https://vimeo.com/VIDEO_ID
            var match = Regex.Match(url, @"vimeo\.com\/(\d+)");
            if (match.Success)
                return match.Groups[1].Value;

            return null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في استخراج معرف فيديو Vimeo");
            return null;
        }
    }

    private async Task<VideoThumbnailDto?> GetYouTubeThumbnailAsync(string videoUrl)
    {
        try
        {
            var videoId = ExtractYouTubeVideoId(videoUrl);
            if (string.IsNullOrEmpty(videoId))
                return null;

            // YouTube thumbnail URLs
            // maxresdefault: 1280x720 (best quality, but not always available)
            // sddefault: 640x480
            // hqdefault: 480x360
            // mqdefault: 320x180
            // default: 120x90

            var thumbnailUrl = $"https://img.youtube.com/vi/{videoId}/maxresdefault.jpg";
            
            // تحقق من وجود الصورة عالية الجودة
            var response = await _httpClient.GetAsync(thumbnailUrl);
            if (!response.IsSuccessStatusCode)
            {
                // استخدم الجودة المتوسطة
                thumbnailUrl = $"https://img.youtube.com/vi/{videoId}/hqdefault.jpg";
            }

            return new VideoThumbnailDto
            {
                VideoUrl = videoUrl,
                ThumbnailUrl = thumbnailUrl,
                Provider = "YouTube",
                VideoId = videoId,
                EmbedUrl = $"https://www.youtube.com/embed/{videoId}",
                Title = $"YouTube Video - {videoId}"
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على صورة YouTube المصغرة");
            return null;
        }
    }

    private async Task<VideoThumbnailDto?> GetVimeoThumbnailAsync(string videoUrl)
    {
        try
        {
            var videoId = ExtractVimeoVideoId(videoUrl);
            if (string.IsNullOrEmpty(videoId))
                return null;

            // استخدام Vimeo oEmbed API
            var apiUrl = $"https://vimeo.com/api/oembed.json?url=https://vimeo.com/{videoId}";
            
            var response = await _httpClient.GetAsync(apiUrl);
            if (!response.IsSuccessStatusCode)
                return null;

            var json = await response.Content.ReadAsStringAsync();
            var data = JsonSerializer.Deserialize<VimeoOEmbedResponse>(json);

            if (data == null)
                return null;

            return new VideoThumbnailDto
            {
                VideoUrl = videoUrl,
                ThumbnailUrl = data.ThumbnailUrl ?? "",
                Provider = "Vimeo",
                VideoId = videoId,
                EmbedUrl = $"https://player.vimeo.com/video/{videoId}",
                Title = data.Title ?? $"Vimeo Video - {videoId}",
                Duration = data.Duration,
                Description = data.Description ?? ""
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على صورة Vimeo المصغرة");
            return null;
        }
    }

    // Helper class for Vimeo API response
    private class VimeoOEmbedResponse
    {
        public string? Title { get; set; }
        public string? Description { get; set; }
        public string? ThumbnailUrl { get; set; }
        public int? Duration { get; set; }
    }
}
