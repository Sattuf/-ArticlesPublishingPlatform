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
    private readonly IEmailSender _emailSender;

    public AuthService(UserManager<ApplicationUser> userManager, IConfiguration configuration, IEmailSender emailSender)
    {
        _userManager = userManager;
        _configuration = configuration;
        _emailSender = emailSender;
    }

    public async Task<(bool Success, string? Error, LoginResponse? Response)> RegisterAsync(RegisterRequest request)
    {
        var email = request.Email?.Trim() ?? string.Empty;
        if (!email.EndsWith("@gmail.com", System.StringComparison.OrdinalIgnoreCase))
        {
            return (false, "التسجيل متاح حالياً لعناوين Gmail فقط.", null);
        }

        var existingUser = await _userManager.FindByEmailAsync(email);
        if (existingUser != null)
        {
            return (false, "User with this email already exists", null);
        }

        var user = new ApplicationUser
        {
            UserName = email,
            Email = email,
            DisplayName = request.DisplayName,
            IsActive = true,
            EmailConfirmed = false, // Explicitly set to false - requires email confirmation
            IsOAuthUser = false,
            HasPassword = true
        };

        var result = await _userManager.CreateAsync(user, request.Password);
        if (!result.Succeeded)
        {
            return (false, string.Join(", ", result.Errors.Select(e => e.Description)), null);
        }

        await _userManager.AddToRoleAsync(user, "Reader");

        // Generate email confirmation token and send confirmation email
        try
        {
            var emailToken = await _userManager.GenerateEmailConfirmationTokenAsync(user);
            var encodedToken = Uri.EscapeDataString(emailToken);
            var frontendUrl = _configuration["FrontendSettings:BaseUrl"] ?? string.Empty;
            var confirmationLink = string.IsNullOrWhiteSpace(frontendUrl)
                ? $"/confirm-email?email={Uri.EscapeDataString(user.Email!)}&token={encodedToken}"
                : $"{frontendUrl.TrimEnd('/')}/confirm-email?email={Uri.EscapeDataString(user.Email!)}&token={encodedToken}";

            var subject = "Confirm your ArticlesApp account";
            var body = $"<p>Hello {user.DisplayName ?? user.Email},</p>" +
                       "<p>Please confirm your email by clicking the link below:</p>" +
                       $"<p><a href='{confirmationLink}'>Confirm Email</a></p>" +
                       "<p>If you did not create this account, you can ignore this email.</p>";

            await _emailSender.SendEmailAsync(user.Email!, subject, body);
        }
        catch (Exception ex)
        {
            // Log error but don't fail registration - user can request resend later
            // In production, you might want to use a proper logging framework
            Console.WriteLine($"Failed to send confirmation email to {user.Email}: {ex.Message}");
            // Registration still succeeds, but user will need to request resend
        }

        // Do not issue JWT until email is confirmed
        return (true, null, null);
    }

    public async Task<(bool Success, string? Error, LoginResponse? Response)> LoginAsync(LoginRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email);
        if (user == null)
        {
            return (false, "Invalid email or password", null);
        }

        if (!user.IsActive)
        {
            return (false, "Your account has been deactivated. Please contact support.", null);
        }

        // Check if email confirmation is required (can be disabled in development)
        var requireEmailConfirmation = _configuration.GetValue<bool>("AuthSettings:RequireEmailConfirmation", true);
        if (requireEmailConfirmation && !user.EmailConfirmed)
        {
            return (false, "الرجاء تأكيد بريدك الإلكتروني أولاً قبل تسجيل الدخول.", null);
        }

        var isPasswordValid = await _userManager.CheckPasswordAsync(user, request.Password);
        if (!isPasswordValid)
        {
            return (false, "Invalid email or password", null);
        }

        user.LastLoginAt = DateTime.UtcNow;
        await _userManager.UpdateAsync(user);

        var loginResponse = await GenerateJwtToken(user);
        return (true, null, loginResponse);
    }

    public async Task<(bool Success, string? Error)> ForgotPasswordAsync(ForgotPasswordRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email);
        if (user == null)
        {
            // Don't reveal that user doesn't exist
            return (true, null);
        }

        var token = await _userManager.GeneratePasswordResetTokenAsync(user);
        try
        {
            var encodedToken = Uri.EscapeDataString(token);
            var frontendUrl = _configuration["FrontendSettings:BaseUrl"] ?? string.Empty;
            var resetLink = string.IsNullOrWhiteSpace(frontendUrl)
                ? $"/reset-password?email={Uri.EscapeDataString(user.Email!)}&token={encodedToken}"
                : $"{frontendUrl.TrimEnd('/')}/reset-password?email={Uri.EscapeDataString(user.Email!)}&token={encodedToken}";

            var subject = "Reset your ArticlesApp password";
            var body = $"<p>Hello {user.DisplayName ?? user.Email},</p>" +
                       "<p>We received a request to reset your password. Click the link below to proceed:</p>" +
                       $"<p><a href='{resetLink}'>Reset Password</a></p>" +
                       "<p>If you did not request a password reset, you can ignore this email.</p>";

            await _emailSender.SendEmailAsync(user.Email!, subject, body);
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Failed to send password reset email to {request.Email}: {ex.Message}");
            return (false, "تعذر إرسال بريد إعادة تعيين كلمة المرور. حاول مجددًا لاحقًا.");
        }

        return (true, null);
    }

    public async Task<(bool Success, string? Error)> ResetPasswordAsync(ResetPasswordRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email);
        if (user == null)
        {
            return (false, "Invalid email or token");
        }

        var decodedToken = Uri.UnescapeDataString(request.Token);
        var result = await _userManager.ResetPasswordAsync(user, decodedToken, request.NewPassword);
        if (!result.Succeeded)
        {
            return (false, string.Join(", ", result.Errors.Select(e => e.Description)));
        }

        return (true, null);
    }

    public async Task<(bool Success, string? Error)> ConfirmEmailAsync(ConfirmEmailRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email);
        if (user == null)
        {
            return (false, "Invalid email or token");
        }

        var result = await _userManager.ConfirmEmailAsync(user, request.Token);
        if (!result.Succeeded)
        {
            return (false, string.Join(", ", result.Errors.Select(e => e.Description)));
        }

        return (true, null);
    }

    public async Task<(bool Success, string? Error)> ResendConfirmationEmailAsync(string email)
    {
        var user = await _userManager.FindByEmailAsync(email);
        if (user == null)
        {
            // Don't reveal that user doesn't exist
            return (true, null);
        }

        if (user.EmailConfirmed)
        {
            return (false, "Email is already confirmed");
        }

        // Generate new email confirmation token and send confirmation email
        try
        {
            var emailToken = await _userManager.GenerateEmailConfirmationTokenAsync(user);
            var encodedToken = Uri.EscapeDataString(emailToken);
            var frontendUrl = _configuration["FrontendSettings:BaseUrl"] ?? string.Empty;
            var confirmationLink = string.IsNullOrWhiteSpace(frontendUrl)
                ? $"/confirm-email?email={Uri.EscapeDataString(user.Email!)}&token={encodedToken}"
                : $"{frontendUrl.TrimEnd('/')}/confirm-email?email={Uri.EscapeDataString(user.Email!)}&token={encodedToken}";

            var subject = "Confirm your ArticlesApp account";
            var body = $"<p>Hello {user.DisplayName ?? user.Email},</p>" +
                       "<p>Please confirm your email by clicking the link below:</p>" +
                       $"<p><a href='{confirmationLink}'>Confirm Email</a></p>" +
                       "<p>If you did not create this account, you can ignore this email.</p>";

            await _emailSender.SendEmailAsync(user.Email!, subject, body);
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Failed to resend confirmation email to {email}: {ex.Message}");
            return (false, "فشل إرسال بريد التأكيد. يرجى التحقق من إعدادات البريد الإلكتروني.");
        }

        return (true, null);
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
                    IsActive = true,
                    EmailConfirmed = true, // Google users are pre-verified
                    OAuthProvider = "Google",
                    OAuthProviderId = googleUserId,
                    IsOAuthUser = true,
                    HasPassword = false // No password initially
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
                    user.EmailConfirmed = true; // Confirm email if logging in via Google
                    await _userManager.UpdateAsync(user);
                }
                
                // Check if account is active
                if (!user.IsActive)
                {
                    return (false, "Your account has been deactivated. Please contact support.", null);
                }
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

    public async Task<(bool Success, string? Error)> SetPasswordAsync(SetPasswordRequest request)
    {
        var user = await _userManager.FindByIdAsync(request.UserId);
        if (user == null)
        {
            return (false, "User not found");
        }

        // Check if user is OAuth user
        if (!user.IsOAuthUser)
        {
            return (false, "This endpoint is only for OAuth users");
        }

        // Remove existing password if any
        if (user.HasPassword)
        {
            await _userManager.RemovePasswordAsync(user);
        }

        // Add new password
        var result = await _userManager.AddPasswordAsync(user, request.NewPassword);
        if (!result.Succeeded)
        {
            return (false, string.Join(", ", result.Errors.Select(e => e.Description)));
        }

        user.HasPassword = true;
        await _userManager.UpdateAsync(user);

        return (true, null);
    }
