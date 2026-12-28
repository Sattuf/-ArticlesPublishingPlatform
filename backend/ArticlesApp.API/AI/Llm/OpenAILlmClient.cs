using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using ArticlesApp.API.Configuration;
using Microsoft.Extensions.Options;

namespace ArticlesApp.API.Services.AI.Llm;

/// <summary>
/// OpenAI Chat Completions client (also works with any OpenAI-compatible endpoint).
/// </summary>
public class OpenAILlmClient : ILlmClient
{
    public const string HttpClientName = "openai";

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly AISettings _settings;
    private readonly ILogger<OpenAILlmClient> _logger;

    public OpenAILlmClient(IHttpClientFactory httpClientFactory, IOptions<AISettings> settings, ILogger<OpenAILlmClient> logger)
    {
        _httpClientFactory = httpClientFactory;
        _settings = settings.Value;
        _logger = logger;
    }

    public string ProviderName => "OpenAI";
    public string Model => _settings.OpenAIModel;
    public bool IsConfigured => !string.IsNullOrWhiteSpace(_settings.OpenAIApiKey);

    public async Task<string> CompleteAsync(LlmRequest request, CancellationToken cancellationToken = default)
    {
        if (!IsConfigured) throw new LlmException("OpenAI API key is not configured.");

        var body = new Dictionary<string, object>
        {
            ["model"] = Model,
            ["temperature"] = request.Temperature,
            ["max_tokens"] = request.MaxOutputTokens,
            ["messages"] = new object[]
            {
                new { role = "system", content = request.SystemPrompt },
                new { role = "user", content = request.UserPrompt }
            }
        };
        if (request.JsonOutput)
        {
            body["response_format"] = new { type = "json_object" };
        }

        var client = _httpClientFactory.CreateClient(HttpClientName);
        client.Timeout = TimeSpan.FromSeconds(Math.Max(10, _settings.TimeoutSeconds));

        using var message = new HttpRequestMessage(HttpMethod.Post, _settings.OpenAIBaseUrl.TrimEnd('/') + "/chat/completions")
        {
            Content = JsonContent.Create(body)
        };
        message.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _settings.OpenAIApiKey);

        using var response = await client.SendAsync(message, cancellationToken);
        var json = await response.Content.ReadAsStringAsync(cancellationToken);
        if (!response.IsSuccessStatusCode)
        {
            _logger.LogWarning("OpenAI returned {Status}: {Body}", (int)response.StatusCode, Truncate(json, 500));
            throw new LlmException($"OpenAI request failed with status {(int)response.StatusCode}.");
        }

        try
        {
            using var doc = JsonDocument.Parse(json);
            return doc.RootElement.GetProperty("choices")[0].GetProperty("message").GetProperty("content").GetString() ?? string.Empty;
        }
        catch (Exception ex) when (ex is JsonException or KeyNotFoundException or InvalidOperationException or IndexOutOfRangeException)
        {
            throw new LlmException("OpenAI returned an unexpected response.", ex);
        }
    }

    private static string Truncate(string value, int max) => value.Length <= max ? value : value[..max];
}
