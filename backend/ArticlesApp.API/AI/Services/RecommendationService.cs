using ArticlesApp.API.Localization;
using ArticlesApp.API.Data;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// Akıllı öneri sistemi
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
            // Kullanıcının ilgi alanlarını getirir
            var userInterests = await GetUserInterestsAsync(userId);

            // Yayınlanmış makaleleri getir
            var query = _context.Articles
                .Include(a => a.Author)
                .Include(a => a.Reactions)
                .Include(a => a.Comments)
                .Where(a => a.Status == ArticleStatus.Published && a.Visibility == ArticleVisibility.Public)
                .Where(a => a.AuthorId != userId); // Kullanıcının kendi makalelerini hariç tut

            // İlgi alanları varsa benzer makaleleri ara
            if (userInterests.Any())
            {
                query = query.Where(MatchesAnyTerm(userInterests));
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

            // Yeterli sonuç yoksa popüler makaleler ekle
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
            _logger.LogError(ex, "Kişisel öneriler alınırken hata");
            return new List<ArticleDto>();
        }
    }

    public async Task<List<ArticleDto>> GetSimilarArticlesAsync(int articleId, int count = 5)
    {
        try
        {
            // Asıl makaleyi getir
            var article = await _context.Articles
                .FirstOrDefaultAsync(a => a.Id == articleId);

            if (article == null)
                return new List<ArticleDto>();

            // Başlık ve içerikten anahtar kelimeleri çıkar
            var keywords = ExtractKeywords(article.Title + " " + article.Content);

            // Benzer makaleleri arar
            var similarArticles = await _context.Articles
                .Include(a => a.Author)
                .Include(a => a.Reactions)
                .Include(a => a.Comments)
                .Where(a => a.Id != articleId && a.Status == ArticleStatus.Published && a.Visibility == ArticleVisibility.Public)
                .Where(MatchesAnyTerm(keywords))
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
                    AuthorName = a.Author.DisplayName ?? L.T("Yazar", "كاتب"),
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
            _logger.LogError(ex, "Benzer makaleler alınırken hata");
            return new List<ArticleDto>();
        }
    }

    public async Task<List<ArticleDto>> GetTrendingArticlesAsync(int count = 10)
    {
        try
        {
            // Puanı görüntülenme, beğeni ve yorumlara göre hesapla
            var trendingArticles = await _context.Articles
                .Include(a => a.Author)
                .Include(a => a.Reactions)
                .Include(a => a.Comments)
                .Where(a => a.Status == ArticleStatus.Published && a.Visibility == ArticleVisibility.Public)
                .Where(a => a.PublishedAt >= DateTime.UtcNow.AddDays(-30)) // Son 30 gün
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
                    AuthorName = a.Author.DisplayName ?? L.T("Yazar", "كاتب"),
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
            _logger.LogError(ex, "Popüler makaleler alınırken hata");
            return new List<ArticleDto>();
        }
    }

    public async Task<List<string>> GetUserInterestsAsync(string userId)
    {
        try
        {
            // Kullanıcının okuduğu veya etkileşimde bulunduğu makaleleri analiz et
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

            // Tüm içeriği birleştir
            var allContent = string.Join(" ", userArticles.Concat(userReactions).Concat(userComments));

            // Anahtar kelimeleri çıkarır
            var interests = ExtractKeywords(allContent);

            return interests.Take(10).ToList();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Kullanıcı ilgi alanları alınırken hata");
            return new List<string>();
        }
    }

    // Yardımcı metotlar
    private List<string> ExtractKeywords(string content)
    {
        if (string.IsNullOrWhiteSpace(content))
            return new List<string>();

        // Strip HTML first: otherwise tag fragments such as "<p>word" or "body</p>"
        // become "keywords" that match nearly every article.
        var plain = System.Text.RegularExpressions.Regex.Replace(content, "<[^>]+>", " ");
        plain = System.Net.WebUtility.HtmlDecode(plain);

        var keywords = plain
            .ToLowerInvariant()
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
            // Yaygın Türkçe kelimeler
            "ve", "bir", "bu", "şu", "için", "ile", "gibi", "daha", "çok", "olarak", "olan", "ama", "veya", "ancak", "kadar", "sonra", "önce", "her", "hem", "de", "da", "mi", "ne", "en", "o", "ki", "değil", "var", "yok",
            "the", "and", "for", "are", "but", "not", "you", "all", "can", "her", "was",
            "one", "our", "out", "day", "get", "has", "him", "his", "how", "man", "new"
        };
        return commonWords.Contains(word);
    }

    /// <summary>
    /// Builds "title or content contains any of the terms" as one SQL predicate
    /// (LOWER(col) LIKE '%term%' OR ...). A local list with EF.Functions.ILike inside
    /// Any() cannot be translated by EF Core, and ILike exists only on PostgreSQL,
    /// so the old query threw and recommendations were always empty.
    /// </summary>
    internal static Expression<Func<Article, bool>> MatchesAnyTerm(IEnumerable<string> terms)
    {
        var article = Expression.Parameter(typeof(Article), "a");
        var like = typeof(DbFunctionsExtensions).GetMethod(
            nameof(DbFunctionsExtensions.Like), new[] { typeof(DbFunctions), typeof(string), typeof(string) })!;
        var toLower = typeof(string).GetMethod(nameof(string.ToLower), Type.EmptyTypes)!;
        var functions = Expression.Constant(EF.Functions);

        Expression? body = null;
        var cleaned = terms
            .Select(t => new string(t.Where(c => c != '%' && c != '_' && c != '[' && c != '\\').ToArray()).Trim().ToLowerInvariant())
            .Where(t => t.Length > 1)
            .Distinct()
            .Take(10);
        foreach (var term in cleaned)
        {
            // A closure keeps the pattern a SQL parameter instead of an inline literal.
            var holder = new PatternHolder($"%{term}%");
            var pattern = Expression.Property(Expression.Constant(holder), nameof(PatternHolder.Value));
            foreach (var column in new[] { nameof(Article.Title), nameof(Article.Content) })
            {
                var lowered = Expression.Call(Expression.Property(article, column), toLower);
                var match = Expression.Call(like, functions, lowered, pattern);
                body = body == null ? match : Expression.OrElse(body, match);
            }
        }
        return Expression.Lambda<Func<Article, bool>>(body ?? Expression.Constant(false), article);
    }

    private sealed record PatternHolder(string Value);
}
