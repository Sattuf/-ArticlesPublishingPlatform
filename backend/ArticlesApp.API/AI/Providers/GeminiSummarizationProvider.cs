using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using ArticlesApp.API.Configuration;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Services.AI.Abstractions;
using Microsoft.Extensions.Options;

namespace ArticlesApp.API.Services.AI.Providers;

public class GeminiSummarizationProvider : ISummarizationProvider
{
    private readonly HttpClient _httpClient;
    private readonly AISettings _settings;
    private readonly ILogger<GeminiSummarizationProvider> _logger;

    public string ProviderName => "Gemini";
    public bool IsAvailable => !string.IsNullOrWhiteSpace(_settings.GeminiApiKey);

    private const string EndpointTemplate = "https://generativelanguage.googleapis.com/v1beta/models/{0}:generateContent";

    public GeminiSummarizationProvider(
        IHttpClientFactory httpClientFactory,
        IOptions<AISettings> settings,
        ILogger<GeminiSummarizationProvider> logger)
    {
        _httpClient = httpClientFactory.CreateClient(nameof(GeminiSummarizationProvider));
        _httpClient.Timeout = TimeSpan.FromSeconds(Math.Max(10, settings.Value.TimeoutSeconds));
        _settings = settings.Value;
        _logger = logger;
    }

    public async Task<SummaryDto> GenerateSummaryAsync(string content, int maxSentences = 3, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(content))
            return new SummaryDto();

        if (!IsAvailable)
            throw new InvalidOperationException("Gemini API key is missing");

