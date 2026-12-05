namespace ArticlesApp.API.DTOs;

public class ReadabilityScoreDto
{
    public double Score { get; set; } // 0-100
    public string Level { get; set; } = string.Empty; // Kolay, orta, zor
    public int WordCount { get; set; }
    public int SentenceCount { get; set; }
    public int ParagraphCount { get; set; }
    public double AverageSentenceLength { get; set; }
    public double AverageWordLength { get; set; }
    public List<string> Suggestions { get; set; } = new();
}
