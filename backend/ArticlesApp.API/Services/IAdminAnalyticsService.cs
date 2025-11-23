using ArticlesApp.API.DTOs.Analytics;

namespace ArticlesApp.API.Services;

public interface IAdminAnalyticsService
{
    Task<DashboardStatsDto> GetDashboardStatsAsync(int days = 30);
    Task<List<TrendChartDto>> GetUserGrowthChartAsync(int days = 30);
    Task<List<TrendChartDto>> GetArticleGrowthChartAsync(int days = 30);
    Task<List<TrendChartDto>> GetEngagementChartAsync(int days = 30);
    Task<List<TopAuthorDto>> GetTopAuthorsAsync(int count = 10, int days = 30);
    Task<List<TopArticleDto>> GetTopArticlesAsync(int count = 10, int days = 30);
    Task<List<InsightDto>> GetAdminInsightsAsync();
}
