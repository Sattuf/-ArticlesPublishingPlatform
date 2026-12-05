using ArticlesApp.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace ArticlesApp.API.Data;

/// <summary>
/// Uygulamayı yerelde denemek için şifresiz hesaplar. Yalnızca Development ortamında erişilebilir.
/// </summary>
public static class DevAccounts
{
    private static readonly Dictionary<string, (string Email, string DisplayName)> Accounts = new()
    {
        ["Admin"] = ("dev-admin@local.test", "Deneme Yönetici"),
        ["Author"] = ("dev-author@local.test", "Deneme Yazar"),
        ["Reader"] = ("dev-reader@local.test", "Deneme Okuyucu")
    };

    public static bool IsKnownRole(string role) => Accounts.ContainsKey(role);

    public static async Task<ApplicationUser> EnsureAsync(UserManager<ApplicationUser> users, string role)
    {
        var (email, displayName) = Accounts[role];
        var user = await users.FindByEmailAsync(email);
        if (user != null)
        {
            return user;
        }

        user = new ApplicationUser
        {
            UserName = email,
            Email = email,
            DisplayName = displayName,
            EmailConfirmed = true,
            HasPassword = false,
            PromotedToAuthorAt = role == "Author" ? DateTime.UtcNow : null
        };

        var result = await users.CreateAsync(user);
        if (!result.Succeeded)
        {
            throw new InvalidOperationException(string.Join(", ", result.Errors.Select(e => e.Description)));
        }

        await users.AddToRoleAsync(user, role);
        return user;
    }
}

/// <summary>
/// Yeni bir yerel veritabanında gösterilecek bir şey olsun diye örnek içerik.
/// </summary>
public static class DevDataSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        var db = services.GetRequiredService<ApplicationDbContext>();
        if (await db.Articles.IgnoreQueryFilters().AnyAsync())
        {
            return;
        }

        var users = services.GetRequiredService<UserManager<ApplicationUser>>();
        await DevAccounts.EnsureAsync(users, "Admin");
        var author = await DevAccounts.EnsureAsync(users, "Author");
        var reader = await DevAccounts.EnsureAsync(users, "Reader");

        var tech = new Category { Name = "Teknoloji", Slug = "tech" };
        var culture = new Category { Name = "Kültür", Slug = "culture" };
        var tag = new Tag { Name = "Programlama", Slug = "programming" };

        var first = Article("Programlama öğrenmeye başlamak", "learning-to-code", author, tech, ArticleStatus.Published, 3,
            "<h2>Nereden başlamalı?</h2><p>En iyi başlangıç, gerçekten ihtiyaç duyduğunuz küçük bir proje seçip onu geliştirirken öğrenmektir.</p>");
        var second = Article("Kolay anlaşılan kod yazmak", "readable-code", author, tech, ArticleStatus.Published, 2,
            "<h2>Önce açıklık</h2><p>Kod yazıldığından çok daha fazla okunur; bu yüzden isim seçmeye yeterince zaman ayırmak gerekir.</p>");
        var third = Article("Günlük okuma alışkanlığı", "daily-reading", author, culture, ArticleStatus.Published, 1,
            "<h2>On dakika yeter</h2><p>Az ama düzenli okumak, uzun ve aralıklı oturumlardan daha kalıcı bir etki bırakır.</p>");
        var draft = Article("Henüz yayınlanmamış taslak", "unpublished-draft", author, culture, ArticleStatus.Draft, 0,
            "<p>Bu taslağı yalnızca yazarı ve yönetici görebilir.</p>");

        db.Articles.AddRange(first, second, third, draft);
        await db.SaveChangesAsync();

        var series = new ArticleSeries { Title = "Programlamanın temelleri", Description = "Yeni başlayanlar için kısa bir seri", AuthorId = author.Id };
        db.ArticleSeries.Add(series);
        await db.SaveChangesAsync();

        db.ArticleSeriesItems.AddRange(
            new ArticleSeriesItem { SeriesId = series.Id, ArticleId = first.Id, Order = 1 },
            new ArticleSeriesItem { SeriesId = series.Id, ArticleId = second.Id, Order = 2 });
        db.ArticleTags.AddRange(
            new ArticleTag { ArticleId = first.Id, Tag = tag },
            new ArticleTag { ArticleId = second.Id, Tag = tag });
        db.Reactions.Add(new Reaction { ArticleId = first.Id, UserId = reader.Id });

        var comment = new Comment { ArticleId = first.Id, UserId = reader.Id, Content = "Faydalı bir makale, teşekkürler." };
        db.Comments.Add(comment);
        await db.SaveChangesAsync();

        db.Comments.Add(new Comment { ArticleId = first.Id, UserId = author.Id, Content = "Okuduğunuz için teşekkürler.", ParentId = comment.Id });
        await db.SaveChangesAsync();
    }

    private static Article Article(
        string title, string slug, ApplicationUser author, Category category, ArticleStatus status, int daysAgo, string content)
    {
        return new Article
        {
            Title = title,
            Slug = slug,
            Content = content,
            Excerpt = title,
            Author = author,
            Category = category,
            Status = status,
            PublishedAt = status == ArticleStatus.Published ? DateTime.UtcNow.AddDays(-daysAgo) : null
        };
    }
}
