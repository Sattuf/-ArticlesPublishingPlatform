using ArticlesApp.API.Data;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using Microsoft.EntityFrameworkCore;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// خدمة التحليلات الذكية - نسخة مجانية
/// </summary>
public class AnalyticsService : IAnalyticsService
{
    private readonly ApplicationDbContext _context;
    private readonly ILogger<AnalyticsService> _logger;

    public AnalyticsService(ApplicationDbContext context, ILogger<AnalyticsService> logger)
    {
        _context = context;
        _logger = logger;
    }

    public async Task<UserBehaviorDto> AnalyzeUserBehaviorAsync(string userId)
    {
        try
        {
            var behavior = new UserBehaviorDto
            {
                UserId = userId
            };

            // تحليل المقالات المقروءة (من Reactions)
            var userReactions = await _context.Reactions
                .Include(r => r.Article)
                .ThenInclude(a => a.Author)
                .Where(r => r.UserId == userId)
                .ToListAsync();

            behavior.TotalArticlesRead = userReactions.Count;
            behavior.TotalLikes = userReactions.Count(r => r.Type == ReactionType.Like);

            // تحليل التعليقات
            var userComments = await _context.Comments
                .Include(c => c.Article)
                .Where(c => c.UserId == userId)
                .ToListAsync();

            behavior.TotalComments = userComments.Count;

            // حساب متوسط وقت القراءة (تقديري بناءً على عدد الكلمات)
            var articlesRead = userReactions.Select(r => r.Article).ToList();
            if (articlesRead.Any())
            {
                var avgWords = articlesRead.Average(a => a.Content.Split(' ').Length);
                behavior.AverageReadingTime = avgWords / 200.0; // 200 كلمة/دقيقة
            }

            // استخراج الاهتمامات
            behavior.TopInterests = await ExtractUserInterests(userId);

            // الكتّاب المفضلون
            behavior.FavoriteAuthors = userReactions
                .GroupBy(r => r.Article.Author.DisplayName ?? r.Article.Author.UserName)
                .OrderByDescending(g => g.Count())
                .Take(5)
                .Select(g => g.Key ?? "Unknown")
                .ToList();

            // مستوى النشاط
            var lastActivity = userReactions.Any() 
                ? userReactions.Max(r => r.CreatedAt) 
                : DateTime.MinValue;

            if (userComments.Any())
            {
                var lastComment = userComments.Max(c => c.CreatedAt);
                if (lastComment > lastActivity)
                    lastActivity = lastComment;
            }

            behavior.LastActivity = lastActivity;
            behavior.ActivityLevel = CalculateActivityLevel(behavior);

            return behavior;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في تحليل سلوك المستخدم");
            throw;
        }
    }

    public async Task<List<TrendDto>> PredictTrendsAsync(int days = 7)
    {
        try
        {
            var startDate = DateTime.UtcNow.AddDays(-days);

            // جلب المقالات الحديثة
            var recentArticles = await _context.Articles
                .Where(a => a.PublishedAt >= startDate && a.Status == ArticleStatus.Published && a.Visibility == ArticleVisibility.Public)
                .Include(a => a.Reactions)
                .Include(a => a.Comments)
                .ToListAsync();

            // استخراج الكلمات المفتاحية وحساب التفاعل
            var keywordData = new Dictionary<string, TrendDto>();

            foreach (var article in recentArticles)
            {
                var keywords = ExtractKeywords(article.Title + " " + article.Content);
                var engagement = article.ViewCount + 
                               (article.Reactions.Count * 3) + 
                               (article.Comments.Count * 5);

                foreach (var keyword in keywords)
                {
                    if (!keywordData.ContainsKey(keyword))
                    {
                        keywordData[keyword] = new TrendDto
                        {
                            Keyword = keyword,
                            Frequency = 0,
                            TotalEngagement = 0,
                            RelatedArticleIds = new List<int>()
                        };
                    }

                    keywordData[keyword].Frequency++;
                    keywordData[keyword].TotalEngagement += engagement;
                    keywordData[keyword].RelatedArticleIds.Add(article.Id);
                }
            }

            // حساب درجة الرواج
            foreach (var trend in keywordData.Values)
            {
                trend.TrendScore = (trend.Frequency * 10) + (trend.TotalEngagement / 100.0);
                trend.TrendDirection = DetermineTrendDirection(trend.Keyword, days);
            }

            return keywordData.Values
                .OrderByDescending(t => t.TrendScore)
                .Take(20)
                .ToList();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في التنبؤ بالاتجاهات");
            throw;
        }
    }

