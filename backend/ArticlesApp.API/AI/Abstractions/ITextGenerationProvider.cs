namespace ArticlesApp.API.Services.AI.Abstractions;

/// <summary>
/// واجهة لمزودي خدمات توليد النصوص
/// </summary>
public interface ITextGenerationProvider : IAIProvider
{
    /// <summary>
    /// توليد نص بناءً على prompt
    /// </summary>
    Task<string> GenerateTextAsync(string prompt, int maxTokens = 500, CancellationToken cancellationToken = default);

    /// <summary>
    /// تحسين نص موجود
    /// </summary>
    Task<string> ImproveTextAsync(string text, CancellationToken cancellationToken = default);

    /// <summary>
    /// توليد عناوين مقترحة
    /// </summary>
    Task<List<string>> GenerateTitlesAsync(string content, int count = 5, CancellationToken cancellationToken = default);
}
