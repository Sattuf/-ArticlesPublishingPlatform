using ArticlesApp.API.Data;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Middleware;
using ArticlesApp.API.Models;
using Microsoft.EntityFrameworkCore;
using System.Linq.Expressions;
using System.Text.RegularExpressions;
using Ganss.Xss;


namespace ArticlesApp.API.Services;

public class ArticleService : IArticleService
{
    private const int MaxSeriesOrder = 10;

    private static readonly (char Turkish, char Ascii)[] TurkishLetters =
    {
        ('ı', 'i'), ('İ', 'i'), ('ş', 's'), ('Ş', 's'), ('ğ', 'g'), ('Ğ', 'g'),
        ('ü', 'u'), ('Ü', 'u'), ('ö', 'o'), ('Ö', 'o'), ('ç', 'c'), ('Ç', 'c')
    };

    private readonly ApplicationDbContext _context;
    private readonly IHtmlSanitizer _sanitizer;

    public ArticleService(ApplicationDbContext context, IHtmlSanitizer sanitizer)
    {
        _context = context;
        _sanitizer = sanitizer;
    }



    public async Task<(bool Success, string? Error, ArticleResponse? Article)> CreateArticleAsync(
        CreateArticleRequest request, string authorId, bool isAdmin)
    {
        var categoryError = await ValidateCategoryAsync(request.CategoryId);
        if (categoryError != null)
        {
            return (false, categoryError, null);
        }

        var (seriesError, seriesOrder) = await ResolveSeriesOrderAsync(null, request.SeriesId, request.SeriesOrder, authorId, isAdmin);
        if (seriesError != null)
        {
            return (false, seriesError, null);
        }

        var slug = await CreateUniqueSlugAsync(request.Slug, request.Title);

        var article = new Article
        {
            Title = request.Title,
            Slug = slug,
            Content = _sanitizer.Sanitize(request.Content ?? string.Empty), // Sanitize content
            Excerpt = _sanitizer.Sanitize(request.Excerpt ?? string.Empty), // Sanitize excerpt
            AuthorId = authorId,
            CategoryId = request.CategoryId,
            Status = request.Status,
            Visibility = request.Visibility,
            IsFeatured = isAdmin && request.IsFeatured
        };

        // Set PublishedAt if status is Published
        if (request.Status == ArticleStatus.Published)
        {
            article.PublishedAt = DateTime.UtcNow;
        }

        _context.Articles.Add(article);
        await _context.SaveChangesAsync();

        // Add tags
        if (request.Tags.Any())
        {
            await AddTagsToArticleAsync(article.Id, request.Tags);
        }

        await ApplySeriesAsync(article.Id, request.SeriesId, seriesOrder);

        var response = await GetArticleByIdAsync(article.Id);
        return (true, null, response);
    }