    public async Task<ArticlePerformanceDto> PredictArticlePerformanceAsync(int articleId)
    {
        try
        {
            var article = await _context.Articles
                .Include(a => a.Author)
                .Include(a => a.Reactions)
                .Include(a => a.Comments)
                .FirstOrDefaultAsync(a => a.Id == articleId);

            if (article == null)
                throw new ArgumentException("Makale bulunamadı");

            var prediction = new ArticlePerformanceDto
            {
                ArticleId = articleId,
                Factors = new Dictionary<string, double>()
            };

            // تحليل العوامل
            var wordCount = article.Content.Split(' ').Length;
            var titleLength = article.Title.Length;

            // التنبؤ بالمشاهدات
            var baseViews = 100;
            var wordCountFactor = 1.0;
            
            if (wordCount >= 500 && wordCount <= 1500)
                wordCountFactor = 1.5;
            else if (wordCount > 1500)
                wordCountFactor = 1.2;

            // أداء الكاتب السابق
            var authorAvgViews = await _context.Articles
                .Where(a => a.AuthorId == article.AuthorId && a.ViewCount > 0 && a.Id != articleId)
                .AverageAsync(a => (double?)a.ViewCount) ?? 100;

            prediction.PredictedViews = (int)(baseViews * wordCountFactor + (authorAvgViews * 0.3));
            prediction.Factors["wordCount"] = wordCountFactor;
            prediction.Factors["authorReputation"] = authorAvgViews / 100;

            // التنبؤ بالإعجابات (5-10% من المشاهدات)
            prediction.PredictedLikes = (int)(prediction.PredictedViews * 0.07);

            // التنبؤ بالتعليقات (1-3% من المشاهدات)
            prediction.PredictedComments = (int)(prediction.PredictedViews * 0.02);

            // حساب درجة الانتشار
            prediction.ViralityScore = CalculateViralityScore(article, prediction);

            // مستوى الأداء
            prediction.PerformanceLevel = prediction.ViralityScore switch
            {
                >= 80 => "Mükemmel",
                >= 60 => "İyi",
                >= 40 => "Orta",
                _ => "Zayıf"
            };

            // التوصيات
            prediction.Recommendations = GeneratePerformanceRecommendations(article, prediction);

            return prediction;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في التنبؤ بأداء المقال");
            throw;
        }
    }

