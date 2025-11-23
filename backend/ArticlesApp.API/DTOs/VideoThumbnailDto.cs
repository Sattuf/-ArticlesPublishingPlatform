namespace ArticlesApp.API.DTOs;

public class VideoThumbnailDto
{
    public string VideoUrl { get; set; } = string.Empty;
    public string ThumbnailUrl { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Provider { get; set; } = string.Empty; // YouTube, Vimeo, etc.
    public string VideoId { get; set; } = string.Empty;
    public string EmbedUrl { get; set; } = string.Empty;
    public int? Duration { get; set; }
    public string Description { get; set; } = string.Empty;
}

public class VideoThumbnailRequest
{
    public string VideoUrl { get; set; } = string.Empty;
}
