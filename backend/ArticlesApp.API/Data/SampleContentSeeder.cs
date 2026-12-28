using System.Net;
using System.Reflection;
using System.Text;
using ArticlesApp.API.Models;
using ArticlesApp.API.Services;
using ArticlesApp.API.Services.AI;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace ArticlesApp.API.Data;

/// <summary>
/// Platformun dolu hâlini göstermek için Türkçe, Arapça ve İngilizce örnek kitap ve makaleler.
/// Metinler Data/SampleContent altındaki Markdown dosyalarından (gömülü kaynak) okunur ve
/// hepsi "Deneme Yazar" geliştirme hesabına atanır. Yalnızca Development ortamında,
/// DevTools:SeedSampleData açıkken çalışır; aynı slug zaten varsa o içerik atlanır.
/// </summary>
public static class SampleContentSeeder
{
    private static readonly string[] Languages = ["tr", "ar", "en"];

    private static readonly Dictionary<string, (string Name, string Slug)> Categories = new()
    {
        ["tarih"] = ("Tarih", "history"),
        ["bilim"] = ("Bilim", "science"),
        ["saglik"] = ("Sağlık", "health"),
        ["ekonomi"] = ("Ekonomi", "economy"),
        ["cevre"] = ("Çevre", "environment"),
        ["edebiyat"] = ("Edebiyat", "literature"),
        ["psikoloji"] = ("Psikoloji", "psychology"),
        ["egitim"] = ("Eğitim", "education"),
        ["teknoloji"] = ("Teknoloji", "tech"),
    };

    public static async Task SeedAsync(ApplicationDbContext db, UserManager<ApplicationUser> users)
    {
        var author = await DevAccounts.EnsureAsync(users, "Author");
        var categories = await EnsureCategoriesAsync(db);
        var series = await EnsureSeriesAsync(db, author);
        await SeedArticlesAsync(db, author, categories, series);
        await SeedBooksAsync(db, author, categories);
    }

    private static async Task<Dictionary<string, Category>> EnsureCategoriesAsync(ApplicationDbContext db)
    {
        var result = new Dictionary<string, Category>();
        foreach (var (key, (name, slug)) in Categories)
        {
            var category = await db.Categories.FirstOrDefaultAsync(c => c.Slug == slug);
            if (category == null)
            {
                category = new Category { Name = name, Slug = slug };
                db.Categories.Add(category);
            }
            result[key] = category;
        }
        await db.SaveChangesAsync();
        return result;
    }

    private static async Task<Dictionary<string, ArticleSeries>> EnsureSeriesAsync(ApplicationDbContext db, ApplicationUser author)
    {
        var result = new Dictionary<string, ArticleSeries>();
        foreach (var block in Blocks(Read("series.md"), "=== SERIES "))
        {
            var (key, rest) = SplitFirstLine(block);
            var meta = Meta(rest);
            var series = await db.ArticleSeries.FirstOrDefaultAsync(s => s.Title == meta["title"] && s.AuthorId == author.Id);
            if (series == null)
            {
                series = new ArticleSeries { Title = meta["title"], Description = meta.GetValueOrDefault("description"), AuthorId = author.Id };
                db.ArticleSeries.Add(series);
            }
            result[key] = series;
        }
        await db.SaveChangesAsync();
        return result;
    }

