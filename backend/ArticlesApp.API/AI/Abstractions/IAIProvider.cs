namespace ArticlesApp.API.Services.AI.Abstractions;

/// <summary>
/// واجهة موحدة لجميع مزودي خدمات الذكاء الاصطناعي
/// </summary>
public interface IAIProvider
{
    string ProviderName { get; }
    bool IsAvailable { get; }
}
