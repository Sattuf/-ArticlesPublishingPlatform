using ArticlesApp.API.Configuration;
using Google.Apis.Auth;
using Microsoft.Extensions.Options;

namespace ArticlesApp.API.Services;

public record GoogleUserInfo(string Subject, string Email, bool EmailVerified, string? Name, string? Picture);

public interface IGoogleTokenValidator
{
    Task<GoogleUserInfo> ValidateAsync(string idToken);
}

public class GoogleTokenValidator : IGoogleTokenValidator
{
    private readonly GoogleAuthSettings _settings;

    public GoogleTokenValidator(IOptions<GoogleAuthSettings> settings)
    {
        _settings = settings.Value;
    }

    public async Task<GoogleUserInfo> ValidateAsync(string idToken)
    {
        if (string.IsNullOrWhiteSpace(_settings.ClientId))
        {
            throw new InvalidOperationException("GOOGLE_CLIENT_ID is not configured.");
        }

        // Hedef kitle (audience) olmadan, başka bir Google uygulamasına verilmiş belirteç de kabul edilirdi.
        var payload = await GoogleJsonWebSignature.ValidateAsync(idToken, new GoogleJsonWebSignature.ValidationSettings
        {
            Audience = new[] { _settings.ClientId }
        });

        return new GoogleUserInfo(payload.Subject, payload.Email, payload.EmailVerified, payload.Name, payload.Picture);
    }
}
