using ArticlesApp.API.Localization;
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

        // Makale, etiketleri ve serideki yeri ya birlikte kaydedilir ya da hiç kaydedilmez.
        await using var transaction = await _context.Database.BeginTransactionAsync();

        var article = new Article
        {
            Title = request.Title,
            Slug = slug,
            Content = _sanitizer.Sanitize(request.Content ?? string.Empty), // İçeriği temizle
            Excerpt = _sanitizer.Sanitize(request.Excerpt ?? string.Empty), // Özeti temizle
            AuthorId = authorId,
            CategoryId = request.CategoryId,
            Status = request.Status,
            Visibility = request.Visibility,
            IsFeatured = isAdmin && request.IsFeatured
        };

        // Durum Yayınlandı ise PublishedAt değerini ata
        if (request.Status == ArticleStatus.Published)
        {
            article.PublishedAt = DateTime.UtcNow;
        }

        _context.Articles.Add(article);
        await _context.SaveChangesAsync();

        // Etiketleri ekle
        if (request.Tags.Any())
        {
            await AddTagsToArticleAsync(article.Id, request.Tags);
        }

        await ApplySeriesAsync(article.Id, request.SeriesId, seriesOrder);
        await transaction.CommitAsync();

        var response = await GetArticleByIdAsync(article.Id);
        return (true, null, response);
    }

    public async Task<(bool Success, string? Error, ArticleResponse? Article)> UpdateArticleAsync(
        int id, UpdateArticleRequest request, string userId, bool isAdmin)
    {
        var article = await _context.Articles.FindAsync(id);
        if (article == null)
        {
            throw new KeyNotFoundException(L.T("Makale bulunamadı", "المقال غير موجود"));
        }

        if (article.AuthorId != userId && !isAdmin)
        {
            throw new ForbiddenException(L.T("Bu makaleyi düzenleme yetkiniz yok", "ليس لديك صلاحية لتعديل هذا المقال"));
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

        await using var transaction = await _context.Database.BeginTransactionAsync();

        article.Title = request.Title;
        article.Content = _sanitizer.Sanitize(request.Content ?? string.Empty); // İçeriği temizle
        article.Excerpt = _sanitizer.Sanitize(request.Excerpt ?? string.Empty); // Özeti temizle
        article.CategoryId = request.CategoryId;
        article.UpdatedAt = DateTime.UtcNow;
        article.VersionNumber++;

	        // Gönderildiyse durumu, görünürlüğü ve öne çıkarma bilgisini güncelle
	        if (request.Status.HasValue)
	        {
	            article.Status = request.Status.Value;
	            // Yayınlandı durumuna geçiyorsa PublishedAt değerini ata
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

        // Etiketleri güncelle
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
        await transaction.CommitAsync();

        var response = await GetArticleByIdAsync(id);
        return (true, null, response);
    }

    public async Task<(bool Success, string? Error)> UpdateArticleStatusAsync(
        int id, ArticleStatus status, string userId, bool isAdmin)
    {
        var article = await _context.Articles.FindAsync(id);
        if (article == null)
        {
            throw new KeyNotFoundException(L.T("Makale bulunamadı", "المقال غير موجود"));
        }

        if (article.AuthorId != userId && !isAdmin)
        {
            throw new ForbiddenException(L.T("Bu makalenin durumunu değiştirme yetkiniz yok", "ليس لديك صلاحية لتغيير حالة هذا المقال"));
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
            throw new KeyNotFoundException(L.T("Makale bulunamadı", "المقال غير موجود"));
        }

        if (article.AuthorId != userId && !isAdmin)
        {
            throw new ForbiddenException(L.T("Bu makaleyi silme yetkiniz yok", "ليس لديك صلاحية لحذف هذا المقال"));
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

        // Yalnızca gerçek okuyucular sayılır: düzenleyici de makaleleri bu yoldan yükler.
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

        // Yayınlanmamış ve gizli makaleler yalnızca yöneticilere veya kendi listesini isteyen sahibine gösterilir.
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

        // Silinen makaleler slug değerini benzersiz dizinde tutar; bu yüzden dolu sayılmalıdır.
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
            return L.T("Kategori bulunamadı", "التصنيف غير موجود");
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
            return (L.T("Seri bulunamadı", "السلسلة غير موجودة"), null);
        }

        if (series.AuthorId != userId && !isAdmin)
        {
            return (L.T("Size ait olmayan bir seriye ekleme yapamazsınız", "لا يمكنك الإضافة إلى سلسلة لا تملكها"), null);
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
            return (L.T($"Makale sırası 1 ile {MaxSeriesOrder} arasında olmalıdır", $"ترتيب المقال يجب أن يكون بين 1 و{MaxSeriesOrder}"), null);
        }

        if (otherOrders.Contains(order))
        {
            return (L.T("Seride bu sırada başka bir makale zaten var", "يوجد مقال آخر بهذا الترتيب في السلسلة"), null);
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

    private static string Truncate(string value, int maxLength)
    {
        return value.Length > maxLength ? value[..maxLength].TrimEnd('-') : value;
    }

    // Türkçe harfler silinmek yerine Latin karşılıklarına çevrilir ("Büyük" → "buyuk", "byk" değil).
    private static readonly Dictionary<char, char> TurkishLetters = new()
    {
        ['ç'] = 'c', ['ğ'] = 'g', ['ı'] = 'i', ['ö'] = 'o', ['ş'] = 's', ['ü'] = 'u', ['â'] = 'a', ['î'] = 'i', ['û'] = 'u'
    };

    public static string GenerateSlug(string text)
    {
        var lowered = new System.Text.StringBuilder();
        foreach (var ch in text.Replace("İ", "i").ToLowerInvariant()) lowered.Append(TurkishLetters.GetValueOrDefault(ch, ch));
        var slug = lowered.ToString();
        // Latin harflerinin yanında Arapça karakterleri (\u0600-\u06FF) de destekle
        slug = Regex.Replace(slug, @"[^a-z0-9\u0600-\u06FF\s-]", "");
        slug = Regex.Replace(slug, @"\s+", "-");
        slug = Regex.Replace(slug, @"-+", "-");
        return slug.Trim('-');
    }

    private static readonly Regex HtmlTag = new("<[^>]+>", RegexOptions.Compiled);
    private static readonly Regex Whitespace = new(@"\s+", RegexOptions.Compiled);

    /// <summary>HTML etiketleri çıkarıldıktan sonra kelime sayısına göre okuma süresi (en az 1 dakika).</summary>
    internal static int ReadingMinutesOf(string? html)
    {
        if (string.IsNullOrWhiteSpace(html)) return 1;
        var text = System.Net.WebUtility.HtmlDecode(HtmlTag.Replace(html, " "));
        var words = Whitespace.Split(text.Trim()).Count(w => w.Length > 0);
        return Math.Max(1, (int)Math.Round(words / 200.0, MidpointRounding.AwayFromZero));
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
	            ReadingMinutes = ReadingMinutesOf(article.Content),
	            VersionNumber = article.VersionNumber,
            Author = new AuthorInfo
            {
                Id = article.Author.Id,
                DisplayName = article.Author.DisplayName ?? L.T("Yazar", "كاتب"),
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
	            ReadingMinutes = ReadingMinutesOf(article.Content),
            Author = new AuthorInfo
            {
                Id = article.Author.Id,
                DisplayName = article.Author.DisplayName ?? L.T("Yazar", "كاتب"),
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
