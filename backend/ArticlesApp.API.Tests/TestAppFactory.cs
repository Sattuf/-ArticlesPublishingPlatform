using System.IdentityModel.Tokens.Jwt;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using ArticlesApp.API.Data;
using ArticlesApp.API.Models;
using ArticlesApp.API.Services;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;

namespace ArticlesApp.API.Tests;

/// <summary>
/// Gerçek HTTP hattını, benzersiz dizinleri ve yabancı anahtarları uygulayan
/// SQLite üzerinde çalıştırır. PostgreSQL geçişlerini çalıştırmaz.
/// </summary>
public class TestAppFactory : WebApplicationFactory<ApplicationDbContext>
{
    public const string JwtKey = "test-only-signing-key-test-only-signing-key";
    public const string AdminEmail = "first-admin@example.test";

    private readonly SqliteConnection _connection = new("DataSource=:memory:");
    private readonly string _environment;

    public FakeGoogleTokenValidator Google { get; } = new();

    /// <summary>Extra service overrides applied after the app's own registrations.</summary>
    public Action<IServiceCollection>? ConfigureServices { get; set; }

    public TestAppFactory(string environment = "Development")
    {
        _environment = environment;
        Environment.SetEnvironmentVariable("JWT_SECRET_KEY", JwtKey);
        Environment.SetEnvironmentVariable("DB_CONNECTION", "Host=unused;Database=unused");
        Environment.SetEnvironmentVariable("ADMIN_EMAIL", AdminEmail);
        Environment.SetEnvironmentVariable("DevTools__SeedSampleData", "false");

        _connection.Open();
        using var db = new ApplicationDbContext(Options());
        db.Database.EnsureCreated();
    }

    private DbContextOptions<ApplicationDbContext> Options() =>
        new DbContextOptionsBuilder<ApplicationDbContext>().UseSqlite(_connection).Options;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment(_environment);
        builder.ConfigureTestServices(services =>
        {
            var registered = services
                .Where(d => d.ServiceType == typeof(DbContextOptions<ApplicationDbContext>)
                         || d.ServiceType == typeof(DbContextOptions)
                         || d.ServiceType == typeof(IDbContextOptionsConfiguration<ApplicationDbContext>)
                         || d.ServiceType == typeof(IGoogleTokenValidator))
                .ToList();
            foreach (var descriptor in registered)
            {
                services.Remove(descriptor);
            }

            services.AddDbContext<ApplicationDbContext>(o => o.UseSqlite(_connection));
            services.AddSingleton<IGoogleTokenValidator>(Google);
            ConfigureServices?.Invoke(services);
        });
    }

    public async Task<ApplicationUser> CreateUserAsync(string email, string role)
    {
        _ = Services; // uygulamayı başlatır; roller bu sırada oluşturulur
        using var scope = Services.CreateScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var user = new ApplicationUser { UserName = email, Email = email, EmailConfirmed = true, DisplayName = email.Split('@')[0] };
        await users.CreateAsync(user);
        await users.AddToRoleAsync(user, role);
        return user;
    }

    public async Task UpdateUserAsync(string userId, Func<UserManager<ApplicationUser>, ApplicationUser, Task> change)
    {
        using var scope = Services.CreateScope();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        await change(users, (await users.FindByIdAsync(userId))!);
    }

    public async Task<Article> CreateArticleAsync(
        ApplicationUser author,
        string title,
        ArticleStatus status = ArticleStatus.Published,
        ArticleVisibility visibility = ArticleVisibility.Public,
        string? content = null)
    {
        using var db = new ApplicationDbContext(Options());
        var article = new Article
        {
            Title = title,
            Slug = title.ToLowerInvariant() + "-" + Guid.NewGuid().ToString("N")[..8],
            Content = content ?? $"<p>{title} body</p>",
            AuthorId = author.Id,
            Status = status,
            Visibility = visibility,
            PublishedAt = status == ArticleStatus.Published ? DateTime.UtcNow : null
        };
        db.Articles.Add(article);
        await db.SaveChangesAsync();
        return article;
    }

    public async Task<int> ViewCountAsync(int articleId)
    {
        using var db = new ApplicationDbContext(Options());
        return await db.Articles.Where(a => a.Id == articleId).Select(a => a.ViewCount).SingleAsync();
    }

    public HttpClient Client(ApplicationUser? user = null, string? tokenRole = null)
    {
        var client = CreateClient(new WebApplicationFactoryClientOptions
        {
            BaseAddress = new Uri("https://localhost"),
            AllowAutoRedirect = false
        });
        if (user != null)
        {
            client.DefaultRequestHeaders.Authorization =
                new AuthenticationHeaderValue("Bearer", TokenFor(user, tokenRole ?? "Reader"));
        }
        return client;
    }

    private static string TokenFor(ApplicationUser user, string role)
    {
        var token = new JwtSecurityToken(
            "ArticlesApp",
            "ArticlesAppUsers",
            new[]
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id),
                new Claim(ClaimTypes.Email, user.Email!),
                new Claim(ClaimTypes.Role, role)
            },
            expires: DateTime.UtcNow.AddHours(1),
            signingCredentials: new SigningCredentials(
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(JwtKey)), SecurityAlgorithms.HmacSha256));
        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    public Task<HttpResponseMessage> GoogleLoginAsync(HttpClient client) =>
        client.PostAsJsonAsync("/api/auth/google-login", new { idToken = "fake" });

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing)
        {
            _connection.Dispose();
        }
    }
}

public class FakeGoogleTokenValidator : IGoogleTokenValidator
{
    public GoogleUserInfo? Next { get; set; }

    public Task<GoogleUserInfo> ValidateAsync(string idToken) =>
        Next != null ? Task.FromResult(Next) : throw new InvalidOperationException("invalid token");
}
