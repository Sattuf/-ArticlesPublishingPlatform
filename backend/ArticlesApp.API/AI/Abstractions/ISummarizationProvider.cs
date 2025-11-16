using ArticlesApp.API.DTOs;

namespace ArticlesApp.API.Services.AI.Abstractions;

/// <summary>
/// واجهة لمزودي خدمات التلخيص
/// </summary>
public interface ISummarizationProvider : IAIProvider
{
    /// <summary>
    /// توليد ملخص للنص
    /// </summary>
    Task<SummaryDto> GenerateSummaryAsync(string content, int maxSentences = 3, CancellationToken cancellationToken = default);

    /// <summary>
    /// استخراج النقاط الرئيسية
    /// </summary>
    Task<List<string>> ExtractKeyPointsAsync(string content, int maxPoints = 5, CancellationToken cancellationToken = default);

    /// <summary>
    /// توليد ملخص قصير
    /// </summary>
    Task<string> GenerateShortSummaryAsync(string content, int maxWords = 50, CancellationToken cancellationToken = default);
}
