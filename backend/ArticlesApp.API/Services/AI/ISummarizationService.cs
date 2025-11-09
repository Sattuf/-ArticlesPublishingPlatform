using ArticlesApp.API.DTOs;

namespace ArticlesApp.API.Services.AI;

public interface ISummarizationService
{
    Task<SummaryDto> GenerateSummaryAsync(string content, int maxSentences = 3);
    Task<List<string>> ExtractKeyPointsAsync(string content, int maxPoints = 5);
    Task<string> GenerateShortSummaryAsync(string content, int maxWords = 50);
}
