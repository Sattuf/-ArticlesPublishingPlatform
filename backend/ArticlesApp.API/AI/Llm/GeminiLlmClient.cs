using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using ArticlesApp.API.Configuration;
using Microsoft.Extensions.Options;

namespace ArticlesApp.API.Services.AI.Llm;

/// <summary>
/// Google Gemini generateContent client.
/// </summary>
public class GeminiLlmClient : ILlmClient
{
    public const string HttpClientName = "gemini";

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly AISettings _settings;
    private readonly ILogger<GeminiLlmClient> _logger;

    public GeminiLlmClient(IHttpClientFactory httpClientFactory, IOptions<AISettings> settings, ILogger<GeminiLlmClient> logger)
    {
        _httpClientFactory = httpClientFactory;
        _settings = settings.Value;
        _logger = logger;
    }

    private const int MaxRetries = 2;

    public string ProviderName => "Gemini";
    public string Model => _settings.GeminiModel;
    public bool IsConfigured => !string.IsNullOrWhiteSpace(_settings.GeminiApiKey);

    public async Task<string> CompleteAsync(LlmRequest request, CancellationToken cancellationToken = default)
    {
        if (!IsConfigured) throw new LlmException("Gemini API key is not configured.");

        var generationConfig = new Dictionary<string, object>
        {
            ["temperature"] = request.Temperature,
            ["maxOutputTokens"] = request.MaxOutputTokens
        };
        if (request.JsonOutput)
        {
            generationConfig["responseMimeType"] = "application/json";
        }

        var body = new
        {
            systemInstruction = new { parts = new[] { new { text = request.SystemPrompt } } },
            contents = new[] { new { role = "user", parts = new[] { new { text = request.UserPrompt } } } },
            generationConfig
        };

        var client = _httpClientFactory.CreateClient(HttpClientName);
        client.Timeout = TimeSpan.FromSeconds(Math.Max(10, _settings.TimeoutSeconds));

        var url = $"https://generativelanguage.googleapis.com/v1beta/models/{Uri.EscapeDataString(Model)}:generateContent";

        // Geçici hatalarda (429 ve 5xx) kısa beklemelerle en fazla iki kez yeniden dene;
        // yalnızca bunlar da başarısız olursa çağıran yerel algoritmaya geçer.
        string json = "";
        for (var attempt = 0; ; attempt++)
        {
            using var message = new HttpRequestMessage(HttpMethod.Post, url) { Content = JsonContent.Create(body) };
            // Anahtar başlıkta gönderilir; böylece URL'lerde ve erişim günlüklerinde görünmez.
            message.Headers.Add("x-goog-api-key", _settings.GeminiApiKey);

            using var response = await client.SendAsync(message, cancellationToken);
            json = await response.Content.ReadAsStringAsync(cancellationToken);
            if (response.IsSuccessStatusCode) break;

            var status = (int)response.StatusCode;
            var transient = status == 429 || status >= 500;
            if (transient && attempt < MaxRetries)
            {
                var delay = response.Headers.RetryAfter?.Delta ?? TimeSpan.FromSeconds(attempt == 0 ? 1 : 3);
                if (delay > TimeSpan.FromSeconds(10)) delay = TimeSpan.FromSeconds(10);
                _logger.LogInformation("Gemini returned {Status}; retrying in {Delay} s (attempt {Attempt})", status, delay.TotalSeconds, attempt + 1);
                await Task.Delay(delay, cancellationToken);
                continue;
            }

            _logger.LogWarning("Gemini returned {Status}: {Body}", status, json.Length > 500 ? json[..500] : json);
            throw new LlmException($"Gemini request failed with status {status}.");
        }

        try
        {
            using var doc = JsonDocument.Parse(json);
            var parts = doc.RootElement.GetProperty("candidates")[0].GetProperty("content").GetProperty("parts");
            var text = new StringBuilder();
            foreach (var part in parts.EnumerateArray())
            {
                if (part.TryGetProperty("text", out var t)) text.Append(t.GetString());
            }
            return text.ToString();
        }
        catch (Exception ex) when (ex is JsonException or KeyNotFoundException or InvalidOperationException or IndexOutOfRangeException)
        {
            throw new LlmException("Gemini returned an unexpected response.", ex);
        }
    }
}
