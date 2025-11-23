using ArticlesApp.API.Data;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace ArticlesApp.API.Services;

public class UserService : IUserService
{
    private readonly ApplicationDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;

    public UserService(ApplicationDbContext context, UserManager<ApplicationUser> userManager)
    {
        _context = context;
        _userManager = userManager;
    }

    public async Task<(bool Success, string? Error, UserProfileResponse? Profile)> GetProfileAsync(string userId)
    {
        var user = await _context.Users.FindAsync(userId);

        if (user == null)
        {
            return (false, "المستخدم غير موجود", null);
        }

        var roles = await _userManager.GetRolesAsync(user);
        var role = roles.FirstOrDefault() ?? "Reader";

        var profile = new UserProfileResponse
        {
            UserId = user.Id,
            Email = user.Email!,
            DisplayName = user.DisplayName ?? user.Email!,
            ProfilePictureUrl = user.ProfilePictureUrl,
            Bio = user.Bio,
            Role = role,
            PromotedToAuthorAt = user.PromotedToAuthorAt
        };

        return (true, null, profile);
    }

    public async Task<(bool Success, string? Error, UserProfileResponse? Profile)> UpdateProfileAsync(string userId, UpdateProfileRequest request)
    {
        var user = await _context.Users.FindAsync(userId);

        if (user == null)
        {
            return (false, "المستخدم غير موجود", null);
        }

        // Update user info
        user.DisplayName = request.DisplayName;
        user.Bio = request.Bio;

        await _context.SaveChangesAsync();

        var roles = await _userManager.GetRolesAsync(user);
        var role = roles.FirstOrDefault() ?? "Reader";

        var profile = new UserProfileResponse
        {
            UserId = user.Id,
            Email = user.Email!,
            DisplayName = user.DisplayName ?? user.Email!,
            ProfilePictureUrl = user.ProfilePictureUrl,
            Bio = user.Bio,
            Role = role,
            PromotedToAuthorAt = user.PromotedToAuthorAt
        };

        return (true, null, profile);
    }

    public async Task<(bool Success, string? Error)> ChangePasswordAsync(string userId, ChangePasswordRequest request)
    {
        var user = await _context.Users.FindAsync(userId);

        if (user == null)
        {
            return (false, "المستخدم غير موجود");
        }

        var result = await _userManager.ChangePasswordAsync(user, request.CurrentPassword, request.NewPassword);

        if (!result.Succeeded)
        {
            var errors = string.Join(", ", result.Errors.Select(e => e.Description));
            return (false, errors);
        }

        return (true, null);
    }

    public async Task<(bool Success, string? Error, UserSettingsDto? Settings)> GetSettingsAsync(string userId)
    {
        var user = await _context.Users.FindAsync(userId);

        if (user == null)
        {
            return (false, "المستخدم غير موجود", null);
        }

        var settings = await _context.UserSettings
            .FirstOrDefaultAsync(s => s.UserId == userId);

        // Create default settings if not exists
        if (settings == null)
        {
            settings = new UserSettings
            {
                UserId = userId,
                EmailNotifications = true,
                ArticleNotifications = true,
                CommentNotifications = true,
                TwoFactorAuthEnabled = false
            };
            _context.UserSettings.Add(settings);
            await _context.SaveChangesAsync();
        }

        var settingsDto = new UserSettingsDto
        {
            EmailNotifications = settings.EmailNotifications,
            ArticleNotifications = settings.ArticleNotifications,
            CommentNotifications = settings.CommentNotifications,
            TwoFactorAuthEnabled = settings.TwoFactorAuthEnabled
        };

        return (true, null, settingsDto);
    }

    public async Task<(bool Success, string? Error, UserSettingsDto? Settings)> UpdateSettingsAsync(string userId, UserSettingsDto settingsDto)
    {
        var user = await _context.Users.FindAsync(userId);

        if (user == null)
        {
            return (false, "المستخدم غير موجود", null);
        }

        var settings = await _context.UserSettings
            .FirstOrDefaultAsync(s => s.UserId == userId);

        if (settings == null)
        {
            settings = new UserSettings
            {
                UserId = userId
            };
            _context.UserSettings.Add(settings);
        }

        settings.EmailNotifications = settingsDto.EmailNotifications;
        settings.ArticleNotifications = settingsDto.ArticleNotifications;
        settings.CommentNotifications = settingsDto.CommentNotifications;
        settings.TwoFactorAuthEnabled = settingsDto.TwoFactorAuthEnabled;
        settings.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return (true, null, settingsDto);
    }
}
