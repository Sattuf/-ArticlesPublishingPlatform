namespace ArticlesApp.API.Configuration;

/// <summary>
/// Yapay zekâ servislerinin ayarları
/// </summary>
public class AISettings
{
    public string? GeminiApiKey { get; set; }
    public string GeminiModel { get; set; } = "gemini-3.5-flash-lite";
    public string DefaultProvider { get; set; } = "Local";
    public int TimeoutSeconds { get; set; } = 30;
}
