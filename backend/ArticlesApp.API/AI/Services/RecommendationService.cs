using ArticlesApp.API.Data;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using Microsoft.EntityFrameworkCore;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// نظام التوصيات الذكي
/// </summary>
public class RecommendationService : IRecommendationService
{
    private readonly ApplicationDbContext _context;
    private readonly ILogger<RecommendationService> _logger;

    public RecommendationService(ApplicationDbContext context, ILogger<RecommendationService> logger)
    {
        _context = context;
        _logger = logger;
    }

    public async Task<List<ArticleDto>> GetPersonalizedRecommendationsAsync(string userId, int count = 10)
    {
        try
        {
            // الحصول على اهتمامات المستخدم
            var userInterests = await GetUserInterestsAsync(userId);

            // جلب المقالات المنشورة
            var query = _context.Articles
                .Include(a => a.Author)
                .Include(a => a.Reactions)
                .Include(a => a.Comments)
                .Where(a => a.Status == ArticleStatus.Published && a.Visibility == ArticleVisibility.Public)
                .Where(a => a.AuthorId != userId); // استبعاد مقالات المستخدم نفسه

            // إذا كان لدينا اهتمامات، نبحث عن مقالات مشابهة
            if (userInterests.Any())
            {
                // استخدم ILike (غير حساس لحالة الأحرف) والمدعوم من Npgsql بدل ToLower+Like
                query = query.Where(a =>
                    userInterests.Any(interest =>
                        EF.Functions.ILike(a.Title ?? string.Empty, $"%{interest}%") ||
                        EF.Functions.ILike(a.Content ?? string.Empty, $"%{interest}%")
                    )
                );
            }

            var articles = await query
                .OrderByDescending(a => a.PublishedAt)
                .Take(count)
                .ToListAsync();

            var articleDtos = articles.Select(a => new ArticleDto
            {
                Id = a.Id,
                Title = a.Title,
                Slug = a.Slug,
                Summary = a.Excerpt,
                Content = a.Content,
                FeaturedImage = null,
                AuthorId = a.AuthorId,
                AuthorName = a.Author?.DisplayName ?? a.Author?.UserName ?? "Unknown",
                Status = a.Status.ToString(),
                PublishedAt = a.PublishedAt,
                ViewCount = a.ViewCount,
                LikeCount = a.Reactions?.Count(r => r.Type == ReactionType.Like) ?? 0,
                CommentCount = a.Comments?.Count ?? 0,
                CreatedAt = a.CreatedAt,
                UpdatedAt = a.UpdatedAt
            }).ToList();

            // إذا لم نجد كفاية، نضيف مقالات رائجة
            if (articleDtos.Count < count)
            {
                var remaining = count - articleDtos.Count;
                var trending = await GetTrendingArticlesAsync(remaining);
                articleDtos.AddRange(trending.Where(t => !articleDtos.Any(a => a.Id == t.Id)));
            }

            return articleDtos.Take(count).ToList();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على التوصيات المخصصة");
            return new List<ArticleDto>();
        }
    }

    public async Task<List<ArticleDto>> GetSimilarArticlesAsync(int articleId, int count = 5)
    {
        try
        {
            // جلب المقال الأصلي
            var article = await _context.Articles
                .FirstOrDefaultAsync(a => a.Id == articleId);

            if (article == null)
                return new List<ArticleDto>();

            // استخراج كلمات مفتاحية من العنوان والمحتوى
            var keywords = ExtractKeywords(article.Title + " " + article.Content);

            // البحث عن مقالات مشابهة
            var similarArticles = await _context.Articles
                .Include(a => a.Author)
                .Include(a => a.Reactions)
                .Include(a => a.Comments)
                .Where(a => a.Id != articleId && a.Status == ArticleStatus.Published && a.Visibility == ArticleVisibility.Public)
                .Where(a => keywords.Any(k =>
                    EF.Functions.ILike(a.Title ?? string.Empty, $"%{k}%") ||
                    EF.Functions.ILike(a.Content ?? string.Empty, $"%{k}%")
                ))
                .OrderByDescending(a => a.ViewCount)
                .Take(count)
                .Select(a => new ArticleDto
                {
                    Id = a.Id,
                    Title = a.Title,
                    Slug = a.Slug,
                    Summary = a.Excerpt,
                    Content = a.Content,
                    FeaturedImage = null,
                    AuthorId = a.AuthorId,
                    AuthorName = a.Author.DisplayName ?? "كاتب",
                    Status = a.Status.ToString(),
                    PublishedAt = a.PublishedAt,
                    ViewCount = a.ViewCount,
                    LikeCount = a.Reactions.Count(r => r.Type == ReactionType.Like),
                    CommentCount = a.Comments.Count,
                    CreatedAt = a.CreatedAt,
                    UpdatedAt = a.UpdatedAt
                })
                .ToListAsync();

            return similarArticles;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على المقالات المشابهة");
            return new List<ArticleDto>();
        }
    }

