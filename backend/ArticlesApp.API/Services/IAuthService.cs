using ArticlesApp.API.DTOs;

namespace ArticlesApp.API.Services;

public interface IAuthService
{
    Task<(bool Success, string? Error, LoginResponse? Response)> GoogleLoginAsync(GoogleLoginRequest request);
    Task<LoginResponse> DevLoginAsync(string role);
    Task<(bool Success, string? Error, LoginResponse? Response)> RegisterAsync(RegisterRequest request);
    Task<(bool Success, string? Error, LoginResponse? Response)> LoginAsync(EmailLoginRequest request);
}
