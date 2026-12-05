using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Xunit;

namespace ArticlesApp.API.Tests;

public class EmailAuthTests : IDisposable
{
    private readonly TestAppFactory _app = new();

    public void Dispose() => _app.Dispose();

    private Task<HttpResponseMessage> RegisterAsync(HttpClient client, string email, string password = "secret123", string name = "New Writer") =>
        client.PostAsJsonAsync("/api/auth/register", new { displayName = name, email, password });

    private Task<HttpResponseMessage> LoginAsync(HttpClient client, string email, string password) =>
        client.PostAsJsonAsync("/api/auth/login", new { email, password });

    private static async Task<JsonElement> JsonAsync(HttpResponseMessage response) =>
        JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement.Clone();

    [Fact]
    public async Task Register_creates_a_reader_and_the_token_works()
    {
        var client = _app.Client();
        var response = await RegisterAsync(client, "writer@example.test");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await JsonAsync(response);
        Assert.Equal("Reader", body.GetProperty("role").GetString());

        var authed = _app.Client();
        authed.DefaultRequestHeaders.Authorization = new("Bearer", body.GetProperty("token").GetString());
        Assert.Equal(HttpStatusCode.OK, (await authed.GetAsync("/api/user/profile")).StatusCode);
    }

    [Fact]
    public async Task Registered_user_can_sign_in_and_a_wrong_password_is_refused()
    {
        var client = _app.Client();
        Assert.Equal(HttpStatusCode.OK, (await RegisterAsync(client, "writer@example.test")).StatusCode);

        Assert.Equal(HttpStatusCode.OK, (await LoginAsync(client, "WRITER@example.test", "secret123")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await LoginAsync(client, "writer@example.test", "wrong-pass1")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await LoginAsync(client, "nobody@example.test", "secret123")).StatusCode);
    }

    // Sunucu mesajları varsayılan olarak Türkçedir; "Accept-Language: ar" ile Arapça döner
    [Fact]
    public async Task Error_messages_follow_the_request_language()
    {
        var turkish = _app.Client();
        var tr = await LoginAsync(turkish, "nobody@example.test", "secret123");
        Assert.Equal("E-posta adresi veya şifre hatalı.", (await JsonAsync(tr)).GetProperty("message").GetString());

        var arabic = _app.Client();
        arabic.DefaultRequestHeaders.AcceptLanguage.ParseAdd("ar");
        var ar = await LoginAsync(arabic, "nobody@example.test", "secret123");
        Assert.Equal("البريد الإلكتروني أو كلمة المرور غير صحيحة.", (await JsonAsync(ar)).GetProperty("message").GetString());
    }

    [Fact]
    public async Task Duplicate_email_and_weak_password_are_rejected_with_a_message()
    {
        var client = _app.Client();
        Assert.Equal(HttpStatusCode.OK, (await RegisterAsync(client, "writer@example.test")).StatusCode);

        var duplicate = await RegisterAsync(client, "writer@example.test");
        Assert.Equal(HttpStatusCode.BadRequest, duplicate.StatusCode);
        Assert.False(string.IsNullOrEmpty((await JsonAsync(duplicate)).GetProperty("message").GetString()));

        var weak = await RegisterAsync(client, "other@example.test", password: "abcdefgh");
        Assert.Equal(HttpStatusCode.BadRequest, weak.StatusCode);
    }

    [Fact]
    public async Task Google_account_without_password_cannot_use_email_login()
    {
        await _app.CreateUserAsync("google-only@example.test", "Author");

        var response = await LoginAsync(_app.Client(), "google-only@example.test", "anything1");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Bootstrap_admin_email_becomes_admin_on_register()
    {
        var response = await RegisterAsync(_app.Client(), TestAppFactory.AdminEmail);
        Assert.Equal("Admin", (await JsonAsync(response)).GetProperty("role").GetString());
    }

    [Fact]
    public async Task Repeated_wrong_passwords_lock_the_account()
    {
        var client = _app.Client();
        await RegisterAsync(client, "writer@example.test");
        for (var i = 0; i < 5; i++)
        {
            await LoginAsync(client, "writer@example.test", "wrong-pass1");
        }

        var response = await LoginAsync(client, "writer@example.test", "secret123");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Contains("15", (await JsonAsync(response)).GetProperty("message").GetString());
    }
}
