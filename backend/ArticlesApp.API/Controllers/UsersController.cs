using ArticlesApp.API.Localization;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace ArticlesApp.API.Controllers;

/// <summary>
/// Kullanıcının herkese açık bilgileri. Kişisel hesap işlemleri UserController içindedir.
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class UsersController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;

    public UsersController(UserManager<ApplicationUser> userManager)
    {
        _userManager = userManager;
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<PublicUserResponse>> GetUser(string id)
    {
        var user = await _userManager.FindByIdAsync(id);
        if (user == null || !user.IsActive)
        {
            return NotFound(new { message = L.T("Kullanıcı bulunamadı", "المستخدم غير موجود") });
        }

        return new PublicUserResponse
        {
            Id = user.Id,
            DisplayName = user.DisplayName ?? L.T("Kullanıcı", "مستخدم"),
            ProfilePictureUrl = user.ProfilePictureUrl,
            Bio = user.Bio,
            PromotedToAuthorAt = user.PromotedToAuthorAt
        };
    }
}
