using ArticlesApp.API.Data;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using ArticlesApp.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace ArticlesApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = "AdminOnly")]
public class AdminController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly ApplicationDbContext _context;
    private readonly IAuditLogService _auditLogService;

    public AdminController(
        UserManager<ApplicationUser> userManager,
        ApplicationDbContext context,
        IAuditLogService auditLogService)
    {
        _userManager = userManager;
        _context = context;
        _auditLogService = auditLogService;
    }

    [HttpGet("users")]
    public async Task<IActionResult> GetUsers([FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        (page, pageSize) = PaginationLimits.Normalize(page, pageSize);

        var totalCount = await _userManager.Users.CountAsync();

        var users = await _userManager.Users
            .OrderByDescending(u => u.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        var userResponses = new List<UserResponse>();

        foreach (var user in users)
        {
            var roles = await _userManager.GetRolesAsync(user);
            userResponses.Add(new UserResponse
            {
                Id = user.Id,
                Email = user.Email!,
                DisplayName = user.DisplayName ?? user.Email!,
                Role = roles.FirstOrDefault() ?? "Reader",
                IsActive = user.IsActive,
                EmailConfirmed = user.EmailConfirmed,
                CreatedAt = user.CreatedAt,
                LastLoginAt = user.LastLoginAt,
                PromotedToAuthorAt = user.PromotedToAuthorAt
            });
        }

        return Ok(new
        {
            users = userResponses,
            totalCount,
            page,
            pageSize,
            totalPages = (int)Math.Ceiling(totalCount / (double)pageSize)
        });
    }

    [HttpPut("users/{id}/role")]
    public async Task<IActionResult> UpdateUserRole(string id, [FromBody] UpdateUserRoleRequest request)
    {
        var user = await _userManager.FindByIdAsync(id);
        if (user == null)
        {
            return NotFound(new { message = "User not found" });
        }

        var validRoles = new[] { "Admin", "Author", "Reader" };
        if (!validRoles.Contains(request.Role))
        {
            return BadRequest(new { message = "Invalid role" });
        }

        var currentRoles = await _userManager.GetRolesAsync(user);
        var wasAuthor = currentRoles.Contains("Author");
        
        await _userManager.RemoveFromRolesAsync(user, currentRoles);
        await _userManager.AddToRoleAsync(user, request.Role);

        // إذا تم الترقية إلى كاتب لأول مرة، سجل الوقت
        if (request.Role == "Author" && !wasAuthor)
        {
            user.PromotedToAuthorAt = DateTime.UtcNow;
            await _userManager.UpdateAsync(user);
        }
        // إذا تم تغيير الدور من Author إلى دور آخر، احذف التاريخ
        else if (wasAuthor && request.Role != "Author")
        {
            user.PromotedToAuthorAt = null;
            await _userManager.UpdateAsync(user);
        }

        var actorId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        await _auditLogService.LogAsync(actorId, "UpdateRole", "User", id, request.Role);

        return Ok(new { message = "User role updated successfully" });
    }

    [HttpPut("users/{id}/status")]
    public async Task<IActionResult> UpdateUserStatus(string id, [FromBody] UpdateUserStatusRequest request)
    {
        var user = await _userManager.FindByIdAsync(id);
        if (user == null)
        {
            return NotFound(new { message = "User not found" });
        }

        user.IsActive = request.IsActive;
        await _userManager.UpdateAsync(user);

        var actorId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        await _auditLogService.LogAsync(actorId, "UpdateStatus", "User", id, request.IsActive.ToString());

        return Ok(new { message = "User status updated successfully" });
    }

    [HttpPost("users/{id}/confirm-email")]
    public async Task<IActionResult> ConfirmUserEmail(string id)
    {
        var user = await _userManager.FindByIdAsync(id);
        if (user == null)
        {
            return NotFound(new { message = "User not found" });
        }

        if (user.EmailConfirmed)
        {
            return BadRequest(new { message = "Email is already confirmed" });
        }

        var token = await _userManager.GenerateEmailConfirmationTokenAsync(user);
        var result = await _userManager.ConfirmEmailAsync(user, token);
        
        if (!result.Succeeded)
        {
            return BadRequest(new { message = string.Join(", ", result.Errors.Select(e => e.Description)) });
        }

        var actorId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        await _auditLogService.LogAsync(actorId, "ConfirmEmail", "User", id);

        return Ok(new { message = "User email confirmed successfully" });
    }


    [HttpDelete("users/{id}")]
    public async Task<IActionResult> DeleteUser(string id)
    {
        var user = await _userManager.FindByIdAsync(id);
        if (user == null)
        {
            return NotFound(new { message = "User not found" });
        }

        var actorId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        if (id == actorId)
        {
            return BadRequest(new { message = "Cannot delete your own account" });
        }

        // Articles, comments and uploads must not vanish with their owner, and the database forbids it.
        var hasContent = await _context.Articles.IgnoreQueryFilters().AnyAsync(a => a.AuthorId == id)
            || await _context.Comments.AnyAsync(c => c.UserId == id)
            || await _context.Reactions.AnyAsync(r => r.UserId == id)
            || await _context.Uploads.AnyAsync(u => u.UploadedBy == id)
            || await _context.ArticleSeries.AnyAsync(s => s.AuthorId == id);
        if (hasContent)
        {
            return Conflict(new { message = "İçeriği olan kullanıcı silinemez. Bunun yerine hesabı devre dışı bırakın." });
        }

        var result = await _userManager.DeleteAsync(user);
        if (!result.Succeeded)
        {
            return BadRequest(new { message = string.Join(", ", result.Errors.Select(e => e.Description)) });
        }

        await _auditLogService.LogAsync(actorId, "Delete", "User", id);

        return Ok(new { message = "User deleted successfully" });
    }

    [HttpGet("audit-logs")]
    public async Task<IActionResult> GetAuditLogs([FromQuery] int page = 1, [FromQuery] int pageSize = 50)
    {
        (page, pageSize) = PaginationLimits.Normalize(page, pageSize);

        var totalCount = await _context.AuditLogs.CountAsync();

        var logs = await _context.AuditLogs
            .OrderByDescending(l => l.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return Ok(new
        {
            logs,
            totalCount,
            page,
            pageSize,
            totalPages = (int)Math.Ceiling(totalCount / (double)pageSize)
        });
    }
}
