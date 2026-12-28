using System.Net;
using System.Text.Json;
using Xunit;

namespace ArticlesApp.API.Tests;

public class ReadingTimeTests : IDisposable
{
    private readonly TestAppFactory _app = new();

    public void Dispose() => _app.Dispose();

    [Fact]
    public async Task Article_list_and_detail_report_reading_minutes_from_visible_words()
    {
        var author = await _app.CreateUserAsync("author@example.test", "Author");
        // 600 kelime; etiketler ve öznitelikler sayılmamalı
        var body = string.Join(" ", Enumerable.Repeat("<p class=\"x\"><strong>kelime</strong> metin</p>", 300));
        var article = await _app.CreateArticleAsync(author, "Okuma süresi", content: body);

        var list = await _app.Client().GetAsync("/api/articles?status=2");
        Assert.Equal(HttpStatusCode.OK, list.StatusCode);
        var item = JsonDocument.Parse(await list.Content.ReadAsStringAsync()).RootElement
            .GetProperty("articles").EnumerateArray().Single(a => a.GetProperty("id").GetInt32() == article.Id);
        Assert.Equal(3, item.GetProperty("readingMinutes").GetInt32());

        var detail = await _app.Client().GetAsync($"/api/articles/slug/{article.Slug}");
        Assert.Equal(HttpStatusCode.OK, detail.StatusCode);
        var json = JsonDocument.Parse(await detail.Content.ReadAsStringAsync()).RootElement;
        Assert.Equal(3, json.GetProperty("readingMinutes").GetInt32());
    }
}
