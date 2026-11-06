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
        ["Admin"] = ("dev-admin@local.test", "مدير تجريبي"),
        ["Author"] = ("dev-author@local.test", "كاتب تجريبي"),
        ["Reader"] = ("dev-reader@local.test", "قارئ تجريبي")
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

        var tech = new Category { Name = "تقنية", Slug = "tech" };
        var culture = new Category { Name = "ثقافة", Slug = "culture" };
        var tag = new Tag { Name = "برمجة", Slug = "programming" };

        var first = Article("البداية في تعلم البرمجة", "learning-to-code", author, tech, ArticleStatus.Published, 3,
            "<h2>من أين نبدأ؟</h2><p>أفضل بداية هي مشروع صغير تحتاجه فعلًا، ثم التعلم أثناء بنائه.</p>");
        var second = Article("كتابة كود يسهل فهمه", "readable-code", author, tech, ArticleStatus.Published, 2,
            "<h2>الوضوح أولًا</h2><p>الكود يُقرأ أكثر مما يُكتب، لذلك يستحق اختيار الأسماء وقتًا كافيًا.</p>");
        var third = Article("عادة القراءة اليومية", "daily-reading", author, culture, ArticleStatus.Published, 1,
            "<h2>عشر دقائق تكفي</h2><p>القراءة القليلة المنتظمة أبقى أثرًا من الجلسات الطويلة المتقطعة.</p>");
        var draft = Article("مسودة لم تُنشر بعد", "unpublished-draft", author, culture, ArticleStatus.Draft, 0,
            "<p>هذه المسودة تظهر لكاتبها وللمدير فقط.</p>");

        db.Articles.AddRange(first, second, third, draft);
        await db.SaveChangesAsync();

        var series = new ArticleSeries { Title = "أساسيات البرمجة", Description = "سلسلة قصيرة للمبتدئين", AuthorId = author.Id };
        db.ArticleSeries.Add(series);
        await db.SaveChangesAsync();

        db.ArticleSeriesItems.AddRange(
            new ArticleSeriesItem { SeriesId = series.Id, ArticleId = first.Id, Order = 1 },
            new ArticleSeriesItem { SeriesId = series.Id, ArticleId = second.Id, Order = 2 });
        db.ArticleTags.AddRange(
            new ArticleTag { ArticleId = first.Id, Tag = tag },
            new ArticleTag { ArticleId = second.Id, Tag = tag });
        db.Reactions.Add(new Reaction { ArticleId = first.Id, UserId = reader.Id });

        var comment = new Comment { ArticleId = first.Id, UserId = reader.Id, Content = "مقال مفيد، شكرًا لك." };
        db.Comments.Add(comment);
        await db.SaveChangesAsync();

        db.Comments.Add(new Comment { ArticleId = first.Id, UserId = author.Id, Content = "شكرًا لقراءتك.", ParentId = comment.Id });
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