    public async Task<List<ArticleDto>> GetTrendingArticlesAsync(int count = 10)
    {
        try
        {
            // حساب النقاط بناءً على المشاهدات والإعجابات والتعليقات
            var trendingArticles = await _context.Articles
                .Include(a => a.Author)
                .Include(a => a.Reactions)
                .Include(a => a.Comments)
                .Where(a => a.Status == ArticleStatus.Published && a.Visibility == ArticleVisibility.Public)
                .Where(a => a.PublishedAt >= DateTime.UtcNow.AddDays(-30)) // آخر 30 يوم
                .OrderByDescending(a => 
                    (a.ViewCount * 1) + 
                    (a.Reactions.Count(r => r.Type == ReactionType.Like) * 3) + 
                    (a.Comments.Count * 5)
                )
                .Take(count)
                .Select(a => new ArticleDto
                {
                    Id = a.Id,
                    Title = a.Title,
                    Slug = a.Slug,
                    Summary = a.Excerpt,
                    Content = a.Content,
                    FeaturedImage = null,
                    AuthorId = a.AuthorId,
                    AuthorName = a.Author.DisplayName ?? "كاتب",
                    Status = a.Status.ToString(),
                    PublishedAt = a.PublishedAt,
                    ViewCount = a.ViewCount,
                    LikeCount = a.Reactions.Count(r => r.Type == ReactionType.Like),
                    CommentCount = a.Comments.Count,
                    CreatedAt = a.CreatedAt,
                    UpdatedAt = a.UpdatedAt
                })
                .ToListAsync();

            return trendingArticles;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على المقالات الرائجة");
            return new List<ArticleDto>();
        }
    }

    public async Task UpdateUserPreferencesAsync(string userId, int articleId, UserAction action)
    {
        try
        {
            // في المستقبل، يمكن حفظ هذه البيانات في جدول منفصل
            // لتحليل سلوك المستخدم وتحسين التوصيات
            
            _logger.LogInformation(
                "تحديث تفضيلات المستخدم: UserId={UserId}, ArticleId={ArticleId}, Action={Action}",
                userId, articleId, action);

            await Task.CompletedTask;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في تحديث تفضيلات المستخدم");
        }
    }

    public async Task<List<string>> GetUserInterestsAsync(string userId)
    {
        try
        {
            // تحليل المقالات التي قرأها أو تفاعل معها المستخدم
            var userArticles = await _context.Articles
                .Where(a => a.AuthorId == userId)
                .Select(a => a.Title + " " + a.Content)
                .ToListAsync();

            var userReactions = await _context.Reactions
                .Include(r => r.Article)
                .Where(r => r.UserId == userId)
                .Select(r => r.Article.Title + " " + r.Article.Content)
                .ToListAsync();

            var userComments = await _context.Comments
                .Include(c => c.Article)
                .Where(c => c.UserId == userId)
                .Select(c => c.Article.Title + " " + c.Article.Content)
                .ToListAsync();

            // دمج كل المحتوى
            var allContent = string.Join(" ", userArticles.Concat(userReactions).Concat(userComments));

            // استخراج الكلمات المفتاحية
            var interests = ExtractKeywords(allContent);

            return interests.Take(10).ToList();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في الحصول على اهتمامات المستخدم");
            return new List<string>();
        }
    }

    // Helper Methods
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
            "كان", "يكون", "هو", "هي", "أن", "إن", "لم", "لن", "قد", "كل", "بعض",
            "the", "and", "for", "are", "but", "not", "you", "all", "can", "her", "was",
            "one", "our", "out", "day", "get", "has", "him", "his", "how", "man", "new"
        };
        return commonWords.Contains(word);
    }
}
