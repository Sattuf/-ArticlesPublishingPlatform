using ArticlesApp.API.DTOs;

namespace ArticlesApp.API.Services.AI.Abstractions;

/// <summary>
/// Özetleme servis sağlayıcıları için arayüz
/// </summary>
public interface ISummarizationProvider : IAIProvider
{
    /// <summary>
    /// Metin için özet oluşturur
    /// </summary>
    Task<SummaryDto> GenerateSummaryAsync(string content, int maxSentences = 3, CancellationToken cancellationToken = default);

    /// <summary>
    /// Ana noktaları çıkarır
    /// </summary>
    Task<List<string>> ExtractKeyPointsAsync(string content, int maxPoints = 5, CancellationToken cancellationToken = default);

    /// <summary>
    /// Kısa özet oluşturur
    /// </summary>
    Task<string> GenerateShortSummaryAsync(string content, int maxWords = 50, CancellationToken cancellationToken = default);
}
