using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Google.Apis.Auth;

namespace ArticlesApp.API.Services;

public class AuthService : IAuthService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IConfiguration _configuration;

    public AuthService(UserManager<ApplicationUser> userManager, IConfiguration configuration)
    {
        _userManager = userManager;
        _configuration = configuration;
    }

    public async Task<(bool Success, string? Error, LoginResponse? Response)> GoogleLoginAsync(GoogleLoginRequest request)
    {
        try
        {
            // Verify Google ID Token
            var payload = await Google.Apis.Auth.GoogleJsonWebSignature.ValidateAsync(request.IdToken);
            
            if (payload == null)
            {
                return (false, "Invalid Google token", null);
            }

            var email = payload.Email;
            var googleUserId = payload.Subject;
            var displayName = payload.Name;
            var profilePictureUrl = payload.Picture;

            // Check if user already exists
            var user = await _userManager.FindByEmailAsync(email);
            
            if (user == null)
            {
                // Create new user with Google OAuth
                user = new ApplicationUser
                {
                    UserName = email,
                    Email = email,
                    DisplayName = displayName,
                    ProfilePictureUrl = profilePictureUrl,
                    IsActive = true,
                    EmailConfirmed = true, // Google users are pre-verified
                    OAuthProvider = "Google",
                    OAuthProviderId = googleUserId,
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
                // Update existing user with Google OAuth info if not already set
                if (string.IsNullOrEmpty(user.OAuthProvider))
                {
                    user.OAuthProvider = "Google";
                    user.OAuthProviderId = googleUserId;
                    user.IsOAuthUser = true;
                    user.EmailConfirmed = true;
                }
                
                // Update profile picture if available
                if (!string.IsNullOrEmpty(profilePictureUrl))
                {
                    user.ProfilePictureUrl = profilePictureUrl;
                }
                
                // Check if account is active
                if (!user.IsActive)
                {
                    return (false, "Your account has been deactivated. Please contact support.", null);
                }
                
                await _userManager.UpdateAsync(user);
            }

            user.LastLoginAt = DateTime.UtcNow;
            await _userManager.UpdateAsync(user);

            var loginResponse = await GenerateJwtToken(user);
            return (true, null, loginResponse);
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Google login error: {ex.Message}");
            return (false, "فشل تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى.", null);
        }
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
