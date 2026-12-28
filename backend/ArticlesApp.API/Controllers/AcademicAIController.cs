using ArticlesApp.API.Localization;
using System.Security.Claims;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Services;
using ArticlesApp.API.Services.AI;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ArticlesApp.API.Controllers;

/// <summary>
/// LLM-powered academic tools for readers and authors.
/// Each endpoint accepts raw text, or an <c>articleId</c> / <c>chapterId</c> whose content is loaded on the server
/// (only if the caller is allowed to read it).
/// </summary>
[ApiController]
[Route("api/academic-ai")]
[Authorize]
[EnableRateLimiting("llm")]
public class AcademicAIController : ControllerBase
{
    private readonly IAcademicAssistantService _assistant;
    private readonly IArticleService _articles;
    private readonly IBookService _books;

    public AcademicAIController(IAcademicAssistantService assistant, IArticleService articles, IBookService books)
    {
        _assistant = assistant;
        _articles = articles;
        _books = books;
    }

    /// <summary>Which LLM provider is active (no secrets are returned).</summary>
    [HttpGet("status")]
    [AllowAnonymous]
    public ActionResult<AIStatusResult> Status() => Ok(_assistant.GetStatus());

    /// <summary>Automatic summary of an article, book chapter or text (long texts are summarised in chunks).</summary>
    [HttpPost("summarize")]
    public Task<IActionResult> Summarize([FromBody] AcademicSummaryRequest request, CancellationToken ct)
        => Run(request, text => _assistant.SummarizeAsync(text, request, ct));

    /// <summary>Key concepts with definitions, importance and relations.</summary>
    [HttpPost("concepts")]
    public Task<IActionResult> Concepts([FromBody] ConceptExtractionRequest request, CancellationToken ct)
        => Run(request, text => _assistant.ExtractConceptsAsync(text, request, ct));

    /// <summary>Interactive review questions (multiple choice, true/false, open-ended).</summary>
    [HttpPost("questions")]
    public Task<IActionResult> Questions([FromBody] QuestionGenerationRequest request, CancellationToken ct)
        => Run(request, text => _assistant.GenerateQuestionsAsync(text, request, ct));

    /// <summary>Grammar, spelling and punctuation check.</summary>
    [HttpPost("grammar")]
    [Authorize(Policy = "AuthorOrAdmin")]
    public Task<IActionResult> Grammar([FromBody] AcademicSourceRequest request, CancellationToken ct)
        => Run(request, text => _assistant.CheckGrammarAsync(text, request, ct));

    /// <summary>Academic style improvement.</summary>
    [HttpPost("style")]
    [Authorize(Policy = "AuthorOrAdmin")]
    public Task<IActionResult> Style([FromBody] StyleImprovementRequest request, CancellationToken ct)
        => Run(request, text => _assistant.ImproveStyleAsync(text, request, ct));

    /// <summary>Paraphrasing (rewriting in other words).</summary>
    [HttpPost("paraphrase")]
    [Authorize(Policy = "AuthorOrAdmin")]
    public Task<IActionResult> Paraphrase([FromBody] ParaphraseRequest request, CancellationToken ct)
        => Run(request, text => _assistant.ParaphraseAsync(text, request, ct));

    private async Task<IActionResult> Run<T>(AcademicSourceRequest request, Func<string, Task<T>> action)
    {
        var (text, error) = await ResolveTextAsync(request);
        if (error != null) return error;

        try
        {
            return Ok(await action(text!));
        }
        catch (AcademicInputException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    private async Task<(string? Text, IActionResult? Error)> ResolveTextAsync(AcademicSourceRequest request)
    {
        var viewerId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        var isAdmin = User.IsInRole("Admin");

        if (request.ArticleId.HasValue)
        {
            var article = await _articles.GetVisibleArticleByIdAsync(request.ArticleId.Value, viewerId, isAdmin);
            return article == null
                ? (null, NotFound(new { message = L.T("Makale bulunamadı.", "المقال غير موجود.") }))
                : ($"{article.Title}\n\n{article.Content}", null);
        }

        if (request.ChapterId.HasValue)
        {
            var chapter = await _books.GetVisibleChapterAsync(request.ChapterId.Value, viewerId, isAdmin);
            return chapter == null
                ? (null, NotFound(new { message = L.T("Bölüm bulunamadı.", "الفصل غير موجود.") }))
                : ($"{chapter.Title}\n\n{chapter.Content}", null);
        }

        if (string.IsNullOrWhiteSpace(request.Text))
        {
            return (null, BadRequest(new { message = L.T("Bir metin girin ya da bir makale veya bölüm seçin.", "أدخل نصًا أو حدد مقالًا أو فصلًا.") }));
        }
        return (request.Text, null);
    }
}
