using ArticlesApp.API.DTOs;

namespace ArticlesApp.API.Services.AI;

public interface IAnalyticsService
{
    Task<UserBehaviorDto> AnalyzeUserBehaviorAsync(string userId);
    Task<List<TrendDto>> PredictTrendsAsync(int days = 7);
    Task<ArticlePerformanceDto> PredictArticlePerformanceAsync(int articleId);
    Task<List<ContentInsightDto>> GetContentInsightsAsync();
    Task<Dictionary<string, int>> GetTopKeywordsAsync(int days = 30);
}
