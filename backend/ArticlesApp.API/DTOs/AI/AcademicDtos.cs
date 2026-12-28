using System.ComponentModel.DataAnnotations;

namespace ArticlesApp.API.DTOs;

/// <summary>
/// The text an AI tool works on: either raw text, or an article / book chapter resolved on the server.
/// </summary>
public class AcademicSourceRequest
{
    [MaxLength(200_000)]
    public string? Text { get; set; }
    public int? ArticleId { get; set; }
    public int? ChapterId { get; set; }

    /// <summary>Output language code (tr, en, ar...). Defaults to the language of the text.</summary>
    [MaxLength(10)]
    public string? Language { get; set; }

    /// <summary>Optional provider override: OpenAI, Gemini or Local.</summary>
    [MaxLength(20)]
    public string? Provider { get; set; }
}

public class AcademicSummaryRequest : AcademicSourceRequest
{
    /// <summary>short | medium | long</summary>
    public string Length { get; set; } = "medium";
}

public class ConceptExtractionRequest : AcademicSourceRequest
{
    [Range(3, 25)]
    public int MaxConcepts { get; set; } = 10;
}

public class QuestionGenerationRequest : AcademicSourceRequest
{
    [Range(1, 20)]
    public int Count { get; set; } = 5;

    /// <summary>multiple_choice, true_false, open_ended</summary>
    public List<string> Types { get; set; } = new() { "multiple_choice", "true_false", "open_ended" };

    /// <summary>easy | medium | hard</summary>
    public string Difficulty { get; set; } = "medium";
}

public class StyleImprovementRequest : AcademicSourceRequest
{
    /// <summary>academic | concise | formal | clear</summary>
    public string Goal { get; set; } = "academic";
}

public class ParaphraseRequest : AcademicSourceRequest
{
    /// <summary>standard | academic | simplify | expand</summary>
    public string Mode { get; set; } = "academic";
}

public abstract class AcademicResultBase
{
    /// <summary>Which engine produced the result, e.g. "OpenAI (gpt-4o-mini)" or "Local".</summary>
    public string Provider { get; set; } = "Local";
    /// <summary>True when no LLM was available and a local heuristic was used instead.</summary>
    public bool IsFallback { get; set; }
    public string? Notice { get; set; }
    /// <summary>True when the input was longer than the tool accepts and only its beginning was used.</summary>
    public bool Truncated { get; set; }
    /// <summary>Sunucuda geçen işlem süresi (milisaniye); performans ölçümü için.</summary>
    public long DurationMs { get; set; }
    /// <summary>Sonuç önbellekten mi geldi?</summary>
    public bool FromCache { get; set; }

    internal AcademicResultBase ShallowCopy() => (AcademicResultBase)MemberwiseClone();
}

public class AcademicSummaryResult : AcademicResultBase
{
    public string Summary { get; set; } = string.Empty;
    public List<string> KeyPoints { get; set; } = new();
    public int OriginalWordCount { get; set; }
    public int SummaryWordCount { get; set; }
    /// <summary>Long texts are summarised in parts and then combined (map-reduce).</summary>
    public int ChunkCount { get; set; } = 1;
}

public class ConceptDto
{
    public string Term { get; set; } = string.Empty;
    public string Definition { get; set; } = string.Empty;
    /// <summary>1 (peripheral) - 5 (central)</summary>
    public int Importance { get; set; } = 3;
    public List<string> RelatedTerms { get; set; } = new();
}

public class ConceptExtractionResult : AcademicResultBase
{
    public List<ConceptDto> Concepts { get; set; } = new();
    public List<string> Keywords { get; set; } = new();
}

public class GeneratedQuestionDto
{
    /// <summary>multiple_choice | true_false | open_ended</summary>
    public string Type { get; set; } = "multiple_choice";
    public string Question { get; set; } = string.Empty;
    public List<string> Options { get; set; } = new();
    /// <summary>Index into Options for multiple choice / true-false, -1 for open questions.</summary>
    public int CorrectOptionIndex { get; set; } = -1;
    /// <summary>Model answer (open questions) or the correct option text.</summary>
    public string Answer { get; set; } = string.Empty;
    public string Explanation { get; set; } = string.Empty;
}

public class QuestionGenerationResult : AcademicResultBase
{
    public List<GeneratedQuestionDto> Questions { get; set; } = new();
}

public class LanguageIssueDto
{
    public string Original { get; set; } = string.Empty;
    public string Suggestion { get; set; } = string.Empty;
    /// <summary>grammar | spelling | punctuation | style | clarity</summary>
    public string Type { get; set; } = "grammar";
    public string Explanation { get; set; } = string.Empty;
}

public class AcademicGrammarResult : AcademicResultBase
{
    public string CorrectedText { get; set; } = string.Empty;
    public List<LanguageIssueDto> Issues { get; set; } = new();
    /// <summary>0-100 overall language quality.</summary>
    public int Score { get; set; }
}

public class StyleImprovementResult : AcademicResultBase
{
    public string ImprovedText { get; set; } = string.Empty;
    public List<string> Changes { get; set; } = new();
}

public class ParaphraseResult : AcademicResultBase
{
    public string Paraphrased { get; set; } = string.Empty;
    public List<string> Alternatives { get; set; } = new();
}

public class AIProviderInfo
{
    public string Name { get; set; } = string.Empty;
    public string Model { get; set; } = string.Empty;
    public bool IsConfigured { get; set; }
}

public class AIStatusResult
{
    public string ActiveProvider { get; set; } = "Local";
    public bool LlmEnabled { get; set; }
    public List<AIProviderInfo> Providers { get; set; } = new();
}
