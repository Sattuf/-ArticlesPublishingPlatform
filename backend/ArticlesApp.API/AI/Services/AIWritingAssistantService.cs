using ArticlesApp.API.Localization;
using ArticlesApp.API.DTOs;
using System.Text.RegularExpressions;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// Akıllı yazma yardımcısı - temel sürüm
/// İleride bir dil modeli API'si eklenerek geliştirilebilir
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
            // Basit sürüm - ileride bir dil modeli API'si eklenebilir
            var improved = text;

            // Temel düzeltmeler
            improved = FixCommonIssues(improved);
            
            return await Task.FromResult(improved);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Metin iyileştirilirken hata");
            return text;
        }
    }

    public async Task<List<string>> GenerateTitlesAsync(string content, int count = 5)
    {
        try
        {
            var titles = new List<string>();
            
            // İlk cümleleri olası başlıklar olarak al
            var sentences = content.Split(new[] { '.', '!', '?' }, StringSplitOptions.RemoveEmptyEntries)
                .Select(s => s.Trim())
                .Where(s => s.Length > 10 && s.Length < 100)
                .Take(count)
                .ToList();

            // Farklı kalıplar ekle
            foreach (var sentence in sentences)
            {
                titles.Add(sentence);
                if (titles.Count >= count) break;
            }

            // Yeterli başlık bulunamazsa varsayılan başlıklar ekle
            while (titles.Count < count)
            {
                titles.Add(L.T($"Önerilen başlık {titles.Count + 1}", $"عنوان مقترح {titles.Count + 1}"));
            }

            return await Task.FromResult(titles);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Başlıklar üretilirken hata");
            return new List<string> { L.T("Varsayılan başlık", "عنوان افتراضي") };
        }
    }

    public async Task<List<string>> SuggestTagsAsync(string content, int count = 10)
    {
        try
        {
            // Anahtar kelimeleri çıkarır
            var words = content
                .ToLower()
                .Split(new[] { ' ', '\n', '\r', '.', ',', '!', '?', ';', ':', '-', '(', ')', '[', ']' },
                       StringSplitOptions.RemoveEmptyEntries)
                .Where(w => w.Length > 4) // 4 karakterden uzun kelimeler
                .Where(w => !IsCommonWord(w)) // Yaygın kelimeleri yok say
                .GroupBy(w => w)
                .OrderByDescending(g => g.Count())
                .Take(count)
                .Select(g => g.Key)
                .ToList();

            return await Task.FromResult(words);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Etiket önerilirken hata");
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

            // Okunabilirlik puanını hesapla (basitleştirilmiş Flesch Reading Ease)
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
            _logger.LogError(ex, "Okunabilirlik analizinde hata");
            throw;
        }
    }

    public async Task<string> GenerateSummaryAsync(string content, int maxLength = 200)
    {
        try
        {
            // İlk paragrafları al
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
            _logger.LogError(ex, "Özet oluşturulurken hata");
            return string.Empty;
        }
    }

    public async Task<GrammarCheckDto> CheckGrammarAsync(string text)
    {
        try
        {
            var issues = new List<GrammarIssue>();

            // Temel denetimler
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
            _logger.LogError(ex, "Dil bilgisi denetiminde hata");
            throw;
        }
    }

    public async Task<string> ParaphraseTextAsync(string text)
    {
        try
        {
            // Basit sürüm - bir dil modeli API'siyle geliştirilebilir
            // Şimdilik metni olduğu gibi döndürüyoruz
            return await Task.FromResult(text);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Yeniden ifade ederken hata");
            return text;
        }
    }

    // Yardımcı metotlar
    private string FixCommonIssues(string text)
    {
        // Birden fazla boşluğu kaldır
        text = Regex.Replace(text, @"\s+", " ");
        
        // Noktalama işaretlerinden önceki boşlukları düzelt
        text = Regex.Replace(text, @"\s+([.,!?;:])", "$1");
        
        // Noktalama işaretlerinden sonra boşluk ekle
        text = Regex.Replace(text, @"([.,!?;:])(\S)", "$1 $2");
        
        return text.Trim();
    }

    private bool IsCommonWord(string word)
    {
        var commonWords = new HashSet<string>
        {
            "في", "من", "إلى", "على", "عن", "مع", "هذا", "هذه", "ذلك", "التي", "الذي",
            "كان", "يكون", "هو", "هي", "أن", "إن", "لم", "لن", "قد", "كل", "بعض",
            // Yaygın Türkçe kelimeler
            "ve", "bir", "bu", "şu", "için", "ile", "gibi", "daha", "çok", "olarak", "olan", "ama", "veya", "ancak", "kadar", "sonra", "önce", "her", "hem", "de", "da", "mi", "ne", "en", "o", "ki", "değil", "var", "yok",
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
        // Basitleştirilmiş formül
        var score = 100 - (avgSentenceLength * 1.5) - (avgWordLength * 5);
        return Math.Max(0, Math.Min(100, score));
    }

    private string GetReadabilityLevel(double score)
    {
        return score switch
        {
            >= 70 => L.T("Kolay", "سهل"),
            >= 50 => L.T("Orta", "متوسط"),
            _ => L.T("Zor", "صعب")
        };
    }

    private List<string> GenerateReadabilitySuggestions(double avgSentenceLength, double avgWordLength, int paragraphCount)
    {
        var suggestions = new List<string>();

        if (avgSentenceLength > 25)
            suggestions.Add(L.T("Okunabilirliği artırmak için cümleleri kısaltmayı deneyin", "حاول تقصير الجمل لتحسين القراءة"));

        if (avgWordLength > 7)
            suggestions.Add(L.T("Daha basit ve kısa kelimeler kullanın", "استخدم كلمات أبسط وأقصر"));

        if (paragraphCount < 3)
            suggestions.Add(L.T("İçeriği daha fazla paragrafa bölün", "قسّم المحتوى إلى فقرات أكثر"));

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
                Message = L.T("Birden fazla boşluk", "مسافات متعددة"),
                StartIndex = match.Index,
                Length = match.Length,
                Suggestions = new List<string> { " " },
                Severity = "warning"
            });
        }
    }

    private void CheckCapitalization(string text, List<GrammarIssue> issues)
    {
        // Cümle başlarındaki büyük harfler için basit denetim
        var sentences = Regex.Split(text, @"[.!?]\s+");
        int currentIndex = 0;

        foreach (var sentence in sentences)
        {
            if (sentence.Length > 0 && char.IsLower(sentence[0]))
            {
                issues.Add(new GrammarIssue
                {
                    Type = "capitalization",
                    Message = L.T("Cümle büyük harfle başlamalıdır", "يجب أن تبدأ الجملة بحرف كبير"),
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
        // Noktalama işaretlerinden önceki boşlukları denetle
        var matches = Regex.Matches(text, @"\s+([.,!?;:])");
        foreach (Match match in matches)
        {
            issues.Add(new GrammarIssue
            {
                Type = "punctuation",
                Message = L.T("Noktalama işaretinden önce boşluk gerekmez", "لا حاجة لمسافة قبل علامة الترقيم"),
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
        
        // Konumlar kaymasın diye düzeltmeleri sondan başa doğru uygula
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
