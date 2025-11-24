using ArticlesApp.API.DTOs;
using ArticlesApp.API.Services;
using Microsoft.AspNetCore.Mvc;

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
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        var (success, error, response) = await _authService.RegisterAsync(request);

        if (!success)
        {
            return BadRequest(new { message = error });
        }

        return Ok(new { message = "Registration successful. Please check your email to confirm your account." });
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        var (success, error, response) = await _authService.LoginAsync(request);

        if (!success)
        {
            return Unauthorized(new { message = error });
        }

        return Ok(response);
    }

    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest request)
    {
        var (success, error) = await _authService.ForgotPasswordAsync(request);

        if (!success)
        {
            return BadRequest(new { message = error });
        }

        return Ok(new { message = "Password reset email sent if account exists" });
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest request)
    {
        var (success, error) = await _authService.ResetPasswordAsync(request);

        if (!success)
        {
            return BadRequest(new { message = error });
        }

        return Ok(new { message = "Password reset successfully" });
    }

    [HttpPost("confirm-email")]
    public async Task<IActionResult> ConfirmEmail([FromBody] ConfirmEmailRequest request)
    {
        var (success, error) = await _authService.ConfirmEmailAsync(request);

        if (!success)
        {
            return BadRequest(new { message = error });
        }

        return Ok(new { message = "Email confirmed successfully" });
    }

    [HttpPost("resend-confirmation-email")]
    public async Task<IActionResult> ResendConfirmationEmail([FromBody] ForgotPasswordRequest request)
    {
        var (success, error) = await _authService.ResendConfirmationEmailAsync(request.Email);

        if (!success)
        {
            return BadRequest(new { message = error });
        }

        return Ok(new { message = "Confirmation email sent if account exists and is not confirmed" });
    }
}

    [HttpPost("google-login")]
    public async Task<IActionResult> GoogleLogin([FromBody] GoogleLoginRequest request)
    {
        var (success, error, response) = await _authService.GoogleLoginAsync(request);

        if (!success)
        {
            return Unauthorized(new { message = error });
        }

        return Ok(response);
    }

    [HttpPost("set-password")]
    public async Task<IActionResult> SetPassword([FromBody] SetPasswordRequest request)
    {
        var (success, error) = await _authService.SetPasswordAsync(request);

        if (!success)
        {
            return BadRequest(new { message = error });
        }

        return Ok(new { message = "Password set successfully" });
    }
