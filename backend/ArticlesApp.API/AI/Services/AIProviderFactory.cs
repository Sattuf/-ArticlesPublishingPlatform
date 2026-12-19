using ArticlesApp.API.Configuration;
using ArticlesApp.API.Services.AI.Abstractions;
using ArticlesApp.API.Services.AI.Providers;
using Microsoft.Extensions.Options;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// Yapay zekâ sağlayıcılarını oluşturan ve yöneten fabrika
/// Sağlayıcılar arasında geçiş için Strateji desenini uygular
/// </summary>
public class AIProviderFactory
{
    private readonly IServiceProvider _serviceProvider;
    private readonly AISettings _aiSettings;
    private readonly ILogger<AIProviderFactory> _logger;

    public AIProviderFactory(
        IServiceProvider serviceProvider,
        IOptions<AISettings> aiSettings,
        ILogger<AIProviderFactory> logger)
    {
        _serviceProvider = serviceProvider;
        _aiSettings = aiSettings.Value;
        _logger = logger;
    }

    /// <summary>
    /// Uygun özetleme sağlayıcısını getirir
    /// </summary>
    public ISummarizationProvider GetSummarizationProvider(string? providerName = null)
    {
        if (string.IsNullOrWhiteSpace(providerName))
        {
            providerName = !string.IsNullOrWhiteSpace(_aiSettings.DefaultProvider)
                ? _aiSettings.DefaultProvider
                : (!string.IsNullOrWhiteSpace(_aiSettings.GeminiApiKey) ? "Gemini" : "Local");
        }

        try
        {
            var selected = providerName.ToLower() switch
            {
                "gemini" => GetGeminiSummarizationProvider(),
                "local" => _serviceProvider.GetRequiredService<LocalSummarizationProvider>(),
                _ => _serviceProvider.GetRequiredService<LocalSummarizationProvider>()
            };
            _logger.LogInformation("Özetleme sağlayıcısı seçildi: İstenen={Requested}, Kullanılan={Actual}", providerName, selected.ProviderName);
            return selected;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "{Provider} sağlayıcısı alınamadı, yerel sağlayıcı kullanılıyor", providerName);
            return _serviceProvider.GetRequiredService<LocalSummarizationProvider>();
        }
    }

    private ISummarizationProvider GetGeminiSummarizationProvider()
    {
        try
        {
            var provider = _serviceProvider.GetRequiredService<GeminiSummarizationProvider>();
            if (!provider.IsAvailable)
            {
                _logger.LogWarning("Gemini API anahtarı yok, yerel sağlayıcı kullanılacak");
                return _serviceProvider.GetRequiredService<LocalSummarizationProvider>();
            }
            return provider;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Gemini sağlayıcısı başlatılamadı, yerel sağlayıcı kullanılıyor");
            return _serviceProvider.GetRequiredService<LocalSummarizationProvider>();
        }
    }
}
