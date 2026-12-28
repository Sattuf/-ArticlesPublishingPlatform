namespace ArticlesApp.API.Configuration;

/// <summary>
/// Yapay zekâ servislerinin ayarları.
/// Anahtarlar appsettings'ten değil ortam değişkenlerinden gelir (GEMINI_API_KEY, OPENAI_API_KEY).
/// </summary>
public class AISettings
{
    /// <summary>"Gemini", "OpenAI" veya "Local". Boşsa anahtarı olan ilk sağlayıcı kullanılır.</summary>
    public string DefaultProvider { get; set; } = "";

    public string? GeminiApiKey { get; set; }
    public string GeminiModel { get; set; } = "gemini-3.5-flash-lite";
    /// <summary>Ana model yoğunluk (503/429) nedeniyle yanıt vermezse bir kez denenecek model. Boşsa kapalıdır.</summary>
    public string GeminiFallbackModel { get; set; } = "gemini-3.1-flash-lite";

    public string? OpenAIApiKey { get; set; }
    public string OpenAIModel { get; set; } = "gpt-4o-mini";
    /// <summary>OpenAI uyumlu uç nokta; Azure OpenAI, OpenRouter, Ollama vb. için değiştirilebilir.</summary>
    public string OpenAIBaseUrl { get; set; } = "https://api.openai.com/v1";

    public int TimeoutSeconds { get; set; } = 60;

    /// <summary>Aynı yapay zekâ isteklerinin önbellekten sunulacağı süre (dakika).</summary>
    public int CacheMinutes { get; set; } = 60;
}
