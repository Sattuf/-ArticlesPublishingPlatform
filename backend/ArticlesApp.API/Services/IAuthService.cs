using ArticlesApp.API.DTOs;

namespace ArticlesApp.API.Services;

public interface IAuthService
{
    Task<(bool Success, string? Error, LoginResponse? Response)> GoogleLoginAsync(GoogleLoginRequest request);
    /// <summary>Kayıt ve girişte: başarılı ama Response boşsa kod gönderilmiştir ve hesap doğrulama bekliyordur.</summary>
    Task<(bool Success, string? Error, LoginResponse? Response)> RegisterAsync(RegisterRequest request);
    Task<(bool Success, string? Error, LoginResponse? Response)> LoginAsync(EmailLoginRequest request);

    /// <summary>Hesap varsa sıfırlama kodu gönderir. E-posta servisi ayarlı değilse veya gönderim başarısızsa false döner.</summary>
    Task<bool> ForgotPasswordAsync(ForgotPasswordRequest request);
    Task<(bool Success, string? Error)> ConfirmEmailAsync(ConfirmEmailRequest request);
    Task<(bool Success, string? Error)> ResetPasswordAsync(ResetPasswordRequest request);
}
