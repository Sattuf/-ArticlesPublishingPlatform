using ArticlesApp.API.DTOs;

namespace ArticlesApp.API.Services.AI;

public interface IContentModerationService
{
    Task<ModerationResultDto> ModerateArticleAsync(string content);
    Task<ModerationResultDto> ModerateCommentAsync(string comment);
    Task<bool> IsContentSafeAsync(string content);
    Task<ContentQualityDto> AssessContentQualityAsync(string content);
    Task<List<string>> DetectBadWordsAsync(string content);
}
