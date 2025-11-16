namespace ArticlesApp.API.Configuration;

/// <summary>
/// إعدادات خدمات الذكاء الاصطناعي
/// </summary>
public class AISettings
{
    public string? OpenAIApiKey { get; set; }
    public string? GeminiApiKey { get; set; }
    public string DefaultProvider { get; set; } = "OpenAI";
    public bool EnableCaching { get; set; } = true;
    public int CacheExpirationMinutes { get; set; } = 30;
    public int MaxRetries { get; set; } = 3;
    public int TimeoutSeconds { get; set; } = 30;
}
