using ArticlesApp.API.Localization;
using ArticlesApp.API.Configuration;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Security.Claims;
using System.Text;

namespace ArticlesApp.API.Services;

public class AuthService : IAuthService
{
    /// <summary>JWT'yi hesabın güvenlik damgasına bağlar; şifre değişince eski oturumlar geçersiz olur.</summary>
    public const string SecurityStampClaim = "sst";

    private static string LoginFailedMessage => L.T("Google ile giriş başarısız oldu. Lütfen tekrar deneyin.", "فشل تسجيل الدخول عبر Google. يرجى المحاولة مرة أخرى.");

    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IConfiguration _configuration;
    private readonly IGoogleTokenValidator _googleTokenValidator;
    private readonly GoogleAuthSettings _googleSettings;
    private readonly IEmailSender _email;
    private readonly IMemoryCache _cache;
    private readonly IHostEnvironment _environment;
    private readonly ILogger<AuthService> _logger;

    public AuthService(
        UserManager<ApplicationUser> userManager,
        IConfiguration configuration,
        IGoogleTokenValidator googleTokenValidator,
        IOptions<GoogleAuthSettings> googleSettings,
        IEmailSender email,
        IMemoryCache cache,
        IHostEnvironment environment,
        ILogger<AuthService> logger)
    {
        _userManager = userManager;
        _configuration = configuration;
        _googleTokenValidator = googleTokenValidator;
        _googleSettings = googleSettings.Value;
        _email = email;
        _cache = cache;
        _environment = environment;
        _logger = logger;
    }

