using ArticlesApp.API.Localization;
using ArticlesApp.API.Data;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ArticlesApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CategoriesController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public CategoriesController(ApplicationDbContext context)
    {
        _context = context;
    }

    [HttpGet]
    public async Task<ActionResult<List<CategoryResponse>>> GetCategories()
    {
        return await _context.Categories
            .AsNoTracking()
            .OrderBy(c => c.Name)
            .Select(c => new CategoryResponse { Id = c.Id, Name = c.Name, Slug = c.Slug, Description = c.Description })
            .ToListAsync();
    }

    [HttpPost]
    [Authorize(Policy = "AdminOnly")]
    public async Task<ActionResult<CategoryResponse>> CreateCategory([FromBody] CreateCategoryRequest request)
    {
        if (await _context.Categories.AnyAsync(c => c.Slug == request.Slug))
        {
            return Conflict(new { message = L.T("Bu kimlikle bir kategori zaten var", "يوجد تصنيف بهذا المعرف") });
        }

        var category = new Category { Name = request.Name, Slug = request.Slug, Description = request.Description };
        _context.Categories.Add(category);
        await _context.SaveChangesAsync();

        return Created($"/api/categories/{category.Id}", new CategoryResponse
        {
            Id = category.Id,
            Name = category.Name,
            Slug = category.Slug,
            Description = category.Description
        });
    }
}
