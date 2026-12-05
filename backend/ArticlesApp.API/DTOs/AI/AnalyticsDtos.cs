namespace ArticlesApp.API.DTOs;

public class UserBehaviorDto
{
    public string UserId { get; set; } = string.Empty;
    public int TotalArticlesRead { get; set; }
    public int TotalLikes { get; set; }
    public int TotalComments { get; set; }
    public double AverageReadingTime { get; set; }
    public List<string> TopInterests { get; set; } = new();
    public List<string> FavoriteAuthors { get; set; } = new();
    public string ActivityLevel { get; set; } = string.Empty; // veryActive | active | moderate | low (arayüzde çevrilir)
    public DateTime LastActivity { get; set; }
}

public class TrendDto
{
    public string Keyword { get; set; } = string.Empty;
    public int Frequency { get; set; }
    public int TotalEngagement { get; set; }
    public double TrendScore { get; set; }
    public string TrendDirection { get; set; } = string.Empty; // Yükselen, sabit, düşen
    public List<int> RelatedArticleIds { get; set; } = new();
}

public class ArticlePerformanceDto
{
    public int ArticleId { get; set; }
    public int PredictedViews { get; set; }
    public int PredictedLikes { get; set; }
    public int PredictedComments { get; set; }
    public double ViralityScore { get; set; }
    public string PerformanceLevel { get; set; } = string.Empty; // Mükemmel, iyi, orta, zayıf
    public List<string> Recommendations { get; set; } = new();
    public Dictionary<string, double> Factors { get; set; } = new();
}

public class ContentInsightDto
{
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty; // trend, uyarı, fırsat
    public string Category { get; set; } = string.Empty;
    public double Impact { get; set; }
    public List<string> ActionItems { get; set; } = new();
    public DateTime GeneratedAt { get; set; }
}