    public async Task<List<ContentInsightDto>> GetContentInsightsAsync()
    {
        try
        {
            var insights = new List<ContentInsightDto>();

            // تحليل الاتجاهات
            var trends = await PredictTrendsAsync(7);
            if (trends.Any())
            {
                var topTrend = trends.First();
                insights.Add(new ContentInsightDto
                {
                    Title = $"Popüler konu: {topTrend.Keyword}",
                    Description = $"Bu konudan {topTrend.Frequency} kez bahsedildi, toplam etkileşim {topTrend.TotalEngagement}",
                    Type = "trend",
                    Category = "İçerik",
                    Impact = topTrend.TrendScore / 100,
                    ActionItems = new List<string>
                    {
                        $"{topTrend.Keyword} hakkında bir makale yazın",
                        "Bu konuya olan güncel ilgiden yararlanın"
                    },
                    GeneratedAt = DateTime.UtcNow
                });
            }

            // تحليل أداء المقالات الأخيرة
            var recentArticles = await _context.Articles
                .Where(a => a.PublishedAt >= DateTime.UtcNow.AddDays(-7))
                .OrderByDescending(a => a.ViewCount)
                .Take(5)
                .ToListAsync();

            if (recentArticles.Any())
            {
                var avgViews = recentArticles.Average(a => a.ViewCount);
                insights.Add(new ContentInsightDto
                {
                    Title = "Son makalelerin performansı",
                    Description = $"Ortalama görüntülenme: {avgViews:F0}",
                    Type = "opportunity",
                    Category = "Performans",
                    Impact = 0.7,
                    ActionItems = new List<string>
                    {
                        "İçerik kalitesini koruyun",
                        "Yoğun saatlerde yayınlayın"
                    },
                    GeneratedAt = DateTime.UtcNow
                });
            }

            // تحذير: مقالات بأداء ضعيف
            var poorPerformingArticles = await _context.Articles
                .Where(a => a.PublishedAt >= DateTime.UtcNow.AddDays(-30) && a.ViewCount < 50)
                .CountAsync();

            if (poorPerformingArticles > 5)
            {
                insights.Add(new ContentInsightDto
                {
                    Title = "Uyarı: Düşük performanslı makaleler",
                    Description = $"{poorPerformingArticles} makale 50'den az görüntülendi",
                    Type = "warning",
                    Category = "Performans",
                    Impact = 0.6,
                    ActionItems = new List<string>
                    {
                        "Makale başlıklarını gözden geçirin",
                        "SEO stratejinizi geliştirin",
                        "Makaleleri sosyal medyada paylaşın"
                    },
                    GeneratedAt = DateTime.UtcNow
                });
            }

            return insights;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على الرؤى");
            throw;
        }
    }

    public async Task<Dictionary<string, int>> GetTopKeywordsAsync(int days = 30)
    {
        try
        {
            var startDate = DateTime.UtcNow.AddDays(-days);

            var articles = await _context.Articles
                .Where(a => a.PublishedAt >= startDate && a.Status == ArticleStatus.Published && a.Visibility == ArticleVisibility.Public)
                .Select(a => a.Title + " " + a.Content)
                .ToListAsync();

            var allKeywords = new Dictionary<string, int>();

            foreach (var content in articles)
            {
                var keywords = ExtractKeywords(content);
                foreach (var keyword in keywords)
                {
                    if (!allKeywords.ContainsKey(keyword))
                        allKeywords[keyword] = 0;
                    allKeywords[keyword]++;
                }
            }

            return allKeywords
                .OrderByDescending(kv => kv.Value)
                .Take(50)
                .ToDictionary(kv => kv.Key, kv => kv.Value);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على الكلمات المفتاحية");
            throw;
        }
    }

    // Helper Methods
    private async Task<List<string>> ExtractUserInterests(string userId)
    {
        var userArticles = await _context.Reactions
            .Include(r => r.Article)
            .Where(r => r.UserId == userId)
            .Select(r => r.Article.Title + " " + r.Article.Content)
            .ToListAsync();

        var allContent = string.Join(" ", userArticles);
        var keywords = ExtractKeywords(allContent);

        return keywords.Take(10).ToList();
    }

    private List<string> ExtractKeywords(string content)
    {
        if (string.IsNullOrWhiteSpace(content))
            return new List<string>();

        var keywords = content
            .ToLower()
            .Split(new[] { ' ', '\n', '\r', '.', ',', '!', '?', ';', ':', '-', '(', ')', '[', ']', '"', '\'' },
                   StringSplitOptions.RemoveEmptyEntries)
            .Where(w => w.Length > 3)
            .Where(w => !IsCommonWord(w))
            .GroupBy(w => w)
            .OrderByDescending(g => g.Count())
            .Take(20)
            .Select(g => g.Key)
            .ToList();

        return keywords;
    }