    public async Task<(bool Success, string? Error, ArticleResponse? Article)> UpdateArticleAsync(
        int id, UpdateArticleRequest request, string userId, bool isAdmin)
    {
        var article = await _context.Articles.FindAsync(id);
        if (article == null)
        {
            throw new KeyNotFoundException("Article not found");
        }

        if (article.AuthorId != userId && !isAdmin)
        {
            throw new ForbiddenException("You don't have permission to edit this article");
        }

        var categoryError = await ValidateCategoryAsync(request.CategoryId);
        if (categoryError != null)
        {
            return (false, categoryError, null);
        }

        var (seriesError, seriesOrder) = await ResolveSeriesOrderAsync(id, request.SeriesId, request.SeriesOrder, userId, isAdmin);
        if (seriesError != null)
        {
            return (false, seriesError, null);
        }

        article.Title = request.Title;
        article.Content = _sanitizer.Sanitize(request.Content ?? string.Empty); // Sanitize content
        article.Excerpt = _sanitizer.Sanitize(request.Excerpt ?? string.Empty); // Sanitize excerpt
        article.CategoryId = request.CategoryId;
        article.UpdatedAt = DateTime.UtcNow;
        article.VersionNumber++;

	        // Update status, visibility, and featured if provided
	        if (request.Status.HasValue)
	        {
	            article.Status = request.Status.Value;
	            // Set PublishedAt if changing to Published
	            if (request.Status.Value == ArticleStatus.Published && article.PublishedAt == null)
	            {
	                article.PublishedAt = DateTime.UtcNow;
	            }
	        }
	        if (request.Visibility.HasValue)
	        {
	            article.Visibility = request.Visibility.Value;
	        }
	        if (isAdmin && request.IsFeatured.HasValue)
	        {
	            article.IsFeatured = request.IsFeatured.Value;
	        }

        // Update tags
        var existingTags = await _context.ArticleTags
            .Where(at => at.ArticleId == id)
            .ToListAsync();
        _context.ArticleTags.RemoveRange(existingTags);
        await _context.SaveChangesAsync();

        if (request.Tags.Any())
        {
            await AddTagsToArticleAsync(id, request.Tags);
        }

        await ApplySeriesAsync(id, request.SeriesId, seriesOrder);
        await _context.SaveChangesAsync();

        var response = await GetArticleByIdAsync(id);
        return (true, null, response);
    }

