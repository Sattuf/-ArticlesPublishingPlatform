using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// Akıllı öneri sistemi
/// </summary>
public interface IRecommendationService
{
    /// <summary>
    /// Kullanıcıya özel öneriler
    /// </summary>
    Task<List<ArticleDto>> GetPersonalizedRecommendationsAsync(string userId, int count = 10);
    
    /// <summary>
    /// Benzer makaleler
    /// </summary>
    Task<List<ArticleDto>> GetSimilarArticlesAsync(int articleId, int count = 5);
    
    /// <summary>
    /// Popüler makaleler
    /// </summary>
    Task<List<ArticleDto>> GetTrendingArticlesAsync(int count = 10);
    
    /// <summary>
    /// Kullanıcının ilgi alanlarını getirir
    /// </summary>
    Task<List<string>> GetUserInterestsAsync(string userId);
}
