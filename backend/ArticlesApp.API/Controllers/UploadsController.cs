using ArticlesApp.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace ArticlesApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UploadsController : ControllerBase
{
    private readonly IUploadService _uploadService;

    public UploadsController(IUploadService uploadService)
    {
        _uploadService = uploadService;
    }

    [HttpPost("images")]
    [Authorize(Policy = "AuthorOrAdmin")]
    public async Task<IActionResult> UploadImage(IFormFile file)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var (success, error, url) = await _uploadService.UploadImageAsync(file, userId);

        if (!success)
        {
            return BadRequest(new { message = error });
        }

        return Ok(new { url });
    }

    [HttpPost("profile-picture")]
    [Authorize]
    public async Task<IActionResult> UploadProfilePicture(IFormFile file)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var (success, error, url) = await _uploadService.UploadProfilePictureAsync(file, userId);

        if (!success)
        {
            return BadRequest(new { message = error });
        }

        return Ok(new { url });
    }
}