        try
        {
            var prompt = BuildPrompt(maxSentences: maxSentences);
            var requestBody = new
            {
                contents = new[]
                {
                    new
                    {
                        role = "user",
                        parts = new[]
                        {
                            new { text = prompt },
                            new { text = content }
                        }
                    }
                },
                generationConfig = BuildGenerationConfig(1024)
            };

            var summaryText = await CallGeminiAsync(requestBody, cancellationToken);

            var dto = new SummaryDto
            {
                Summary = summaryText,
                OriginalWordCount = CountWords(content),
                SummaryWordCount = CountWords(summaryText),
                CompressionRatio = SafeRatio(CountWords(summaryText), CountWords(content)),
                SummaryType = maxSentences <= 2 ? "قصير" : (maxSentences <= 5 ? "متوسط" : "طويل"),
                KeyPoints = await ExtractKeyPointsAsync(content, Math.Min(5, Math.Max(3, maxSentences)), cancellationToken)
            };

            return dto;
        }
        catch (TaskCanceledException ex)
        {
            _logger.LogError(ex, "انتهت المهلة أثناء استدعاء Gemini");
            throw;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "فشل توليد الملخص باستخدام Gemini");
            throw;
        }
    }

    public async Task<List<string>> ExtractKeyPointsAsync(string content, int maxPoints = 5, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(content))
            return new List<string>();

        if (!IsAvailable)
            throw new InvalidOperationException("Gemini API key is missing");

        try
        {
            var prompt = BuildKeyPointsPrompt(maxPoints);
            var requestBody = new
            {
                contents = new[]
                {
                    new
                    {
                        role = "user",
                        parts = new[]
                        {
                            new { text = prompt },
                            new { text = content }
                        }
                    }
                },
                generationConfig = BuildGenerationConfig(512)
            };

            var text = await CallGeminiAsync(requestBody, cancellationToken);
            var lines = text
                .Split(new[] { '\n', '\r' }, StringSplitOptions.RemoveEmptyEntries)
                .Select(s => s.TrimStart('-', '•', '*', ' '))
                .Where(s => !string.IsNullOrWhiteSpace(s))
                .Take(maxPoints)
                .Select(s => "• " + s)
                .ToList();
            return lines;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "فشل استخراج النقاط الرئيسية باستخدام Gemini");
            throw;
        }
    }

    public async Task<string> GenerateShortSummaryAsync(string content, int maxWords = 50, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(content))
            return string.Empty;

        if (!IsAvailable)
            throw new InvalidOperationException("Gemini API key is missing");

        try
        {
            var prompt = BuildShortPrompt(maxWords);
            var requestBody = new
            {
                contents = new[]
                {
                    new
                    {
                        role = "user",
                        parts = new[]
                        {
                            new { text = prompt },
                            new { text = content }
                        }
                    }
                },
                generationConfig = BuildGenerationConfig(256)
            };

            var text = await CallGeminiAsync(requestBody, cancellationToken);
            return TrimToWords(text, maxWords);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "فشل توليد الملخص القصير باستخدام Gemini");
            throw;
        }
    }

    private async Task<string> CallGeminiAsync(object body, CancellationToken ct)
    {
        var url = string.Format(EndpointTemplate, Uri.EscapeDataString(_settings.GeminiModel));
        var json = JsonSerializer.Serialize(body);
        using var request = new HttpRequestMessage(HttpMethod.Post, url)
        {
            Content = new StringContent(json, Encoding.UTF8, "application/json")
        };
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
        // Send the key in a header rather than the URL so it never appears in request logs.
        request.Headers.Add("x-goog-api-key", _settings.GeminiApiKey);

        using var response = await _httpClient.SendAsync(request, ct);
        var responseText = await response.Content.ReadAsStringAsync(ct);
        if (!response.IsSuccessStatusCode)
        {
            throw new HttpRequestException($"Gemini error {(int)response.StatusCode}: {responseText}");
        }

        try
        {
            using var doc = JsonDocument.Parse(responseText);
            var root = doc.RootElement;
            // path: candidates[0].content.parts[0].text
            if (!root.TryGetProperty("candidates", out var candidates) || candidates.GetArrayLength() == 0)
                throw new InvalidOperationException($"Gemini returned no candidates: {responseText}");

            var candidate = candidates[0];
            var finishReason = candidate.TryGetProperty("finishReason", out var fr) ? fr.GetString() : null;

            // The answer can be split across several parts; skip internal "thought" parts.
            var sb = new StringBuilder();
            if (candidate.TryGetProperty("content", out var contentEl) && contentEl.TryGetProperty("parts", out var parts))
            {
                foreach (var part in parts.EnumerateArray())
                {
                    if (part.TryGetProperty("thought", out var thought) && thought.ValueKind == JsonValueKind.True)
                        continue;
                    if (part.TryGetProperty("text", out var t))
                        sb.Append(t.GetString());
                }
            }

            var text = sb.ToString().Trim();
            if (finishReason == "MAX_TOKENS")
                _logger.LogWarning("Gemini response was truncated (MAX_TOKENS)");
            if (string.IsNullOrEmpty(text))
                throw new InvalidOperationException($"Gemini returned empty text (finishReason={finishReason})");
            return text;
        }
        catch (Exception ex) when (ex is JsonException or KeyNotFoundException)
        {
            _logger.LogError(ex, "تعذر تحليل استجابة Gemini: {Response}", responseText);
            throw new InvalidOperationException("Unexpected Gemini response format", ex);
        }
    }

    private object BuildGenerationConfig(int maxOutputTokens)
    {
        // Gemini 2.5 Flash models "think" by default and those tokens count against
        // maxOutputTokens, which truncates short summaries. Disable thinking for them.
        var model = _settings.GeminiModel.ToLowerInvariant();
        if (model.StartsWith("gemini-2.5-flash"))
        {
            return new
            {
                temperature = 0.2,
                topP = 0.9,
                maxOutputTokens,
                thinkingConfig = new { thinkingBudget = 0 }
            };
        }

        // Other (thinking) models: leave generous headroom so thoughts do not eat the answer.
        return new
        {
            temperature = 0.2,
            topP = 0.9,
            maxOutputTokens = maxOutputTokens + 4096
        };
    }

    private static string BuildPrompt(int maxSentences)
    {
        var sb = new StringBuilder();
        sb.AppendLine("المهمة: لخّص النص التالي بالعربية الفصحى فقط.");
        sb.AppendLine("القيود: لا تضف معلومات غير موجودة. لا تخلط اللغات. كن واضحًا ومباشرًا.");
        sb.AppendLine($"الطول: نحو {maxSentences} جمل.");
        sb.AppendLine("الإخراج: فقرة واحدة واضحة فقط بدون نقاط تعداد.");
        sb.AppendLine("النص:");
        return sb.ToString();
    }

    private static string BuildKeyPointsPrompt(int maxPoints)
    {
        return $"استخرج {maxPoints} نقاط رئيسية موجزة من النص التالي بالعربية الفصحى فقط. لا تضف معلومات خارج النص. أعد النتيجة كبنود تبدأ بالرمز • بدون أي نص إضافي.";
    }

    private static string BuildShortPrompt(int maxWords)
    {
        return $"لخّص النص التالي في ما لا يزيد عن {maxWords} كلمة بالعربية الفصحى فقط، وبدون معلومات خارج النص.";
    }

    private static int CountWords(string text)
    {
        if (string.IsNullOrWhiteSpace(text)) return 0;
        return text.Split(new[] { ' ', '\n', '\r', '\t' }, StringSplitOptions.RemoveEmptyEntries).Length;
    }

    private static double SafeRatio(int a, int b)
    {
        if (b <= 0) return 0;
        return (double)a / b;
    }

    private static string TrimToWords(string text, int maxWords)
    {
        if (string.IsNullOrWhiteSpace(text)) return string.Empty;
        var words = text.Split(new[] { ' ', '\n', '\r', '\t' }, StringSplitOptions.RemoveEmptyEntries);
        if (words.Length <= maxWords) return string.Join(" ", words);
        return string.Join(" ", words.Take(maxWords)) + "...";
    }
}
