using ArticlesApp.API.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ArticlesApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class StatsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public StatsController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet("platform")]
    public async Task<IActionResult> GetPlatformStats()
    {
        var stats = new
        {
            TotalArticles = await _context.Articles
                .Where(a => !a.IsDeleted && a.Status == Models.ArticleStatus.Published)
                .CountAsync(),
            
            TotalAuthors = await _context.Users
                .Where(u => u.IsActive && u.Articles.Any(a => !a.IsDeleted && a.Status == Models.ArticleStatus.Published))
                .CountAsync(),
            
            TotalReaders = await _context.Users
                .Where(u => u.IsActive)
                .CountAsync(),
            
            TotalComments = await _context.Comments
                .Where(c => !c.IsHidden)
                .CountAsync()
        };

        return Ok(stats);
    }
}
