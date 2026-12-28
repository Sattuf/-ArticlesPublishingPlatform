using ArticlesApp.API.Localization;
using System.Text;
using System.Text.RegularExpressions;
using ArticlesApp.API.Data;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using ArticlesApp.API.Services.AI;
using Ganss.Xss;
using Microsoft.EntityFrameworkCore;

namespace ArticlesApp.API.Services;

public interface IBookService
{
    Task<PagedResponse<BookListItemResponse>> GetPublishedBooksAsync(int page, int pageSize, string? search, int? categoryId);
    Task<List<BookListItemResponse>> GetBooksByAuthorAsync(string authorId);
    Task<BookDetailResponse?> GetVisibleBookAsync(string idOrSlug, string? viewerId, bool isAdmin, bool countView);
    Task<ServiceResult<BookDetailResponse>> CreateBookAsync(BookUpsertRequest request, string authorId);
    Task<ServiceResult<BookDetailResponse>> UpdateBookAsync(int id, BookUpsertRequest request, string userId, bool isAdmin);
    Task<ServiceResult<bool>> DeleteBookAsync(int id, string userId, bool isAdmin);

    Task<ChapterResponse?> GetVisibleChapterAsync(int bookId, int chapterId, string? viewerId, bool isAdmin);
    Task<ChapterResponse?> GetVisibleChapterAsync(int chapterId, string? viewerId, bool isAdmin);
    Task<ServiceResult<ChapterResponse>> CreateChapterAsync(int bookId, ChapterUpsertRequest request, string userId, bool isAdmin);
    Task<ServiceResult<ChapterResponse>> UpdateChapterAsync(int bookId, int chapterId, ChapterUpsertRequest request, string userId, bool isAdmin);
    Task<ServiceResult<bool>> DeleteChapterAsync(int bookId, int chapterId, string userId, bool isAdmin);
    Task<ServiceResult<List<ChapterListItemResponse>>> ReorderChaptersAsync(int bookId, List<int> chapterIds, string userId, bool isAdmin);
}

/// <summary>Outcome of a write: Status is 200/201, 400, 403 or 404.</summary>
public record ServiceResult<T>(int Status, T? Value = default, string? Error = null)
{
    public static ServiceResult<T> Ok(T value) => new(200, value);
    public static ServiceResult<T> Created(T value) => new(201, value);
    public static ServiceResult<T> NotFound() => new(404, default, "Not found");
    public static ServiceResult<T> Forbidden() => new(403, default, "Forbidden");
    public static ServiceResult<T> Invalid(string error) => new(400, default, error);
}

public partial class BookService : IBookService
{
    private const int WordsPerMinute = 200;

    private readonly ApplicationDbContext _context;
    private readonly IHtmlSanitizer _sanitizer;

    public BookService(ApplicationDbContext context, IHtmlSanitizer sanitizer)
    {
        _context = context;
        _sanitizer = sanitizer;
    }

    // ---------------- Books ----------------

    public async Task<PagedResponse<BookListItemResponse>> GetPublishedBooksAsync(int page, int pageSize, string? search, int? categoryId)
    {
        (page, pageSize) = PaginationLimits.Normalize(page, pageSize);
        var query = _context.Books.AsNoTracking().Where(b => b.Status == BookStatus.Published);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLower();
            query = query.Where(b => b.Title.ToLower().Contains(term)
                || (b.Subtitle != null && b.Subtitle.ToLower().Contains(term))
                || (b.Description != null && b.Description.ToLower().Contains(term))
                || (b.Author.DisplayName != null && b.Author.DisplayName.ToLower().Contains(term)));
        }
        if (categoryId.HasValue)
        {
            query = query.Where(b => b.CategoryId == categoryId);
        }

