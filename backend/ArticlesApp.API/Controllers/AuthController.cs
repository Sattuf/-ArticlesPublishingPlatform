using ArticlesApp.API.DTOs;
using ArticlesApp.API.Localization;
using ArticlesApp.API.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ArticlesApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("register")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        var (success, error, response) = await _authService.RegisterAsync(request);
        if (!success)
        {
            return BadRequest(new { message = error });
        }

        return response is null ? Ok(new { requiresConfirmation = true }) : Ok(response);
    }

    [HttpPost("login")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> Login([FromBody] EmailLoginRequest request)
    {
        var (success, error, response) = await _authService.LoginAsync(request);
        if (!success)
        {
            return Unauthorized(new { message = error });
        }

        return response is null ? Ok(new { requiresConfirmation = true }) : Ok(response);
    }

    [HttpPost("forgot-password")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest request)
    {
        if (!await _authService.ForgotPasswordAsync(request))
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new
            {
                message = L.T("E-posta şu anda gönderilemiyor. Daha sonra tekrar deneyin.", "تعذّر إرسال البريد حالياً. حاول لاحقاً.")
            });
        }

        // Gönderim çalıştığı sürece, adres kayıtlı olsun olmasın aynı yanıt döner
        return Ok(new { message = L.T("Bu adresle bir hesap varsa sıfırlama kodu gönderildi.", "إن وُجد حساب بهذا البريد فقد أُرسل إليه رمز إعادة التعيين.") });
    }

    [HttpPost("confirm-email")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> ConfirmEmail([FromBody] ConfirmEmailRequest request)
    {
        var (success, error) = await _authService.ConfirmEmailAsync(request);
        if (!success)
        {
            return BadRequest(new { message = error });
        }

        return Ok(new { message = L.T("E-postanız doğrulandı.", "تم تأكيد بريدك الإلكتروني.") });
    }

    [HttpPost("reset-password")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest request)
    {
        var (success, error) = await _authService.ResetPasswordAsync(request);
        if (!success)
        {
            return BadRequest(new { message = error });
        }

        return Ok(new { message = L.T("Şifreniz yenilendi.", "تم تغيير كلمة المرور.") });
    }

    [HttpPost("google-login")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> GoogleLogin([FromBody] GoogleLoginRequest request)
    {
        var (success, error, response) = await _authService.GoogleLoginAsync(request);

        if (!success)
        {
            return Unauthorized(new { message = error });
        }

        return Ok(response);
    }
}
