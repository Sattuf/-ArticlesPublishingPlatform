using ArticlesApp.API.Localization;
using ArticlesApp.API.Data;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using Microsoft.EntityFrameworkCore;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// Akıllı analiz servisi - ücretsiz sürüm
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

            // Okunan makaleleri analiz et (tepkilerden)
            var userReactions = await _context.Reactions
                .Include(r => r.Article)
                .ThenInclude(a => a.Author)
                .Where(r => r.UserId == userId)
                .ToListAsync();

            behavior.TotalArticlesRead = userReactions.Count;
            behavior.TotalLikes = userReactions.Count(r => r.Type == ReactionType.Like);

            // Yorumları analiz et
            var userComments = await _context.Comments
                .Include(c => c.Article)
                .Where(c => c.UserId == userId)
                .ToListAsync();

            behavior.TotalComments = userComments.Count;

            // Ortalama okuma süresini hesapla (kelime sayısına göre tahmini)
            var articlesRead = userReactions.Select(r => r.Article).ToList();
            if (articlesRead.Any())
            {
                var avgWords = articlesRead.Average(a => a.Content.Split(' ').Length);
                behavior.AverageReadingTime = avgWords / 200.0; // Dakikada 200 kelime
            }

            // İlgi alanlarını çıkar
            behavior.TopInterests = await ExtractUserInterests(userId);

            // Favori yazarlar
            behavior.FavoriteAuthors = userReactions
                .GroupBy(r => r.Article.Author.DisplayName ?? r.Article.Author.UserName)
                .OrderByDescending(g => g.Count())
                .Take(5)
                .Select(g => g.Key ?? "Unknown")
                .ToList();

            // Etkinlik düzeyi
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
            _logger.LogError(ex, "Kullanıcı davranışı analiz edilirken hata");
            throw;
        }
    }

    public async Task<List<TrendDto>> PredictTrendsAsync(int days = 7)
    {
        try
        {
            var startDate = DateTime.UtcNow.AddDays(-days);

            // Son makaleleri getir
            var recentArticles = await _context.Articles
                .Where(a => a.PublishedAt >= startDate && a.Status == ArticleStatus.Published && a.Visibility == ArticleVisibility.Public)
                .Include(a => a.Reactions)
                .Include(a => a.Comments)
                .ToListAsync();

            // Anahtar kelimeleri çıkar ve etkileşimi hesapla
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

            // Popülerlik puanını hesapla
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
            _logger.LogError(ex, "Eğilimler tahmin edilirken hata");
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
                throw new ArgumentException(L.T("Makale bulunamadı", "المقال غير موجود"));

            var prediction = new ArticlePerformanceDto
            {
                ArticleId = articleId,
                Factors = new Dictionary<string, double>()
            };

            // Etkenleri analiz et
            var wordCount = article.Content.Split(' ').Length;
            var titleLength = article.Title.Length;

            // Görüntülenmeyi tahmin et
            var baseViews = 100;
            var wordCountFactor = 1.0;
            
            if (wordCount >= 500 && wordCount <= 1500)
                wordCountFactor = 1.5;
            else if (wordCount > 1500)
                wordCountFactor = 1.2;

            // Yazarın geçmiş performansı
            var authorAvgViews = await _context.Articles
                .Where(a => a.AuthorId == article.AuthorId && a.ViewCount > 0 && a.Id != articleId)
                .AverageAsync(a => (double?)a.ViewCount) ?? 100;

            prediction.PredictedViews = (int)(baseViews * wordCountFactor + (authorAvgViews * 0.3));
            prediction.Factors["wordCount"] = wordCountFactor;
            prediction.Factors["authorReputation"] = authorAvgViews / 100;

            // Beğenileri tahmin et (görüntülenmenin %5-10'u)
            prediction.PredictedLikes = (int)(prediction.PredictedViews * 0.07);

            // Yorumları tahmin et (görüntülenmenin %1-3'ü)
            prediction.PredictedComments = (int)(prediction.PredictedViews * 0.02);

            // Yayılma puanını hesapla
            prediction.ViralityScore = CalculateViralityScore(article, prediction);

            // Performans düzeyi
            prediction.PerformanceLevel = prediction.ViralityScore switch
            {
                >= 80 => L.T("Mükemmel", "ممتاز"),
                >= 60 => L.T("İyi", "جيد"),
                >= 40 => L.T("Orta", "متوسط"),
                _ => L.T("Zayıf", "ضعيف")
            };

            // Öneriler
            prediction.Recommendations = GeneratePerformanceRecommendations(article, prediction);

            return prediction;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Makale performansı tahmin edilirken hata");
            throw;
        }
    }

    public async Task<List<ContentInsightDto>> GetContentInsightsAsync()
    {
        try
        {
            var insights = new List<ContentInsightDto>();

            // Eğilimleri analiz et
            var trends = await PredictTrendsAsync(7);
            if (trends.Any())
            {
                var topTrend = trends.First();
                insights.Add(new ContentInsightDto
                {
                    Title = L.T($"Popüler konu: {topTrend.Keyword}", $"الموضوع الرائج: {topTrend.Keyword}"),
                    Description = L.T($"Bu konu {topTrend.Frequency} kez geçti, toplam etkileşim {topTrend.TotalEngagement}", $"تم ذكر هذا الموضوع {topTrend.Frequency} مرة مع تفاعل إجمالي {topTrend.TotalEngagement}"),
                    Type = "trend",
                    Category = L.T("İçerik", "محتوى"),
                    Impact = topTrend.TrendScore / 100,
                    ActionItems = new List<string>
                    {
                        L.T($"{topTrend.Keyword} hakkında bir makale yazın", $"اكتب مقالاً عن {topTrend.Keyword}"),
                        L.T("Bu konuya olan güncel ilgiden yararlanın", "استفد من الاهتمام الحالي بهذا الموضوع")
                    },
                    GeneratedAt = DateTime.UtcNow
                });
            }

            // Son makalelerin performansını analiz et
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
                    Title = L.T("Son makalelerin performansı", "أداء المقالات الأخيرة"),
                    Description = L.T($"Ortalama görüntülenme: {avgViews:F0}", $"متوسط المشاهدات: {avgViews:F0} مشاهدة"),
                    Type = "opportunity",
                    Category = L.T("Performans", "أداء"),
                    Impact = 0.7,
                    ActionItems = new List<string>
                    {
                        L.T("İçerik kalitesini koruyun", "حافظ على جودة المحتوى"),
                        L.T("Yoğun saatlerde yayınlayın", "انشر في أوقات الذروة")
                    },
                    GeneratedAt = DateTime.UtcNow
                });
            }

            // Uyarı: düşük performanslı makaleler
            var poorPerformingArticles = await _context.Articles
                .Where(a => a.PublishedAt >= DateTime.UtcNow.AddDays(-30) && a.ViewCount < 50)
                .CountAsync();

            if (poorPerformingArticles > 5)
            {
                insights.Add(new ContentInsightDto
                {
                    Title = L.T("Uyarı: düşük performanslı makaleler", "تحذير: مقالات بأداء ضعيف"),
                    Description = L.T($"{poorPerformingArticles} makale 50'den az görüntülendi", $"{poorPerformingArticles} مقال حصل على أقل من 50 مشاهدة"),
                    Type = "warning",
                    Category = L.T("Performans", "أداء"),
                    Impact = 0.6,
                    ActionItems = new List<string>
                    {
                        L.T("Makale başlıklarını gözden geçirin", "راجع عناوين المقالات"),
                        L.T("SEO stratejinizi geliştirin", "حسّن استراتيجية SEO"),
                        L.T("Makaleleri sosyal medyada paylaşın", "شارك المقالات على وسائل التواصل")
                    },
                    GeneratedAt = DateTime.UtcNow
                });
            }

            return insights;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Öneriler alınırken hata");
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
            _logger.LogError(ex, "Anahtar kelimeler alınırken hata");
            throw;
        }
    }

    // Yardımcı metotlar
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
            "في", "من", "إلى", "على", "عن", "مع", "هذا", "هذه", "ذلك", "التي", "الذي",
            "كان", "يكون", "هو", "هي", "أن", "إن", "لم", "لن", "قد", "كل", "بعض", "عند",
            // Yaygın Türkçe kelimeler
            "ve", "bir", "bu", "şu", "için", "ile", "gibi", "daha", "çok", "olarak", "olan", "ama", "veya", "ancak", "kadar", "sonra", "önce", "her", "hem", "de", "da", "mi", "ne", "en", "o", "ki", "değil", "var", "yok",
            "the", "and", "for", "are", "but", "not", "you", "all", "can", "her", "was",
            "one", "our", "out", "day", "get", "has", "him", "his", "how", "man", "new"
        };
        return commonWords.Contains(word);
    }

    // Etkinlik düzeyini dilden bağımsız bir kod olarak döndürür; arayüz bunu seçili dile çevirir
    private string CalculateActivityLevel(UserBehaviorDto behavior)
    {
        var totalActivity = behavior.TotalArticlesRead + behavior.TotalLikes + behavior.TotalComments;
        var daysSinceLastActivity = (DateTime.UtcNow - behavior.LastActivity).Days;

        if (totalActivity > 50 && daysSinceLastActivity < 7)
            return "veryActive";
        else if (totalActivity > 20 && daysSinceLastActivity < 14)
            return "active";
        else if (totalActivity > 5)
            return "moderate";
        else
            return "low";
    }

    private string DetermineTrendDirection(string keyword, int days)
    {
        // Önceki dönemle basit karşılaştırma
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
            return L.T("Yükselen", "صاعد");
        else if (currentCount < previousCount * 0.8)
            return L.T("Düşen", "هابط");
        else
            return L.T("Sabit", "ثابت");
    }

    private double CalculateViralityScore(Article article, ArticlePerformanceDto prediction)
    {
        double score = 0;

        // İdeal kelime sayısı
        var wordCount = article.Content.Split(' ').Length;
        if (wordCount >= 500 && wordCount <= 1500)
            score += 20;
        else if (wordCount >= 300)
            score += 10;

        // Başlık kalitesi
        if (article.Title.Length >= 30 && article.Title.Length <= 70)
            score += 15;

        // Etkileşimi tahmin et
        if (prediction.PredictedViews > 200)
            score += 25;
        else if (prediction.PredictedViews > 100)
            score += 15;

        // Yazarın itibarı
        var authorFactor = prediction.Factors.GetValueOrDefault("authorReputation", 1.0);
        score += authorFactor * 20;

        // Zengin içerik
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
            recommendations.Add(L.T("Başlığı daha ilgi çekici hale getirin", "حسّن العنوان ليكون أكثر جاذبية"));
            recommendations.Add(L.T("Görseller ve görsel içerik ekleyin", "أضف صوراً ومحتوى بصري"));
        }

        var wordCount = article.Content.Split(' ').Length;
        if (wordCount < 500)
            recommendations.Add(L.T("Daha fazla ayrıntı ve içerik ekleyin", "أضف المزيد من التفاصيل والمحتوى"));
        else if (wordCount > 2000)
            recommendations.Add(L.T("İçeriği bölümlere ayırmayı deneyin", "حاول تقسيم المحتوى إلى أجزاء"));

        if (prediction.PredictedViews < 100)
            recommendations.Add(L.T("Makaleyi sosyal medyada paylaşın", "شارك المقال على وسائل التواصل الاجتماعي"));

        if (!recommendations.Any())
            recommendations.Add(L.T("Makale iyi, aynı kalitede devam edin", "المقال جيد، استمر في نفس الجودة"));

        return recommendations;
    }
}
