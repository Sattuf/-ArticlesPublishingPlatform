using ArticlesApp.API.DTOs;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// Akıllı yazma yardımcısı
/// </summary>
public interface IAIWritingAssistantService
{
    /// <summary>
    /// Yazılan metni iyileştirir
    /// </summary>
    Task<string> ImproveTextAsync(string text);
    
    /// <summary>
    /// Makale için ilgi çekici başlıklar üretir
    /// </summary>
    Task<List<string>> GenerateTitlesAsync(string content, int count = 5);
    
    /// <summary>
    /// Makale için akıllı etiketler önerir
    /// </summary>
    Task<List<string>> SuggestTagsAsync(string content, int count = 10);
    
    /// <summary>
    /// Okunabilirliği analiz eder
    /// </summary>
    Task<ReadabilityScoreDto> AnalyzeReadabilityAsync(string content);
    
    /// <summary>
    /// Makale için özet oluşturur
    /// </summary>
    Task<string> GenerateSummaryAsync(string content, int maxLength = 200);
    
    /// <summary>
    /// Dil bilgisi ve yazım düzeltmesi
    /// </summary>
    Task<GrammarCheckDto> CheckGrammarAsync(string text);
    
    /// <summary>
    /// Metni yeniden ifade eder
    /// </summary>
    Task<string> ParaphraseTextAsync(string text);
}
