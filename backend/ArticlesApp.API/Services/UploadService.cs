using ArticlesApp.API.Localization;
using ArticlesApp.API.Data;
using ArticlesApp.API.Models;
using Microsoft.EntityFrameworkCore;
using System.Text;
using System.Linq;

namespace ArticlesApp.API.Services;

public class UploadService : IUploadService
{
    private readonly ApplicationDbContext _context;
    private readonly IConfiguration _configuration;
    private readonly IWebHostEnvironment _environment;
    private static readonly Dictionary<string, List<byte[]>> _imageFileSignatures = new(StringComparer.OrdinalIgnoreCase)
    {
        [".jpg"] = new() { new byte[] { 0xFF, 0xD8, 0xFF } },
        [".jpeg"] = new() { new byte[] { 0xFF, 0xD8, 0xFF } },
        [".png"] = new() { new byte[] { 0x89, 0x50, 0x4E, 0x47 } },
        [".gif"] = new() { new byte[] { 0x47, 0x49, 0x46, 0x38 } },
        [".webp"] = new() { new byte[] { 0x52, 0x49, 0x46, 0x46 } }
    };
    private static readonly HashSet<string> _imageContentTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "image/jpeg",
        "image/png",
        "image/gif",
        "image/webp"
    };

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
            return (false, L.T("Dosya seçilmedi", "لم يتم تحديد ملف"), null);
        }

        var uploadSettings = _configuration.GetSection("UploadSettings");
        var maxFileSizeMB = int.Parse(uploadSettings["MaxFileSizeInMB"] ?? "5");
        var allowedExtensions = uploadSettings.GetSection("AllowedExtensions").Get<string[]>() ?? Array.Empty<string>();

        var validationResult = ValidateImageFile(file, allowedExtensions, maxFileSizeMB);
        if (!validationResult.Success)
        {
            return (false, validationResult.Error, null);
        }
        var extension = validationResult.Extension!;

        var uploadPath = uploadSettings["UploadPath"] ?? "wwwroot/uploads";
        var fullPath = Path.Combine(_environment.ContentRootPath, uploadPath);

        if (!Directory.Exists(fullPath))
        {
            Directory.CreateDirectory(fullPath);
        }

        var fileName = GenerateSafeFileName(extension);
        var filePath = Path.Combine(fullPath, fileName);

        using (var stream = new FileStream(filePath, FileMode.Create))
        {
            await file.CopyToAsync(stream);
        }

        // Temel URL'yi yapılandırmadan al veya varsayılanı kullan
        var baseUrl = _configuration["BaseUrl"] ?? "http://localhost:5001";
        var url = $"{baseUrl}/uploads/{fileName}";

        var upload = new Upload
        {
            Url = url,
            FileName = SanitizeFileName(file.FileName),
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
            return (false, L.T("Görsel seçilmedi", "لم يتم تحديد صورة"), null);
        }

        var maxFileSizeMB = 2;
        var profileExtensions = new[] { ".jpg", ".jpeg", ".png", ".gif", ".webp" };
        var validationResult = ValidateImageFile(file, profileExtensions, maxFileSizeMB);
        if (!validationResult.Success)
        {
            return (false, validationResult.Error, null);
        }
        var extension = validationResult.Extension!;

        // Profil resimleri klasörünü oluştur
        var uploadPath = "wwwroot/uploads/profile-pictures";
        var fullPath = Path.Combine(_environment.ContentRootPath, uploadPath);

        if (!Directory.Exists(fullPath))
        {
            Directory.CreateDirectory(fullPath);
        }

        // Benzersiz dosya adı üret
        var fileName = $"{userId}_{Guid.NewGuid():N}{extension}";
        var filePath = Path.Combine(fullPath, fileName);

        // Dosyayı kaydet
        using (var stream = new FileStream(filePath, FileMode.Create))
        {
            await file.CopyToAsync(stream);
        }

        // Temel URL'yi al
        var baseUrl = _configuration["BaseUrl"] ?? "http://localhost:5001";
        var url = $"{baseUrl}/uploads/profile-pictures/{fileName}";

        // Kullanıcının profil resmini güncelle
        var user = await _context.Users.FindAsync(userId);
        if (user != null)
        {
            // Varsa eski profil resmini sil
            if (!string.IsNullOrEmpty(user.ProfilePictureUrl))
            {
                var oldFileName = ExtractFileNameSafely(user.ProfilePictureUrl);
                if (!string.IsNullOrEmpty(oldFileName))
                {
                    var oldFilePath = Path.Combine(fullPath, oldFileName);
                    if (File.Exists(oldFilePath))
                    {
                        File.Delete(oldFilePath);
                    }
                }
            }

            user.ProfilePictureUrl = url;
            await _context.SaveChangesAsync();
        }

        // Yükleme kaydını sakla
        var upload = new Upload
        {
            Url = url,
            FileName = SanitizeFileName(file.FileName),
            ContentType = file.ContentType,
            FileSizeBytes = file.Length,
            UploadedBy = userId
        };

        _context.Uploads.Add(upload);
        await _context.SaveChangesAsync();

        return (true, null, url);
    }

    private (bool Success, string? Error, string? Extension) ValidateImageFile(IFormFile file, string[] allowedExtensions, int maxFileSizeMb)
    {
        var normalizedExtensions = allowedExtensions
            .Select(e => e?.Trim().ToLowerInvariant())
            .Where(e => !string.IsNullOrWhiteSpace(e))
            .Distinct()
            .ToArray();

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!normalizedExtensions.Contains(extension))
        {
            return (false, $"File type {extension} is not allowed", null);
        }

        if (file.Length > maxFileSizeMb * 1024 * 1024)
        {
            return (false, $"File size exceeds {maxFileSizeMb}MB limit", null);
        }

        if (!_imageContentTypes.Contains(file.ContentType))
        {
            return (false, L.T("Geçersiz dosya türü", "نوع الملف غير صالح"), null);
        }

        if (!IsSignatureValid(file, extension))
        {
            return (false, L.T("Dosya içeriği belirtilen türle uyuşmuyor", "محتوى الملف لا يطابق النوع المحدد"), null);
        }

        return (true, null, extension);
    }

    private static bool IsSignatureValid(IFormFile file, string extension)
    {
        if (!_imageFileSignatures.TryGetValue(extension, out var signatures) || signatures.Count == 0)
        {
            return false;
        }

        using var stream = file.OpenReadStream();
        using var reader = new BinaryReader(stream, Encoding.UTF8, leaveOpen: false);
        var maxSignatureLength = signatures.Max(s => s.Length);
        var headerBytes = reader.ReadBytes(maxSignatureLength);

        return signatures.Any(signature => headerBytes.Take(signature.Length).SequenceEqual(signature));
    }

    private static string GenerateSafeFileName(string extension)
    {
        return $"{Guid.NewGuid():N}{extension.ToLowerInvariant()}";
    }

    private static string SanitizeFileName(string fileName)
    {
        var safeName = Path.GetFileName(fileName);
        if (string.IsNullOrWhiteSpace(safeName))
        {
            return "upload";
        }

        var invalidChars = Path.GetInvalidFileNameChars();
        var builder = new StringBuilder(safeName.Length);
        foreach (var ch in safeName)
        {
            builder.Append(invalidChars.Contains(ch) ? '-' : ch);
        }

        return builder.ToString();
    }

    private static string? ExtractFileNameSafely(string url)
    {
        if (string.IsNullOrWhiteSpace(url))
        {
            return null;
        }

        if (Uri.TryCreate(url, UriKind.Absolute, out var absoluteUri))
        {
            return Path.GetFileName(absoluteUri.LocalPath);
        }

        return Path.GetFileName(url);
    }
}
