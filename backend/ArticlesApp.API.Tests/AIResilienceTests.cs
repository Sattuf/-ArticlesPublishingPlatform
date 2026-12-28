using System.Diagnostics;
using System.Net;
using System.Text;
using ArticlesApp.API.Configuration;
using ArticlesApp.API.Services.AI;
using ArticlesApp.API.Services.AI.Llm;
using ArticlesApp.API.Services.AI.Providers;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Xunit;

namespace ArticlesApp.API.Tests;

/// <summary>Yerel özetleyicinin hızı ve Gemini istemcisinin geçici hatalarda yeniden denemesi.</summary>
public class AIResilienceTests
{
    [Fact]
    public void SummaryTarget_ScalesDownForShortSources()
    {
        Assert.Contains("150-220 words", AcademicAssistantService.SummaryTarget("medium", 5000));
        Assert.Contains("at most 114 words", AcademicAssistantService.SummaryTarget("medium", 344));
        Assert.Contains("at most 40 words", AcademicAssistantService.SummaryTarget("short", 90));
    }

    [Fact]
    public void ArticleSlug_TransliteratesTurkishLetters()
    {
        Assert.Equal("buyuk-dil-modelleriyle-akademik-okuma-firsatlar",
            ArticlesApp.API.Services.ArticleService.GenerateSlug("Büyük Dil Modelleriyle Akademik Okuma: Fırsatlar"));
        Assert.Equal("istanbul-cagdas-sanat", ArticlesApp.API.Services.ArticleService.GenerateSlug("İstanbul Çağdaş Sanat"));
    }

    [Fact]
    public void LooksLikeAsciiTurkish_FlagsTurkishWithoutDiacritics()
    {
        var ascii = string.Concat(Enumerable.Repeat("Bu calisma, dizi modelleme gorevlerinde yinelemeli yapilarin yerine dikkat mekanizmalarina dayanan bir mimari onerir. ", 3));
        var proper = string.Concat(Enumerable.Repeat("Bu çalışma, dizi modelleme görevlerinde yinelemeli yapıların yerine dikkat mekanizmalarına dayanan bir mimari önerir. ", 3));
        Assert.True(TextTools.LooksLikeAsciiTurkish(ascii));
        Assert.False(TextTools.LooksLikeAsciiTurkish(proper));
        Assert.False(TextTools.LooksLikeAsciiTurkish("kısa"));
    }

    [Fact]
    public async Task LocalSummarizer_HandlesLongArticleQuickly()
    {
        // ~6.000 kelimelik, 400 farklı cümleli bir metin (önceki sürümde 30 saniyeyi aşıyordu)
        var text = string.Join(" ", Enumerable.Range(0, 400).Select(i =>
            $"Sentence {i} discusses attention layers, residual connections and optimisation method number {i % 37} in detail."));
        var summarizer = new LocalSummarizationProvider(NullLogger<LocalSummarizationProvider>.Instance);

        var watch = Stopwatch.StartNew();
        var result = await summarizer.GenerateSummaryAsync(text, 4);
        watch.Stop();

        Assert.False(string.IsNullOrWhiteSpace(result.Summary));
        Assert.True(watch.Elapsed < TimeSpan.FromSeconds(3), $"Local summary took {watch.Elapsed.TotalSeconds:F1} s");
    }

    [Fact]
    public async Task GeminiClient_RetriesTransient503ThenSucceeds()
    {
        var handler = new SequenceHandler(
            (HttpStatusCode.ServiceUnavailable, "{\"error\":{\"message\":\"overloaded\"}}"),
            (HttpStatusCode.OK, "{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"{\\\"ok\\\":true}\"}]}}]}"));
        var client = CreateClient(handler);

        var text = await client.CompleteAsync(new LlmRequest("system", "user"));

        Assert.Equal("{\"ok\":true}", text);
        Assert.Equal(2, handler.Calls);
    }

    [Fact]
    public async Task GeminiClient_SwitchesToFallbackModelWhenPrimaryStaysOverloaded()
    {
        const string busy = "{\"error\":{\"code\":503,\"message\":\"high demand\"}}";
        var handler = new SequenceHandler(
            (HttpStatusCode.ServiceUnavailable, busy),
            (HttpStatusCode.ServiceUnavailable, busy),
            (HttpStatusCode.ServiceUnavailable, busy),
            (HttpStatusCode.OK, "{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"yedek\"}]}}]}"));
        var client = CreateClient(handler);

        var text = await client.CompleteAsync(new LlmRequest("system", "user"));

        Assert.Equal("yedek", text);
        Assert.Equal(4, handler.Calls);
        Assert.All(handler.Urls.Take(3), u => Assert.Contains("/gemini-3.5-flash-lite:", u));
        Assert.Contains("/gemini-3.1-flash-lite:", handler.Urls[3]);
    }

    [Fact]
    public async Task GeminiClient_DoesNotRetryClientErrors()
    {
        var handler = new SequenceHandler((HttpStatusCode.BadRequest, "{\"error\":{\"message\":\"bad\"}}"));
        var client = CreateClient(handler);

        await Assert.ThrowsAsync<LlmException>(() => client.CompleteAsync(new LlmRequest("system", "user")));
        Assert.Equal(1, handler.Calls);
    }

    [Fact]
    public void ParseJson_RepairsInvalidBackslashEscapesFromMath()
    {
        // Model çıktısı: "\\theta" yerine "\theta" (geçersiz JSON kaçışı) ve kod bloğu çiti
        const string raw = "```json\n{\"summary\": \"Adam updates \\theta with \\alpha \\cdot m_t\", \"keyPoints\": [\"a\"]}\n```";

        var parsed = AcademicAssistantService.ParseJson<Dictionary<string, object>>(raw);

        Assert.NotNull(parsed);
        // "\\a" ve "\\c" geçersiz kaçışlardır ve onarılır; "\\t" ise JSON'da geçerli (sekme) olduğundan
        // olduğu gibi kalır. Bu yüzden istemde LaTeX kullanılmaması ayrıca istenir.
        var summary = parsed!["summary"].ToString();
        Assert.Contains("\\alpha", summary);
        Assert.Contains("\\cdot", summary);
    }

    [Fact]
    public void ParseJson_ReturnsNullForProse()
    {
        Assert.Null(AcademicAssistantService.ParseJson<Dictionary<string, object>>("Sorry, I cannot help with that."));
    }

    private static GeminiLlmClient CreateClient(HttpMessageHandler handler) =>
        new(new StubFactory(handler),
            Options.Create(new AISettings { GeminiApiKey = "test-key", TimeoutSeconds = 30 }),
            NullLogger<GeminiLlmClient>.Instance);

    private sealed class StubFactory(HttpMessageHandler handler) : IHttpClientFactory
    {
        public HttpClient CreateClient(string name) => new(handler, disposeHandler: false);
    }

    private sealed class SequenceHandler(params (HttpStatusCode Status, string Body)[] responses) : HttpMessageHandler
    {
        public int Calls { get; private set; }
        public List<string> Urls { get; } = new();

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Urls.Add(request.RequestUri!.ToString());
            var (status, body) = responses[Math.Min(Calls, responses.Length - 1)];
            Calls++;
            return Task.FromResult(new HttpResponseMessage(status)
            {
                Content = new StringContent(body, Encoding.UTF8, "application/json")
            });
        }
    }
}