    private bool IsCommonWord(string word)
    {
        var commonWords = new HashSet<string>
        {
            "ve", "ile", "bir", "bu", "şu", "o", "için", "gibi", "kadar", "ama", "fakat", "ancak", "veya", "ya", "de", "da", "ki", "mi", "mı", "mu", "mü", "ne", "çok", "daha", "en", "her", "hem", "olan", "olarak", "ise", "ben", "sen", "biz", "siz", "onlar", "bunu", "şunu", "ona", "bana", "sana",
            "the", "and", "for", "are", "but", "not", "you", "all", "can", "her", "was",
            "one", "our", "out", "day", "get", "has", "him", "his", "how", "man", "new"
        };
        return commonWords.Contains(word);
    }

    private string CalculateActivityLevel(UserBehaviorDto behavior)
    {
        var totalActivity = behavior.TotalArticlesRead + behavior.TotalLikes + behavior.TotalComments;
        var daysSinceLastActivity = (DateTime.UtcNow - behavior.LastActivity).Days;

        if (totalActivity > 50 && daysSinceLastActivity < 7)
            return "Çok aktif";
        else if (totalActivity > 20 && daysSinceLastActivity < 14)
            return "Aktif";
        else if (totalActivity > 5)
            return "Orta";
        else
            return "Az aktif";
    }

    private string DetermineTrendDirection(string keyword, int days)
    {
        // مقارنة بسيطة مع الفترة السابقة
        var currentPeriodStart = DateTime.UtcNow.AddDays(-days);
        var previousPeriodStart = DateTime.UtcNow.AddDays(-days * 2);

        var currentCount = _context.Articles
            .Where(a => a.PublishedAt >= currentPeriodStart && 
                       (a.Title.Contains(keyword) || a.Content.Contains(keyword)))
            .Count();

        var previousCount = _context.Articles
            .Where(a => a.PublishedAt >= previousPeriodStart && 
                       a.PublishedAt < currentPeriodStart &&
                       (a.Title.Contains(keyword) || a.Content.Contains(keyword)))
            .Count();

        if (currentCount > previousCount * 1.2)
            return "Yükselen";
        else if (currentCount < previousCount * 0.8)
            return "Düşen";
        else
            return "Sabit";
    }

    private double CalculateViralityScore(Article article, ArticlePerformanceDto prediction)
    {
        double score = 0;

        // عدد الكلمات المثالي
        var wordCount = article.Content.Split(' ').Length;
        if (wordCount >= 500 && wordCount <= 1500)
            score += 20;
        else if (wordCount >= 300)
            score += 10;

        // جودة العنوان
        if (article.Title.Length >= 30 && article.Title.Length <= 70)
            score += 15;

        // التنبؤ بالتفاعل
        if (prediction.PredictedViews > 200)
            score += 25;
        else if (prediction.PredictedViews > 100)
            score += 15;

        // سمعة الكاتب
        var authorFactor = prediction.Factors.GetValueOrDefault("authorReputation", 1.0);
        score += authorFactor * 20;

        // المحتوى الغني
        if (article.Content.Contains("<img") || article.Content.Contains("!["))
            score += 10;

        if (article.Content.Contains("http"))
            score += 10;

        return Math.Min(100, score);
    }

    private List<string> GeneratePerformanceRecommendations(Article article, ArticlePerformanceDto prediction)
    {
        var recommendations = new List<string>();

        if (prediction.ViralityScore < 50)
        {
            recommendations.Add("Başlığı daha çekici hale getirin");
            recommendations.Add("Görsel ve görsel içerik ekleyin");
        }

        var wordCount = article.Content.Split(' ').Length;
        if (wordCount < 500)
            recommendations.Add("Daha fazla ayrıntı ve içerik ekleyin");
        else if (wordCount > 2000)
            recommendations.Add("İçeriği bölümlere ayırmayı deneyin");

        if (prediction.PredictedViews < 100)
            recommendations.Add("Makaleyi sosyal medyada paylaşın");

        if (!recommendations.Any())
            recommendations.Add("Makale iyi, aynı kalitede devam edin");

        return recommendations;
    }
}
