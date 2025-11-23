using ArticlesApp.API.DTOs;

namespace ArticlesApp.API.Services.AI;

public interface IPlagiarismService
{
    Task<PlagiarismReportDto> CheckPlagiarismAsync(string content);
    Task<double> GetSimilarityScoreAsync(string content1, string content2);
    Task<List<SimilarArticleDto>> FindSimilarArticlesAsync(string content, int maxResults = 5);
    Task<bool> IsOriginalContentAsync(string content, double threshold = 0.85);
}
