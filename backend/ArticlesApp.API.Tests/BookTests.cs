using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using ArticlesApp.API.Services.AI.Llm;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Xunit;

namespace ArticlesApp.API.Tests;

public class BookTests : IDisposable
{
    private readonly TestAppFactory _app = new();

    public BookTests()
    {
        _app.ConfigureServices = services => services.RemoveAll<ILlmClient>();
    }

    public void Dispose() => _app.Dispose();

    private static async Task<JsonElement> Json(HttpResponseMessage response, HttpStatusCode expected = HttpStatusCode.OK)
    {
        var text = await response.Content.ReadAsStringAsync();
        Assert.True(expected == response.StatusCode, $"{response.StatusCode}: {text}");
        return JsonDocument.Parse(text).RootElement;
    }

    private async Task<(HttpClient Client, int BookId)> CreateBookAsync(string title = "Türkçe Kitap Başlığı", int status = 0)
    {
        var author = await _app.CreateUserAsync($"{Guid.NewGuid():N}@example.test", "Author");
        var client = _app.Client(author, "Author");
        var book = await Json(await client.PostAsJsonAsync("/api/books", new { title, description = "Açıklama", language = "tr", status }), HttpStatusCode.Created);
        return (client, book.GetProperty("id").GetInt32());
    }

    [Fact]
    public async Task Author_creates_a_book_with_ordered_chapters()
    {
        var (client, bookId) = await CreateBookAsync();

        await Json(await client.PostAsJsonAsync($"/api/books/{bookId}/chapters", new { title = "Second", content = "<p>two words</p>" }), HttpStatusCode.Created);
        await Json(await client.PostAsJsonAsync($"/api/books/{bookId}/chapters", new { title = "First", content = "<p>one</p><script>alert(1)</script>", order = 1 }), HttpStatusCode.Created);

        var book = await Json(await client.GetAsync($"/api/books/{bookId}"));
        Assert.Equal("turkce-kitap-basligi", book.GetProperty("slug").GetString());
        var chapters = book.GetProperty("chapters").EnumerateArray().ToList();
        Assert.Equal(new[] { "First", "Second" }, chapters.Select(c => c.GetProperty("title").GetString()));
        Assert.Equal(new[] { 1, 2 }, chapters.Select(c => c.GetProperty("order").GetInt32()));

        var first = await Json(await client.GetAsync($"/api/books/{bookId}/chapters/{chapters[0].GetProperty("id").GetInt32()}"));
        Assert.DoesNotContain("<script", first.GetProperty("content").GetString());
        Assert.Equal("Second", first.GetProperty("next").GetProperty("title").GetString());
    }

    [Fact]
    public async Task Draft_books_are_hidden_from_readers_and_listed_once_published()
    {
        var (client, bookId) = await CreateBookAsync("Hidden Draft");
        var chapter = await Json(await client.PostAsJsonAsync($"/api/books/{bookId}/chapters", new { title = "C", content = "<p>Some content here</p>" }), HttpStatusCode.Created);
        var chapterId = chapter.GetProperty("id").GetInt32();

        Assert.Equal(HttpStatusCode.NotFound, (await _app.Client().GetAsync($"/api/books/{bookId}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _app.Client().GetAsync($"/api/books/{bookId}/chapters/{chapterId}")).StatusCode);
        Assert.DoesNotContain("Hidden Draft", await _app.Client().GetStringAsync("/api/books"));

        await Json(await client.PutAsJsonAsync($"/api/books/{bookId}", new { title = "Hidden Draft", status = 1 }));

        Assert.Contains("Hidden Draft", await _app.Client().GetStringAsync("/api/books"));
        Assert.Equal(HttpStatusCode.OK, (await _app.Client().GetAsync($"/api/books/{bookId}/chapters/{chapterId}")).StatusCode);
    }

    [Fact]
    public async Task Other_authors_cannot_edit_a_book()
    {
        var (_, bookId) = await CreateBookAsync(status: 1);
        var other = await _app.CreateUserAsync("other@example.test", "Author");
        var client = _app.Client(other, "Author");

        Assert.Equal(HttpStatusCode.Forbidden, (await client.PutAsJsonAsync($"/api/books/{bookId}", new { title = "Hijack" })).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsJsonAsync($"/api/books/{bookId}/chapters", new { title = "x", content = "y" })).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.DeleteAsync($"/api/books/{bookId}")).StatusCode);
    }

    [Fact]
    public async Task Readers_cannot_create_books()
    {
        var reader = await _app.CreateUserAsync("reader@example.test", "Reader");
        var response = await _app.Client(reader, "Reader").PostAsJsonAsync("/api/books", new { title = "No" });
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Chapters_can_be_reordered_and_deleted()
    {
        var (client, bookId) = await CreateBookAsync();
        var ids = new List<int>();
        foreach (var title in new[] { "A", "B", "C" })
        {
            var c = await Json(await client.PostAsJsonAsync($"/api/books/{bookId}/chapters", new { title, content = "<p>text</p>" }), HttpStatusCode.Created);
            ids.Add(c.GetProperty("id").GetInt32());
        }

        var reordered = await Json(await client.PutAsJsonAsync($"/api/books/{bookId}/chapters/order", new { chapterIds = new[] { ids[2], ids[0], ids[1] } }));
        Assert.Equal(new[] { "C", "A", "B" }, reordered.EnumerateArray().Select(c => c.GetProperty("title").GetString()));

        Assert.Equal(HttpStatusCode.BadRequest,
            (await client.PutAsJsonAsync($"/api/books/{bookId}/chapters/order", new { chapterIds = new[] { ids[0] } })).StatusCode);

        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/books/{bookId}/chapters/{ids[2]}")).StatusCode);
        var book = await Json(await client.GetAsync($"/api/books/{bookId}"));
        Assert.Equal(new[] { 1, 2 }, book.GetProperty("chapters").EnumerateArray().Select(c => c.GetProperty("order").GetInt32()));
    }

    [Fact]
    public async Task Chapter_can_be_summarised_by_id()
    {
        var (client, bookId) = await CreateBookAsync(status: 1);
        var chapter = await Json(await client.PostAsJsonAsync($"/api/books/{bookId}/chapters", new
        {
            title = "Giriş",
            content = "<p>Makine öğrenmesi verilerden öğrenen modeller kurar. Denetimli öğrenme etiketli veri kullanır. " +
                      "Denetimsiz öğrenme etiketsiz verideki yapıyı keşfeder. Aşırı öğrenme genellemeyi bozar.</p>"
        }), HttpStatusCode.Created);

        var reader = await _app.CreateUserAsync("reader@example.test", "Reader");
        var summary = await Json(await _app.Client(reader, "Reader").PostAsJsonAsync("/api/academic-ai/summarize",
            new { chapterId = chapter.GetProperty("id").GetInt32() }));

        Assert.False(string.IsNullOrWhiteSpace(summary.GetProperty("summary").GetString()));
    }

    [Fact]
    public async Task Deleted_book_disappears()
    {
        var (client, bookId) = await CreateBookAsync(status: 1);
        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/books/{bookId}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _app.Client().GetAsync($"/api/books/{bookId}")).StatusCode);
    }
}
