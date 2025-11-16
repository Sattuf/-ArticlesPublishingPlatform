using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using ArticlesApp.API.Data;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using ArticlesApp.API.Services;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace ArticlesApp.API.Tests;

public class ArticleServiceTests
{
    private static ApplicationDbContext CreateInMemoryDbContext()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(databaseName: $"ArticlesTestDb_{Guid.NewGuid()}")
            .Options;

        return new ApplicationDbContext(options);
    }

    [Fact]
    public async Task CreateArticleAsync_Should_Create_Published_Article_With_Generated_Slug()
    {
        // Arrange
        using var context = CreateInMemoryDbContext();

        var authorId = "author-1";
        var author = new ApplicationUser
        {
            Id = authorId,
            Email = "author@example.com",
            UserName = "author@example.com",
            DisplayName = "Test Author"
        };

        context.Users.Add(author);
        await context.SaveChangesAsync();

        var service = new ArticleService(context);

        var request = new CreateArticleRequest
        {
            Title = "مقال تجريبي لاختبار الخدمة",
            Content = "هذا هو محتوى المقال التجريبي.",
            Excerpt = "ملخص قصير",
            Status = ArticleStatus.Published,
            Tags = new List<string> { "اختبار", "مقالات" }
        };

        // Act
        var (success, error, article) = await service.CreateArticleAsync(request, authorId);

        // Assert
        Assert.True(success);
        Assert.Null(error);
        Assert.NotNull(article);
        Assert.Equal(request.Title, article!.Title);
        Assert.Equal(ArticleStatus.Published, article.Status);
        Assert.NotNull(article.PublishedAt);

        // يجب أن يتم توليد Slug من العنوان ويتضمن أحرفًا عربية/لاتينية صحيحة مع شرطات
        Assert.False(string.IsNullOrWhiteSpace(article.Slug));
        Assert.DoesNotContain(" ", article.Slug);

        // التحقق من حفظ العلامات Tags
        Assert.NotNull(article.Tags);
        Assert.Equal(2, article.Tags.Count);
    }
}