        var total = await query.CountAsync();
        var items = await ProjectList(query.OrderByDescending(b => b.PublishedAt).ThenByDescending(b => b.Id))
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return new PagedResponse<BookListItemResponse> { Items = items, Page = page, PageSize = pageSize, TotalCount = total };
    }

    public Task<List<BookListItemResponse>> GetBooksByAuthorAsync(string authorId) =>
        ProjectList(_context.Books.AsNoTracking().Where(b => b.AuthorId == authorId).OrderByDescending(b => b.UpdatedAt))
            .ToListAsync();

    public async Task<BookDetailResponse?> GetVisibleBookAsync(string idOrSlug, string? viewerId, bool isAdmin, bool countView)
    {
        var query = _context.Books.Include(b => b.Author).Include(b => b.Category).Include(b => b.Chapters);
        var book = int.TryParse(idOrSlug, out var id)
            ? await query.FirstOrDefaultAsync(b => b.Id == id)
            : await query.FirstOrDefaultAsync(b => b.Slug == idOrSlug);

        if (book == null || !CanView(book, viewerId, isAdmin)) return null;

        if (countView && book.Status == BookStatus.Published && book.AuthorId != viewerId)
        {
            await _context.Books.Where(b => b.Id == book.Id).ExecuteUpdateAsync(s => s.SetProperty(b => b.ViewCount, b => b.ViewCount + 1));
            book.ViewCount++;
        }

        return MapDetail(book, CanEdit(book, viewerId, isAdmin));
    }

    public async Task<ServiceResult<BookDetailResponse>> CreateBookAsync(BookUpsertRequest request, string authorId)
    {
        var error = await ValidateAsync(request);
        if (error != null) return ServiceResult<BookDetailResponse>.Invalid(error);

        var book = new Book { AuthorId = authorId, Slug = await UniqueSlugAsync(request.Title) };
        Apply(book, request);
        _context.Books.Add(book);
        await _context.SaveChangesAsync();

        var detail = await GetVisibleBookAsync(book.Id.ToString(), authorId, false, false);
        return ServiceResult<BookDetailResponse>.Created(detail!);
    }

    public async Task<ServiceResult<BookDetailResponse>> UpdateBookAsync(int id, BookUpsertRequest request, string userId, bool isAdmin)
    {
        var book = await _context.Books.FirstOrDefaultAsync(b => b.Id == id);
        if (book == null) return ServiceResult<BookDetailResponse>.NotFound();
        if (!CanEdit(book, userId, isAdmin)) return ServiceResult<BookDetailResponse>.Forbidden();

        var error = await ValidateAsync(request);
        if (error != null) return ServiceResult<BookDetailResponse>.Invalid(error);

        Apply(book, request);
        book.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        var detail = await GetVisibleBookAsync(book.Id.ToString(), userId, isAdmin, false);
        return ServiceResult<BookDetailResponse>.Ok(detail!);
    }

    public async Task<ServiceResult<bool>> DeleteBookAsync(int id, string userId, bool isAdmin)
    {
        var book = await _context.Books.FirstOrDefaultAsync(b => b.Id == id);
        if (book == null) return ServiceResult<bool>.NotFound();
        if (!CanEdit(book, userId, isAdmin)) return ServiceResult<bool>.Forbidden();

        book.IsDeleted = true;
        book.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return ServiceResult<bool>.Ok(true);
    }

    // ---------------- Chapters ----------------

    public async Task<ChapterResponse?> GetVisibleChapterAsync(int bookId, int chapterId, string? viewerId, bool isAdmin)
    {
        var chapter = await GetVisibleChapterAsync(chapterId, viewerId, isAdmin);
        return chapter?.BookId == bookId ? chapter : null;
    }

    public async Task<ChapterResponse?> GetVisibleChapterAsync(int chapterId, string? viewerId, bool isAdmin)
    {
        var chapter = await _context.BookChapters
            .Include(c => c.Book).ThenInclude(b => b.Author)
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == chapterId);
        if (chapter == null || !CanView(chapter.Book, viewerId, isAdmin)) return null;

        var siblings = await _context.BookChapters.AsNoTracking()
            .Where(c => c.BookId == chapter.BookId)
            .OrderBy(c => c.Order).ThenBy(c => c.Id)
            .Select(c => new ChapterListItemResponse { Id = c.Id, Title = c.Title, Order = c.Order, WordCount = c.WordCount, UpdatedAt = c.UpdatedAt })
            .ToListAsync();
        var index = siblings.FindIndex(c => c.Id == chapter.Id);

        return new ChapterResponse
        {
            Id = chapter.Id,
            BookId = chapter.BookId,
            BookTitle = chapter.Book.Title,
            BookSlug = chapter.Book.Slug,
            Title = chapter.Title,
            Content = chapter.Content,
            Order = chapter.Order,
            WordCount = chapter.WordCount,
            ReadingMinutes = Math.Max(1, (int)Math.Ceiling(chapter.WordCount / (double)WordsPerMinute)),
            UpdatedAt = chapter.UpdatedAt,
            CanEdit = CanEdit(chapter.Book, viewerId, isAdmin),
            Previous = index > 0 ? siblings[index - 1] : null,
            Next = index >= 0 && index < siblings.Count - 1 ? siblings[index + 1] : null,
            Author = MapAuthor(chapter.Book.Author)
        };
    }

    public async Task<ServiceResult<ChapterResponse>> CreateChapterAsync(int bookId, ChapterUpsertRequest request, string userId, bool isAdmin)
    {
        var book = await _context.Books.Include(b => b.Chapters).FirstOrDefaultAsync(b => b.Id == bookId);
        if (book == null) return ServiceResult<ChapterResponse>.NotFound();
        if (!CanEdit(book, userId, isAdmin)) return ServiceResult<ChapterResponse>.Forbidden();

        var ordered = book.Chapters.OrderBy(c => c.Order).ThenBy(c => c.Id).ToList();
        var position = Math.Clamp(request.Order ?? ordered.Count + 1, 1, ordered.Count + 1);

        var chapter = new BookChapter { BookId = book.Id };
        ApplyChapter(chapter, request);
        ordered.Insert(position - 1, chapter);
        Renumber(ordered);

        _context.BookChapters.Add(chapter);
        book.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        var response = await GetVisibleChapterAsync(chapter.Id, userId, isAdmin);
        return ServiceResult<ChapterResponse>.Created(response!);
    }

    public async Task<ServiceResult<ChapterResponse>> UpdateChapterAsync(int bookId, int chapterId, ChapterUpsertRequest request, string userId, bool isAdmin)
    {
        var book = await _context.Books.Include(b => b.Chapters).FirstOrDefaultAsync(b => b.Id == bookId);
        var chapter = book?.Chapters.FirstOrDefault(c => c.Id == chapterId);
        if (book == null || chapter == null) return ServiceResult<ChapterResponse>.NotFound();
        if (!CanEdit(book, userId, isAdmin)) return ServiceResult<ChapterResponse>.Forbidden();

        ApplyChapter(chapter, request);
        if (request.Order.HasValue)
        {
            var ordered = book.Chapters.Where(c => c.Id != chapter.Id).OrderBy(c => c.Order).ThenBy(c => c.Id).ToList();
            ordered.Insert(Math.Clamp(request.Order.Value, 1, ordered.Count + 1) - 1, chapter);
            Renumber(ordered);
        }
        book.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        var response = await GetVisibleChapterAsync(chapter.Id, userId, isAdmin);
        return ServiceResult<ChapterResponse>.Ok(response!);
    }

    public async Task<ServiceResult<bool>> DeleteChapterAsync(int bookId, int chapterId, string userId, bool isAdmin)
    {
        var book = await _context.Books.Include(b => b.Chapters).FirstOrDefaultAsync(b => b.Id == bookId);
        var chapter = book?.Chapters.FirstOrDefault(c => c.Id == chapterId);
        if (book == null || chapter == null) return ServiceResult<bool>.NotFound();
        if (!CanEdit(book, userId, isAdmin)) return ServiceResult<bool>.Forbidden();

        _context.BookChapters.Remove(chapter);
        Renumber(book.Chapters.Where(c => c.Id != chapterId).OrderBy(c => c.Order).ThenBy(c => c.Id).ToList());
        book.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
        return ServiceResult<bool>.Ok(true);
    }

    public async Task<ServiceResult<List<ChapterListItemResponse>>> ReorderChaptersAsync(int bookId, List<int> chapterIds, string userId, bool isAdmin)
    {
        var book = await _context.Books.Include(b => b.Chapters).FirstOrDefaultAsync(b => b.Id == bookId);
        if (book == null) return ServiceResult<List<ChapterListItemResponse>>.NotFound();
        if (!CanEdit(book, userId, isAdmin)) return ServiceResult<List<ChapterListItemResponse>>.Forbidden();

        var existing = book.Chapters.Select(c => c.Id).OrderBy(i => i).ToList();
        if (chapterIds.Count != existing.Count || !chapterIds.OrderBy(i => i).SequenceEqual(existing))
        {
            return ServiceResult<List<ChapterListItemResponse>>.Invalid(L.T("Liste, kitabın her bölümünü tam bir kez içermelidir.", "يجب أن تحتوي القائمة على كل فصول الكتاب مرة واحدة بالضبط."));
        }

        Renumber(chapterIds.Select(id => book.Chapters.First(c => c.Id == id)).ToList());
        book.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return ServiceResult<List<ChapterListItemResponse>>.Ok(book.Chapters.OrderBy(c => c.Order).Select(MapChapterItem).ToList());
    }

    // ---------------- Helpers ----------------

    private static bool CanView(Book book, string? viewerId, bool isAdmin) =>
        book.Status == BookStatus.Published || CanEdit(book, viewerId, isAdmin);

    private static bool CanEdit(Book book, string? userId, bool isAdmin) =>
        isAdmin || (userId != null && book.AuthorId == userId);

    private async Task<string?> ValidateAsync(BookUpsertRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Title)) return "Title is required.";
        if (request.CategoryId.HasValue && !await _context.Categories.AnyAsync(c => c.Id == request.CategoryId))
            return "Category does not exist.";
        if (!Enum.IsDefined(request.Status)) return "Invalid status.";
        if (!string.IsNullOrWhiteSpace(request.CoverImageUrl) && !IsSafeUrl(request.CoverImageUrl))
            return "Cover image must be an http(s) URL or an uploaded file path.";
        return null;
    }

    private static bool IsSafeUrl(string url) =>
        url.StartsWith('/') && !url.StartsWith("//")
        || Uri.TryCreate(url, UriKind.Absolute, out var uri) && (uri.Scheme == Uri.UriSchemeHttps || uri.Scheme == Uri.UriSchemeHttp);

    private void Apply(Book book, BookUpsertRequest r)
    {
        book.Title = r.Title.Trim();
        book.Subtitle = Clean(r.Subtitle);
        book.Description = Clean(r.Description);
        book.CoverImageUrl = Clean(r.CoverImageUrl);
        book.Isbn = Clean(r.Isbn);
        book.Publisher = Clean(r.Publisher);
        book.PublicationYear = r.PublicationYear;
        book.Language = string.IsNullOrWhiteSpace(r.Language) ? "tr" : r.Language.Trim().ToLowerInvariant();
        book.CategoryId = r.CategoryId;
        if (r.Status == BookStatus.Published && book.PublishedAt == null)
        {
            book.PublishedAt = DateTime.UtcNow;
        }
        book.Status = r.Status;
    }

    private void ApplyChapter(BookChapter chapter, ChapterUpsertRequest r)
    {
        chapter.Title = r.Title.Trim();
        chapter.Content = _sanitizer.Sanitize(r.Content ?? string.Empty);
        chapter.WordCount = TextTools.CountWords(TextTools.HtmlToPlainText(chapter.Content));
        chapter.UpdatedAt = DateTime.UtcNow;
    }

    private static void Renumber(List<BookChapter> ordered)
    {
        for (var i = 0; i < ordered.Count; i++) ordered[i].Order = i + 1;
    }

    private static string? Clean(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static IQueryable<BookListItemResponse> ProjectList(IQueryable<Book> query) =>
        query.Select(b => new BookListItemResponse
        {
            Id = b.Id,
            Title = b.Title,
            Subtitle = b.Subtitle,
            Slug = b.Slug,
            Description = b.Description,
            CoverImageUrl = b.CoverImageUrl,
            Language = b.Language,
            Status = b.Status,
            PublishedAt = b.PublishedAt,
            UpdatedAt = b.UpdatedAt,
            ChapterCount = b.Chapters.Count,
            WordCount = b.Chapters.Sum(c => c.WordCount),
            ViewCount = b.ViewCount,
            Author = new AuthorInfo
            {
                Id = b.Author.Id,
                DisplayName = b.Author.DisplayName ?? b.Author.UserName ?? "",
                ProfilePictureUrl = b.Author.ProfilePictureUrl
            },
            Category = b.Category == null ? null : new CategoryInfo { Id = b.Category.Id, Name = b.Category.Name, Slug = b.Category.Slug }
        });

    private static BookDetailResponse MapDetail(Book b, bool canEdit) => new()
    {
        Id = b.Id,
        Title = b.Title,
        Subtitle = b.Subtitle,
        Slug = b.Slug,
        Description = b.Description,
        CoverImageUrl = b.CoverImageUrl,
        Language = b.Language,
        Status = b.Status,
        PublishedAt = b.PublishedAt,
        UpdatedAt = b.UpdatedAt,
        CreatedAt = b.CreatedAt,
        Isbn = b.Isbn,
        Publisher = b.Publisher,
        PublicationYear = b.PublicationYear,
        ChapterCount = b.Chapters.Count,
        WordCount = b.Chapters.Sum(c => c.WordCount),
        ViewCount = b.ViewCount,
        CanEdit = canEdit,
        Author = MapAuthor(b.Author),
        Category = b.Category == null ? null : new CategoryInfo { Id = b.Category.Id, Name = b.Category.Name, Slug = b.Category.Slug },
        Chapters = b.Chapters.OrderBy(c => c.Order).ThenBy(c => c.Id).Select(MapChapterItem).ToList()
    };

    private static ChapterListItemResponse MapChapterItem(BookChapter c) =>
        new() { Id = c.Id, Title = c.Title, Order = c.Order, WordCount = c.WordCount, UpdatedAt = c.UpdatedAt };

    private static AuthorInfo MapAuthor(ApplicationUser u) => new()
    {
        Id = u.Id,
        DisplayName = u.DisplayName ?? u.UserName ?? "",
        ProfilePictureUrl = u.ProfilePictureUrl,
        Bio = u.Bio
    };

    [GeneratedRegex(@"[^a-z0-9؀-ۿ\s-]")]
    private static partial Regex InvalidSlugChars();

    [GeneratedRegex(@"[\s-]+")]
    private static partial Regex SlugSeparators();

    private async Task<string> UniqueSlugAsync(string title)
    {
        var map = new Dictionary<char, char> { ['ç'] = 'c', ['ğ'] = 'g', ['ı'] = 'i', ['ö'] = 'o', ['ş'] = 's', ['ü'] = 'u', ['â'] = 'a', ['î'] = 'i', ['û'] = 'u' };
        var lowered = new StringBuilder();
        foreach (var ch in title.Replace("İ", "i").ToLowerInvariant()) lowered.Append(map.GetValueOrDefault(ch, ch));

        var slug = SlugSeparators().Replace(InvalidSlugChars().Replace(lowered.ToString(), ""), "-").Trim('-');
        if (slug.Length > 200) slug = slug[..200].TrimEnd('-');
        if (slug.Length == 0) slug = "book";

        // Deleted books keep their slug in the unique index.
        if (!await _context.Books.IgnoreQueryFilters().AnyAsync(b => b.Slug == slug)) return slug;
        return $"{slug}-{Guid.NewGuid().ToString("N")[..8]}";
    }
}
