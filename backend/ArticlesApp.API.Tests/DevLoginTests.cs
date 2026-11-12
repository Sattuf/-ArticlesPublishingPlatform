using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Xunit;

namespace ArticlesApp.API.Tests;

public class DevLoginTests
{
    private static Task<HttpResponseMessage> LoginAsync(TestAppFactory app, string role) =>
        app.Client().PostAsJsonAsync("/api/dev-auth/login", new { role });

    [Theory]
    [InlineData("Admin", "/api/admin/users", HttpStatusCode.OK)]
    [InlineData("Author", "/api/admin/users", HttpStatusCode.Forbidden)]
    [InlineData("Reader", "/api/user/profile", HttpStatusCode.OK)]
    public async Task Development_issues_a_working_token_for_each_role(string role, string url, HttpStatusCode expected)
    {
        using var app = new TestAppFactory();

        var response = await LoginAsync(app, role);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;
        Assert.Equal(role, body.GetProperty("role").GetString());

        var client = app.Client();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", body.GetProperty("token").GetString());
        Assert.Equal(expected, (await client.GetAsync(url)).StatusCode);
    }

    [Fact]
    public async Task Unknown_role_is_rejected()
    {
        using var app = new TestAppFactory();

        Assert.Equal(HttpStatusCode.BadRequest, (await LoginAsync(app, "Owner")).StatusCode);
    }

    [Theory]
    [InlineData("Production")]
    [InlineData("Staging")]
    public async Task Route_does_not_exist_outside_development(string environment)
    {
        Environment.SetEnvironmentVariable("Cors__AllowedOrigins__0", "https://example.test");
        try
        {
            using var app = new TestAppFactory(environment);

            Assert.Equal(HttpStatusCode.NotFound, (await LoginAsync(app, "Admin")).StatusCode);
        }
        finally
        {
            Environment.SetEnvironmentVariable("Cors__AllowedOrigins__0", null);
        }
    }
}
