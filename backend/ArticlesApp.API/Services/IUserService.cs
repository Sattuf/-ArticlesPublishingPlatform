using ArticlesApp.API.DTOs;

namespace ArticlesApp.API.Services;

public interface IUserService
{
    Task<(bool Success, string? Error, UserProfileResponse? Profile)> GetProfileAsync(string userId);
    Task<(bool Success, string? Error, UserProfileResponse? Profile)> UpdateProfileAsync(string userId, UpdateProfileRequest request);
    Task<(bool Success, string? Error)> ChangePasswordAsync(string userId, ChangePasswordRequest request);
    Task<(bool Success, string? Error, UserSettingsDto? Settings)> GetSettingsAsync(string userId);
    Task<(bool Success, string? Error, UserSettingsDto? Settings)> UpdateSettingsAsync(string userId, UserSettingsDto settings);
}
