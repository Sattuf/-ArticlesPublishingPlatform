using System.Net;
using System.Text.Json;
using ArticlesApp.API.Configuration;
using ArticlesApp.API.Services;
using Microsoft.Extensions.Options;
using Xunit;

namespace ArticlesApp.API.Tests;

public class AuthenticationTests : IDisposable
{
    private readonly TestAppFactory _app = new();

    public void Dispose() => _app.Dispose();

    private static GoogleUserInfo Google(string email, string subject = "subject-1", bool verified = true) =>
        new(subject, email, verified, "Test User", null);

    private async Task<string> LoginRoleAsync()
    {
        var response = await _app.GoogleLoginAsync(_app.Client());
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return json.RootElement.GetProperty("role").GetString()!;
    }

    [Fact]
    public async Task New_google_user_becomes_reader()
    {
        _app.Google.Next = Google("new@example.test");

        Assert.Equal("Reader", await LoginRoleAsync());
    }

    [Fact]
    public async Task Bootstrap_email_becomes_admin_and_issued_token_works()
    {
        _app.Google.Next = Google(TestAppFactory.AdminEmail.ToUpperInvariant());

        var response = await _app.GoogleLoginAsync(_app.Client());
        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var client = _app.Client();
        client.DefaultRequestHeaders.Authorization =
            new("Bearer", json.RootElement.GetProperty("token").GetString());

        Assert.Equal("Admin", json.RootElement.GetProperty("role").GetString());
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/admin/users")).StatusCode);
    }

    [Fact]
    public async Task Existing_bootstrap_reader_is_promoted()
    {
        await _app.CreateUserAsync(TestAppFactory.AdminEmail, "Reader");
        _app.Google.Next = Google(TestAppFactory.AdminEmail);

        Assert.Equal("Admin", await LoginRoleAsync());
    }

    [Fact]
    public async Task Unverified_google_email_is_rejected()
    {
        _app.Google.Next = Google("new@example.test", verified: false);

        Assert.Equal(HttpStatusCode.Unauthorized, (await _app.GoogleLoginAsync(_app.Client())).StatusCode);
    }

    [Fact]
    public async Task Invalid_google_token_is_rejected()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await _app.GoogleLoginAsync(_app.Client())).StatusCode);
    }

    [Fact]
    public async Task Same_email_with_another_google_subject_is_rejected()
    {
        _app.Google.Next = Google("new@example.test", "subject-1");
        await LoginRoleAsync();

        _app.Google.Next = Google("new@example.test", "subject-2");

        Assert.Equal(HttpStatusCode.Unauthorized, (await _app.GoogleLoginAsync(_app.Client())).StatusCode);
    }

    [Fact]
    public async Task Deactivated_user_cannot_sign_in()
    {
        var user = await _app.CreateUserAsync("new@example.test", "Reader");
        await _app.UpdateUserAsync(user.Id, (users, u) => { u.IsActive = false; return users.UpdateAsync(u); });
        _app.Google.Next = Google("new@example.test");

        Assert.Equal(HttpStatusCode.Unauthorized, (await _app.GoogleLoginAsync(_app.Client())).StatusCode);
    }

    [Fact]
    public async Task Token_validator_refuses_to_run_without_a_client_id()
    {
        var validator = new GoogleTokenValidator(Options.Create(new GoogleAuthSettings()));

        await Assert.ThrowsAsync<InvalidOperationException>(() => validator.ValidateAsync("token"));
    }

    [Fact]
    public async Task Old_token_of_a_deactivated_user_stops_working_immediately()
    {
        var user = await _app.CreateUserAsync("reader@example.test", "Reader");
        var client = _app.Client(user, "Reader");
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/user/profile")).StatusCode);

        await _app.UpdateUserAsync(user.Id, (users, u) => { u.IsActive = false; return users.UpdateAsync(u); });

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/user/profile")).StatusCode);
    }

    [Fact]
    public async Task Old_token_of_a_deleted_user_stops_working_immediately()
    {
        var user = await _app.CreateUserAsync("reader@example.test", "Reader");
        var client = _app.Client(user, "Reader");

        await _app.UpdateUserAsync(user.Id, (users, u) => users.DeleteAsync(u));

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/user/profile")).StatusCode);
    }

    [Fact]
    public async Task Demoted_admin_loses_access_with_an_old_token()
    {
        var user = await _app.CreateUserAsync("admin@example.test", "Admin");
        var client = _app.Client(user, "Admin");
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/admin/users")).StatusCode);

        await _app.UpdateUserAsync(user.Id, async (users, u) =>
        {
            await users.RemoveFromRoleAsync(u, "Admin");
            await users.AddToRoleAsync(u, "Reader");
        });

        Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync("/api/admin/users")).StatusCode);
    }

    [Fact]
    public async Task Sign_in_attempts_are_rate_limited()
    {
        var client = _app.Client();
        var codes = new List<HttpStatusCode>();
        for (var i = 0; i < 11; i++)
        {
            codes.Add((await _app.GoogleLoginAsync(client)).StatusCode);
        }

        Assert.All(codes.Take(10), code => Assert.Equal(HttpStatusCode.Unauthorized, code));
        Assert.Equal(HttpStatusCode.TooManyRequests, codes[10]);
    }
}
