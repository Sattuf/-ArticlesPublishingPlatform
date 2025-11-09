namespace ArticlesApp.API.Services;

public interface IUploadService
{
    Task<(bool Success, string? Error, string? Url)> UploadImageAsync(IFormFile file, string userId);
    Task<(bool Success, string? Error, string? Url)> UploadProfilePictureAsync(IFormFile file, string userId);
}
