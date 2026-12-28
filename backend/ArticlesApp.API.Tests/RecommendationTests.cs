using System.Net;
using System.Text.Json;
using ArticlesApp.API.Models;
using Xunit;

namespace ArticlesApp.API.Tests;

public class RecommendationTests : IDisposable
{
    private readonly TestAppFactory _app = new();

    public void Dispose() => _app.Dispose();

    private static async Task<JsonElement> Json(HttpResponseMessage response) =>
        JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement.Clone();

    [Fact]
    public async Task Similar_articles_share_keywords_and_skip_unrelated_ones()
    {
        var author = await _app.CreateUserAsync("author@example.test", "Author");
        var source = await _app.CreateArticleAsync(author, "Transformer attention mechanism", content: "<p>Transformer attention mechanism</p>");
        var related = await _app.CreateArticleAsync(author, "Attention heads inside transformer models", content: "<p>Attention heads inside transformer models</p>");
        await _app.CreateArticleAsync(author, "Gardening tomatoes balcony", content: "<p>Gardening tomatoes balcony</p>");
        await _app.CreateArticleAsync(author, "Transformer draft notes", ArticleStatus.Draft, content: "<p>Transformer draft notes</p>");

        var response = await _app.Client().GetAsync($"/api/ai/recommendations/similar/{source.Id}?count=5");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var ids = (await Json(response)).EnumerateArray().Select(a => a.GetProperty("id").GetInt32()).ToList();
        Assert.Equal(new[] { related.Id }, ids);
    }

    [Fact]
    public async Task Personalized_recommendations_follow_what_the_reader_engaged_with()
    {
        var author = await _app.CreateUserAsync("author@example.test", "Author");
        var reader = await _app.CreateUserAsync("reader@example.test", "Reader");
        var liked = await _app.CreateArticleAsync(author, "Quantum computing qubits", content: "<p>Quantum computing qubits</p>");
        var match = await _app.CreateArticleAsync(author, "Error correction for qubits", content: "<p>Error correction for qubits</p>");
        await _app.CreateArticleAsync(author, "Gardening tomatoes balcony", content: "<p>Gardening tomatoes balcony</p>");

        var client = _app.Client(reader);
        var react = await client.PostAsync($"/api/articles/{liked.Id}/reactions", null);
        Assert.True(react.IsSuccessStatusCode, await react.Content.ReadAsStringAsync());

        var response = await client.GetAsync("/api/ai/recommendations/personalized?count=10");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var ids = (await Json(response)).EnumerateArray().Select(a => a.GetProperty("id").GetInt32()).ToList();
        // Matches on the reader's interests come first; popular articles only pad the list.
        Assert.Equal(new[] { liked.Id, match.Id }.OrderBy(i => i), ids.Take(2).OrderBy(i => i));
        Assert.Equal(3, ids.Count);
    }
}
