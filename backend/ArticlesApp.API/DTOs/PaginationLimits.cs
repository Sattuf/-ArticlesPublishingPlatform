namespace ArticlesApp.API.DTOs;

public static class PaginationLimits
{
    public const int MaxPageSize = 100;

    public static (int Page, int PageSize) Normalize(int page, int pageSize)
    {
        return (Math.Max(1, page), Math.Clamp(pageSize, 1, MaxPageSize));
    }
}
