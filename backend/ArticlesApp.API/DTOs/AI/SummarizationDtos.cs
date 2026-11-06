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

public class SummarizationOptions
{
    public string Audience { get; set; } = "genel"; // الجمهور المستهدف
    public string Tone { get; set; } = "resmi"; // النبرة: رسمي/تعليمي/إخباري...
    public int? TargetLength { get; set; } // عدد الكلمات المستهدفة
    public string OutputFormat { get; set; } = "mixed"; // paragraph | bullets | mixed
    public string Language { get; set; } = "tr"; // لغة الإخراج
    public bool IncludeKeyPoints { get; set; } = true; // تضمين النقاط الرئيسية
}

public class SummarizationRequest
{
    public string Content { get; set; } = string.Empty;
    public SummarizationOptions? Options { get; set; }
}
