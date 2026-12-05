using ArticlesApp.API.DTOs;
using ArticlesApp.API.Services.AI.Abstractions;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// Otomatik özetleme servisi - sağlayıcılar arasında geçiş için Fabrika desenini kullanır
/// </summary>
public class SummarizationService : ISummarizationService
{
    private readonly AIProviderFactory _providerFactory;
    private readonly ILogger<SummarizationService> _logger;

    public SummarizationService(
        AIProviderFactory providerFactory,
        ILogger<SummarizationService> logger)
    {
        _providerFactory = providerFactory;
        _logger = logger;
    }

    public async Task<SummaryDto> GenerateSummaryAsync(string content, int maxSentences = 3, string? providerName = null)
    {
        try
        {
            var provider = _providerFactory.GetSummarizationProvider(providerName);
            return await provider.GenerateSummaryAsync(content, maxSentences);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Özet oluşturulurken hata, yerel sağlayıcı kullanılıyor");
            return await _providerFactory.GetSummarizationProvider("Local").GenerateSummaryAsync(content, maxSentences);
        }
    }

    public async Task<List<string>> ExtractKeyPointsAsync(string content, int maxPoints = 5, string? providerName = null)
    {
        try
        {
            var provider = _providerFactory.GetSummarizationProvider(providerName);
            return await provider.ExtractKeyPointsAsync(content, maxPoints);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ana noktalar çıkarılırken hata, yerel sağlayıcı kullanılıyor");
            return await _providerFactory.GetSummarizationProvider("Local").ExtractKeyPointsAsync(content, maxPoints);
        }
    }

    public async Task<string> GenerateShortSummaryAsync(string content, int maxWords = 50, string? providerName = null)
    {
        try
        {
            var provider = _providerFactory.GetSummarizationProvider(providerName);
            return await provider.GenerateShortSummaryAsync(content, maxWords);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Kısa özet oluşturulurken hata, yerel sağlayıcı kullanılıyor");
            return await _providerFactory.GetSummarizationProvider("Local").GenerateShortSummaryAsync(content, maxWords);
        }
    }
}
