namespace ArticlesApp.API.DTOs.Analytics;

public class DashboardStatsDto
{
    // Kullanıcı istatistikleri
    public int TotalUsers { get; set; }
    public int ActiveUsers { get; set; }
    public int NewUsersThisMonth { get; set; }
    public int NewUsersToday { get; set; }
    
    // Makale istatistikleri
    public int TotalArticles { get; set; }
    public int PublishedArticles { get; set; }
    public int PendingReview { get; set; }
    public int DraftArticles { get; set; }
    public int PublishedToday { get; set; }
    
    // Etkileşim istatistikleri
    public long TotalViews { get; set; }
    public int TotalLikes { get; set; }
    public int TotalComments { get; set; }
    public int ViewsToday { get; set; }
    
    // Hesaplanan ölçütler
    public double EngagementRate { get; set; }
    public double AverageViewsPerArticle { get; set; }
    public double AverageLikesPerArticle { get; set; }
    public double AverageCommentsPerArticle { get; set; }
    
    // Grafik verileri
    public List<TrendChartDto> UserGrowthChart { get; set; } = new();
    public List<TrendChartDto> ArticleGrowthChart { get; set; } = new();
    public List<TrendChartDto> EngagementChart { get; set; } = new();
    public List<CategoryDistributionDto> ArticleStatusDistribution { get; set; } = new();
    
    // En iyiler listeleri
    public List<TopAuthorDto> TopAuthors { get; set; } = new();
    public List<TopArticleDto> TopArticles { get; set; } = new();
    public List<TopArticleDto> RecentArticles { get; set; } = new();
    
    // Akıllı öneriler
    public List<InsightDto> Insights { get; set; } = new();
    
    // Dönem bilgisi
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public int DaysRange { get; set; }
}

public class TrendChartDto
{
    public string Date { get; set; } = string.Empty;
    public int Value { get; set; }
    public string Label { get; set; } = string.Empty;
}

public class CategoryDistributionDto
{
    public string Name { get; set; } = string.Empty;
    public int Value { get; set; }
    public double Percentage { get; set; }
    public string Color { get; set; } = string.Empty;
}

public class TopAuthorDto
{
    public string AuthorId { get; set; } = string.Empty;
    public string AuthorName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public int ArticleCount { get; set; }
    public int PublishedCount { get; set; }
    public int TotalViews { get; set; }
    public int TotalLikes { get; set; }
    public int TotalComments { get; set; }
    public double AverageViewsPerArticle { get; set; }
    public DateTime JoinedDate { get; set; }
}

public class TopArticleDto
{
    public int ArticleId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string AuthorName { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public int ViewCount { get; set; }
    public int LikeCount { get; set; }
    public int CommentCount { get; set; }
    public DateTime PublishedAt { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class InsightDto
{
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty; // trend, uyarı, fırsat, başarı
    public string Category { get; set; } = string.Empty;
    public double Impact { get; set; }
    public List<string> ActionItems { get; set; } = new();
    public DateTime GeneratedAt { get; set; }
    public string Icon { get; set; } = string.Empty;
    public string Color { get; set; } = string.Empty;
}
