using ArticlesApp.API.Models;
using Microsoft.EntityFrameworkCore;

namespace ArticlesApp.API.Data;

public static class SeedReactions
{
    public static async Task AddSampleReactions(ApplicationDbContext context)
    {
        // تحقق من وجود إعجابات بالفعل
        if (await context.Reactions.AnyAsync())
        {
            return; // البيانات موجودة بالفعل
        }

        // احصل على جميع المقالات المنشورة
        var articles = await context.Articles
            .Where(a => a.Status == ArticleStatus.Published && !a.IsDeleted)
            .Take(10)
            .ToListAsync();

        if (!articles.Any())
        {
            return; // لا توجد مقالات
        }

        // احصل على بعض المستخدمين
        var users = await context.Users
            .Where(u => u.IsActive)
            .Take(5)
            .ToListAsync();

        if (!users.Any())
        {
            return; // لا يوجد مستخدمين
        }

        var reactions = new List<Reaction>();
        var random = new Random();

        // أضف إعجابات عشوائية
        foreach (var article in articles)
        {
            // كل مقال يحصل على 1-5 إعجابات
            var likeCount = random.Next(1, 6);
            var selectedUsers = users.OrderBy(x => random.Next()).Take(likeCount);

            foreach (var user in selectedUsers)
            {
                // تحقق من عدم وجود إعجاب مسبق
                var existingReaction = await context.Reactions
                    .FirstOrDefaultAsync(r => r.ArticleId == article.Id && r.UserId == user.Id);

                if (existingReaction == null)
                {
                    reactions.Add(new Reaction
                    {
                        ArticleId = article.Id,
                        UserId = user.Id,
                        Type = ReactionType.Like,
                        CreatedAt = DateTime.UtcNow.AddDays(-random.Next(0, 30))
                    });
                }
            }
        }

        if (reactions.Any())
        {
            await context.Reactions.AddRangeAsync(reactions);
            await context.SaveChangesAsync();
            Console.WriteLine($"✅ تم إضافة {reactions.Count} إعجاب تجريبي");
        }
    }
}
