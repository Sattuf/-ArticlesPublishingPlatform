using ArticlesApp.API.DTOs;

namespace ArticlesApp.API.Services.AI;

public interface ISummarizationService
{
    Task<SummaryDto> GenerateSummaryAsync(string content, int maxSentences = 3, string? providerName = null);
    Task<List<string>> ExtractKeyPointsAsync(string content, int maxPoints = 5, string? providerName = null);
    Task<string> GenerateShortSummaryAsync(string content, int maxWords = 50, string? providerName = null);
}
