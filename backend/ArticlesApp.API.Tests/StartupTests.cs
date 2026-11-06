using System.Net;
using Xunit;

// The tests configure the app through process-wide environment variables.
[assembly: CollectionBehavior(DisableTestParallelization = true)]

namespace ArticlesApp.API.Tests;

public class StartupTests
{
    [Fact]
    public async Task Production_starts_when_cors_origin_is_configured()
    {
        Environment.SetEnvironmentVariable("Cors__AllowedOrigins__0", "https://example.test");
        try
        {
            using var app = new TestAppFactory("Production");

            var response = await app.Client().GetAsync("/health/live");

            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        }
        finally
        {
            Environment.SetEnvironmentVariable("Cors__AllowedOrigins__0", null);
        }
    }

    [Fact]
    public void Production_refuses_to_start_without_a_cors_origin()
    {
        using var app = new TestAppFactory("Production");

        Assert.ThrowsAny<Exception>(() => app.Client());
    }

    [Fact]
    public void App_refuses_to_start_with_a_short_jwt_key()
    {
        using var app = new TestAppFactory();
        Environment.SetEnvironmentVariable("JWT_SECRET_KEY", "too-short");

        Assert.ThrowsAny<Exception>(() => app.Client());
    }

    [Fact]
    public void Repository_settings_contain_no_secrets()
    {
        var settings = Path.Combine(AppContext.BaseDirectory, "appsettings.json");
        Assert.True(File.Exists(settings), "appsettings.json should be copied next to the tests");

        var json = System.Text.Json.JsonDocument.Parse(File.ReadAllText(settings)).RootElement;

        Assert.Equal("", json.GetProperty("JwtSettings").GetProperty("SecretKey").GetString());
        Assert.Equal("", json.GetProperty("ConnectionStrings").GetProperty("DefaultConnection").GetString());
        Assert.Equal("", json.GetProperty("EmailSettings").GetProperty("Password").GetString());
    }
}
