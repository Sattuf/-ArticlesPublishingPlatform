using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using ArticlesApp.API.Models;
using ArticlesApp.API.Services;
using Xunit;

namespace ArticlesApp.API.Tests;

public class ContentWorkflowTests : IDisposable
{
    private readonly TestAppFactory _app = new();

    public void Dispose() => _app.Dispose();

    private Task<ApplicationUser> Author(string name = "author") => _app.CreateUserAsync($"{name}@example.test", "Author");
    private Task<ApplicationUser> Reader(string name = "reader") => _app.CreateUserAsync($"{name}@example.test", "Reader");
    private Task<ApplicationUser> Admin() => _app.CreateUserAsync("admin@example.test", "Admin");

    private static async Task<JsonElement> Json(HttpResponseMessage response) =>
        JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement.Clone();

    private async Task<int> CommentAsync(HttpClient client, int articleId, string content = "hello", int? parentId = null)
    {
        var response = await client.PostAsJsonAsync($"/api/articles/{articleId}/comments", new { content, parentId });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await Json(response)).GetProperty("id").GetInt32();
    }

    private async Task<int> SeriesAsync(HttpClient client, string title = "Series")
    {
        var response = await client.PostAsJsonAsync("/api/series", new { title, description = "d" });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await Json(response)).GetProperty("id").GetInt32();
    }

    [Theory]
    [InlineData(10, 1)]
    [InlineData(400, 3)]
    public async Task Articles_report_their_reading_time(int words, int minutes)
    {
        var content = "<p>" + string.Join(" ", Enumerable.Repeat("كلمة", words)) + "</p>";

        var created = await _app.Client(await Author(), "Author")
            .PostAsJsonAsync("/api/articles", new { title = "Timed", content, status = 2 });
        var list = await Json(await _app.Client().GetAsync("/api/articles"));

        Assert.Equal(minutes, (await Json(created)).GetProperty("readingMinutes").GetInt32());
        Assert.Equal(minutes, list.GetProperty("articles")[0].GetProperty("readingMinutes").GetInt32());
    }

    [Fact]
    public async Task Reader_can_comment_on_a_public_article()
    {
        var article = await _app.CreateArticleAsync(await Author(), "Visible");

        await CommentAsync(_app.Client(await Reader(), "Reader"), article.Id);
    }

    [Fact]
    public async Task Reader_cannot_comment_on_a_hidden_article()
    {
        var draft = await _app.CreateArticleAsync(await Author(), "Draft", ArticleStatus.Draft);

        var response = await _app.Client(await Reader(), "Reader")
            .PostAsJsonAsync($"/api/articles/{draft.Id}/comments", new { content = "hi" });

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Blank_comment_is_rejected()
    {
        var article = await _app.CreateArticleAsync(await Author(), "Visible");

        var response = await _app.Client(await Reader(), "Reader")
            .PostAsJsonAsync($"/api/articles/{article.Id}/comments", new { content = "   " });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Stranger_gets_403_when_deleting_a_comment()
    {
        var article = await _app.CreateArticleAsync(await Author(), "Visible");
        var id = await CommentAsync(_app.Client(await Reader(), "Reader"), article.Id);

        var response = await _app.Client(await Reader("stranger"), "Reader").DeleteAsync($"/api/commentsmanagement/{id}");

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Article_author_can_delete_a_reader_comment()
    {
        var author = await Author();
        var article = await _app.CreateArticleAsync(author, "Visible");
        var id = await CommentAsync(_app.Client(await Reader(), "Reader"), article.Id);

        var response = await _app.Client(author, "Author").DeleteAsync($"/api/commentsmanagement/{id}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Deleting_a_comment_removes_its_whole_thread()
    {
        var article = await _app.CreateArticleAsync(await Author(), "Visible");
        var client = _app.Client(await Reader(), "Reader");
        var root = await CommentAsync(client, article.Id, "root");
        var reply = await CommentAsync(client, article.Id, "reply", root);
        await CommentAsync(client, article.Id, "nested", reply);

        var response = await client.DeleteAsync($"/api/commentsmanagement/{root}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var comments = await Json(await _app.Client().GetAsync($"/api/articles/{article.Id}/comments"));
        Assert.Equal(0, comments.GetArrayLength());
    }

    [Fact]
    public async Task Deleting_a_missing_comment_returns_404()
    {
        var response = await _app.Client(await Admin(), "Admin").DeleteAsync("/api/commentsmanagement/999");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Series_can_be_created_and_listed_with_articles()
    {
        var author = await Author();
        var client = _app.Client(author, "Author");
        var seriesId = await SeriesAsync(client);

        var created = await client.PostAsJsonAsync("/api/articles", new { title = "Part one", content = "<p>x</p>", status = 2, seriesId });
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var info = (await Json(created)).GetProperty("seriesInfo");
        Assert.Equal(seriesId, info.GetProperty("id").GetInt32());
        Assert.Equal(1, info.GetProperty("order").GetInt32());

        foreach (var url in new[] { "/api/series", $"/api/series/author/{author.Id}" })
        {
            var response = await _app.Client().GetAsync(url);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
            Assert.Contains("Part one", await response.Content.ReadAsStringAsync());
        }
    }

    [Fact]
    public async Task Series_hides_drafts_from_other_viewers()
    {
        var author = await Author();
        var client = _app.Client(author, "Author");
        var seriesId = await SeriesAsync(client);
        await client.PostAsJsonAsync("/api/articles", new { title = "Hidden part", content = "<p>x</p>", seriesId });

        Assert.Contains("Hidden part", await client.GetStringAsync($"/api/series/{seriesId}"));
        Assert.DoesNotContain("Hidden part", await _app.Client().GetStringAsync($"/api/series/{seriesId}"));
    }

    [Fact]
    public async Task Duplicate_order_and_out_of_range_order_are_rejected()
    {
        var client = _app.Client(await Author(), "Author");
        var seriesId = await SeriesAsync(client);
        await client.PostAsJsonAsync("/api/articles", new { title = "One", content = "c", seriesId, seriesOrder = 2 });

        var duplicate = await client.PostAsJsonAsync("/api/articles", new { title = "Two", content = "c", seriesId, seriesOrder = 2 });
        var outOfRange = await client.PostAsJsonAsync("/api/articles", new { title = "Three", content = "c", seriesId, seriesOrder = 11 });

        Assert.Equal(HttpStatusCode.BadRequest, duplicate.StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, outOfRange.StatusCode);
    }

    [Fact]
    public async Task Author_cannot_add_to_a_foreign_series()
    {
        var seriesId = await SeriesAsync(_app.Client(await Author(), "Author"));

        var response = await _app.Client(await Author("other"), "Author")
            .PostAsJsonAsync("/api/articles", new { title = "Intruder", content = "c", seriesId });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Updating_an_article_moves_it_out_of_a_series_and_deleting_frees_the_order()
    {
        var client = _app.Client(await Author(), "Author");
        var seriesId = await SeriesAsync(client);
        var created = await Json(await client.PostAsJsonAsync("/api/articles", new { title = "One", content = "c", seriesId, seriesOrder = 1 }));
        var id = created.GetProperty("id").GetInt32();

        var updated = await Json(await client.PutAsJsonAsync($"/api/articles/{id}", new { title = "One", content = "c" }));
        Assert.Equal(JsonValueKind.Null, updated.GetProperty("seriesInfo").ValueKind);

        await client.PutAsJsonAsync($"/api/articles/{id}", new { title = "One", content = "c", seriesId, seriesOrder = 1 });
        await client.DeleteAsync($"/api/articles/{id}");

        var again = await client.PostAsJsonAsync("/api/articles", new { title = "Two", content = "c", seriesId, seriesOrder = 1 });
        Assert.Equal(HttpStatusCode.Created, again.StatusCode);
    }

    [Fact]
    public async Task Title_of_a_deleted_article_can_be_reused()
    {
        var client = _app.Client(await Author(), "Author");
        var first = await Json(await client.PostAsJsonAsync("/api/articles", new { title = "Reuse me", content = "c" }));
        await client.DeleteAsync($"/api/articles/{first.GetProperty("id").GetInt32()}");

        var second = await client.PostAsJsonAsync("/api/articles", new { title = "Reuse me", content = "c" });

        Assert.Equal(HttpStatusCode.Created, second.StatusCode);
        Assert.NotEqual(first.GetProperty("slug").GetString(), (await Json(second)).GetProperty("slug").GetString());
    }

    [Theory]
    [InlineData("Günlük Okuma Alışkanlığı", "gunluk-okuma-aliskanligi")]
    [InlineData("İŞ ÇÖZÜMÜ IĞDIR", "is-cozumu-igdir")]
    public async Task Turkish_titles_get_clean_slugs(string title, string slug)
    {
        var response = await _app.Client(await Author(), "Author").PostAsJsonAsync("/api/articles", new { title, content = "c" });

        Assert.Equal(slug, (await Json(response)).GetProperty("slug").GetString());
    }

    [Fact]
    public async Task Symbol_only_title_still_gets_a_usable_slug()
    {
        var response = await _app.Client(await Author(), "Author").PostAsJsonAsync("/api/articles", new { title = "!!!", content = "c" });

        Assert.StartsWith("article-", (await Json(response)).GetProperty("slug").GetString());
    }

    [Fact]
    public async Task Unknown_category_is_a_validation_error()
    {
        var response = await _app.Client(await Author(), "Author")
            .PostAsJsonAsync("/api/articles", new { title = "Bad", content = "c", categoryId = 999 });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Duplicate_and_empty_tags_are_ignored()
    {
        var response = await _app.Client(await Author(), "Author")
            .PostAsJsonAsync("/api/articles", new { title = "Tagged", content = "c", tags = new[] { "news", "News!", "!!!" } });

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Equal(1, (await Json(response)).GetProperty("tags").GetArrayLength());
    }

    [Fact]
    public async Task Non_owner_gets_403_and_missing_article_gets_404()
    {
        var article = await _app.CreateArticleAsync(await Author(), "Visible");
        var other = _app.Client(await Author("other"), "Author");

        Assert.Equal(HttpStatusCode.Forbidden, (await other.PutAsJsonAsync($"/api/articles/{article.Id}", new { title = "x", content = "c" })).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await other.DeleteAsync($"/api/articles/{article.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.DeleteAsync("/api/articles/999")).StatusCode);
    }

    [Fact]
    public async Task Owner_can_filter_own_drafts_by_status()
    {
        var author = await Author();
        await _app.CreateArticleAsync(author, "MyDraft", ArticleStatus.Draft);
        await _app.CreateArticleAsync(author, "MyPublished");

        var body = await _app.Client(author, "Author").GetStringAsync($"/api/articles?authorId={author.Id}&status=0");

        Assert.Contains("MyDraft", body);
        Assert.DoesNotContain("MyPublished", body);
    }

    [Fact]
    public async Task User_with_content_cannot_be_deleted_but_can_be_when_empty()
    {
        var admin = _app.Client(await Admin(), "Admin");
        var author = await Author();
        await _app.CreateArticleAsync(author, "Visible");
        var empty = await Reader();

        Assert.Equal(HttpStatusCode.Conflict, (await admin.DeleteAsync($"/api/admin/users/{author.Id}")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await admin.DeleteAsync($"/api/admin/users/{empty.Id}")).StatusCode);
    }

    [Fact]
    public async Task Public_profile_has_no_email_and_hides_inactive_users()
    {
        var author = await Author();

        var body = await _app.Client().GetStringAsync($"/api/users/{author.Id}");
        Assert.Contains("author", body);
        Assert.DoesNotContain("example.test", body);

        await _app.UpdateUserAsync(author.Id, (users, u) => { u.IsActive = false; return users.UpdateAsync(u); });
        Assert.Equal(HttpStatusCode.NotFound, (await _app.Client().GetAsync($"/api/users/{author.Id}")).StatusCode);
    }

    [Fact]
    public async Task Only_admins_create_categories_and_anyone_can_list_them()
    {
        var payload = new { name = "تقنية", slug = "tech" };

        Assert.Equal(HttpStatusCode.Forbidden, (await _app.Client(await Author(), "Author").PostAsJsonAsync("/api/categories", payload)).StatusCode);

        var admin = _app.Client(await Admin(), "Admin");
        Assert.Equal(HttpStatusCode.Created, (await admin.PostAsJsonAsync("/api/categories", payload)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await admin.PostAsJsonAsync("/api/categories", payload)).StatusCode);
        Assert.Contains("tech", await _app.Client().GetStringAsync("/api/categories"));
    }

    [Theory]
    [InlineData("<iframe src=\"https://evil.example/x\"></iframe>")]
    [InlineData("<iframe src=\"https://www.youtube.com/embed/abc123\"></iframe>")]
    [InlineData("<iframe srcdoc=\"<script>alert(1)</script>\"></iframe>")]
    [InlineData("<iframe src=\"javascript:alert(1)\"></iframe>")]
    public void Sanitizer_removes_other_iframes(string html)
    {
        Assert.DoesNotContain("iframe", ArticleHtmlSanitizer.Create().Sanitize(html));
    }

    [Fact]
    public void Sanitizer_keeps_youtube_embeds_from_the_editor()
    {
        var html = "<div data-youtube-video=\"\"><iframe src=\"https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ\" width=\"640\" height=\"360\" allowfullscreen=\"true\" onload=\"alert(1)\"></iframe></div>";

        var clean = ArticleHtmlSanitizer.Create().Sanitize(html);

        Assert.Contains("youtube-nocookie.com/embed/dQw4w9WgXcQ", clean);
        Assert.Contains("data-youtube-video", clean);
        Assert.DoesNotContain("onload", clean);
    }
}
