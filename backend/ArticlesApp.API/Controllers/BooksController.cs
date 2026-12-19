using ArticlesApp.API.Localization;
using System.Security.Claims;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ArticlesApp.API.Controllers;

/// <summary>
/// Academic books and their chapters.
/// </summary>
[ApiController]
[Route("api/books")]
public class BooksController : ControllerBase
{
    private readonly IBookService _books;

    public BooksController(IBookService books)
    {
        _books = books;
    }

    private string? ViewerId => User.FindFirstValue(ClaimTypes.NameIdentifier);
    private bool IsAdmin => User.IsInRole("Admin");

    /// <summary>Published books (paged, searchable).</summary>
    [HttpGet]
    public async Task<ActionResult<PagedResponse<BookListItemResponse>>> GetBooks(
        [FromQuery] int page = 1, [FromQuery] int pageSize = 12, [FromQuery] string? search = null, [FromQuery] int? categoryId = null)
        => Ok(await _books.GetPublishedBooksAsync(page, pageSize, search, categoryId));

    /// <summary>Books written by the current user, including drafts.</summary>
    [HttpGet("mine")]
    [Authorize(Policy = "AuthorOrAdmin")]
    public async Task<ActionResult<List<BookListItemResponse>>> GetMyBooks()
        => Ok(await _books.GetBooksByAuthorAsync(ViewerId!));

    /// <summary>A book with its table of contents, by id or slug.</summary>
    [HttpGet("{idOrSlug}")]
    public async Task<ActionResult<BookDetailResponse>> GetBook(string idOrSlug)
    {
        var book = await _books.GetVisibleBookAsync(idOrSlug, ViewerId, IsAdmin, countView: true);
        return book == null ? NotFound(new { message = L.T("Kitap bulunamadı.", "الكتاب غير موجود.") }) : Ok(book);
    }

    [HttpPost]
    [Authorize(Policy = "AuthorOrAdmin")]
    public async Task<IActionResult> CreateBook([FromBody] BookUpsertRequest request)
    {
        var result = await _books.CreateBookAsync(request, ViewerId!);
        return result.Status == 201
            ? CreatedAtAction(nameof(GetBook), new { idOrSlug = result.Value!.Id }, result.Value)
            : ToAction(result);
    }

    [HttpPut("{id:int}")]
    [Authorize(Policy = "AuthorOrAdmin")]
    public async Task<IActionResult> UpdateBook(int id, [FromBody] BookUpsertRequest request)
        => ToAction(await _books.UpdateBookAsync(id, request, ViewerId!, IsAdmin));

    [HttpDelete("{id:int}")]
    [Authorize(Policy = "AuthorOrAdmin")]
    public async Task<IActionResult> DeleteBook(int id)
    {
        var result = await _books.DeleteBookAsync(id, ViewerId!, IsAdmin);
        return result.Status == 200 ? NoContent() : ToAction(result);
    }

    [HttpGet("{bookId:int}/chapters/{chapterId:int}")]
    public async Task<ActionResult<ChapterResponse>> GetChapter(int bookId, int chapterId)
    {
        var chapter = await _books.GetVisibleChapterAsync(bookId, chapterId, ViewerId, IsAdmin);
        return chapter == null ? NotFound(new { message = L.T("Bölüm bulunamadı.", "الفصل غير موجود.") }) : Ok(chapter);
    }

    [HttpPost("{bookId:int}/chapters")]
    [Authorize(Policy = "AuthorOrAdmin")]
    public async Task<IActionResult> CreateChapter(int bookId, [FromBody] ChapterUpsertRequest request)
    {
        var result = await _books.CreateChapterAsync(bookId, request, ViewerId!, IsAdmin);
        return result.Status == 201
            ? CreatedAtAction(nameof(GetChapter), new { bookId, chapterId = result.Value!.Id }, result.Value)
            : ToAction(result);
    }

    [HttpPut("{bookId:int}/chapters/{chapterId:int}")]
    [Authorize(Policy = "AuthorOrAdmin")]
    public async Task<IActionResult> UpdateChapter(int bookId, int chapterId, [FromBody] ChapterUpsertRequest request)
        => ToAction(await _books.UpdateChapterAsync(bookId, chapterId, request, ViewerId!, IsAdmin));

    [HttpDelete("{bookId:int}/chapters/{chapterId:int}")]
    [Authorize(Policy = "AuthorOrAdmin")]
    public async Task<IActionResult> DeleteChapter(int bookId, int chapterId)
    {
        var result = await _books.DeleteChapterAsync(bookId, chapterId, ViewerId!, IsAdmin);
        return result.Status == 200 ? NoContent() : ToAction(result);
    }

    [HttpPut("{bookId:int}/chapters/order")]
    [Authorize(Policy = "AuthorOrAdmin")]
    public async Task<IActionResult> ReorderChapters(int bookId, [FromBody] ChapterOrderRequest request)
        => ToAction(await _books.ReorderChaptersAsync(bookId, request.ChapterIds, ViewerId!, IsAdmin));

    private IActionResult ToAction<T>(ServiceResult<T> result) => result.Status switch
    {
        200 => Ok(result.Value),
        201 => StatusCode(201, result.Value),
        400 => BadRequest(new { message = result.Error }),
        403 => Forbid(),
        _ => NotFound(new { message = L.T("Bulunamadı.", "غير موجود.") })
    };
}
