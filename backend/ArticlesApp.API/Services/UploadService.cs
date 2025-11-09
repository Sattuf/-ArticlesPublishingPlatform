using ArticlesApp.API.Data;
using ArticlesApp.API.Models;
using Microsoft.EntityFrameworkCore;

namespace ArticlesApp.API.Services;

public class UploadService : IUploadService
{
    private readonly ApplicationDbContext _context;
    private readonly IConfiguration _configuration;
    private readonly IWebHostEnvironment _environment;

    public UploadService(
        ApplicationDbContext context,
        IConfiguration configuration,
        IWebHostEnvironment environment)
    {
        _context = context;
        _configuration = configuration;
        _environment = environment;
    }

    public async Task<(bool Success, string? Error, string? Url)> UploadImageAsync(IFormFile file, string userId)
    {
        if (file == null || file.Length == 0)
        {
            return (false, "No file provided", null);
        }

        var uploadSettings = _configuration.GetSection("UploadSettings");
        var maxFileSizeMB = int.Parse(uploadSettings["MaxFileSizeInMB"] ?? "5");
        var allowedExtensions = uploadSettings.GetSection("AllowedExtensions").Get<string[]>() ?? Array.Empty<string>();

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!allowedExtensions.Contains(extension))
        {
            return (false, $"File type {extension} is not allowed", null);
        }

        if (file.Length > maxFileSizeMB * 1024 * 1024)
        {
            return (false, $"File size exceeds {maxFileSizeMB}MB limit", null);
        }

        var uploadPath = uploadSettings["UploadPath"] ?? "wwwroot/uploads";
        var fullPath = Path.Combine(_environment.ContentRootPath, uploadPath);

        if (!Directory.Exists(fullPath))
        {
            Directory.CreateDirectory(fullPath);
        }

        var fileName = $"{Guid.NewGuid()}{extension}";
        var filePath = Path.Combine(fullPath, fileName);

        using (var stream = new FileStream(filePath, FileMode.Create))
        {
            await file.CopyToAsync(stream);
        }

        // Get the base URL from configuration or use default
        var baseUrl = _configuration["BaseUrl"] ?? "http://localhost:5001";
        var url = $"{baseUrl}/uploads/{fileName}";

        var upload = new Upload
        {
            Url = url,
            FileName = file.FileName,
            ContentType = file.ContentType,
            FileSizeBytes = file.Length,
            UploadedBy = userId
        };

        _context.Uploads.Add(upload);
        await _context.SaveChangesAsync();

        return (true, null, url);
    }

    public async Task<(bool Success, string? Error, string? Url)> UploadProfilePictureAsync(IFormFile file, string userId)
    {
        if (file == null || file.Length == 0)
        {
            return (false, "لم يتم تحديد صورة", null);
        }

        // Validate file type (only images)
        var allowedExtensions = new[] { ".jpg", ".jpeg", ".png", ".gif", ".webp" };
        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        
        if (!allowedExtensions.Contains(extension))
        {
            return (false, "نوع الملف غير مدعوم. يرجى رفع صورة (jpg, png, gif, webp)", null);
        }

        // Validate file size (max 2MB for profile pictures)
        var maxFileSizeMB = 2;
        if (file.Length > maxFileSizeMB * 1024 * 1024)
        {
            return (false, $"حجم الصورة يجب أن لا يتجاوز {maxFileSizeMB}MB", null);
        }

        // Create profile-pictures directory
        var uploadPath = "wwwroot/uploads/profile-pictures";
        var fullPath = Path.Combine(_environment.ContentRootPath, uploadPath);

        if (!Directory.Exists(fullPath))
        {
            Directory.CreateDirectory(fullPath);
        }

        // Generate unique filename
        var fileName = $"{userId}_{Guid.NewGuid()}{extension}";
        var filePath = Path.Combine(fullPath, fileName);

        // Save file
        using (var stream = new FileStream(filePath, FileMode.Create))
        {
            await file.CopyToAsync(stream);
        }

        // Get the base URL
        var baseUrl = _configuration["BaseUrl"] ?? "http://localhost:5001";
        var url = $"{baseUrl}/uploads/profile-pictures/{fileName}";

        // Update user profile picture
        var user = await _context.Users.FindAsync(userId);
        if (user != null)
        {
            // Delete old profile picture if exists
            if (!string.IsNullOrEmpty(user.ProfilePictureUrl))
            {
                var oldFileName = Path.GetFileName(new Uri(user.ProfilePictureUrl).LocalPath);
                var oldFilePath = Path.Combine(fullPath, oldFileName);
                if (File.Exists(oldFilePath))
                {
                    File.Delete(oldFilePath);
                }
            }

            user.ProfilePictureUrl = url;
            await _context.SaveChangesAsync();
        }

        // Save upload record
        var upload = new Upload
        {
            Url = url,
            FileName = file.FileName,
            ContentType = file.ContentType,
            FileSizeBytes = file.Length,
            UploadedBy = userId
        };

        _context.Uploads.Add(upload);
        await _context.SaveChangesAsync();

        return (true, null, url);
    }
}
