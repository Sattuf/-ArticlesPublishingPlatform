namespace ArticlesApp.API.DTOs;

public class AdvancedSearchDto
{
    public string Query { get; set; } = string.Empty;
    public List<string>? Tags { get; set; }
    public string? AuthorId { get; set; }
    public DateTime? FromDate { get; set; }
    public DateTime? ToDate { get; set; }
    public int? MinViewCount { get; set; }
    public int? MinLikeCount { get; set; }
    public SearchSortBy SortBy { get; set; } = SearchSortBy.Relevance;
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 10;
}

public enum SearchSortBy
{
    Relevance,
    PublishedDate,
    ViewCount,
    LikeCount,
    Title
}
