using ArticlesApp.API.Data;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using Microsoft.EntityFrameworkCore;
using System.Text.RegularExpressions;
using Ganss.Xss;


namespace ArticlesApp.API.Services;

public class ArticleService : IArticleService
{
    private readonly ApplicationDbContext _context;
    private readonly IHtmlSanitizer _sanitizer;

    public ArticleService(ApplicationDbContext context, IHtmlSanitizer sanitizer)
    {
        _context = context;
        _sanitizer = sanitizer;
    }



    public async Task<(bool Success, string? Error, ArticleResponse? Article)> CreateArticleAsync(
        CreateArticleRequest request, string authorId)
    {
        var slug = !string.IsNullOrEmpty(request.Slug)
            ? GenerateSlug(request.Slug)
            : GenerateSlug(request.Title);

        // Check if slug exists
        if (await _context.Articles.AnyAsync(a => a.Slug == slug))
        {
            slug = $"{slug}-{Guid.NewGuid().ToString()[..8]}";
        }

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
            IsFeatured = request.IsFeatured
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

        var response = await GetArticleByIdAsync(article.Id);
        return (true, null, response);
    }

    public async Task<(bool Success, string? Error, ArticleResponse? Article)> UpdateArticleAsync(
        int id, UpdateArticleRequest request, string userId, bool isAdmin)
    {
        var article = await _context.Articles.FindAsync(id);
        if (article == null)
        {
            return (false, "Article not found", null);
        }

        if (article.AuthorId != userId && !isAdmin)
        {
            return (false, "You don't have permission to edit this article", null);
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
	        if (request.IsFeatured.HasValue)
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
            return (false, "Article not found");
        }

        if (article.AuthorId != userId && !isAdmin)
        {
            return (false, "You don't have permission to change this article's status");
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
            return (false, "Article not found");
        }

        if (article.AuthorId != userId && !isAdmin)
        {
            return (false, "You don't have permission to delete this article");
        }

        article.IsDeleted = true;
        await _context.SaveChangesAsync();
        return (true, null);
    }

    public async Task<ArticleResponse?> GetArticleByIdAsync(int id, bool incrementView = false)
    {
        var article = await _context.Articles
            .Include(a => a.Author)
            .Include(a => a.Category)
            .Include(a => a.ArticleTags).ThenInclude(at => at.Tag)
            .Include(a => a.Comments)
	            .Include(a => a.Reactions)
	            .Include(a => a.SeriesItems).ThenInclude(si => si.Series)
	            .FirstOrDefaultAsync(a => a.Id == id && !a.IsDeleted);

        if (article == null) return null;

        if (incrementView)
        {
            article.ViewCount++;
            await _context.SaveChangesAsync();
        }

        return MapToArticleResponse(article);
    }

    public async Task<ArticleResponse?> GetArticleBySlugAsync(string slug, bool incrementView = false)
    {
        var article = await _context.Articles
            .Include(a => a.Author)
            .Include(a => a.Category)
            .Include(a => a.ArticleTags).ThenInclude(at => at.Tag)
            .Include(a => a.Comments)
	            .Include(a => a.Reactions)
	            .Include(a => a.SeriesItems).ThenInclude(si => si.Series)
	            .FirstOrDefaultAsync(a => a.Slug == slug && !a.IsDeleted);

        if (article == null) return null;

        if (incrementView)
        {
            article.ViewCount++;
            await _context.SaveChangesAsync();
        }

        return MapToArticleResponse(article);
    }

    public async Task<(List<ArticleListItemResponse> Articles, int TotalCount)> GetArticlesAsync(
        int page = 1,
        int pageSize = 10,
        ArticleStatus? status = null,
        string? authorId = null,
        int? categoryId = null,
        string? searchQuery = null)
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
        foreach (var tagName in tagNames.Distinct())
        {
            var slug = GenerateSlug(tagName);
            var tag = await _context.Tags.FirstOrDefaultAsync(t => t.Slug == slug);

            if (tag == null)
            {
                tag = new Tag { Name = tagName, Slug = slug };
                _context.Tags.Add(tag);
                await _context.SaveChangesAsync();
            }

            _context.ArticleTags.Add(new ArticleTag
            {
                ArticleId = articleId,
                TagId = tag.Id
            });
        }
    }

    private static string GenerateSlug(string text)
    {
        var slug = text.ToLowerInvariant();
        // Support Arabic characters (\u0600-\u06FF) along with Latin letters
        slug = Regex.Replace(slug, @"[^a-z0-9\u0600-\u06FF\s-]", "");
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
	            VersionNumber = article.VersionNumber,
            Author = new AuthorInfo
            {
                Id = article.Author.Id,
                DisplayName = article.Author.DisplayName ?? article.Author.Email!,
                Email = article.Author.Email!,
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
            Author = new AuthorInfo
            {
                Id = article.Author.Id,
                DisplayName = article.Author.DisplayName ?? article.Author.Email!,
                Email = article.Author.Email!,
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