    public async Task<(bool Success, string? Error)> UpdateArticleStatusAsync(
        int id, ArticleStatus status, string userId, bool isAdmin)
    {
        var article = await _context.Articles.FindAsync(id);
        if (article == null)
        {
            throw new KeyNotFoundException("Article not found");
        }

        if (article.AuthorId != userId && !isAdmin)
        {
            throw new ForbiddenException("You don't have permission to change this article's status");
        }

        article.Status = status;
        if (status == ArticleStatus.Published && article.PublishedAt == null)
        {
            article.PublishedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync();
        return (true, null);
    }

    public async Task<(bool Success, string? Error)> DeleteArticleAsync(int id, string userId, bool isAdmin)
    {
        var article = await _context.Articles.FindAsync(id);
        if (article == null)
        {
            throw new KeyNotFoundException("Article not found");
        }

        if (article.AuthorId != userId && !isAdmin)
        {
            throw new ForbiddenException("You don't have permission to delete this article");
        }

        article.IsDeleted = true;
        _context.ArticleSeriesItems.RemoveRange(
            await _context.ArticleSeriesItems.Where(i => i.ArticleId == id).ToListAsync());
        await _context.SaveChangesAsync();
        return (true, null);
    }

    public Task<ArticleResponse?> GetVisibleArticleByIdAsync(int id, string? viewerId, bool isAdmin)
    {
        return GetVisibleArticleAsync(a => a.Id == id, viewerId, isAdmin);
    }

    public Task<ArticleResponse?> GetVisibleArticleBySlugAsync(string slug, string? viewerId, bool isAdmin)
    {
        return GetVisibleArticleAsync(a => a.Slug == slug, viewerId, isAdmin);
    }

    public async Task<bool> CanViewArticleAsync(int id, string? viewerId, bool isAdmin)
    {
        var article = await _context.Articles
            .AsNoTracking()
            .Where(a => a.Id == id)
            .Select(a => new { a.AuthorId, a.Status, a.Visibility })
            .FirstOrDefaultAsync();

        return article != null
            && (isAdmin
                || article.AuthorId == viewerId
                || (article.Status == ArticleStatus.Published && article.Visibility == ArticleVisibility.Public));
    }

    private async Task<ArticleResponse?> GetArticleByIdAsync(int id)
    {
        var article = await ArticleDetails().FirstOrDefaultAsync(a => a.Id == id);
        return article == null ? null : MapToArticleResponse(article);
    }

    private async Task<ArticleResponse?> GetVisibleArticleAsync(
        Expression<Func<Article, bool>> predicate, string? viewerId, bool isAdmin)
    {
        var article = await ArticleDetails().FirstOrDefaultAsync(predicate);
        if (article == null) return null;

        var isOwner = article.AuthorId == viewerId;
        var isPublic = article.Status == ArticleStatus.Published && article.Visibility == ArticleVisibility.Public;
        if (!isPublic && !isOwner && !isAdmin) return null;

        // Only real readers count: the editor also loads articles through this path.
        if (isPublic && !isOwner)
        {
            article.ViewCount++;
            await _context.SaveChangesAsync();
        }

        return MapToArticleResponse(article);
    }

    private IQueryable<Article> ArticleDetails()
    {
        return _context.Articles
            .Include(a => a.Author)
            .Include(a => a.Category)
            .Include(a => a.ArticleTags).ThenInclude(at => at.Tag)
            .Include(a => a.Comments)
            .Include(a => a.Reactions)
            .Include(a => a.SeriesItems).ThenInclude(si => si.Series);
    }

    public async Task<(List<ArticleListItemResponse> Articles, int TotalCount)> GetArticlesAsync(
        int page = 1,
        int pageSize = 10,
        ArticleStatus? status = null,
        string? authorId = null,
        int? categoryId = null,
        string? searchQuery = null,
        string? viewerId = null,
        bool isAdmin = false)
    {
        var query = _context.Articles
            .Where(a => !a.IsDeleted)
            .Include(a => a.Author)
            .Include(a => a.Category)
            .Include(a => a.ArticleTags).ThenInclude(at => at.Tag)
            .Include(a => a.Comments)
	            .Include(a => a.Reactions)
	            .Include(a => a.SeriesItems).ThenInclude(si => si.Series)
	            .AsQueryable();

        // Unpublished and private articles are listed only to admins or to their owner asking for their own list.
        var isOwnList = viewerId != null && authorId == viewerId;
        if (!isAdmin && !isOwnList)
        {
            query = query.Where(a => a.Status == ArticleStatus.Published && a.Visibility == ArticleVisibility.Public);
        }

        if (status.HasValue)
        {
            query = query.Where(a => a.Status == status.Value);
        }

        if (!string.IsNullOrEmpty(authorId))
        {
            query = query.Where(a => a.AuthorId == authorId);
        }

        if (categoryId.HasValue)
        {
            query = query.Where(a => a.CategoryId == categoryId.Value);
        }

        if (!string.IsNullOrEmpty(searchQuery))
        {
            query = query.Where(a =>
                a.Title.Contains(searchQuery) ||
                a.Content.Contains(searchQuery) ||
                a.ArticleTags.Any(at => at.Tag.Name.Contains(searchQuery)));
        }

        var totalCount = await query.CountAsync();

        var articles = await query
            .OrderByDescending(a => a.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        var response = articles.Select(MapToArticleListItemResponse).ToList();
        return (response, totalCount);
    }

    private async Task AddTagsToArticleAsync(int articleId, List<string> tagNames)
    {
        var tags = tagNames
            .Select(name => name.Trim())
            .Select(name => (Name: name.Length > 50 ? name[..50] : name, Slug: Truncate(GenerateSlug(name), 60)))
            .Where(tag => tag.Slug.Length > 0)
            .DistinctBy(tag => tag.Slug);

        foreach (var (name, slug) in tags)
        {
            var tag = await _context.Tags.FirstOrDefaultAsync(t => t.Slug == slug);

            if (tag == null)
            {
                tag = new Tag { Name = name, Slug = slug };
                _context.Tags.Add(tag);
                await _context.SaveChangesAsync();
            }

            _context.ArticleTags.Add(new ArticleTag
            {
                ArticleId = articleId,
                TagId = tag.Id
            });
        }

        await _context.SaveChangesAsync();
    }

    private async Task<string> CreateUniqueSlugAsync(string? requestedSlug, string title)
    {
        var slug = Truncate(GenerateSlug(string.IsNullOrWhiteSpace(requestedSlug) ? title : requestedSlug), 240);

        // Deleted articles keep their slug in the unique index, so they must count as taken.
        var isTaken = slug.Length == 0
            || await _context.Articles.IgnoreQueryFilters().AnyAsync(a => a.Slug == slug);
        if (!isTaken)
        {
            return slug;
        }

        var suffix = Guid.NewGuid().ToString("N")[..8];
        return slug.Length == 0 ? $"article-{suffix}" : $"{slug}-{suffix}";
    }

    private async Task<string?> ValidateCategoryAsync(int? categoryId)
    {
        if (categoryId.HasValue && !await _context.Categories.AnyAsync(c => c.Id == categoryId.Value))
        {
            return "Kategori bulunamadı";
        }

        return null;
    }

    private async Task<(string? Error, int? Order)> ResolveSeriesOrderAsync(
        int? articleId, int? seriesId, int? requestedOrder, string userId, bool isAdmin)
    {
        if (!seriesId.HasValue)
        {
            return (null, null);
        }

        var series = await _context.ArticleSeries.FindAsync(seriesId.Value);
        if (series == null)
        {
            return ("Seri bulunamadı", null);
        }

        if (series.AuthorId != userId && !isAdmin)
        {
            return ("Size ait olmayan bir seriye ekleme yapamazsınız", null);
        }

        var items = await _context.ArticleSeriesItems
            .Where(i => i.SeriesId == seriesId.Value)
            .Select(i => new { i.ArticleId, i.Order })
            .ToListAsync();

        var otherOrders = items.Where(i => i.ArticleId != articleId).Select(i => i.Order).ToList();
        var order = requestedOrder
            ?? items.FirstOrDefault(i => i.ArticleId == articleId)?.Order
            ?? (otherOrders.Count == 0 ? 1 : otherOrders.Max() + 1);

        if (order < 1 || order > MaxSeriesOrder)
        {
            return ($"Makale sırası 1 ile {MaxSeriesOrder} arasında olmalıdır", null);
        }

        if (otherOrders.Contains(order))
        {
            return ("Seride bu sırada başka bir makale var", null);
        }

        return (null, order);
    }

    private async Task ApplySeriesAsync(int articleId, int? seriesId, int? order)
    {
        _context.ArticleSeriesItems.RemoveRange(
            await _context.ArticleSeriesItems.Where(i => i.ArticleId == articleId).ToListAsync());
        await _context.SaveChangesAsync();

        if (seriesId.HasValue && order.HasValue)
        {
            _context.ArticleSeriesItems.Add(new ArticleSeriesItem
            {
                ArticleId = articleId,
                SeriesId = seriesId.Value,
                Order = order.Value
            });
            await _context.SaveChangesAsync();
        }
    }

    private static int EstimateReadingMinutes(string html)
    {
        const int wordsPerMinute = 180;
        var text = Regex.Replace(html, "<[^>]+>", " ");
        var words = text.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries).Length;
        return Math.Max(1, (int)Math.Ceiling(words / (double)wordsPerMinute));
    }

    private static string Truncate(string value, int maxLength)
    {
        return value.Length > maxLength ? value[..maxLength].TrimEnd('-') : value;
    }

    private static string GenerateSlug(string text)
    {
        // Turkish letters have no case-insensitive ASCII form, so they are mapped before lower-casing.
        var slug = text;
        foreach (var (turkish, ascii) in TurkishLetters)
        {
            slug = slug.Replace(turkish, ascii);
        }

        slug = slug.ToLowerInvariant();
        slug = Regex.Replace(slug, @"[^a-z0-9\s-]", "");
        slug = Regex.Replace(slug, @"\s+", "-");
        slug = Regex.Replace(slug, @"-+", "-");
        return slug.Trim('-');
    }

    private static ArticleResponse MapToArticleResponse(Article article)
    {
	        var seriesItem = article.SeriesItems.FirstOrDefault();
	        var seriesInfo = seriesItem != null ? new ArticleSeriesResponse
	        {
	            Id = seriesItem.SeriesId,
	            Title = seriesItem.Series.Title,
	            Order = seriesItem.Order
	        } : null;

	        return new ArticleResponse
	        {
	            Id = article.Id,
	            Title = article.Title,
	            Slug = article.Slug,
	            Content = article.Content,
	            Excerpt = article.Excerpt,
	            Status = article.Status,
	            Visibility = article.Visibility,
	            IsFeatured = article.IsFeatured,
	            PublishedAt = article.PublishedAt,
	            CreatedAt = article.CreatedAt,
	            UpdatedAt = article.UpdatedAt,
	            ViewCount = article.ViewCount,
            ReadingMinutes = EstimateReadingMinutes(article.Content),
	            VersionNumber = article.VersionNumber,
            Author = new AuthorInfo
            {
                Id = article.Author.Id,
                DisplayName = article.Author.DisplayName ?? "Yazar",
                ProfilePictureUrl = article.Author.ProfilePictureUrl,
                Bio = article.Author.Bio,
                PromotedToAuthorAt = article.Author.PromotedToAuthorAt
            },
            Category = article.Category != null ? new CategoryInfo
            {
                Id = article.Category.Id,
                Name = article.Category.Name,
                Slug = article.Category.Slug
            } : null,
	            Tags = article.ArticleTags.Select(at => at.Tag.Name).ToList(),
	            CommentsCount = article.Comments.Count,
	            ReactionsCount = article.Reactions.Count,
	            SeriesInfo = seriesInfo
	        };
    }

    public async Task<(List<ArticleListItemResponse> Articles, int TotalCount)> GetArticlesByAuthorIdAsync(
        string authorId,
        int page = 1,
        int pageSize = 10)
    {
        var query = _context.Articles
            .Where(a => !a.IsDeleted && a.AuthorId == authorId && a.Status == ArticleStatus.Published && a.Visibility == ArticleVisibility.Public)
            .Include(a => a.Author)
            .Include(a => a.Category)
            .Include(a => a.ArticleTags).ThenInclude(at => at.Tag)
            .Include(a => a.Comments)
            .Include(a => a.Reactions)
            .Include(a => a.SeriesItems).ThenInclude(si => si.Series)
            .AsQueryable();

        var totalCount = await query.CountAsync();

        var articles = await query
            .OrderByDescending(a => a.PublishedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        var response = articles.Select(MapToArticleListItemResponse).ToList();
        return (response, totalCount);
    }

    private static ArticleListItemResponse MapToArticleListItemResponse(Article article)
    {
	        var seriesItem = article.SeriesItems.FirstOrDefault();
	        var seriesInfo = seriesItem != null ? new ArticleSeriesResponse
	        {
	            Id = seriesItem.SeriesId,
	            Title = seriesItem.Series.Title,
	            Order = seriesItem.Order
	        } : null;

	        return new ArticleListItemResponse
	        {
	            Id = article.Id,
	            Title = article.Title,
	            Slug = article.Slug,
	            Excerpt = article.Excerpt,
	            Status = article.Status,
	            Visibility = article.Visibility,
	            IsFeatured = article.IsFeatured,
	            PublishedAt = article.PublishedAt,
	            CreatedAt = article.CreatedAt,
	            ViewCount = article.ViewCount,
            ReadingMinutes = EstimateReadingMinutes(article.Content),
            Author = new AuthorInfo
            {
                Id = article.Author.Id,
                DisplayName = article.Author.DisplayName ?? "Yazar",
                ProfilePictureUrl = article.Author.ProfilePictureUrl,
                Bio = article.Author.Bio,
                PromotedToAuthorAt = article.Author.PromotedToAuthorAt
            },
            Category = article.Category != null ? new CategoryInfo
            {
                Id = article.Category.Id,
                Name = article.Category.Name,
                Slug = article.Category.Slug
            } : null,
	            Tags = article.ArticleTags.Select(at => at.Tag.Name).ToList(),
	            CommentsCount = article.Comments.Count,
	            ReactionsCount = article.Reactions.Count,
	            SeriesInfo = seriesInfo
	        };
    }
}
