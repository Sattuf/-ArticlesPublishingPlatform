namespace ArticlesApp.API.DTOs;

public class PlagiarismReportDto
{
    public bool IsOriginal { get; set; }
    public double OverallSimilarity { get; set; }
    public List<SimilarArticleDto> SimilarSources { get; set; } = new();
    public string Verdict { get; set; } = string.Empty; // Özgün, şüpheli, kopya
    public DateTime CheckedAt { get; set; }
}

public class SimilarArticleDto
{
    public int ArticleId { get; set; }
    public string Title { get; set; } = string.Empty;
    public double SimilarityPercentage { get; set; }
    public List<string> MatchedPhrases { get; set; } = new();
    public int MatchedWordCount { get; set; }
}