    private static async Task SeedArticlesAsync(
        ApplicationDbContext db, ApplicationUser author,
        Dictionary<string, Category> categories, Dictionary<string, ArticleSeries> series)
    {
        var daysAgo = 0;
        foreach (var lang in Languages)
        {
            foreach (var block in Blocks(Read($"articles_{lang}.md"), "=== ARTICLE"))
            {
                daysAgo++;
                var separator = block.IndexOf("\n---\n", StringComparison.Ordinal);
                var meta = Meta(block[..separator]);
                var slug = ArticleService.GenerateSlug(meta["title"]);
                if (await db.Articles.IgnoreQueryFilters().AnyAsync(a => a.Slug == slug))
                {
                    continue;
                }

                var article = new Article
                {
                    Title = meta["title"],
                    Slug = slug,
                    Excerpt = meta["excerpt"],
                    Content = MarkdownToHtml(block[(separator + 5)..]),
                    AuthorId = author.Id,
                    Category = categories[meta["category"]],
                    Status = ArticleStatus.Published,
                    IsFeatured = meta.GetValueOrDefault("featured") == "true",
                    PublishedAt = DateTime.UtcNow.AddDays(-daysAgo)
                };

                foreach (var name in meta["tags"].Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries))
                {
                    var tagSlug = ArticleService.GenerateSlug(name);
                    var tag = db.Tags.Local.FirstOrDefault(t => t.Slug == tagSlug)
                        ?? await db.Tags.FirstOrDefaultAsync(t => t.Slug == tagSlug)
                        ?? db.Tags.Add(new Tag { Name = name, Slug = tagSlug }).Entity;
                    article.ArticleTags.Add(new ArticleTag { Tag = tag });
                }

                if (meta.TryGetValue("series", out var seriesKey))
                {
                    var target = series[seriesKey];
                    var order = await db.ArticleSeriesItems.CountAsync(i => i.SeriesId == target.Id) + 1;
                    article.SeriesItems.Add(new ArticleSeriesItem { SeriesId = target.Id, Order = order });
                }

                db.Articles.Add(article);
                await db.SaveChangesAsync();
            }
        }
    }

    private static async Task SeedBooksAsync(ApplicationDbContext db, ApplicationUser author, Dictionary<string, Category> categories)
    {
        foreach (var lang in Languages)
        {
            var parts = Read($"book_{lang}.md").Split("=== CHAPTER ");
            var meta = Meta(parts[0].Replace("=== BOOK", ""));
            var slug = ArticleService.GenerateSlug(meta["title"]);
            if (await db.Books.IgnoreQueryFilters().AnyAsync(b => b.Slug == slug))
            {
                continue;
            }

            var book = new Book
            {
                Title = meta["title"],
                Subtitle = meta["subtitle"],
                Slug = slug,
                Description = meta["description"],
                Language = meta["language"],
                Publisher = meta["publisher"],
                PublicationYear = int.Parse(meta["year"]),
                CategoryId = categories[meta["category"]].Id,
                AuthorId = author.Id,
                Status = BookStatus.Published,
                PublishedAt = DateTime.UtcNow.AddDays(-1)
            };

            for (var i = 1; i < parts.Length; i++)
            {
                var (title, body) = SplitFirstLine(parts[i]);
                var html = MarkdownToHtml(body);
                book.Chapters.Add(new BookChapter
                {
                    Order = i,
                    Title = title,
                    Content = html,
                    WordCount = TextTools.CountWords(TextTools.HtmlToPlainText(html))
                });
            }

            db.Books.Add(book);
            await db.SaveChangesAsync();
        }
    }

    /// <summary>
    /// Örnek dosyalarda kullanılan küçük Markdown alt kümesi: ## ve ### başlıklar,
    /// "> " alıntı, "- " liste ve boş satırla ayrılan paragraflar. Metin HTML olarak kodlanır.
    /// </summary>
    internal static string MarkdownToHtml(string markdown)
    {
        var html = new StringBuilder();
        var paragraph = new List<string>();
        var items = new List<string>();

        void Flush()
        {
            if (paragraph.Count > 0)
            {
                html.Append("<p>").Append(WebUtility.HtmlEncode(string.Join(' ', paragraph))).Append("</p>\n");
                paragraph.Clear();
            }
            if (items.Count > 0)
            {
                html.Append("<ul>");
                foreach (var item in items) html.Append("<li>").Append(WebUtility.HtmlEncode(item)).Append("</li>");
                html.Append("</ul>\n");
                items.Clear();
            }
        }

        foreach (var raw in markdown.Split('\n'))
        {
            var line = raw.Trim();
            if (line.Length == 0) { Flush(); continue; }

            if (line.StartsWith("### ")) { Flush(); html.Append("<h3>").Append(WebUtility.HtmlEncode(line[4..])).Append("</h3>\n"); }
            else if (line.StartsWith("## ")) { Flush(); html.Append("<h2>").Append(WebUtility.HtmlEncode(line[3..])).Append("</h2>\n"); }
            else if (line.StartsWith("> ")) { Flush(); html.Append("<blockquote><p>").Append(WebUtility.HtmlEncode(line[2..])).Append("</p></blockquote>\n"); }
            else if (line.StartsWith("- "))
            {
                if (paragraph.Count > 0) Flush();
                items.Add(line[2..]);
            }
            else
            {
                if (items.Count > 0) Flush();
                paragraph.Add(line);
            }
        }
        Flush();
        return html.ToString().TrimEnd();
    }

    private static string Read(string fileName)
    {
        var assembly = Assembly.GetExecutingAssembly();
        var resource = assembly.GetManifestResourceNames().Single(n => n.EndsWith("SampleContent." + fileName, StringComparison.Ordinal));
        using var stream = assembly.GetManifestResourceStream(resource)!;
        using var reader = new StreamReader(stream, Encoding.UTF8);
        return reader.ReadToEnd().Replace("\r\n", "\n");
    }

    private static IEnumerable<string> Blocks(string text, string marker) => text.Split(marker).Skip(1);

    private static (string Head, string Body) SplitFirstLine(string text)
    {
        var newline = text.IndexOf('\n');
        return newline < 0 ? (text.Trim(), string.Empty) : (text[..newline].Trim(), text[(newline + 1)..]);
    }

    private static Dictionary<string, string> Meta(string block)
    {
        var meta = new Dictionary<string, string>();
        foreach (var line in block.Split('\n'))
        {
            var colon = line.IndexOf(':');
            if (colon > 0) meta[line[..colon].Trim()] = line[(colon + 1)..].Trim();
        }
        return meta;
    }
}
