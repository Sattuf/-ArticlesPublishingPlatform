using ArticlesApp.API.Controllers;
using ArticlesApp.API.Data;
using ArticlesApp.API.Models;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Moq;
using System.Security.Claims;
using Xunit;

namespace ArticlesApp.API.Tests;

/// <summary>
/// Unit tests لـ SeriesController
/// </summary>
public class SeriesControllerTests : IDisposable
{
    private readonly ApplicationDbContext _context;
    private readonly Mock<ILogger<SeriesController>> _mockLogger;
    private readonly SeriesController _controller;

    public SeriesControllerTests()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;

        _context = new ApplicationDbContext(options);
        _mockLogger = new Mock<ILogger<SeriesController>>();
        _controller = new SeriesController(_context, _mockLogger.Object);

        // Setup user context
        var user = new ClaimsPrincipal(new ClaimsIdentity(new Claim[]
        {
            new Claim(ClaimTypes.NameIdentifier, "user123"),
            new Claim(ClaimTypes.Role, "Author")
        }, "mock"));

        _controller.ControllerContext = new ControllerContext()
        {
            HttpContext = new DefaultHttpContext() { User = user }
        };
    }

    [Fact]
    public async Task GetAllSeries_ReturnsOkWithList()
    {
        // Arrange
        _context.ArticleSeries.AddRange(
            new ArticleSeries { Name = "Series 1", AuthorId = "user123", CreatedAt = DateTime.UtcNow },
            new ArticleSeries { Name = "Series 2", AuthorId = "user456", CreatedAt = DateTime.UtcNow }
        );
        await _context.SaveChangesAsync();

        // Act
        var result = await _controller.GetAllSeries();

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var series = Assert.IsAssignableFrom<IEnumerable<ArticleSeries>>(okResult.Value);
        Assert.Equal(2, series.Count());
    }

    [Fact]
    public async Task GetSeries_ExistingId_ReturnsOk()
    {
        // Arrange
        var series = new ArticleSeries
        {
            Name = "Test Series",
            AuthorId = "user123",
            CreatedAt = DateTime.UtcNow
        };
        _context.ArticleSeries.Add(series);
        await _context.SaveChangesAsync();

        // Act
        var result = await _controller.GetSeries(series.Id);

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var returnedSeries = Assert.IsType<ArticleSeries>(okResult.Value);
        Assert.Equal("Test Series", returnedSeries.Name);
    }

    [Fact]
    public async Task GetSeries_NonExistingId_ReturnsNotFound()
    {
        // Act
        var result = await _controller.GetSeries(999);

        // Assert
        Assert.IsType<NotFoundObjectResult>(result.Result);
    }

    [Fact]
    public async Task CreateSeries_ValidData_ReturnsCreated()
    {
        // Arrange
        var newSeries = new ArticleSeries
        {
            Name = "New Series",
            Description = "Test Description"
        };

        // Act
        var result = await _controller.CreateSeries(newSeries);

        // Assert
        var createdResult = Assert.IsType<CreatedAtActionResult>(result.Result);
        var series = Assert.IsType<ArticleSeries>(createdResult.Value);
        Assert.Equal("New Series", series.Name);
        Assert.Equal("user123", series.AuthorId);
    }

    [Fact]
    public async Task UpdateSeries_ValidData_ReturnsNoContent()
    {
        // Arrange
        var series = new ArticleSeries
        {
            Name = "Original Name",
            AuthorId = "user123",
            CreatedAt = DateTime.UtcNow
        };
        _context.ArticleSeries.Add(series);
        await _context.SaveChangesAsync();

        var updatedSeries = new ArticleSeries
        {
            Name = "Updated Name",
            Description = "Updated Description"
        };

        // Act
        var result = await _controller.UpdateSeries(series.Id, updatedSeries);

        // Assert
        Assert.IsType<NoContentResult>(result);

        var dbSeries = await _context.ArticleSeries.FindAsync(series.Id);
        Assert.Equal("Updated Name", dbSeries!.Name);
    }

    [Fact]
    public async Task UpdateSeries_NonExistingId_ReturnsNotFound()
    {
        // Arrange
        var updatedSeries = new ArticleSeries
        {
            Name = "Updated Name"
        };

        // Act
        var result = await _controller.UpdateSeries(999, updatedSeries);

        // Assert
        Assert.IsType<NotFoundObjectResult>(result);
    }

    [Fact]
    public async Task DeleteSeries_ValidId_ReturnsNoContent()
    {
        // Arrange
        var series = new ArticleSeries
        {
            Name = "To Delete",
            AuthorId = "user123",
            CreatedAt = DateTime.UtcNow
        };
        _context.ArticleSeries.Add(series);
        await _context.SaveChangesAsync();

        // Act
        var result = await _controller.DeleteSeries(series.Id);

        // Assert
        Assert.IsType<NoContentResult>(result);

        var dbSeries = await _context.ArticleSeries.FindAsync(series.Id);
        Assert.Null(dbSeries);
    }

    [Fact]
    public async Task DeleteSeries_NonExistingId_ReturnsNotFound()
    {
        // Act
        var result = await _controller.DeleteSeries(999);

        // Assert
        Assert.IsType<NotFoundObjectResult>(result);
    }

    [Fact]
    public async Task GetSeriesByAuthor_ReturnsAuthorSeries()
    {
        // Arrange
        _context.ArticleSeries.AddRange(
            new ArticleSeries { Name = "Series 1", AuthorId = "user123", CreatedAt = DateTime.UtcNow },
            new ArticleSeries { Name = "Series 2", AuthorId = "user123", CreatedAt = DateTime.UtcNow },
            new ArticleSeries { Name = "Series 3", AuthorId = "user456", CreatedAt = DateTime.UtcNow }
        );
        await _context.SaveChangesAsync();

        // Act
        var result = await _controller.GetSeriesByAuthor("user123");

        // Assert
        var okResult = Assert.IsType<OkObjectResult>(result.Result);
        var series = Assert.IsAssignableFrom<IEnumerable<ArticleSeries>>(okResult.Value);
        Assert.Equal(2, series.Count());
        Assert.All(series, s => Assert.Equal("user123", s.AuthorId));
    }

    public void Dispose()
    {
        _context.Database.EnsureDeleted();
        _context.Dispose();
    }
}
