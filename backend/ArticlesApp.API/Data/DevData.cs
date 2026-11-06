using ArticlesApp.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace ArticlesApp.API.Data;

/// <summary>
/// Passwordless accounts for trying the app locally. Reachable only in the Development environment.
/// </summary>
public static class DevAccounts
{
    private static readonly Dictionary<string, (string Email, string DisplayName)> Accounts = new()
    {
        ["Admin"] = ("dev-admin@local.test", "Deneme Yönetici"),
        ["Author"] = ("dev-author@local.test", "Deneme Yazar"),
        ["Reader"] = ("dev-reader@local.test", "Deneme Okur")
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
/// Sample content so a fresh local database has something to look at.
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

        var first = Article("Programlamaya Başlangıç", "learning-to-code", author, tech, ArticleStatus.Published, 3,
            "Gerçekten ihtiyacın olan küçük bir projeyle başla, yaparken öğren.",
            "<h2>Nereden başlamalı?</h2><p>En iyi başlangıç, gerçekten ihtiyaç duyduğun küçük bir projedir. Sonra onu yaparken öğrenirsin.</p>");
        var second = Article("Kolay Anlaşılan Kod Yazmak", "readable-code", author, tech, ArticleStatus.Published, 2,
            "Projeni bir yıl sonra okuyanın anlayacağı net isimler nasıl seçilir?",
            "<h2>Önce açıklık</h2><p>Kod yazıldığından çok daha fazla okunur. Bu yüzden isim seçmek zaman ayırmaya değer.</p>");
        var third = Article("Günlük Okuma Alışkanlığı", "daily-reading", author, culture, ArticleStatus.Published, 1,
            "Küçük bir alışkanlık neden gelip geçici büyük hevesten daha güçlüdür?",
            "<h2>On dakika yeter</h2><p>Az ama düzenli okumak, uzun ve aralıklı oturumlardan daha kalıcı iz bırakır.</p>");
        var draft = Article("Henüz Yayımlanmamış Taslak", "unpublished-draft", author, culture, ArticleStatus.Draft, 0,
            "Yazımı süren bir taslak.",
            "<p>Bu taslağı yalnızca yazarı ve yönetici görebilir.</p>");

        db.Articles.AddRange(first, second, third, draft);
        await db.SaveChangesAsync();

        var series = new ArticleSeries { Title = "Programlama Temelleri", Description = "Yeni başlayanlar için kısa bir seri", AuthorId = author.Id };
        db.ArticleSeries.Add(series);
        await db.SaveChangesAsync();

        db.ArticleSeriesItems.AddRange(
            new ArticleSeriesItem { SeriesId = series.Id, ArticleId = first.Id, Order = 1 },
            new ArticleSeriesItem { SeriesId = series.Id, ArticleId = second.Id, Order = 2 });
        db.ArticleTags.AddRange(
            new ArticleTag { ArticleId = first.Id, Tag = tag },
            new ArticleTag { ArticleId = second.Id, Tag = tag });
        db.Reactions.Add(new Reaction { ArticleId = first.Id, UserId = reader.Id });

        var comment = new Comment { ArticleId = first.Id, UserId = reader.Id, Content = "Faydalı bir yazı, teşekkürler." };
        db.Comments.Add(comment);
        await db.SaveChangesAsync();

        db.Comments.Add(new Comment { ArticleId = first.Id, UserId = author.Id, Content = "Okuduğun için teşekkürler.", ParentId = comment.Id });
        await db.SaveChangesAsync();
    }

    private static Article Article(
        string title, string slug, ApplicationUser author, Category category, ArticleStatus status, int daysAgo, string excerpt, string content)
    {
        return new Article
        {
            Title = title,
            Slug = slug,
            Content = content,
            Excerpt = excerpt,
            Author = author,
            Category = category,
            Status = status,
            PublishedAt = status == ArticleStatus.Published ? DateTime.UtcNow.AddDays(-daysAgo) : null
        };
    }
}
