namespace ArticlesApp.API.DTOs;

public class SummaryDto
{
    public string Summary { get; set; } = string.Empty;
    public List<string> KeyPoints { get; set; } = new();
    public int OriginalWordCount { get; set; }
    public int SummaryWordCount { get; set; }
    public double CompressionRatio { get; set; }
    public string SummaryType { get; set; } = string.Empty; // قصير، متوسط، طويل
}
