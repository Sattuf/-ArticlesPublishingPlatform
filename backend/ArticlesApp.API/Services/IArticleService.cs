using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;

namespace ArticlesApp.API.Services;

public interface IArticleService
{
    Task<(bool Success, string? Error, ArticleResponse? Article)> CreateArticleAsync(CreateArticleRequest request, string authorId, bool isAdmin);
    Task<(bool Success, string? Error, ArticleResponse? Article)> UpdateArticleAsync(int id, UpdateArticleRequest request, string userId, bool isAdmin);
    Task<(bool Success, string? Error)> UpdateArticleStatusAsync(int id, ArticleStatus status, string userId, bool isAdmin);
    Task<(bool Success, string? Error)> DeleteArticleAsync(int id, string userId, bool isAdmin);
    Task<ArticleResponse?> GetVisibleArticleByIdAsync(int id, string? viewerId, bool isAdmin);
    Task<ArticleResponse?> GetVisibleArticleBySlugAsync(string slug, string? viewerId, bool isAdmin);
    Task<bool> CanViewArticleAsync(int id, string? viewerId, bool isAdmin);
    Task<(List<ArticleListItemResponse> Articles, int TotalCount)> GetArticlesAsync(
        int page = 1,
        int pageSize = 10,
        ArticleStatus? status = null,
        string? authorId = null,
        int? categoryId = null,
        string? searchQuery = null,
        string? viewerId = null,
        bool isAdmin = false);
    Task<(List<ArticleListItemResponse> Articles, int TotalCount)> GetArticlesByAuthorIdAsync(
        string authorId,
        int page = 1,
        int pageSize = 10);
}
