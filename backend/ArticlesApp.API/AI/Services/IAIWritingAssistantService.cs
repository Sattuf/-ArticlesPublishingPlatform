using ArticlesApp.API.DTOs;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// مساعد الكتابة الذكي
/// </summary>
public interface IAIWritingAssistantService
{
    /// <summary>
    /// تحسين النص المكتوب
    /// </summary>
    Task<string> ImproveTextAsync(string text);
    
    /// <summary>
    /// توليد عناوين جذابة للمقال
    /// </summary>
    Task<List<string>> GenerateTitlesAsync(string content, int count = 5);
    
    /// <summary>
    /// اقتراح tags ذكية للمقال
    /// </summary>
    Task<List<string>> SuggestTagsAsync(string content, int count = 10);
    
    /// <summary>
    /// تحليل قابلية القراءة
    /// </summary>
    Task<ReadabilityScoreDto> AnalyzeReadabilityAsync(string content);
    
    /// <summary>
    /// توليد ملخص للمقال
    /// </summary>
    Task<string> GenerateSummaryAsync(string content, int maxLength = 200);
    
    /// <summary>
    /// تصحيح نحوي وإملائي
    /// </summary>
    Task<GrammarCheckDto> CheckGrammarAsync(string text);
    
    /// <summary>
    /// إعادة صياغة النص
    /// </summary>
    Task<string> ParaphraseTextAsync(string text);
}
