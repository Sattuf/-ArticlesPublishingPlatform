using ArticlesApp.API.Localization;
using ArticlesApp.API.Data;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using Microsoft.EntityFrameworkCore;
using System.Diagnostics;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// Akıllı arama motorunun uygulaması
/// </summary>
public class AISearchService : IAISearchService
{
    private readonly ApplicationDbContext _context;
    private readonly ILogger<AISearchService> _logger;

    public AISearchService(ApplicationDbContext context, ILogger<AISearchService> logger)
    {
        _context = context;
        _logger = logger;
    }

    public async Task<SearchResultsDto> SemanticSearchAsync(string query, int page = 1, int pageSize = 10)
    {
        (page, pageSize) = PaginationLimits.Normalize(page, pageSize);
        var stopwatch = Stopwatch.StartNew();
        
        try
        {
            // Sorguyu temizle ve çözümle
            var cleanQuery = query.Trim().ToLower();
            var keywords = ExtractKeywordsFromQuery(cleanQuery);

            // Veritabanında ara
            var articlesQuery = _context.Articles
                .Include(a => a.Author)
                .Include(a => a.Reactions)
                .Where(a => a.Status == ArticleStatus.Published && a.Visibility == ArticleVisibility.Public);

            // Başlıkta ve içerikte ara
            if (!string.IsNullOrEmpty(cleanQuery))
            {
                articlesQuery = articlesQuery.Where(a =>
                    EF.Functions.Like(a.Title.ToLower(), $"%{cleanQuery}%") ||
                    EF.Functions.Like(a.Content.ToLower(), $"%{cleanQuery}%") ||
                    (a.Excerpt != null && EF.Functions.Like(a.Excerpt.ToLower(), $"%{cleanQuery}%"))
                );
            }

            // Toplam sayıyı hesapla
            var totalCount = await articlesQuery.CountAsync();

            // Sonuçları sayfalama ile getir
            var articlesData = await articlesQuery
                .OrderByDescending(a => a.PublishedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(a => new
                {
                    a.Id,
                    a.Title,
                    a.Slug,
                    a.Excerpt,
                    a.Content,
                    AuthorName = a.Author.DisplayName ?? L.T("Yazar", "كاتب"),
                    a.PublishedAt,
                    a.ViewCount,
                    LikeCount = a.Reactions.Count(r => r.Type == ReactionType.Like)
                })
                .ToListAsync();

            // Sonuçları bellekte işle
            var articles = articlesData.Select(a => new ArticleSearchResultDto
            {
                Id = a.Id,
                Title = a.Title,
                Slug = a.Slug,
                Summary = a.Excerpt ?? string.Empty,
                AuthorName = a.AuthorName,
                PublishedAt = a.PublishedAt ?? DateTime.UtcNow,
                ViewCount = a.ViewCount,
                LikeCount = a.LikeCount,
                RelevanceScore = CalculateRelevanceScore(a.Title, a.Content, keywords),
                HighlightedSnippets = ExtractSnippets(a.Content, keywords, 2),
                Tags = new List<string>()
            }).OrderByDescending(a => a.RelevanceScore).ToList();

            stopwatch.Stop();

            return new SearchResultsDto
            {
                Results = articles,
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize,
                Query = query,
                SearchTime = stopwatch.ElapsedMilliseconds
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Anlamsal aramada hata");
            throw;
        }
    }

    public async Task<List<string>> GetSmartSuggestionsAsync(string partialQuery)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(partialQuery) || partialQuery.Length < 2)
                return new List<string>();

            var cleanQuery = partialQuery.Trim().ToLower();

            // Başlıklarda ara
            var titleSuggestions = await _context.Articles
                .Where(a => a.Status == ArticleStatus.Published && a.Visibility == ArticleVisibility.Public &&
                           EF.Functions.Like(a.Title.ToLower(), $"%{cleanQuery}%"))
                .Select(a => a.Title)
                .Distinct()
                .Take(5)
                .ToListAsync();

            // Yaygın önerileri ekle (ileride geliştirilebilir)
            var suggestions = titleSuggestions.ToList();

            return suggestions;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Öneriler alınırken hata");
            return new List<string>();
        }
    }

    public async Task<List<string>> ExtractKeywordsAsync(string content)
    {
        try
        {
            // Anahtar kelime çıkarmak için basit algoritma
            // Doğal dil işleme kütüphaneleriyle geliştirilebilir
            
            var words = content
                .ToLower()
                .Split(new[] { ' ', '\n', '\r', '.', ',', '!', '?', ';', ':', '-' }, 
                       StringSplitOptions.RemoveEmptyEntries)
                .Where(w => w.Length > 3) // Kısa kelimeleri yok say
                .GroupBy(w => w)
                .OrderByDescending(g => g.Count())
                .Take(10)
                .Select(g => g.Key)
                .ToList();

            return await Task.FromResult(words);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Anahtar kelimeler çıkarılırken hata");
            return new List<string>();
        }
    }

    public async Task<SearchResultsDto> AdvancedSearchAsync(AdvancedSearchDto searchParams)
    {
        (searchParams.Page, searchParams.PageSize) = PaginationLimits.Normalize(searchParams.Page, searchParams.PageSize);
        var stopwatch = Stopwatch.StartNew();
        
        try
        {
            var query = _context.Articles
                .Include(a => a.Author)
                .Include(a => a.Reactions)
                .Where(a => a.Status == ArticleStatus.Published && a.Visibility == ArticleVisibility.Public);

            // Filtreleri uygula
            if (!string.IsNullOrEmpty(searchParams.Query))
            {
                var cleanQuery = searchParams.Query.ToLower();
                query = query.Where(a =>
                    EF.Functions.Like(a.Title.ToLower(), $"%{cleanQuery}%") ||
                    EF.Functions.Like(a.Content.ToLower(), $"%{cleanQuery}%")
                );
            }

            if (!string.IsNullOrEmpty(searchParams.AuthorId))
            {
                query = query.Where(a => a.AuthorId == searchParams.AuthorId);
            }

            if (searchParams.FromDate.HasValue)
            {
                query = query.Where(a => a.PublishedAt >= searchParams.FromDate.Value);
            }

            if (searchParams.ToDate.HasValue)
            {
                query = query.Where(a => a.PublishedAt <= searchParams.ToDate.Value);
            }

            if (searchParams.MinViewCount.HasValue)
            {
                query = query.Where(a => a.ViewCount >= searchParams.MinViewCount.Value);
            }

            if (searchParams.MinLikeCount.HasValue)
            {
                query = query.Where(a => a.Reactions.Count(r => r.Type == ReactionType.Like) >= searchParams.MinLikeCount.Value);
            }

            // Sıralama
            query = searchParams.SortBy switch
            {
                SearchSortBy.PublishedDate => query.OrderByDescending(a => a.PublishedAt),
                SearchSortBy.ViewCount => query.OrderByDescending(a => a.ViewCount),
                SearchSortBy.LikeCount => query.OrderByDescending(a => a.Reactions.Count(r => r.Type == ReactionType.Like)),
                SearchSortBy.Title => query.OrderBy(a => a.Title),
                _ => query.OrderByDescending(a => a.PublishedAt)
            };

            var totalCount = await query.CountAsync();

            var articles = await query
                .Skip((searchParams.Page - 1) * searchParams.PageSize)
                .Take(searchParams.PageSize)
                .Select(a => new ArticleSearchResultDto
                {
                    Id = a.Id,
                    Title = a.Title,
                    Slug = a.Slug,
                    Summary = a.Excerpt ?? string.Empty,
                    AuthorName = a.Author.DisplayName ?? L.T("Yazar", "كاتب"),
                    PublishedAt = a.PublishedAt ?? DateTime.UtcNow,
                    ViewCount = a.ViewCount,
                    LikeCount = a.Reactions.Count(r => r.Type == ReactionType.Like),
                    RelevanceScore = 1.0,
                    Tags = new List<string>()
                })
                .ToListAsync();

            stopwatch.Stop();

            return new SearchResultsDto
            {
                Results = articles,
                TotalCount = totalCount,
                Page = searchParams.Page,
                PageSize = searchParams.PageSize,
                Query = searchParams.Query,
                SearchTime = stopwatch.ElapsedMilliseconds
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Gelişmiş aramada hata");
            throw;
        }
    }

    // Yardımcı metotlar
    private List<string> ExtractKeywordsFromQuery(string query)
    {
        return query
            .Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Where(w => w.Length > 2)
            .ToList();
    }

    private double CalculateRelevanceScore(string title, string content, List<string> keywords)
    {
        if (!keywords.Any()) return 0.5;

        double score = 0;
        var titleLower = title.ToLower();
        var contentLower = content.ToLower();

        foreach (var keyword in keywords)
        {
            // Başlığa daha yüksek ağırlık
            if (titleLower.Contains(keyword))
                score += 3.0;

            // İçeriğe daha düşük ağırlık
            var contentMatches = CountOccurrences(contentLower, keyword);
            score += contentMatches * 0.5;
        }

        // Sonucu 0 ile 1 arasına normalleştir
        return Math.Min(score / (keywords.Count * 5), 1.0);
    }

    private int CountOccurrences(string text, string keyword)
    {
        int count = 0;
        int index = 0;
        while ((index = text.IndexOf(keyword, index)) != -1)
        {
            count++;
            index += keyword.Length;
        }
        return count;
    }

    private List<string> ExtractSnippets(string content, List<string> keywords, int maxSnippets)
    {
        var snippets = new List<string>();
        var contentLower = content.ToLower();

        foreach (var keyword in keywords.Take(maxSnippets))
        {
            var index = contentLower.IndexOf(keyword);
            if (index != -1)
            {
                var start = Math.Max(0, index - 50);
                var length = Math.Min(150, content.Length - start);
                var snippet = content.Substring(start, length);
                
                if (start > 0) snippet = "..." + snippet;
                if (start + length < content.Length) snippet += "...";
                
                snippets.Add(snippet);
            }

            if (snippets.Count >= maxSnippets) break;
        }

        return snippets;
    }
}
