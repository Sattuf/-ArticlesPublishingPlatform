using ArticlesApp.API.Localization;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Services.AI.Abstractions;
using System.Text.RegularExpressions;

namespace ArticlesApp.API.Services.AI.Providers;

/// <summary>
/// TextRank algoritmasıyla yerel özetleme sağlayıcısı (harici API gerektirmez)
/// </summary>
public class LocalSummarizationProvider : ISummarizationProvider
{
    private readonly ILogger<LocalSummarizationProvider> _logger;

    public string ProviderName => "Local TextRank";
    public bool IsAvailable => true;

    public LocalSummarizationProvider(ILogger<LocalSummarizationProvider> logger)
    {
        _logger = logger;
    }

    public async Task<SummaryDto> GenerateSummaryAsync(string content, int maxSentences = 3, CancellationToken cancellationToken = default)
    {
        try
        {
            var summary = new SummaryDto
            {
                OriginalWordCount = CountWords(content)
            };

            var sentences = SplitIntoSentences(content);

            if (sentences.Count <= maxSentences)
            {
                summary.Summary = content;
                summary.SummaryWordCount = summary.OriginalWordCount;
                summary.CompressionRatio = 1.0;
                summary.SummaryType = L.T("Tam", "كامل");
                return summary;
            }

            var sentenceScores = CalculateSentenceScores(sentences);

            var topSentenceIndices = sentenceScores
                .OrderByDescending(s => s.Value)
                .Take(maxSentences)
                .Select(s => s.Key)
                .OrderBy(i => i)
                .ToList();

            var selectedSentences = topSentenceIndices
                .Select(i => sentences[i])
                .ToList();

            summary.Summary = string.Join(" ", selectedSentences);
            summary.SummaryWordCount = CountWords(summary.Summary);
            summary.CompressionRatio = (double)summary.SummaryWordCount / summary.OriginalWordCount;
            
            summary.SummaryType = maxSentences switch
            {
                <= 2 => L.T("Kısa", "قصير"),
                <= 5 => L.T("Orta", "متوسط"),
                _ => L.T("Uzun", "طويل")
            };

            summary.KeyPoints = await ExtractKeyPointsAsync(content, maxSentences, cancellationToken);

            return summary;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Özet oluşturulurken hata");
            throw;
        }
    }

    public async Task<List<string>> ExtractKeyPointsAsync(string content, int maxPoints = 5, CancellationToken cancellationToken = default)
    {
        try
        {
            var sentences = SplitIntoSentences(content);
            var scores = CalculateSentenceScores(sentences);

            var keyPoints = scores
                .OrderByDescending(s => s.Value)
                .Take(maxPoints)
                .OrderBy(s => s.Key)
                .Select(s => "• " + sentences[s.Key].Trim())
                .ToList();

            return await Task.FromResult(keyPoints);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ana noktalar çıkarılırken hata");
            return new List<string>();
        }
    }

    public async Task<string> GenerateShortSummaryAsync(string content, int maxWords = 50, CancellationToken cancellationToken = default)
    {
        try
        {
            var sentences = SplitIntoSentences(content);
            var scores = CalculateSentenceScores(sentences);

            var summary = string.Empty;
            var wordCount = 0;

            foreach (var sentenceIndex in scores.OrderByDescending(s => s.Value).Select(s => s.Key))
            {
                var sentence = sentences[sentenceIndex];
                var sentenceWords = CountWords(sentence);

                if (wordCount + sentenceWords <= maxWords)
                {
                    summary += sentence + " ";
                    wordCount += sentenceWords;
                }
                else
                {
                    break;
                }
            }

            if (string.IsNullOrEmpty(summary) && sentences.Any())
            {
                var firstSentence = sentences[0];
                var words = firstSentence.Split(' ').Take(maxWords);
                summary = string.Join(" ", words) + "...";
            }

            return await Task.FromResult(summary.Trim());
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Kısa özet oluşturulurken hata");
            return string.Empty;
        }
    }

    // Yardımcı metotlar
    private List<string> SplitIntoSentences(string text)
    {
        if (string.IsNullOrWhiteSpace(text))
            return new List<string>();

        // Etiketleri kaldır, ardından boşlukları normalleştir
        text = Regex.Replace(text, @"<[^>]+>", " ");
        text = Regex.Replace(text, @"\s+", " ").Trim();

        // Cümle sonu işaretlerini koruyarak cümlelere böl.
        // Arapça virgül '،' cümle ayırıcı olarak kullanılmaz; anlamı böler.
        // Cümle sonu işaretleri: . ! ? ؟ (Arapça soru işareti) … (üç nokta)
        var pattern = @"[^\.\!\?\u061F\u2026]+[\.\!\?\u061F\u2026]+|[^\.\!\?\u061F\u2026]+$";
        var matches = Regex.Matches(text, pattern);

        var sentences = matches
            .Select(m => m.Value.Trim())
            // Kısa ama geçerli cümleler elenmesin diye uzunluk sınırı biraz düşük tutulur
            .Where(s => s.Length >= 12)
            .ToList();

        return sentences;
    }