    public async Task<(bool Success, string? Error, LoginResponse? Response)> GoogleLoginAsync(GoogleLoginRequest request)
    {
        try
        {
            var google = await _googleTokenValidator.ValidateAsync(request.IdToken);

            if (!google.EmailVerified)
            {
                return (false, L.T("Önce Google hesabınızdaki e-posta adresini doğrulamanız gerekir.", "يجب توثيق البريد الإلكتروني في حساب Google أولاً."), null);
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
                    EmailConfirmed = true, // Bu adresi Google doğruladı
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
                    return (false, L.T("Bu hesap devre dışı bırakıldı. Lütfen yönetimle iletişime geçin.", "تم تعطيل هذا الحساب. يرجى التواصل مع الإدارة."), null);
                }

                // Google bir adresi yeniden atayabilir, ancak subject değeri bir hesabı kalıcı olarak tanımlar.
                if (!string.IsNullOrEmpty(user.OAuthProviderId) && user.OAuthProviderId != google.Subject)
                {
                    _logger.LogWarning("Google subject mismatch for user {UserId}", user.Id);
                    return (false, LoginFailedMessage, null);
                }

                if (string.IsNullOrEmpty(user.OAuthProvider))
                {
                    // Doğrulanmamış hesabı başkası bu adresle açmış olabilir: onun şifresi geçerli kalmamalıdır.
                    if (!user.EmailConfirmed)
                    {
                        await _userManager.RemovePasswordAsync(user);
                        user.HasPassword = false;
                    }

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

    private static string InvalidCredentialsMessage => L.T("E-posta adresi veya şifre hatalı.", "البريد الإلكتروني أو كلمة المرور غير صحيحة.");

    private static string MailUnavailableMessage => L.T(
        "Doğrulama e-postası şu anda gönderilemiyor. Daha sonra tekrar deneyin veya Google ile giriş yapın.",
        "تعذّر إرسال رسالة التأكيد حالياً. حاول لاحقاً أو سجّل الدخول عبر Google.");

    /// <summary>E-posta doğrulaması yalnızca SMTP'siz yerel denemede atlanır.</summary>
    private bool RequiresConfirmation => _email.IsConfigured || !_environment.IsDevelopment();

    public async Task<(bool Success, string? Error, LoginResponse? Response)> RegisterAsync(RegisterRequest request)
    {
        if (RequiresConfirmation && !_email.IsConfigured)
        {
            return (false, MailUnavailableMessage, null);
        }

        var email = request.Email.Trim();

        if (await _userManager.FindByEmailAsync(email) != null)
        {
            return (false, L.T("Bu e-posta adresi zaten kayıtlı. Bunun yerine giriş yapın.", "هذا البريد الإلكتروني مسجل مسبقاً. سجّل الدخول بدلاً من ذلك."), null);
        }

        var user = new ApplicationUser
        {
            UserName = email,
            Email = email,
            DisplayName = request.DisplayName.Trim(),
            IsActive = true,
            HasPassword = true,
            IsOAuthUser = false
        };

        var result = await _userManager.CreateAsync(user, request.Password);
        if (!result.Succeeded)
        {
            return (false, string.Join(" ", result.Errors.Select(TranslateIdentityError)), null);
        }

        await _userManager.AddToRoleAsync(user, "Reader");

        if (RequiresConfirmation)
        {
            if (await SendConfirmationAsync(user))
            {
                return (true, null, null);
            }

            // E-posta gitmediyse adres dolu kalmasın; kullanıcı yeniden kayıt olabilsin
            await _userManager.DeleteAsync(user);
            return (false, MailUnavailableMessage, null);
        }

        await PromoteBootstrapAdminAsync(user);

        user.LastLoginAt = DateTime.UtcNow;
        await _userManager.UpdateAsync(user);

        return (true, null, await GenerateJwtToken(user));
    }

    public async Task<(bool Success, string? Error, LoginResponse? Response)> LoginAsync(EmailLoginRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email.Trim());

        // Google ile açılan hesapların şifresi yoktur: yanlış şifreyle aynı yanıt verilir,
        // böylece form hangi adreslerin kayıtlı olduğunu açığa vurmaz.
        if (user == null || !await _userManager.HasPasswordAsync(user))
        {
            return (false, InvalidCredentialsMessage, null);
        }

        if (await _userManager.IsLockedOutAsync(user))
        {
            return (false, L.T("Çok sayıda hatalı deneme nedeniyle giriş geçici olarak durduruldu. 15 dakika sonra tekrar deneyin.", "تم إيقاف الدخول مؤقتاً بسبب محاولات خاطئة متكررة. حاول بعد 15 دقيقة."), null);
        }

        if (!await _userManager.CheckPasswordAsync(user, request.Password))
        {
            await _userManager.AccessFailedAsync(user);
            return (false, InvalidCredentialsMessage, null);
        }

        if (!user.IsActive)
        {
            return (false, L.T("Bu hesap devre dışı bırakıldı. Lütfen yönetimle iletişime geçin.", "تم تعطيل هذا الحساب. يرجى التواصل مع الإدارة."), null);
        }

        await _userManager.ResetAccessFailedCountAsync(user);

        if (RequiresConfirmation && !user.EmailConfirmed)
        {
            // Şifre doğru: önceki kodun süresi dolmuş olabileceği için yenisi gönderilir
            return await SendConfirmationAsync(user) ? (true, null, null) : (false, MailUnavailableMessage, null);
        }

        await PromoteBootstrapAdminAsync(user);

        user.LastLoginAt = DateTime.UtcNow;
        await _userManager.UpdateAsync(user);

        return (true, null, await GenerateJwtToken(user));
    }

    private static string TranslateIdentityError(IdentityError error) => error.Code switch
    {
        "PasswordTooShort" => L.T("Şifre çok kısa (en az 8 karakter).", "كلمة المرور قصيرة جداً (8 أحرف على الأقل)."),
        "PasswordRequiresDigit" => L.T("Şifre en az bir rakam içermelidir.", "كلمة المرور يجب أن تحتوي على رقم واحد على الأقل."),
        "PasswordRequiresLower" => L.T("Şifre en az bir küçük harf içermelidir.", "كلمة المرور يجب أن تحتوي على حرف إنجليزي صغير."),
        "PasswordRequiresUpper" => L.T("Şifre en az bir büyük harf içermelidir.", "كلمة المرور يجب أن تحتوي على حرف إنجليزي كبير."),
        "PasswordRequiresNonAlphanumeric" => L.T("Şifre en az bir sembol içermelidir.", "كلمة المرور يجب أن تحتوي على رمز."),
        "DuplicateEmail" or "DuplicateUserName" => L.T("Bu e-posta adresi zaten kayıtlı.", "هذا البريد الإلكتروني مسجل مسبقاً."),
        "InvalidEmail" or "InvalidUserName" => L.T("Geçersiz e-posta adresi.", "البريد الإلكتروني غير صالح."),
        _ => error.Description
    };

    public async Task<bool> ForgotPasswordAsync(ForgotPasswordRequest request)
    {
        if (!_email.IsConfigured)
        {
            return false;
        }

        var user = await _userManager.FindByEmailAsync(request.Email.Trim());
        if (user is not { IsActive: true })
        {
            return true;
        }

        return await SendCodeAsync(user, await _userManager.GeneratePasswordResetTokenAsync(user),
            subject: L.T("Varak şifre yenileme kodunuz", "رمز إعادة تعيين كلمة المرور في Varak"),
            text: L.T("Yeni şifre belirlemek için bu kodu sitede yazın:", "اكتب هذا الرمز في الموقع لتعيين كلمة مرور جديدة:"));
    }

    private async Task<bool> SendConfirmationAsync(ApplicationUser user) =>
        await SendCodeAsync(user, await _userManager.GenerateEmailConfirmationTokenAsync(user),
            subject: L.T("Varak doğrulama kodunuz", "رمز تأكيد حسابك في Varak"),
            text: L.T("Hesabınızı etkinleştirmek için bu kodu sitede yazın:", "اكتب هذا الرمز في الموقع لتفعيل حسابك:"));

    /// <summary>6 haneli kodu gönderir; gönderilemezse false döner. Kod, bağlantının aksine her cihazdan okunup yazılabilir.</summary>
    private async Task<bool> SendCodeAsync(ApplicationUser user, string code, string subject, string text)
    {
        var html = $"""
            <div dir="{(L.IsArabic ? "rtl" : "ltr")}" style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#14213C">
              <p>{L.T("Merhaba", "مرحباً")} {WebUtility.HtmlEncode(user.DisplayName)},</p>
              <p>{text}</p>
              <p dir="ltr" style="display:inline-block;margin:0;padding:12px 24px;background:#EAF1EB;border-radius:8px;font-size:32px;font-weight:bold;letter-spacing:8px">{code}</p>
              <p>{L.T("Kod 5 dakika geçerlidir. Kimseyle paylaşmayın.", "الرمز صالح لمدة 5 دقائق. لا تشاركه مع أحد.")}</p>
              <p>{L.T("Bu isteği siz yapmadıysanız bu e-postayı yok sayın.", "إن لم تطلب ذلك فتجاهل هذه الرسالة.")}</p>
            </div>
            """;

        try
        {
            await _email.SendAsync(user.Email!, subject, html);
            return true;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Code email could not be sent to user {UserId}", user.Id);
            return false;
        }
    }

    private static string InvalidCodeMessage => L.T("Kod hatalı veya süresi dolmuş.", "الرمز غير صحيح أو انتهت صلاحيته.");

    private const int MaxCodeAttempts = 5;

    // Kısa kod denemeyle bulunabilir: hesap başına hatalı deneme sayısı sınırlıdır.
    // Şifre kilidinden ayrıdır; şifresini unutup kilitlenen kullanıcı yine de kodla devam edebilir.
    private static string CodeAttemptsKey(ApplicationUser user) => $"code-attempts:{user.Id}";

    private bool TooManyCodeAttempts(ApplicationUser user) =>
        _cache.TryGetValue(CodeAttemptsKey(user), out int count) && count >= MaxCodeAttempts;

    private void CountWrongCode(ApplicationUser user)
    {
        _cache.TryGetValue(CodeAttemptsKey(user), out int count);
        _cache.Set(CodeAttemptsKey(user), count + 1, TimeSpan.FromMinutes(15));
    }

    private static string TooManyCodesMessage => L.T("Çok sayıda hatalı kod girildi. 15 dakika sonra tekrar deneyin.", "محاولات خاطئة كثيرة. حاول بعد 15 دقيقة.");

    public async Task<(bool Success, string? Error)> ConfirmEmailAsync(ConfirmEmailRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email.Trim());
        if (user is not { IsActive: true })
        {
            return (false, InvalidCodeMessage);
        }

        if (TooManyCodeAttempts(user))
        {
            return (false, TooManyCodesMessage);
        }

        if (!(await _userManager.ConfirmEmailAsync(user, request.Code)).Succeeded)
        {
            CountWrongCode(user);
            return (false, InvalidCodeMessage);
        }

        _cache.Remove(CodeAttemptsKey(user));
        return (true, null);
    }

    public async Task<(bool Success, string? Error)> ResetPasswordAsync(ResetPasswordRequest request)
    {
        var user = await _userManager.FindByEmailAsync(request.Email.Trim());
        if (user is not { IsActive: true })
        {
            return (false, InvalidCodeMessage);
        }

        if (TooManyCodeAttempts(user))
        {
            return (false, TooManyCodesMessage);
        }

        // Güvenlik damgasını da yeniler: kod ikinci kez kullanılamaz ve açık oturumlar kapanır.
        var result = await _userManager.ResetPasswordAsync(user, request.Code, request.Password);
        if (!result.Succeeded)
        {
            if (result.Errors.Any(e => e.Code == "InvalidToken"))
            {
                CountWrongCode(user);
                return (false, InvalidCodeMessage);
            }

            return (false, string.Join(" ", result.Errors.Select(TranslateIdentityError)));
        }

        user.HasPassword = true;
        user.EmailConfirmed = true; // Kod bu adrese gönderildi
        _cache.Remove(CodeAttemptsKey(user));
        user.AccessFailedCount = 0;
        user.LockoutEnd = null;
        await _userManager.UpdateAsync(user);
        return (true, null);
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
            new Claim(ClaimTypes.Role, role),
            new Claim(SecurityStampClaim, user.SecurityStamp ?? string.Empty)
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
