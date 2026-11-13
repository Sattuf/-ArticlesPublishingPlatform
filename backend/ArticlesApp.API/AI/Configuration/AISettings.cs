namespace ArticlesApp.API.Configuration;

/// <summary>
/// إعدادات خدمات الذكاء الاصطناعي
/// AI / LLM settings. Keys come from the environment (OPENAI_API_KEY, GEMINI_API_KEY), never from appsettings.
/// </summary>
public class AISettings
{
    /// <summary>"OpenAI", "Gemini" or "Local". When empty, the first provider with a key is used.</summary>
    public string DefaultProvider { get; set; } = "";

    public string? GeminiApiKey { get; set; }
    public string GeminiModel { get; set; } = "gemini-2.5-flash";

    public string? OpenAIApiKey { get; set; }
    public string OpenAIModel { get; set; } = "gpt-4o-mini";
    /// <summary>OpenAI-compatible endpoint; change it to use Azure OpenAI, OpenRouter, Ollama, etc.</summary>
    public string OpenAIBaseUrl { get; set; } = "https://api.openai.com/v1";

    public int TimeoutSeconds { get; set; } = 60;

    /// <summary>How long identical AI requests are served from cache.</summary>
    public int CacheMinutes { get; set; } = 60;
}
