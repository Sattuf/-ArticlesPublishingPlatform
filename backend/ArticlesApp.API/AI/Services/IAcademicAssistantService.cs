using ArticlesApp.API.DTOs;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// LLM-powered tools for academic readers and authors:
/// summarisation, concept extraction, question generation and academic language editing.
/// Every method falls back to a local heuristic when no LLM API key is configured or the LLM call fails.
/// </summary>
public interface IAcademicAssistantService
{
    AIStatusResult GetStatus();

    Task<AcademicSummaryResult> SummarizeAsync(string text, AcademicSummaryRequest request, CancellationToken cancellationToken = default);
    Task<ConceptExtractionResult> ExtractConceptsAsync(string text, ConceptExtractionRequest request, CancellationToken cancellationToken = default);
    Task<QuestionGenerationResult> GenerateQuestionsAsync(string text, QuestionGenerationRequest request, CancellationToken cancellationToken = default);
    Task<AcademicGrammarResult> CheckGrammarAsync(string text, AcademicSourceRequest request, CancellationToken cancellationToken = default);
    Task<StyleImprovementResult> ImproveStyleAsync(string text, StyleImprovementRequest request, CancellationToken cancellationToken = default);
    Task<ParaphraseResult> ParaphraseAsync(string text, ParaphraseRequest request, CancellationToken cancellationToken = default);
}

/// <summary>Thrown when the input cannot be processed (empty, too long...). Maps to HTTP 400.</summary>
public class AcademicInputException : Exception
{
    public AcademicInputException(string message) : base(message) { }
}
