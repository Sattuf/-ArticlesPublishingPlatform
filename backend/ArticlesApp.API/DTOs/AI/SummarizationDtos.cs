namespace ArticlesApp.API.DTOs;

public class SummaryDto
{
    public string Summary { get; set; } = string.Empty;
    public List<string> KeyPoints { get; set; } = new();
    public int OriginalWordCount { get; set; }
    public int SummaryWordCount { get; set; }
    public double CompressionRatio { get; set; }
    public string SummaryType { get; set; } = string.Empty; // Kısa, orta, uzun
}

public class SummarizationOptions
{
    public string Audience { get; set; } = "genel"; // Hedef kitle
    public string Tone { get; set; } = "resmî"; // Üslup: resmî/öğretici/haber...
    public int? TargetLength { get; set; } // Hedeflenen kelime sayısı
    public string OutputFormat { get; set; } = "mixed"; // paragraf | maddeler | karışık
    public string Language { get; set; } = "tr"; // Çıktı dili
    public bool IncludeKeyPoints { get; set; } = true; // Ana noktaları dahil et
}

public class SummarizationRequest
{
    public string Content { get; set; } = string.Empty;
    public SummarizationOptions? Options { get; set; }
}
