using ArticlesApp.API.Data;
using ArticlesApp.API.DTOs.Analytics;
using ArticlesApp.API.Models;
using Microsoft.EntityFrameworkCore;

namespace ArticlesApp.API.Services;

public class AdminAnalyticsService : IAdminAnalyticsService
{
    private readonly ApplicationDbContext _context;
    private readonly ILogger<AdminAnalyticsService> _logger;

    public AdminAnalyticsService(
        ApplicationDbContext context,
        ILogger<AdminAnalyticsService> logger)
    {
        _context = context;
        _logger = logger;
    }

    public async Task<DashboardStatsDto> GetDashboardStatsAsync(int days = 30)
    {
        try
        {
            var endDate = DateTime.UtcNow;
            var startDate = endDate.AddDays(-days);
            var today = DateTime.UtcNow.Date;

            var stats = new DashboardStatsDto
            {
                StartDate = startDate,
                EndDate = endDate,
                DaysRange = days
            };

            // User Statistics
            stats.TotalUsers = await _context.Users.CountAsync();
            stats.ActiveUsers = await _context.Users
                .Where(u => u.LastLoginAt >= startDate)
                .CountAsync();
            stats.NewUsersThisMonth = await _context.Users
                .Where(u => u.CreatedAt >= DateTime.UtcNow.AddDays(-30))
                .CountAsync();
            stats.NewUsersToday = await _context.Users
                .Where(u => u.CreatedAt >= today)
                .CountAsync();

            // Article Statistics
            stats.TotalArticles = await _context.Articles.CountAsync();
            stats.PublishedArticles = await _context.Articles
                .Where(a => a.Status == ArticleStatus.Published)
                .CountAsync();
            stats.PendingReview = await _context.Articles
                .Where(a => a.Status == ArticleStatus.InReview)
                .CountAsync();
            stats.DraftArticles = await _context.Articles
                .Where(a => a.Status == ArticleStatus.Draft)
                .CountAsync();
            stats.PublishedToday = await _context.Articles
                .Where(a => a.PublishedAt >= today && a.Status == ArticleStatus.Published)
                .CountAsync();

            // Engagement Statistics
            stats.TotalViews = await _context.Articles.SumAsync(a => (long)a.ViewCount);
            stats.TotalLikes = await _context.Reactions
                .Where(r => r.Type == ReactionType.Like)
                .CountAsync();
            stats.TotalComments = await _context.Comments.CountAsync();
            
            var todayViews = await _context.Articles
                .Where(a => a.UpdatedAt >= today)
                .SumAsync(a => a.ViewCount);
            stats.ViewsToday = todayViews;

            // Calculate Metrics
            if (stats.PublishedArticles > 0)
            {
                stats.AverageViewsPerArticle = (double)stats.TotalViews / stats.PublishedArticles;
                stats.AverageLikesPerArticle = (double)stats.TotalLikes / stats.PublishedArticles;
                stats.AverageCommentsPerArticle = (double)stats.TotalComments / stats.PublishedArticles;
            }

            if (stats.TotalViews > 0)
            {
                stats.EngagementRate = ((double)(stats.TotalLikes + stats.TotalComments) / stats.TotalViews) * 100;
            }

            // Charts
            stats.UserGrowthChart = await GetUserGrowthChartAsync(days);
            stats.ArticleGrowthChart = await GetArticleGrowthChartAsync(days);
            stats.EngagementChart = await GetEngagementChartAsync(days);
            
            // Article Status Distribution
            stats.ArticleStatusDistribution = new List<CategoryDistributionDto>
            {
                new() { Name = "Yayımlandı", Value = stats.PublishedArticles, Color = "#10B981", Percentage = (double)stats.PublishedArticles / stats.TotalArticles * 100 },
                new() { Name = "İncelemede", Value = stats.PendingReview, Color = "#F59E0B", Percentage = (double)stats.PendingReview / stats.TotalArticles * 100 },
                new() { Name = "Taslak", Value = stats.DraftArticles, Color = "#6B7280", Percentage = (double)stats.DraftArticles / stats.TotalArticles * 100 }
            };

            // Top Lists
            stats.TopAuthors = await GetTopAuthorsAsync(10, days);
            stats.TopArticles = await GetTopArticlesAsync(10, days);
            
            // Recent Articles
            stats.RecentArticles = await _context.Articles
                .Include(a => a.Author)
                .Include(a => a.Reactions)
                .Include(a => a.Comments)
                .OrderByDescending(a => a.CreatedAt)
                .Take(5)
                .Select(a => new TopArticleDto
                {
                    ArticleId = a.Id,
                    Title = a.Title,
                    Slug = a.Slug,
                    AuthorName = a.Author.DisplayName ?? a.Author.UserName ?? "Unknown",
                    Status = a.Status.ToString(),
                    ViewCount = a.ViewCount,
                    LikeCount = a.Reactions.Count(r => r.Type == ReactionType.Like),
                    CommentCount = a.Comments.Count,
                    PublishedAt = a.PublishedAt ?? DateTime.MinValue,
                    CreatedAt = a.CreatedAt
                })
                .ToListAsync();

            // AI Insights
            stats.Insights = await GetAdminInsightsAsync();

            return stats;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على إحصائيات Dashboard");
            throw;
        }
    }