    private Dictionary<int, double> CalculateSentenceScores(List<string> sentences)
    {
        var scores = new Dictionary<int, double>();

        if (!sentences.Any())
            return scores;

        // Her cümle yalnızca bir kez parçalanır; kelime ve belge sıklıkları önceden hesaplanır.
        // (Önceki sürüm her kelime için tüm cümleleri yeniden parçalıyordu: O(C² · K),
        // 5.000 kelimelik bir makalede 30-60 saniye sürüyordu.)
        var tokenized = sentences.Select(TokenizeSentence).ToList();
        var totalWords = tokenized.Sum(t => t.Count);

        var wordFrequency = tokenized
            .SelectMany(t => t)
            .GroupBy(w => w)
            .ToDictionary(g => g.Key, g => g.Count());

        var documentFrequency = tokenized
            .SelectMany(t => t.Distinct())
            .GroupBy(w => w)
            .ToDictionary(g => g.Key, g => g.Count());

        for (int i = 0; i < sentences.Count; i++)
        {
            var words = tokenized[i];
            var score = 0.0;

            foreach (var word in words)
            {
                var tf = (double)wordFrequency[word] / totalWords;
                var idf = Math.Log((double)sentences.Count / documentFrequency[word]);
                score += tf * idf;
            }

            if (i < 3)
                score *= 1.5;

            var wordCount = words.Count;
            if (wordCount >= 10 && wordCount <= 30)
                score *= 1.2;

            if (ContainsKeyIndicators(sentences[i]))
                score *= 1.3;

            scores[i] = score;
        }

        if (scores.Any())
        {
            var maxScore = scores.Values.Max();
            if (maxScore > 0)
            {
                var normalizedScores = scores.ToDictionary(
                    kv => kv.Key,
                    kv => kv.Value / maxScore
                );
                return normalizedScores;
            }
        }

        return scores;
    }

    private List<string> TokenizeSentence(string sentence)
    {
        if (string.IsNullOrWhiteSpace(sentence))
            return new List<string>();

        return sentence
            .ToLower()
            // Arapça ayırıcıları da ekle: '،' '؛' '؟' '…'
            .Split(new[] { ' ', '\n', '\r', '\t', ',', ';', ':', '-', '(', ')', '[', ']', '"', '\'', '،', '؛', '؟', '…' },
                   StringSplitOptions.RemoveEmptyEntries)
            .Where(w => w.Length > 2)
            .Where(w => !IsStopWord(w))
            .ToList();
    }

    private bool ContainsKeyIndicators(string sentence)
    {
        var keyIndicators = new[]
        {
            "مهم", "أساسي", "رئيسي", "خلاصة", "نتيجة", "خاتمة", "باختصار",
            "önemli", "temel", "özetle", "sonuç", "sonuçta", "kısaca", "özellikle",
            "important", "key", "main", "summary", "conclusion", "result"
        };

        var lowerSentence = sentence.ToLower();
        return keyIndicators.Any(indicator => lowerSentence.Contains(indicator));
    }

    private static readonly HashSet<string> StopWords = new()
    {
        "في", "من", "إلى", "على", "عن", "مع", "هذا", "هذه", "ذلك", "التي", "الذي",
        "كان", "يكون", "هو", "هي", "أن", "إن", "لم", "لن", "قد", "كل", "بعض", "عند",
        "كما", "لكن", "أو", "بل", "حتى", "لأن", "إذا", "لو", "ما", "لا", "نعم", "أيضا",
        // Yaygın Türkçe kelimeler
        "ve", "bir", "bu", "şu", "için", "ile", "gibi", "daha", "çok", "olarak", "olan", "ama", "veya", "ancak", "kadar", "sonra", "önce", "her", "hem", "de", "da", "mi", "ne", "en", "o", "ki", "değil", "var", "yok",
        "the", "and", "for", "are", "but", "not", "you", "all", "can", "her", "was",
        "one", "our", "out", "day", "get", "has", "him", "his", "how", "man", "new",
        "now", "old", "see", "two", "way", "who", "boy", "did", "its", "let", "put",
        "say", "she", "too", "use", "this", "that", "with", "have", "from", "they"
    };

    private static bool IsStopWord(string word) => StopWords.Contains(word);

    private int CountWords(string text)
    {
        if (string.IsNullOrWhiteSpace(text))
            return 0;

        return text.Split(new[] { ' ', '\n', '\r', '\t' }, StringSplitOptions.RemoveEmptyEntries).Length;
    }
}
