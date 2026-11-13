namespace ArticlesApp.API.Services.AI.Llm;

/// <summary>
/// A single prompt sent to a large language model.
/// </summary>
public record LlmRequest(
    string SystemPrompt,
    string UserPrompt,
    bool JsonOutput = true,
    double Temperature = 0.3,
    int MaxOutputTokens = 4096);

/// <summary>
/// Thin abstraction over an LLM chat API (OpenAI, Gemini, ...).
/// </summary>
public interface ILlmClient
{
    string ProviderName { get; }
    string Model { get; }
    bool IsConfigured { get; }

    /// <summary>Returns the raw text of the model's answer.</summary>
    Task<string> CompleteAsync(LlmRequest request, CancellationToken cancellationToken = default);
}

/// <summary>
/// Picks the LLM client to use for a request.
/// </summary>
public interface ILlmClientResolver
{
    /// <summary>Returns a configured client, or null when no LLM key is set (local fallback).</summary>
    ILlmClient? Resolve(string? preferredProvider = null);

    IReadOnlyList<ILlmClient> All { get; }
}

public class LlmException : Exception
{
    public LlmException(string message, Exception? inner = null) : base(message, inner) { }
}
