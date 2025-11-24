using ArticlesApp.API.DTOs;

namespace ArticlesApp.API.Services;

public interface IAuthService
{
    Task<(bool Success, string? Error, LoginResponse? Response)> RegisterAsync(RegisterRequest request);
    Task<(bool Success, string? Error, LoginResponse? Response)> LoginAsync(LoginRequest request);
    Task<(bool Success, string? Error)> ForgotPasswordAsync(ForgotPasswordRequest request);
    Task<(bool Success, string? Error)> ResetPasswordAsync(ResetPasswordRequest request);
    Task<(bool Success, string? Error)> ConfirmEmailAsync(ConfirmEmailRequest request);
    Task<(bool Success, string? Error)> ResendConfirmationEmailAsync(string email);
    Task<(bool Success, string? Error, LoginResponse? Response)> GoogleLoginAsync(GoogleLoginRequest request);
    Task<(bool Success, string? Error)> SetPasswordAsync(SetPasswordRequest request);
}
