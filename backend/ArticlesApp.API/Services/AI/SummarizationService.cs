using ArticlesApp.API.DTOs;
using System.Text.RegularExpressions;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// خدمة التلخيص التلقائي - نسخة مجانية باستخدام TextRank
/// </summary>
public class SummarizationService : ISummarizationService
{
    private readonly ILogger<SummarizationService> _logger;

    public SummarizationService(ILogger<SummarizationService> logger)
    {
        _logger = logger;
    }

    public async Task<SummaryDto> GenerateSummaryAsync(string content, int maxSentences = 3)
    {
        try
        {
            var summary = new SummaryDto
            {
                OriginalWordCount = CountWords(content)
            };

            // تقسيم إلى جمل
            var sentences = SplitIntoSentences(content);

            if (sentences.Count <= maxSentences)
            {
                summary.Summary = content;
                summary.SummaryWordCount = summary.OriginalWordCount;
                summary.CompressionRatio = 1.0;
                summary.SummaryType = "كامل";
                return summary;
            }

            // حساب أهمية كل جملة باستخدام TextRank
            var sentenceScores = CalculateSentenceScores(sentences);

            // اختيار أهم الجمل
            var topSentenceIndices = sentenceScores
                .OrderByDescending(s => s.Value)
                .Take(maxSentences)
                .Select(s => s.Key)
                .OrderBy(i => i) // ترتيب حسب الظهور الأصلي
                .ToList();

            var selectedSentences = topSentenceIndices
                .Select(i => sentences[i])
                .ToList();

            summary.Summary = string.Join(" ", selectedSentences);
            summary.SummaryWordCount = CountWords(summary.Summary);
            summary.CompressionRatio = (double)summary.SummaryWordCount / summary.OriginalWordCount;
            
            summary.SummaryType = maxSentences switch
            {
                <= 2 => "قصير",
                <= 5 => "متوسط",
                _ => "طويل"
            };

            // استخراج النقاط الرئيسية
            summary.KeyPoints = await ExtractKeyPointsAsync(content, maxSentences);

            return summary;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في توليد الملخص");
            throw;
        }
    }

    public async Task<List<string>> ExtractKeyPointsAsync(string content, int maxPoints = 5)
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
            _logger.LogError(ex, "خطأ في استخراج النقاط الرئيسية");
            return new List<string>();
        }
    }

    public async Task<string> GenerateShortSummaryAsync(string content, int maxWords = 50)
    {
        try
        {
            var sentences = SplitIntoSentences(content);
            var scores = CalculateSentenceScores(sentences);

            var summary = string.Empty;
            var wordCount = 0;

            // اختيار الجمل حسب الأهمية حتى نصل للحد الأقصى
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

            // إذا لم نجد جمل كافية، نأخذ الجملة الأولى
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
            _logger.LogError(ex, "خطأ في توليد ملخص قصير");
            return string.Empty;
        }
    }

    // Helper Methods
    private List<string> SplitIntoSentences(string text)
    {
        if (string.IsNullOrWhiteSpace(text))
            return new List<string>();

        // إزالة HTML tags
        text = Regex.Replace(text, @"<[^>]+>", " ");

        // تقسيم إلى جمل
        var sentences = Regex.Split(text, @"[.!?]+")
            .Select(s => s.Trim())
            .Where(s => s.Length > 20) // تجاهل الجمل القصيرة جداً
            .ToList();

        return sentences;
    }

    private Dictionary<int, double> CalculateSentenceScores(List<string> sentences)
    {
        var scores = new Dictionary<int, double>();

        if (!sentences.Any())
            return scores;

        // حساب TF-IDF لكل جملة
        var allWords = sentences
            .SelectMany(s => TokenizeSentence(s))
            .ToList();

        var wordFrequency = allWords
            .GroupBy(w => w)
            .ToDictionary(g => g.Key, g => g.Count());

        for (int i = 0; i < sentences.Count; i++)
        {
            var words = TokenizeSentence(sentences[i]);
            var score = 0.0;

            foreach (var word in words)
            {
                // TF (Term Frequency)
                var tf = (double)wordFrequency[word] / allWords.Count;

                // IDF (Inverse Document Frequency)
                var sentencesWithWord = sentences.Count(s => 
                    TokenizeSentence(s).Contains(word));
                var idf = Math.Log((double)sentences.Count / sentencesWithWord);

                // TF-IDF
                score += tf * idf;
            }

            // إضافة وزن للجمل الأولى (عادة تحتوي على معلومات مهمة)
            if (i < 3)
                score *= 1.5;

            // إضافة وزن للجمل الطويلة (ولكن ليس الطويلة جداً)
            var wordCount = words.Count;
            if (wordCount >= 10 && wordCount <= 30)
                score *= 1.2;

            // إضافة وزن للجمل التي تحتوي على كلمات مفتاحية
            if (ContainsKeyIndicators(sentences[i]))
                score *= 1.3;

            scores[i] = score;
        }

        // Normalize scores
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
            .Split(new[] { ' ', '\n', '\r', '\t', ',', ';', ':', '-', '(', ')', '[', ']', '"', '\'' },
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
            "important", "key", "main", "summary", "conclusion", "result"
        };

        var lowerSentence = sentence.ToLower();
        return keyIndicators.Any(indicator => lowerSentence.Contains(indicator));
    }

    private bool IsStopWord(string word)
    {
        var stopWords = new HashSet<string>
        {
            // كلمات عربية شائعة
            "في", "من", "إلى", "على", "عن", "مع", "هذا", "هذه", "ذلك", "التي", "الذي",
            "كان", "يكون", "هو", "هي", "أن", "إن", "لم", "لن", "قد", "كل", "بعض", "عند",
            "كما", "لكن", "أو", "بل", "حتى", "لأن", "إذا", "لو", "ما", "لا", "نعم", "أيضا",
            // كلمات إنجليزية شائعة
            "the", "and", "for", "are", "but", "not", "you", "all", "can", "her", "was",
            "one", "our", "out", "day", "get", "has", "him", "his", "how", "man", "new",
            "now", "old", "see", "two", "way", "who", "boy", "did", "its", "let", "put",
            "say", "she", "too", "use", "this", "that", "with", "have", "from", "they"
        };

        return stopWords.Contains(word);
    }

    private int CountWords(string text)
    {
        if (string.IsNullOrWhiteSpace(text))
            return 0;

        return text.Split(new[] { ' ', '\n', '\r', '\t' }, StringSplitOptions.RemoveEmptyEntries).Length;
    }
}
