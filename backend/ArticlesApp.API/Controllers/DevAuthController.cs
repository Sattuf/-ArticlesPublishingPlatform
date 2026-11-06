using ArticlesApp.API.Data;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Services;
using Microsoft.AspNetCore.Mvc;

namespace ArticlesApp.API.Controllers;

/// <summary>
/// Passwordless sign-in for local trials. Outside Development this route does not exist.
/// </summary>
[ApiController]
[Route("api/dev-auth")]
[ApiExplorerSettings(IgnoreApi = true)]
public class DevAuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly IWebHostEnvironment _environment;

    public DevAuthController(IAuthService authService, IWebHostEnvironment environment)
    {
        _authService = authService;
        _environment = environment;
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] DevLoginRequest request)
    {
        if (!_environment.IsDevelopment())
        {
            return NotFound();
        }

        if (!DevAccounts.IsKnownRole(request.Role))
        {
            return BadRequest(new { message = "Invalid role" });
        }

        return Ok(await _authService.DevLoginAsync(request.Role));
    }
}
