using ArticlesApp.API.DTOs;

namespace ArticlesApp.API.Services;

public interface IVideoThumbnailService
{
    Task<VideoThumbnailDto?> GetVideoThumbnailAsync(string videoUrl);
    string? ExtractYouTubeVideoId(string url);
    string? ExtractVimeoVideoId(string url);
    bool IsYouTubeUrl(string url);
    bool IsVimeoUrl(string url);
}
