namespace ArticlesApp.API.DTOs;

public class SearchResultsDto
{
    public List<ArticleSearchResultDto> Results { get; set; } = new();
    public int TotalCount { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalPages => (int)Math.Ceiling((double)TotalCount / PageSize);
    public string Query { get; set; } = string.Empty;
    public double SearchTime { get; set; } // Milisaniye cinsinden
}

public class ArticleSearchResultDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string Summary { get; set; } = string.Empty;
    public string AuthorName { get; set; } = string.Empty;
    public DateTime PublishedAt { get; set; }
    public int ViewCount { get; set; }
    public int LikeCount { get; set; }
    public double RelevanceScore { get; set; } // Aramayla ilgililik puanı
    public List<string> HighlightedSnippets { get; set; } = new(); // İçerikten öne çıkan parçalar
    public List<string> Tags { get; set; } = new();
}