    public async Task<List<TrendChartDto>> GetUserGrowthChartAsync(int days = 30)
    {
        try
        {
            var endDate = DateTime.UtcNow.Date;
            var startDate = endDate.AddDays(-days);

            var usersByDate = await _context.Users
                .Where(u => u.CreatedAt >= startDate)
                .GroupBy(u => u.CreatedAt.Date)
                .Select(g => new { Date = g.Key, Count = g.Count() })
                .OrderBy(x => x.Date)
                .ToListAsync();

            var chart = new List<TrendChartDto>();
            var cumulativeCount = await _context.Users
                .Where(u => u.CreatedAt < startDate)
                .CountAsync();

            for (var date = startDate; date <= endDate; date = date.AddDays(1))
            {
                var dayData = usersByDate.FirstOrDefault(x => x.Date == date);
                cumulativeCount += dayData?.Count ?? 0;

                chart.Add(new TrendChartDto
                {
                    Date = date.ToString("yyyy-MM-dd"),
                    Value = cumulativeCount,
                    Label = date.ToString("dd/MM")
                });
            }

            return chart;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على مخطط نمو المستخدمين");
            return new List<TrendChartDto>();
        }
    }

    public async Task<List<TrendChartDto>> GetArticleGrowthChartAsync(int days = 30)
    {
        try
        {
            var endDate = DateTime.UtcNow.Date;
            var startDate = endDate.AddDays(-days);

            var articlesByDate = await _context.Articles
                .Where(a => a.CreatedAt >= startDate)
                .GroupBy(a => a.CreatedAt.Date)
                .Select(g => new { Date = g.Key, Count = g.Count() })
                .OrderBy(x => x.Date)
                .ToListAsync();

            var chart = new List<TrendChartDto>();
            var cumulativeCount = await _context.Articles
                .Where(a => a.CreatedAt < startDate)
                .CountAsync();

            for (var date = startDate; date <= endDate; date = date.AddDays(1))
            {
                var dayData = articlesByDate.FirstOrDefault(x => x.Date == date);
                cumulativeCount += dayData?.Count ?? 0;

                chart.Add(new TrendChartDto
                {
                    Date = date.ToString("yyyy-MM-dd"),
                    Value = cumulativeCount,
                    Label = date.ToString("dd/MM")
                });
            }

            return chart;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على مخطط نمو المقالات");
            return new List<TrendChartDto>();
        }
    }

    public async Task<List<TrendChartDto>> GetEngagementChartAsync(int days = 30)
    {
        try
        {
            var endDate = DateTime.UtcNow.Date;
            var startDate = endDate.AddDays(-days);

            var chart = new List<TrendChartDto>();

            for (var date = startDate; date <= endDate; date = date.AddDays(1))
            {
                var nextDate = date.AddDays(1);

                var likes = await _context.Reactions
                    .Where(r => r.CreatedAt >= date && r.CreatedAt < nextDate && r.Type == ReactionType.Like)
                    .CountAsync();

                var comments = await _context.Comments
                    .Where(c => c.CreatedAt >= date && c.CreatedAt < nextDate)
                    .CountAsync();

                chart.Add(new TrendChartDto
                {
                    Date = date.ToString("yyyy-MM-dd"),
                    Value = likes + comments,
                    Label = date.ToString("dd/MM")
                });
            }

            return chart;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على مخطط التفاعل");
            return new List<TrendChartDto>();
        }
    }

