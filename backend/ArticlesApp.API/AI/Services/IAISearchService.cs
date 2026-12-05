using ArticlesApp.API.DTOs;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// Yapay zekâ destekli akıllı arama servisi
/// </summary>
public interface IAISearchService
{
    /// <summary>
    /// Sorgunun anlamını kavrayan akıllı anlamsal arama
    /// </summary>
    Task<SearchResultsDto> SemanticSearchAsync(string query, int page = 1, int pageSize = 10);
    
    /// <summary>
    /// Yazarken akıllı arama önerileri
    /// </summary>
    Task<List<string>> GetSmartSuggestionsAsync(string partialQuery);
    
    /// <summary>
    /// Metinden anahtar kelimeleri çıkarır
    /// </summary>
    Task<List<string>> ExtractKeywordsAsync(string content);
    
    /// <summary>
    /// Filtreli gelişmiş arama
    /// </summary>
    Task<SearchResultsDto> AdvancedSearchAsync(AdvancedSearchDto searchParams);
}
