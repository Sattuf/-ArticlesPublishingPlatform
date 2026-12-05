namespace ArticlesApp.API.DTOs;

public class ModerationResultDto
{
    public bool IsApproved { get; set; }
    public double Confidence { get; set; }
    public List<string> Issues { get; set; } = new();
    public List<string> DetectedBadWords { get; set; } = new();
    public List<string> SuspiciousLinks { get; set; } = new();
    public bool HasSpam { get; set; }
    public string Recommendation { get; set; } = string.Empty;
}

public class ContentQualityDto
{
    public int WordCount { get; set; }
    public int CharacterCount { get; set; }
    public int SentenceCount { get; set; }
    public int ParagraphCount { get; set; }
    public bool HasImages { get; set; }
    public bool HasLinks { get; set; }
    public double ReadabilityScore { get; set; }
    public double OverallScore { get; set; }
    public string QualityLevel { get; set; } = string.Empty; // Mükemmel, iyi, orta, zayıf
    public List<string> Suggestions { get; set; } = new();
}