    public async Task<List<TopAuthorDto>> GetTopAuthorsAsync(int count = 10, int days = 30)
    {
        try
        {
            var startDate = DateTime.UtcNow.AddDays(-days);

            var topAuthors = await _context.Articles
                .Include(a => a.Author)
                .Include(a => a.Reactions)
                .Include(a => a.Comments)
                .Where(a => a.CreatedAt >= startDate)
                .GroupBy(a => new { a.AuthorId, a.Author.DisplayName, a.Author.UserName, a.Author.Email, a.Author.CreatedAt })
                .Select(g => new TopAuthorDto
                {
                    AuthorId = g.Key.AuthorId,
                    AuthorName = g.Key.DisplayName ?? g.Key.UserName ?? "Unknown",
                    Email = g.Key.Email ?? "",
                    ArticleCount = g.Count(),
                    PublishedCount = g.Count(a => a.Status == ArticleStatus.Published),
                    TotalViews = g.Sum(a => a.ViewCount),
                    TotalLikes = g.Sum(a => a.Reactions.Count(r => r.Type == ReactionType.Like)),
                    TotalComments = g.Sum(a => a.Comments.Count),
                    JoinedDate = g.Key.CreatedAt
                })
                .OrderByDescending(a => a.TotalViews)
                .Take(count)
                .ToListAsync();

            foreach (var author in topAuthors)
            {
                if (author.PublishedCount > 0)
                {
                    author.AverageViewsPerArticle = (double)author.TotalViews / author.PublishedCount;
                }
            }

            return topAuthors;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على أفضل الكتّاب");
            return new List<TopAuthorDto>();
        }
    }

    public async Task<List<TopArticleDto>> GetTopArticlesAsync(int count = 10, int days = 30)
    {
        try
        {
            var startDate = DateTime.UtcNow.AddDays(-days);

            var topArticles = await _context.Articles
                .Include(a => a.Author)
                .Include(a => a.Reactions)
                .Include(a => a.Comments)
                .Where(a => a.Status == ArticleStatus.Published && a.PublishedAt >= startDate)
                .OrderByDescending(a => a.ViewCount)
                .Take(count)
                .Select(a => new TopArticleDto
                {
                    ArticleId = a.Id,
                    Title = a.Title,
                    Slug = a.Slug,
                    AuthorName = a.Author.DisplayName ?? a.Author.UserName ?? "Unknown",
                    Status = a.Status.ToString(),
                    ViewCount = a.ViewCount,
                    LikeCount = a.Reactions.Count(r => r.Type == ReactionType.Like),
                    CommentCount = a.Comments.Count,
                    PublishedAt = a.PublishedAt ?? DateTime.MinValue,
                    CreatedAt = a.CreatedAt
                })
                .ToListAsync();

            return topArticles;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على أفضل المقالات");
            return new List<TopArticleDto>();
        }
    }

    public async Task<List<InsightDto>> GetAdminInsightsAsync()
    {
        try
        {
            var insights = new List<InsightDto>();

            // Pending Review Alert
            var pendingCount = await _context.Articles
                .Where(a => a.Status == ArticleStatus.InReview)
                .CountAsync();

            if (pendingCount > 5)
            {
                insights.Add(new InsightDto
                {
                    Title = "İnceleme bekleyen makaleler",
                    Description = $"{pendingCount} makale inceleme bekliyor",
                    Type = "warning",
                    Category = "İçerik",
                    Impact = 0.8,
                    ActionItems = new List<string> { "Bekleyen makaleleri inceleyin", "Yazarlarla iletişime geçin" },
                    GeneratedAt = DateTime.UtcNow,
                    Icon = "⚠️",
                    Color = "#F59E0B"
                });
            }

            // New Users Today
            var newUsersToday = await _context.Users
                .Where(u => u.CreatedAt >= DateTime.UtcNow.Date)
                .CountAsync();

            if (newUsersToday > 0)
            {
                insights.Add(new InsightDto
                {
                    Title = "Bugün yeni kullanıcılar",
                    Description = $"Bugün {newUsersToday} yeni kullanıcı katıldı",
                    Type = "success",
                    Category = "Kullanıcılar",
                    Impact = 0.6,
                    ActionItems = new List<string> { "Yeni kullanıcıları karşılayın" },
                    GeneratedAt = DateTime.UtcNow,
                    Icon = "🎉",
                    Color = "#10B981"
                });
            }

            // Low Engagement Warning
            var recentArticles = await _context.Articles
                .Where(a => a.PublishedAt >= DateTime.UtcNow.AddDays(-7) && a.Status == ArticleStatus.Published)
                .ToListAsync();

            if (recentArticles.Any())
            {
                var avgViews = recentArticles.Average(a => a.ViewCount);
                if (avgViews < 50)
                {
                    insights.Add(new InsightDto
                    {
                        Title = "Düşük etkileşim",
                        Description = $"Son makalelerin ortalama görüntülenmesi: {avgViews:F0}",
                        Type = "warning",
                        Category = "Performans",
                        Impact = 0.7,
                        ActionItems = new List<string> 
                        { 
                            "Pazarlama stratejinizi geliştirin",
                            "Makaleleri sosyal medyada paylaşın"
                        },
                        GeneratedAt = DateTime.UtcNow,
                        Icon = "📉",
                        Color = "#EF4444"
                    });
                }
            }

            return insights;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على الرؤى");
            return new List<InsightDto>();
        }
    }
}
