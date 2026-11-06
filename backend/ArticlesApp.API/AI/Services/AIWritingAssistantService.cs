using ArticlesApp.API.DTOs;
using System.Text.RegularExpressions;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// مساعد الكتابة الذكي - النسخة الأساسية
/// يمكن تحسينها لاحقاً بدمج OpenAI API
/// </summary>
public class AIWritingAssistantService : IAIWritingAssistantService
{
    private readonly ILogger<AIWritingAssistantService> _logger;
    private readonly IConfiguration _configuration;

    public AIWritingAssistantService(
        ILogger<AIWritingAssistantService> logger,
        IConfiguration configuration)
    {
        _logger = logger;
        _configuration = configuration;
    }

    public async Task<string> ImproveTextAsync(string text)
    {
        try
        {
            // نسخة بسيطة - يمكن دمج OpenAI API لاحقاً
            var improved = text;

            // إصلاحات أساسية
            improved = FixCommonIssues(improved);
            
            return await Task.FromResult(improved);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في تحسين النص");
            return text;
        }
    }

    public async Task<List<string>> GenerateTitlesAsync(string content, int count = 5)
    {
        try
        {
            var titles = new List<string>();
            
            // استخراج الجمل الأولى كعناوين محتملة
            var sentences = content.Split(new[] { '.', '!', '?' }, StringSplitOptions.RemoveEmptyEntries)
                .Select(s => s.Trim())
                .Where(s => s.Length > 10 && s.Length < 100)
                .Take(count)
                .ToList();

            // إضافة أنماط مختلفة
            foreach (var sentence in sentences)
            {
                titles.Add(sentence);
                if (titles.Count >= count) break;
            }

            // إضافة عناوين افتراضية إذا لم نجد كفاية
            while (titles.Count < count)
            {
                titles.Add($"Önerilen başlık {titles.Count + 1}");
            }

            return await Task.FromResult(titles);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في توليد العناوين");
            return new List<string> { "Varsayılan başlık" };
        }
    }

    public async Task<List<string>> SuggestTagsAsync(string content, int count = 10)
    {
        try
        {
            // استخراج الكلمات المفتاحية
            var words = content
                .ToLower()
                .Split(new[] { ' ', '\n', '\r', '.', ',', '!', '?', ';', ':', '-', '(', ')', '[', ']' },
                       StringSplitOptions.RemoveEmptyEntries)
                .Where(w => w.Length > 4) // كلمات أطول من 4 أحرف
                .Where(w => !IsCommonWord(w)) // تجاهل الكلمات الشائعة
                .GroupBy(w => w)
                .OrderByDescending(g => g.Count())
                .Take(count)
                .Select(g => g.Key)
                .ToList();

            return await Task.FromResult(words);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في اقتراح التاجات");
            return new List<string>();
        }
    }

