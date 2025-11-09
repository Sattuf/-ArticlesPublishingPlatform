namespace ArticlesApp.API.DTOs;

public class GrammarCheckDto
{
    public string OriginalText { get; set; } = string.Empty;
    public string CorrectedText { get; set; } = string.Empty;
    public List<GrammarIssue> Issues { get; set; } = new();
    public int TotalIssues => Issues.Count;
}

public class GrammarIssue
{
    public string Type { get; set; } = string.Empty; // spelling, grammar, punctuation
    public string Message { get; set; } = string.Empty;
    public int StartIndex { get; set; }
    public int Length { get; set; }
    public List<string> Suggestions { get; set; } = new();
    public string Severity { get; set; } = string.Empty; // error, warning, info
}
