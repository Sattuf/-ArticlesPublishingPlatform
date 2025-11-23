using ArticlesApp.API.DTOs;
using ArticlesApp.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace ArticlesApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class UserController : ControllerBase
{
    private readonly IUserService _userService;

    public UserController(IUserService userService)
    {
        _userService = userService;
    }

    [HttpGet("profile")]
    public async Task<IActionResult> GetProfile()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var (success, error, profile) = await _userService.GetProfileAsync(userId);

        if (!success)
        {
            return NotFound(new { message = error });
        }

        return Ok(profile);
    }

    [HttpPut("profile")]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var (success, error, profile) = await _userService.UpdateProfileAsync(userId, request);

        if (!success)
        {
            return BadRequest(new { message = error });
        }

        return Ok(profile);
    }

    [HttpPut("change-password")]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var (success, error) = await _userService.ChangePasswordAsync(userId, request);

        if (!success)
        {
            return BadRequest(new { message = error });
        }

        return Ok(new { message = "تم تغيير كلمة المرور بنجاح" });
    }

    [HttpGet("settings")]
    public async Task<IActionResult> GetSettings()
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var (success, error, settings) = await _userService.GetSettingsAsync(userId);

        if (!success)
        {
            return NotFound(new { message = error });
        }

        return Ok(settings);
    }

    [HttpPut("settings")]
    public async Task<IActionResult> UpdateSettings([FromBody] UserSettingsDto settings)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var (success, error, updatedSettings) = await _userService.UpdateSettingsAsync(userId, settings);

        if (!success)
        {
            return BadRequest(new { message = error });
        }

        return Ok(new { message = "تم حفظ الإعدادات بنجاح", settings = updatedSettings });
    }
}
