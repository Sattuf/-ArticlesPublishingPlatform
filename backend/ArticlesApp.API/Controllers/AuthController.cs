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

        return Ok(response);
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
}
