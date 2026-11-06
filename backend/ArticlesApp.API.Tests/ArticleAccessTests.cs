using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using ArticlesApp.API.Models;
using Xunit;

namespace ArticlesApp.API.Tests;

public class ArticleAccessTests : IDisposable
{
    private readonly TestAppFactory _app = new();

    public void Dispose() => _app.Dispose();

    private Task<ApplicationUser> Author(string name = "author") => _app.CreateUserAsync($"{name}@example.test", "Author");

    [Fact]
    public async Task Draft_is_hidden_from_anonymous_visitors_and_other_authors()
    {
        var owner = await Author();
        var other = await Author("other");
        var draft = await _app.CreateArticleAsync(owner, "Draft", ArticleStatus.Draft);

        Assert.Equal(HttpStatusCode.NotFound, (await _app.Client().GetAsync($"/api/articles/{draft.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _app.Client().GetAsync($"/api/articles/slug/{draft.Slug}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _app.Client(other, "Author").GetAsync($"/api/articles/{draft.Id}")).StatusCode);
    }

    [Fact]
    public async Task Private_article_is_hidden_from_anonymous_visitors()
    {
        var owner = await Author();
        var article = await _app.CreateArticleAsync(owner, "Private", visibility: ArticleVisibility.Private);

        Assert.Equal(HttpStatusCode.NotFound, (await _app.Client().GetAsync($"/api/articles/{article.Id}")).StatusCode);
    }

    [Fact]
    public async Task Owner_and_admin_can_open_a_draft()
    {
        var owner = await Author();
        var admin = await _app.CreateUserAsync("admin@example.test", "Admin");
        var draft = await _app.CreateArticleAsync(owner, "Draft", ArticleStatus.Draft);

        Assert.Equal(HttpStatusCode.OK, (await _app.Client(owner, "Author").GetAsync($"/api/articles/{draft.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await _app.Client(admin, "Admin").GetAsync($"/api/articles/{draft.Id}")).StatusCode);
    }

    [Fact]
    public async Task Public_list_contains_only_published_public_articles()
    {
        var owner = await Author();
        await _app.CreateArticleAsync(owner, "VisibleOne");
        await _app.CreateArticleAsync(owner, "SecretDraft", ArticleStatus.Draft);
        await _app.CreateArticleAsync(owner, "SecretPrivate", visibility: ArticleVisibility.Private);

        foreach (var url in new[] { "/api/articles", $"/api/articles?authorId={owner.Id}" })
        {
            var body = await _app.Client().GetStringAsync(url);
            Assert.Contains("VisibleOne", body);
            Assert.DoesNotContain("SecretDraft", body);
            Assert.DoesNotContain("SecretPrivate", body);
        }
    }

    [Fact]
    public async Task Author_sees_own_drafts_in_own_list_only()
    {
        var owner = await Author();
        var other = await Author("other");
        await _app.CreateArticleAsync(owner, "MyDraft", ArticleStatus.Draft);

        var own = await _app.Client(owner, "Author").GetStringAsync($"/api/articles?authorId={owner.Id}");
        var foreign = await _app.Client(other, "Author").GetStringAsync($"/api/articles?authorId={owner.Id}");

        Assert.Contains("MyDraft", own);
        Assert.DoesNotContain("MyDraft", foreign);
    }

    [Theory]
    [InlineData("/api/ai/search?query=Secret")]
    [InlineData("/api/ai/recommendations/trending")]
    public async Task Public_ai_endpoints_exclude_private_articles(string url)
    {
        var owner = await Author();
        await _app.CreateArticleAsync(owner, "SecretPrivate", visibility: ArticleVisibility.Private);

        var body = await _app.Client().GetStringAsync(url);

        Assert.DoesNotContain("SecretPrivate", body);
    }

    [Fact]
    public async Task Author_email_is_not_exposed_publicly()
    {
        var owner = await Author();
        var article = await _app.CreateArticleAsync(owner, "Visible");

        var list = await _app.Client().GetStringAsync("/api/articles");
        var details = await _app.Client().GetStringAsync($"/api/articles/{article.Id}");

        Assert.DoesNotContain(owner.Email!, list);
        Assert.DoesNotContain(owner.Email!, details);
    }

    [Fact]
    public async Task Only_readers_increase_the_view_count()
    {
        var owner = await Author();
        var article = await _app.CreateArticleAsync(owner, "Visible");

        await _app.Client(owner, "Author").GetAsync($"/api/articles/{article.Id}");
        Assert.Equal(0, await _app.ViewCountAsync(article.Id));

        await _app.Client().GetAsync($"/api/articles/{article.Id}");
        Assert.Equal(1, await _app.ViewCountAsync(article.Id));
    }

    [Fact]
    public async Task Comments_and_reactions_of_a_hidden_article_are_not_reachable()
    {
        var owner = await Author();
        var reader = await _app.CreateUserAsync("reader@example.test", "Reader");
        var draft = await _app.CreateArticleAsync(owner, "Draft", ArticleStatus.Draft);
        var client = _app.Client(reader, "Reader");

        Assert.Equal(HttpStatusCode.NotFound, (await _app.Client().GetAsync($"/api/articles/{draft.Id}/comments")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.PostAsync($"/api/articles/{draft.Id}/reactions", null)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync($"/api/articles/{draft.Id}/reactions")).StatusCode);
    }

    [Fact]
    public async Task Performance_prediction_of_a_foreign_draft_is_hidden()
    {
        var owner = await Author();
        var other = await Author("other");
        var draft = await _app.CreateArticleAsync(owner, "Draft", ArticleStatus.Draft);

        var response = await _app.Client(other, "Author").GetAsync($"/api/analytics/article-performance/{draft.Id}");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Only_admins_can_feature_an_article()
    {
        var author = await Author();
        var admin = await _app.CreateUserAsync("admin@example.test", "Admin");
        var payload = new { title = "Featured try", content = "<p>c</p>", isFeatured = true };

        async Task<bool> Featured(HttpClient client)
        {
            var response = await client.PostAsJsonAsync("/api/articles", payload);
            Assert.Equal(HttpStatusCode.Created, response.StatusCode);
            using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            return json.RootElement.GetProperty("isFeatured").GetBoolean();
        }

        Assert.False(await Featured(_app.Client(author, "Author")));
        Assert.True(await Featured(_app.Client(admin, "Admin")));
    }

    [Theory]
    [InlineData("pageSize=2000000000", 100)]
    [InlineData("pageSize=0", 1)]
    [InlineData("pageSize=-1", 1)]
    public async Task Page_size_is_kept_within_limits(string query, int expected)
    {
        using var json = JsonDocument.Parse(await _app.Client().GetStringAsync($"/api/articles?{query}"));

        Assert.Equal(expected, json.RootElement.GetProperty("pageSize").GetInt32());
        Assert.True(json.RootElement.GetProperty("totalPages").GetInt32() >= 0);
    }

    [Fact]
    public async Task Page_below_one_becomes_the_first_page()
    {
        using var json = JsonDocument.Parse(await _app.Client().GetStringAsync("/api/articles?page=0"));

        Assert.Equal(1, json.RootElement.GetProperty("page").GetInt32());
    }

    [Fact]
    public async Task Responses_carry_security_headers()
    {
        var response = await _app.Client().GetAsync("/api/articles");

        Assert.Equal("nosniff", response.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Equal("DENY", response.Headers.GetValues("X-Frame-Options").Single());
    }
}
