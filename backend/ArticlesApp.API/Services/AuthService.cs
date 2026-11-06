using ArticlesApp.API.Configuration;
using ArticlesApp.API.Data;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

namespace ArticlesApp.API.Services;

public class AuthService : IAuthService
{
    private const string LoginFailedMessage = "Google ile giriş başarısız oldu. Lütfen tekrar deneyin.";

    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IConfiguration _configuration;
    private readonly IGoogleTokenValidator _googleTokenValidator;
    private readonly GoogleAuthSettings _googleSettings;
    private readonly ILogger<AuthService> _logger;

    public AuthService(
        UserManager<ApplicationUser> userManager,
        IConfiguration configuration,
        IGoogleTokenValidator googleTokenValidator,
        IOptions<GoogleAuthSettings> googleSettings,
        ILogger<AuthService> logger)
    {
        _userManager = userManager;
        _configuration = configuration;
        _googleTokenValidator = googleTokenValidator;
        _googleSettings = googleSettings.Value;
        _logger = logger;
    }

    public async Task<(bool Success, string? Error, LoginResponse? Response)> GoogleLoginAsync(GoogleLoginRequest request)
    {
        try
        {
            var google = await _googleTokenValidator.ValidateAsync(request.IdToken);

            if (!google.EmailVerified)
            {
                return (false, "Önce Google hesabınızdaki e-postayı doğrulamalısınız.", null);
            }

            var user = await _userManager.FindByEmailAsync(google.Email);

            if (user == null)
            {
                user = new ApplicationUser
                {
                    UserName = google.Email,
                    Email = google.Email,
                    DisplayName = google.Name ?? google.Email.Split('@')[0],
                    ProfilePictureUrl = google.Picture,
                    IsActive = true,
                    EmailConfirmed = true, // Google verified this address
                    OAuthProvider = "Google",
                    OAuthProviderId = google.Subject,
                    IsOAuthUser = true,
                    HasPassword = false
                };

                var result = await _userManager.CreateAsync(user);
                if (!result.Succeeded)
                {
                    return (false, string.Join(", ", result.Errors.Select(e => e.Description)), null);
                }

                await _userManager.AddToRoleAsync(user, "Reader");
            }
            else
            {
                if (!user.IsActive)
                {
                    return (false, "Your account has been deactivated. Please contact support.", null);
                }

                // Google can reassign an address, but the subject identifies one account forever.
                if (!string.IsNullOrEmpty(user.OAuthProviderId) && user.OAuthProviderId != google.Subject)
                {
                    _logger.LogWarning("Google subject mismatch for user {UserId}", user.Id);
                    return (false, LoginFailedMessage, null);
                }

                if (string.IsNullOrEmpty(user.OAuthProvider))
                {
                    user.OAuthProvider = "Google";
                    user.OAuthProviderId = google.Subject;
                    user.IsOAuthUser = true;
                    user.EmailConfirmed = true;
                }

                if (!string.IsNullOrEmpty(google.Picture))
                {
                    user.ProfilePictureUrl = google.Picture;
                }
            }

            await PromoteBootstrapAdminAsync(user);

            user.LastLoginAt = DateTime.UtcNow;
            await _userManager.UpdateAsync(user);

            var loginResponse = await GenerateJwtToken(user);
            return (true, null, loginResponse);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Google login failed");
            return (false, LoginFailedMessage, null);
        }
    }

    public async Task<LoginResponse> DevLoginAsync(string role)
    {
        var user = await DevAccounts.EnsureAsync(_userManager, role);
        return await GenerateJwtToken(user);
    }

    private async Task PromoteBootstrapAdminAsync(ApplicationUser user)
    {
        if (!string.Equals(user.Email, _googleSettings.BootstrapAdminEmail, StringComparison.OrdinalIgnoreCase))
        {
            return;
        }

        var roles = await _userManager.GetRolesAsync(user);
        if (roles.Contains("Admin"))
        {
            return;
        }

        await _userManager.RemoveFromRolesAsync(user, roles);
        await _userManager.AddToRoleAsync(user, "Admin");
    }

    private async Task<LoginResponse> GenerateJwtToken(ApplicationUser user)
    {
        var roles = await _userManager.GetRolesAsync(user);
        var role = roles.FirstOrDefault() ?? "Reader";

        var jwtSettings = _configuration.GetSection("JwtSettings");
        var secretKey = jwtSettings["SecretKey"]!;
        var issuer = jwtSettings["Issuer"]!;
        var audience = jwtSettings["Audience"]!;
        var expiryMinutes = int.Parse(jwtSettings["ExpiryInMinutes"]!);

        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id),
            new Claim(ClaimTypes.Email, user.Email!),
            new Claim(ClaimTypes.Name, user.DisplayName ?? user.Email!),
            new Claim(ClaimTypes.Role, role)
        };

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var expiresAt = DateTime.UtcNow.AddMinutes(expiryMinutes);

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: expiresAt,
            signingCredentials: credentials
        );

        var tokenString = new JwtSecurityTokenHandler().WriteToken(token);

        return new LoginResponse
        {
            Token = tokenString,
            UserId = user.Id,
            Email = user.Email!,
            DisplayName = user.DisplayName ?? user.Email!,
            Role = role,
            ProfilePictureUrl = user.ProfilePictureUrl,
            Bio = user.Bio,
            ExpiresAt = expiresAt
        };
    }
}
