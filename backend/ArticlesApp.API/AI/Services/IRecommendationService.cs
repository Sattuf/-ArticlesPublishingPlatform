using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// نظام التوصيات الذكي
/// </summary>
public interface IRecommendationService
{
    /// <summary>
    /// توصيات مخصصة للمستخدم
    /// </summary>
    Task<List<ArticleDto>> GetPersonalizedRecommendationsAsync(string userId, int count = 10);
    
    /// <summary>
    /// مقالات مشابهة
    /// </summary>
    Task<List<ArticleDto>> GetSimilarArticlesAsync(int articleId, int count = 5);
    
    /// <summary>
    /// المقالات الرائجة
    /// </summary>
    Task<List<ArticleDto>> GetTrendingArticlesAsync(int count = 10);
    
    /// <summary>
    /// تحديث تفضيلات المستخدم بناءً على سلوكه
    /// </summary>
    Task UpdateUserPreferencesAsync(string userId, int articleId, UserAction action);
    
    /// <summary>
    /// الحصول على اهتمامات المستخدم
    /// </summary>
    Task<List<string>> GetUserInterestsAsync(string userId);
}
