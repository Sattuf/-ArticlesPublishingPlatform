using ArticlesApp.API.Configuration;
using ArticlesApp.API.Services.AI.Abstractions;
using ArticlesApp.API.Services.AI.Providers;
using Microsoft.Extensions.Options;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// مصنع لإنشاء وإدارة مزودي خدمات الذكاء الاصطناعي
/// يطبق Strategy Pattern للتبديل بين المزودين المختلفين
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
    /// الحصول على مزود التلخيص المناسب
    /// </summary>
    public ISummarizationProvider GetSummarizationProvider(string? providerName = null)
    {
        providerName ??= _aiSettings.DefaultProvider;

        try
        {
            var selected = providerName.ToLower() switch
            {
                "openai" => GetOpenAISummarizationProvider(),
                "gemini" => GetGeminiSummarizationProvider(),
                "local" => _serviceProvider.GetRequiredService<LocalSummarizationProvider>(),
                _ => _serviceProvider.GetRequiredService<LocalSummarizationProvider>()
            };
            _logger.LogInformation("تم اختيار مزود التلخيص: Requested={Requested}, Actual={Actual}", providerName, selected.ProviderName);
            return selected;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "فشل في الحصول على مزود {Provider}، استخدام المزود المحلي", providerName);
            return _serviceProvider.GetRequiredService<LocalSummarizationProvider>();
        }
    }

    /// <summary>
    /// الحصول على مزود توليد النصوص المناسب
    /// </summary>
    public ITextGenerationProvider? GetTextGenerationProvider(string? providerName = null)
    {
        providerName ??= _aiSettings.DefaultProvider;

        try
        {
            return providerName.ToLower() switch
            {
                "openai" => GetOpenAITextGenerationProvider(),
                "gemini" => GetGeminiTextGenerationProvider(),
                _ => null
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "فشل في الحصول على مزود توليد النصوص {Provider}", providerName);
            return null;
        }
    }

    // Placeholder methods for future implementations
    private ISummarizationProvider GetOpenAISummarizationProvider()
    {
        // TODO: تطبيق OpenAI Summarization Provider
        _logger.LogWarning("OpenAI Summarization Provider غير متوفر حالياً، استخدام المزود المحلي");
        return _serviceProvider.GetRequiredService<LocalSummarizationProvider>();
    }

    private ISummarizationProvider GetGeminiSummarizationProvider()
    {
        try
        {
            var provider = _serviceProvider.GetRequiredService<GeminiSummarizationProvider>();
            if (!provider.IsAvailable)
            {
                _logger.LogWarning("Gemini API key غير متوفر، سيتم استخدام المزود المحلي");
                return _serviceProvider.GetRequiredService<LocalSummarizationProvider>();
            }
            return provider;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "تعذر تهيئة مزود Gemini، استخدام المزود المحلي");
            return _serviceProvider.GetRequiredService<LocalSummarizationProvider>();
        }
    }

    private ITextGenerationProvider? GetOpenAITextGenerationProvider()
    {
        // TODO: تطبيق OpenAI Text Generation Provider
        _logger.LogWarning("OpenAI Text Generation Provider غير متوفر حالياً");
        return null;
    }

    private ITextGenerationProvider? GetGeminiTextGenerationProvider()
    {
        // TODO: تطبيق Gemini Text Generation Provider
        _logger.LogWarning("Gemini Text Generation Provider غير متوفر حالياً");
        return null;
    }
}
