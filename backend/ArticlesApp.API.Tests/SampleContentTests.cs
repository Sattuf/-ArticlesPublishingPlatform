using System.Net.Http.Json;
using System.Text.Json;
using ArticlesApp.API.Data;
using ArticlesApp.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace ArticlesApp.API.Tests;

public class SampleContentTests
{
    private static async Task SeedAsync(TestAppFactory app)
    {
        _ = app.Services; // uygulamayı başlatır; roller bu sırada oluşturulur
        using var scope = app.Services.CreateScope();
        await SampleContentSeeder.SeedAsync(
            scope.ServiceProvider.GetRequiredService<ApplicationDbContext>(),
            scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>());
    }

    [Fact]
    public async Task Seeds_three_languages_of_books_and_articles_under_the_dev_author()
    {
        using var app = new TestAppFactory();
        await SeedAsync(app);

        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        var author = await db.Users.SingleAsync(u => u.Email == "dev-author@local.test");

        var books = await db.Books.Include(b => b.Chapters).ToListAsync();
        Assert.Equal(new[] { "ar", "en", "tr" }, books.Select(b => b.Language).OrderBy(l => l));
        Assert.All(books, b =>
        {
            Assert.Equal(author.Id, b.AuthorId);
            Assert.Equal(BookStatus.Published, b.Status);
            Assert.True(b.Chapters.Count >= 12, $"{b.Title}: {b.Chapters.Count} bölüm");
            Assert.True(b.Chapters.Sum(c => c.WordCount) >= 4000, $"{b.Title} çok kısa");
            Assert.Equal(Enumerable.Range(1, b.Chapters.Count), b.Chapters.Select(c => c.Order).OrderBy(o => o));
        });

        var articles = await db.Articles.Include(a => a.ArticleTags).ToListAsync();
        Assert.Equal(15, articles.Count);
        Assert.All(articles, a =>
        {
            Assert.Equal(author.Id, a.AuthorId);
            Assert.Equal(ArticleStatus.Published, a.Status);
            Assert.NotNull(a.CategoryId);
            Assert.NotEmpty(a.ArticleTags);
            Assert.Contains("<h2>", a.Content);
            Assert.DoesNotContain("## ", a.Content);
        });

        var series = await db.ArticleSeries.Include(s => s.Items).ToListAsync();
        Assert.Equal(3, series.Count);
        Assert.All(series, s => Assert.Equal(Enumerable.Range(1, s.Items.Count), s.Items.Select(i => i.Order).OrderBy(o => o)));
    }

    [Fact]
    public async Task Running_twice_does_not_duplicate_anything()
    {
        using var app = new TestAppFactory();
        await SeedAsync(app);
        await SeedAsync(app);

        using var scope = app.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        Assert.Equal(3, await db.Books.CountAsync());
        Assert.Equal(15, await db.Articles.CountAsync());
        Assert.Equal(3, await db.ArticleSeries.CountAsync());
        Assert.Equal(await db.Tags.Select(t => t.Slug).Distinct().CountAsync(), await db.Tags.CountAsync());
    }

    [Fact]
    public async Task Seeded_arabic_chapter_is_served_by_the_public_api()
    {
        using var app = new TestAppFactory();
        await SeedAsync(app);

        var list = JsonDocument.Parse(await app.Client().GetStringAsync("/api/books")).RootElement.GetProperty("items");
        var arabic = list.EnumerateArray().Single(b => b.GetProperty("language").GetString() == "ar");
        var book = await app.Client().GetFromJsonAsync<JsonElement>($"/api/books/{arabic.GetProperty("id").GetInt32()}");
        var firstChapter = book.GetProperty("chapters").EnumerateArray().OrderBy(c => c.GetProperty("order").GetInt32()).First();

        var chapter = await app.Client().GetFromJsonAsync<JsonElement>(
            $"/api/books/{arabic.GetProperty("id").GetInt32()}/chapters/{firstChapter.GetProperty("id").GetInt32()}");
        Assert.Contains("الماء", chapter.GetProperty("content").GetString());
    }
}
