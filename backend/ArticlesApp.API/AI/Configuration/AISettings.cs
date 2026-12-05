namespace ArticlesApp.API.Configuration;

/// <summary>
/// إعدادات خدمات الذكاء الاصطناعي
/// </summary>
public class AISettings
{
    public string? GeminiApiKey { get; set; }
    public string GeminiModel { get; set; } = "gemini-2.5-flash";
    public string DefaultProvider { get; set; } = "Local";
    public int TimeoutSeconds { get; set; } = 30;
}