    public async Task<ReadabilityScoreDto> AnalyzeReadabilityAsync(string content)
    {
        try
        {
            var wordCount = CountWords(content);
            var sentenceCount = CountSentences(content);
            var paragraphCount = CountParagraphs(content);

            var avgSentenceLength = sentenceCount > 0 ? (double)wordCount / sentenceCount : 0;
            var avgWordLength = CalculateAverageWordLength(content);

            // حساب درجة القراءة (Flesch Reading Ease مبسطة)
            var score = CalculateReadabilityScore(avgSentenceLength, avgWordLength);
            var level = GetReadabilityLevel(score);

            var suggestions = GenerateReadabilitySuggestions(avgSentenceLength, avgWordLength, paragraphCount);

            return await Task.FromResult(new ReadabilityScoreDto
            {
                Score = score,
                Level = level,
                WordCount = wordCount,
                SentenceCount = sentenceCount,
                ParagraphCount = paragraphCount,
                AverageSentenceLength = avgSentenceLength,
                AverageWordLength = avgWordLength,
                Suggestions = suggestions
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في تحليل قابلية القراءة");
            throw;
        }
    }

    public async Task<string> GenerateSummaryAsync(string content, int maxLength = 200)
    {
        try
        {
            // استخراج أول فقرات
            var paragraphs = content.Split(new[] { "\n\n", "\r\n\r\n" }, StringSplitOptions.RemoveEmptyEntries);
            
            var summary = string.Empty;
            foreach (var paragraph in paragraphs)
            {
                if (summary.Length + paragraph.Length <= maxLength)
                {
                    summary += paragraph + " ";
                }
                else
                {
                    break;
                }
            }

            if (string.IsNullOrEmpty(summary) && content.Length > 0)
            {
                summary = content.Substring(0, Math.Min(maxLength, content.Length));
            }

            summary = summary.Trim();
            if (summary.Length >= maxLength && !summary.EndsWith("."))
            {
                summary += "...";
            }

            return await Task.FromResult(summary);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في توليد الملخص");
            return string.Empty;
        }
    }

    public async Task<GrammarCheckDto> CheckGrammarAsync(string text)
    {
        try
        {
            var issues = new List<GrammarIssue>();

            // فحوصات أساسية
            CheckDoubleSpaces(text, issues);
            CheckCapitalization(text, issues);
            CheckPunctuation(text, issues);

            var correctedText = ApplyCorrections(text, issues);

            return await Task.FromResult(new GrammarCheckDto
            {
                OriginalText = text,
                CorrectedText = correctedText,
                Issues = issues
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في فحص القواعد");
            throw;
        }
    }

    public async Task<string> ParaphraseTextAsync(string text)
    {
        try
        {
            // نسخة بسيطة - يمكن تحسينها بـ OpenAI API
            // حالياً نعيد النص كما هو
            return await Task.FromResult(text);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في إعادة الصياغة");
            return text;
        }
    }

    // Helper Methods
    private string FixCommonIssues(string text)
    {
        // إزالة المسافات المتعددة
        text = Regex.Replace(text, @"\s+", " ");
        
        // إصلاح المسافات قبل علامات الترقيم
        text = Regex.Replace(text, @"\s+([.,!?;:])", "$1");
        
        // إضافة مسافة بعد علامات الترقيم
        text = Regex.Replace(text, @"([.,!?;:])(\S)", "$1 $2");
        
        return text.Trim();
    }

    private bool IsCommonWord(string word)
    {
        var commonWords = new HashSet<string>
        {
            "ve", "ile", "bir", "bu", "şu", "o", "için", "gibi", "kadar", "ama", "fakat", "ancak", "veya", "ya", "de", "da", "ki", "mi", "mı", "mu", "mü", "ne", "çok", "daha", "en", "her", "hem", "olan", "olarak", "ise", "ben", "sen", "biz", "siz", "onlar", "bunu", "şunu", "ona", "bana", "sana",
        };
        return commonWords.Contains(word);
    }

    private int CountWords(string text)
    {
        return text.Split(new[] { ' ', '\n', '\r', '\t' }, StringSplitOptions.RemoveEmptyEntries).Length;
    }

    private int CountSentences(string text)
    {
        return Regex.Matches(text, @"[.!?]+").Count;
    }

    private int CountParagraphs(string text)
    {
        return text.Split(new[] { "\n\n", "\r\n\r\n" }, StringSplitOptions.RemoveEmptyEntries).Length;
    }

    private double CalculateAverageWordLength(string text)
    {
        var words = text.Split(new[] { ' ', '\n', '\r', '\t' }, StringSplitOptions.RemoveEmptyEntries);
        return words.Any() ? words.Average(w => w.Length) : 0;
    }

    private double CalculateReadabilityScore(double avgSentenceLength, double avgWordLength)
    {
        // صيغة مبسطة
        var score = 100 - (avgSentenceLength * 1.5) - (avgWordLength * 5);
        return Math.Max(0, Math.Min(100, score));
    }

    private string GetReadabilityLevel(double score)
    {
        return score switch
        {
            >= 70 => "Kolay",
            >= 50 => "Orta",
            _ => "Zor"
        };
    }

    private List<string> GenerateReadabilitySuggestions(double avgSentenceLength, double avgWordLength, int paragraphCount)
    {
        var suggestions = new List<string>();

        if (avgSentenceLength > 25)
            suggestions.Add("Okunabilirliği artırmak için cümleleri kısaltın");

        if (avgWordLength > 7)
            suggestions.Add("Daha basit ve kısa kelimeler kullanın");

        if (paragraphCount < 3)
            suggestions.Add("İçeriği daha çok paragrafa bölün");

        return suggestions;
    }

    private void CheckDoubleSpaces(string text, List<GrammarIssue> issues)
    {
        var matches = Regex.Matches(text, @"\s{2,}");
        foreach (Match match in matches)
        {
            issues.Add(new GrammarIssue
            {
                Type = "spacing",
                Message = "Birden fazla boşluk",
                StartIndex = match.Index,
                Length = match.Length,
                Suggestions = new List<string> { " " },
                Severity = "warning"
            });
        }
    }

    private void CheckCapitalization(string text, List<GrammarIssue> issues)
    {
        // فحص بسيط للأحرف الكبيرة في بداية الجمل
        var sentences = Regex.Split(text, @"[.!?]\s+");
        int currentIndex = 0;

        foreach (var sentence in sentences)
        {
            if (sentence.Length > 0 && char.IsLower(sentence[0]))
            {
                issues.Add(new GrammarIssue
                {
                    Type = "capitalization",
                    Message = "Cümle büyük harfle başlamalı",
                    StartIndex = currentIndex,
                    Length = 1,
                    Suggestions = new List<string> { sentence[0].ToString().ToUpper() },
                    Severity = "info"
                });
            }
            currentIndex += sentence.Length + 2;
        }
    }

    private void CheckPunctuation(string text, List<GrammarIssue> issues)
    {
        // فحص المسافات قبل علامات الترقيم
        var matches = Regex.Matches(text, @"\s+([.,!?;:])");
        foreach (Match match in matches)
        {
            issues.Add(new GrammarIssue
            {
                Type = "punctuation",
                Message = "Noktalama işaretinden önce boşluk gerekmez",
                StartIndex = match.Index,
                Length = match.Length,
                Suggestions = new List<string> { match.Groups[1].Value },
                Severity = "warning"
            });
        }
    }

    private string ApplyCorrections(string text, List<GrammarIssue> issues)
    {
        var corrected = text;
        
        // تطبيق التصحيحات من الأخير للأول لتجنب تغيير الفهارس
        foreach (var issue in issues.OrderByDescending(i => i.StartIndex))
        {
            if (issue.Suggestions.Any())
            {
                corrected = corrected.Remove(issue.StartIndex, issue.Length)
                    .Insert(issue.StartIndex, issue.Suggestions[0]);
            }
        }

        return corrected;
    }
}
