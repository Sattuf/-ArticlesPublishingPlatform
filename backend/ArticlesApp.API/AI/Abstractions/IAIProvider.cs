namespace ArticlesApp.API.Services.AI.Abstractions;

/// <summary>
/// Tüm yapay zekâ servis sağlayıcıları için ortak arayüz
/// </summary>
public interface IAIProvider
{
    string ProviderName { get; }
    bool IsAvailable { get; }
}
