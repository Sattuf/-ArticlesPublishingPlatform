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
}
