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
        // NOTE: OpenAI Summarization Provider is not implemented yet
        // To implement this feature:
        // 1. Install OpenAI NuGet package: Install-Package OpenAI
        // 2. Create OpenAISummarizationProvider class implementing ISummarizationProvider
        // 3. Use OpenAI API with the API key from _aiSettings.OpenAIApiKey
        // 4. Implement text summarization using GPT models (e.g., gpt-3.5-turbo or gpt-4)
        // 5. Return the new provider instance here
        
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
        // NOTE: OpenAI Text Generation Provider is not implemented yet
        // To implement this feature:
        // 1. Install OpenAI NuGet package: Install-Package OpenAI
        // 2. Create OpenAITextGenerationProvider class implementing ITextGenerationProvider
        // 3. Use OpenAI API with the API key from _aiSettings.OpenAIApiKey
        // 4. Implement text generation using GPT models for writing assistance
        // 5. Return the new provider instance here
        
        _logger.LogWarning("OpenAI Text Generation Provider غير متوفر حالياً");
        return null;
    }

    private ITextGenerationProvider? GetGeminiTextGenerationProvider()
    {
        // NOTE: Gemini Text Generation Provider is not implemented yet
        // To implement this feature:
        // 1. Install Google.Cloud.AIPlatform.V1 NuGet package
        // 2. Create GeminiTextGenerationProvider class implementing ITextGenerationProvider
        // 3. Use Gemini API with the API key from _aiSettings.GeminiApiKey
        // 4. Implement text generation using Gemini models for writing assistance
        // 5. Return the new provider instance here
        
        _logger.LogWarning("Gemini Text Generation Provider غير متوفر حالياً");
        return null;
    }
}
