using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading.Channels;
using ArticlesApp.API.Services;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Xunit;

namespace ArticlesApp.API.Tests;

public class AccountEmailTests : IDisposable
{
    private readonly TestAppFactory _app = new();
    private readonly FakeEmailSender _mail = new();

    public AccountEmailTests()
    {
        _app.ConfigureServices = services => services.Replace(ServiceDescriptor.Singleton<IEmailSender>(_mail));
    }

    public void Dispose() => _app.Dispose();

    private static Task<HttpResponseMessage> PostRegisterAsync(HttpClient client, string email) =>
        client.PostAsJsonAsync("/api/auth/register", new { displayName = "Writer", email, password = "secret123" });

    private static async Task<HttpStatusCode> ConfirmAsync(HttpClient client, string email, string token) =>
        (await client.PostAsJsonAsync("/api/auth/confirm-email", new { email, code = token })).StatusCode;

    private async Task<string> NextCodeAsync(string email)
    {
        var (to, html) = await _mail.NextAsync();
        Assert.Equal(email, to);
        return Regex.Match(html, ">([0-9]{6})<").Groups[1].Value;
    }

    /// <summary>Kayıt olur, e-postayı doğrular, giriş yapar ve oturum belirtecini döndürür.</summary>
    private async Task<string> RegisterAsync(HttpClient client, string email)
    {
        Assert.Equal(HttpStatusCode.OK, (await PostRegisterAsync(client, email)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, await ConfirmAsync(client, email, await NextCodeAsync(email)));
        var response = await client.PostAsJsonAsync("/api/auth/login", new { email, password = "secret123" });
        return JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement.GetProperty("token").GetString()!;
    }

    private static async Task<HttpStatusCode> LoginAsync(HttpClient client, string email, string password) =>
        (await client.PostAsJsonAsync("/api/auth/login", new { email, password })).StatusCode;

    private static Task<HttpResponseMessage> ForgotAsync(HttpClient client, string email) =>
        client.PostAsJsonAsync("/api/auth/forgot-password", new { email });

    private static async Task<HttpStatusCode> ResetAsync(HttpClient client, string email, string token, string password) =>
        (await client.PostAsJsonAsync("/api/auth/reset-password", new { email, code = token, password })).StatusCode;

    private async Task<string> RequestTokenAsync(HttpClient client, string email)
    {
        Assert.Equal(HttpStatusCode.OK, (await ForgotAsync(client, email)).StatusCode);
        return await NextCodeAsync(email);
    }

    [Fact]
    public async Task New_account_cannot_sign_in_until_the_email_is_confirmed()
    {
        var email = TestAppFactory.AdminEmail;
        var client = _app.Client();

        var body = JsonDocument.Parse(await (await PostRegisterAsync(client, email)).Content.ReadAsStringAsync()).RootElement;
        Assert.True(body.GetProperty("requiresConfirmation").GetBoolean());
        Assert.False(body.TryGetProperty("token", out _));
        await NextCodeAsync(email);

        // Giriş denemesi oturum açmaz, yeni bir kod gönderir
        var login = await client.PostAsJsonAsync("/api/auth/login", new { email, password = "secret123" });
        Assert.Contains("requiresConfirmation", await login.Content.ReadAsStringAsync());
        var token = await NextCodeAsync(email);

        Assert.Equal(HttpStatusCode.BadRequest, await ConfirmAsync(client, email, "000000"));
        Assert.Equal(HttpStatusCode.OK, await ConfirmAsync(client, email, token));
        var signedIn = await client.PostAsJsonAsync("/api/auth/login", new { email, password = "secret123" });
        Assert.Contains("\"token\"", await signedIn.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Guessing_codes_is_stopped_after_five_wrong_attempts()
    {
        const string email = "writer@example.test";
        var client = _app.Client();
        await PostRegisterAsync(client, email);
        var code = await NextCodeAsync(email);
        var wrong = code == "111111" ? "222222" : "111111";

        for (var i = 0; i < 5; i++)
        {
            Assert.Equal(HttpStatusCode.BadRequest, await ConfirmAsync(client, email, wrong));
        }

        Assert.Equal(HttpStatusCode.BadRequest, await ConfirmAsync(client, email, code));
        Assert.Equal(HttpStatusCode.BadRequest, await ResetAsync(client, email, code, "brand-new9"));
    }

    [Fact]
    public async Task Failed_delivery_is_reported_and_leaves_no_account_behind()
    {
        const string email = "writer@example.test";
        var client = _app.Client();

        _mail.Fail = true;
        Assert.Equal(HttpStatusCode.BadRequest, (await PostRegisterAsync(client, email)).StatusCode);

        _mail.Fail = false;
        await RegisterAsync(client, email);

        _mail.Fail = true;
        Assert.Equal(HttpStatusCode.ServiceUnavailable, (await ForgotAsync(client, email)).StatusCode);
    }

    [Fact]
    public async Task Google_sign_in_drops_the_password_of_an_unconfirmed_account()
    {
        const string email = "victim@example.test";
        var client = _app.Client();
        await PostRegisterAsync(client, email);

        _app.Google.Next = new GoogleUserInfo("google-sub", email, true, "Owner", null);
        Assert.Equal(HttpStatusCode.OK, (await _app.GoogleLoginAsync(client)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, await LoginAsync(client, email, "secret123"));
    }

    [Fact]
    public async Task Emailed_code_changes_the_password_once_and_ends_old_sessions()
    {
        const string email = "writer@example.test";
        var client = _app.Client();
        var session = _app.Client();
        session.DefaultRequestHeaders.Authorization = new("Bearer", await RegisterAsync(client, email));
        Assert.Equal(HttpStatusCode.OK, (await session.GetAsync("/api/user/profile")).StatusCode);

        var token = await RequestTokenAsync(client, email);
        Assert.Equal(HttpStatusCode.OK, await ResetAsync(client, email, token, "brand-new9"));

        Assert.Equal(HttpStatusCode.OK, await LoginAsync(client, email, "brand-new9"));
        Assert.Equal(HttpStatusCode.Unauthorized, await LoginAsync(client, email, "secret123"));
        Assert.Equal(HttpStatusCode.Unauthorized, (await session.GetAsync("/api/user/profile")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, await ResetAsync(client, email, token, "another-one9"));
    }

    [Fact]
    public async Task Unknown_and_disabled_accounts_get_the_same_answer_but_no_email()
    {
        var client = _app.Client();
        var disabled = await _app.CreateUserAsync("disabled@example.test", "Reader");
        await _app.UpdateUserAsync(disabled.Id, (users, user) => { user.IsActive = false; return users.UpdateAsync(user); });
        await RegisterAsync(client, "known@example.test");

        var unknown = await ForgotAsync(client, "nobody@example.test");
        var off = await ForgotAsync(client, "disabled@example.test");
        var known = await ForgotAsync(client, "known@example.test");

        var expected = await known.Content.ReadAsStringAsync();
        Assert.Equal(expected, await unknown.Content.ReadAsStringAsync());
        Assert.Equal(expected, await off.Content.ReadAsStringAsync());
        Assert.Equal("known@example.test", (await _mail.NextAsync()).To);
        Assert.Equal(0, _mail.Pending);
    }

    [Fact]
    public async Task Invalid_token_and_weak_password_are_rejected()
    {
        const string email = "writer@example.test";
        var client = _app.Client();
        await RegisterAsync(client, email);
        var token = await RequestTokenAsync(client, email);

        Assert.Equal(HttpStatusCode.BadRequest, await ResetAsync(client, email, "000000", "brand-new9"));
        Assert.Equal(HttpStatusCode.BadRequest, await ResetAsync(client, "nobody@example.test", token, "brand-new9"));
        Assert.Equal(HttpStatusCode.BadRequest, await ResetAsync(client, email, token, "abcdefgh"));
        Assert.Equal(HttpStatusCode.OK, await LoginAsync(client, email, "secret123"));
    }

    [Fact]
    public async Task Google_only_account_can_set_a_password()
    {
        const string email = "google-only@example.test";
        await _app.CreateUserAsync(email, "Author");
        var client = _app.Client();

        var token = await RequestTokenAsync(client, email);
        Assert.Equal(HttpStatusCode.OK, await ResetAsync(client, email, token, "brand-new9"));
        Assert.Equal(HttpStatusCode.OK, await LoginAsync(client, email, "brand-new9"));
    }

    [Fact]
    public async Task Missing_mail_configuration_is_reported()
    {
        _mail.IsConfigured = false;
        Assert.Equal(HttpStatusCode.ServiceUnavailable, (await ForgotAsync(_app.Client(), "nobody@example.test")).StatusCode);
    }

    [Fact]
    public async Task Passwordless_trial_login_no_longer_exists()
    {
        var response = await _app.Client().PostAsJsonAsync("/api/dev-auth/login", new { role = "Admin" });
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    private class FakeEmailSender : IEmailSender
    {
        private readonly Channel<(string To, string Html)> _sent = Channel.CreateUnbounded<(string, string)>();

        public bool IsConfigured { get; set; } = true;
        public bool Fail { get; set; }
        public int Pending => _sent.Reader.Count;

        public Task SendAsync(string to, string subject, string html) =>
            Fail ? throw new InvalidOperationException("mail server refused") : _sent.Writer.WriteAsync((to, html)).AsTask();

        public async Task<(string To, string Html)> NextAsync() =>
            await _sent.Reader.ReadAsync().AsTask().WaitAsync(TimeSpan.FromSeconds(10));
    }
}
