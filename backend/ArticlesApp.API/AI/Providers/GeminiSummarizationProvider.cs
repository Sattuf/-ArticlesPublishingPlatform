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

    private const string Model = "gemini-1.5-flash";
    private const string EndpointTemplate = "https://generativelanguage.googleapis.com/v1beta/models/{0}:generateContent?key={1}";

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
                generationConfig = new
                {
                    temperature = 0.2,
                    topP = 0.9,
                    maxOutputTokens = 1024
                }
            };

            var summaryText = await CallGeminiAsync(requestBody, cancellationToken);

            var dto = new SummaryDto
            {
                Summary = summaryText,
                OriginalWordCount = CountWords(content),
                SummaryWordCount = CountWords(summaryText),
                CompressionRatio = SafeRatio(CountWords(summaryText), CountWords(content)),
                SummaryType = maxSentences <= 2 ? "kısa" : (maxSentences <= 5 ? "Orta" : "uzun"),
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
                generationConfig = new
                {
                    temperature = 0.2,
                    topP = 0.9,
                    maxOutputTokens = 512
                }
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
                generationConfig = new
                {
                    temperature = 0.2,
                    topP = 0.9,
                    maxOutputTokens = 256
                }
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
        var url = string.Format(EndpointTemplate, Model + "-latest", _settings.GeminiApiKey);
        var json = JsonSerializer.Serialize(body);
        using var request = new HttpRequestMessage(HttpMethod.Post, url)
        {
            Content = new StringContent(json, Encoding.UTF8, "application/json")
        };
        request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));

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
            var candidates = root.GetProperty("candidates");
            if (candidates.GetArrayLength() == 0) return string.Empty;
            var text = candidates[0].GetProperty("content").GetProperty("parts")[0].GetProperty("text").GetString();
            return text ?? string.Empty;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "تعذر تحليل استجابة Gemini: {Response}", responseText);
            return string.Empty;
        }
    }

    private static string BuildPrompt(int maxSentences)
    {
        var sb = new StringBuilder();
        sb.AppendLine("Görev: Aşağıdaki metni yalnızca Türkçe olarak özetle.");
        sb.AppendLine("Kurallar: Metinde olmayan bilgi ekleme. Dilleri karıştırma. Açık ve doğrudan yaz.");
        sb.AppendLine($"Uzunluk: yaklaşık {maxSentences} cümle.");
        sb.AppendLine("Çıktı: madde işareti olmadan tek ve açık bir paragraf.");
        sb.AppendLine("Metin:");
        return sb.ToString();
    }

    private static string BuildKeyPointsPrompt(int maxPoints)
    {
        return $"Aşağıdaki metinden yalnızca Türkçe olarak {maxPoints} kısa ana nokta çıkar. Metin dışından bilgi ekleme. Sonucu • ile başlayan maddeler halinde, başka metin eklemeden ver.";
    }

    private static string BuildShortPrompt(int maxWords)
    {
        return $"Aşağıdaki metni yalnızca Türkçe olarak en fazla {maxWords} kelimeyle, metin dışından bilgi eklemeden özetle.";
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
