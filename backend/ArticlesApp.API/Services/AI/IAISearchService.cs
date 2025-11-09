using ArticlesApp.API.DTOs;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// خدمة البحث الذكي باستخدام الذكاء الاصطناعي
/// </summary>
public interface IAISearchService
{
    /// <summary>
    /// بحث دلالي ذكي يفهم معنى الاستعلام
    /// </summary>
    Task<SearchResultsDto> SemanticSearchAsync(string query, int page = 1, int pageSize = 10);
    
    /// <summary>
    /// اقتراحات بحث ذكية أثناء الكتابة
    /// </summary>
    Task<List<string>> GetSmartSuggestionsAsync(string partialQuery);
    
    /// <summary>
    /// استخراج الكلمات المفتاحية من النص
    /// </summary>
    Task<List<string>> ExtractKeywordsAsync(string content);
    
    /// <summary>
    /// البحث المتقدم مع فلاتر
    /// </summary>
    Task<SearchResultsDto> AdvancedSearchAsync(AdvancedSearchDto searchParams);
}
