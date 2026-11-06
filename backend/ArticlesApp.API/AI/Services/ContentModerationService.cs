using ArticlesApp.API.DTOs;
using System.Text.RegularExpressions;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// خدمة مراقبة المحتوى الذكية - نسخة مجانية
/// </summary>
public class ContentModerationService : IContentModerationService
{
    private readonly ILogger<ContentModerationService> _logger;
    private readonly HashSet<string> _badWords;
    private readonly HashSet<string> _suspiciousDomains;

    public ContentModerationService(ILogger<ContentModerationService> logger)
    {
        _logger = logger;
        _badWords = LoadBadWordsList();
        _suspiciousDomains = LoadSuspiciousDomains();
    }

    public async Task<ModerationResultDto> ModerateArticleAsync(string content)
    {
        try
        {
            var result = new ModerationResultDto
            {
                IsApproved = true,
                Confidence = 1.0,
                Issues = new List<string>()
            };

            // فحص الكلمات المحظورة
            var badWordsFound = await DetectBadWordsAsync(content);
            if (badWordsFound.Any())
            {
                result.IsApproved = false;
                result.DetectedBadWords = badWordsFound;
                result.Issues.Add($"{badWordsFound.Count} yasaklı kelime bulundu");
                result.Confidence -= 0.3;
            }

            // فحص الروابط المشبوهة
            var suspiciousLinks = DetectSuspiciousLinks(content);
            if (suspiciousLinks.Any())
            {
                result.SuspiciousLinks = suspiciousLinks;
                result.Issues.Add($"{suspiciousLinks.Count} şüpheli bağlantı bulundu");
                result.Confidence -= 0.2;
            }

            // فحص التكرار المفرط (Spam)
            if (HasExcessiveRepetition(content))
            {
                result.HasSpam = true;
                result.Issues.Add("Aşırı tekrarlanan içerik (spam)");
                result.Confidence -= 0.2;
            }

            // فحص المحتوى القصير جداً
            if (content.Split(' ').Length < 50)
            {
                result.Issues.Add("İçerik çok kısa");
                result.Confidence -= 0.1;
            }

            // فحص الأحرف الكبيرة المفرطة
            if (HasExcessiveCapitalization(content))
            {
                result.Issues.Add("Aşırı büyük harf kullanımı");
                result.Confidence -= 0.1;
            }

            // تحديد التوصية
            result.Confidence = Math.Max(0, result.Confidence);
            result.Recommendation = result.IsApproved 
                ? "İçerik yayına uygun" 
                : "İçerik manuel inceleme gerektiriyor";

            return result;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في مراقبة المقال");
            throw;
        }
    }

    public async Task<ModerationResultDto> ModerateCommentAsync(string comment)
    {
        try
        {
            var result = new ModerationResultDto
            {
                IsApproved = true,
                Confidence = 1.0,
                Issues = new List<string>()
            };

            // فحص الكلمات المحظورة
            var badWordsFound = await DetectBadWordsAsync(comment);
            if (badWordsFound.Any())
            {
                result.IsApproved = false;
                result.DetectedBadWords = badWordsFound;
                result.Issues.Add("Yorum uygunsuz kelimeler içeriyor");
                result.Confidence = 0;
            }

            // فحص الروابط في التعليقات
            if (Regex.IsMatch(comment, @"https?://"))
            {
                result.Issues.Add("Yorum bağlantı içeriyor");
                result.Confidence -= 0.3;
            }

            // فحص التكرار
            if (HasExcessiveRepetition(comment))
            {
                result.IsApproved = false;
                result.HasSpam = true;
                result.Issues.Add("Spam yorum");
                result.Confidence -= 0.5;
            }

            result.Recommendation = result.IsApproved 
                ? "Yorum kabul edildi" 
                : "Yorum reddedildi";

            return result;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في مراقبة التعليق");
            throw;
        }
    }

    public async Task<bool> IsContentSafeAsync(string content)
    {
        var result = await ModerateArticleAsync(content);
        return result.IsApproved && result.Confidence > 0.7;
    }

    public async Task<ContentQualityDto> AssessContentQualityAsync(string content)
    {
        try
        {
            var quality = new ContentQualityDto();

            // تحليل أساسي
            quality.WordCount = CountWords(content);
            quality.CharacterCount = content.Length;
            quality.SentenceCount = CountSentences(content);
            quality.ParagraphCount = CountParagraphs(content);

            // فحص الوسائط
            quality.HasImages = content.Contains("<img") || content.Contains("![");
            quality.HasLinks = content.Contains("http");

            // حساب قابلية القراءة
            quality.ReadabilityScore = CalculateReadability(content);

            // حساب الدرجة الإجمالية
            quality.OverallScore = CalculateQualityScore(quality);

            // تحديد مستوى الجودة
            quality.QualityLevel = quality.OverallScore switch
            {
                >= 80 => "Mükemmel",
                >= 60 => "İyi",
                >= 40 => "Orta",
                _ => "Zayıf"
            };

            // إضافة اقتراحات
            quality.Suggestions = GenerateQualitySuggestions(quality);

            return await Task.FromResult(quality);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "خطأ في تقييم جودة المحتوى");
            throw;
        }
    }

    public async Task<List<string>> DetectBadWordsAsync(string content)
    {
        var contentLower = content.ToLower();
        var found = _badWords
            .Where(word => contentLower.Contains(word))
            .ToList();

        return await Task.FromResult(found);
    }

    // Helper Methods
    private HashSet<string> LoadBadWordsList()
    {
        // قائمة أساسية - يمكن تحميلها من ملف أو قاعدة بيانات
        return new HashSet<string>
        {
            // كلمات عربية
            "aptal", "salak", "gerizekalı", "ahmak",
            // كلمات إنجليزية
            "stupid", "idiot", "bad", "ugly", "hate", "kill"
        };
    }

    private HashSet<string> LoadSuspiciousDomains()
    {
        return new HashSet<string>
        {
            "bit.ly", "tinyurl.com", "goo.gl", "ow.ly"
        };
    }

    private List<string> DetectSuspiciousLinks(string content)
    {
        var links = new List<string>();
        var urlPattern = @"https?://[^\s]+";
        var matches = Regex.Matches(content, urlPattern);

        foreach (Match match in matches)
        {
            var url = match.Value;
            if (_suspiciousDomains.Any(domain => url.Contains(domain)))
            {
                links.Add(url);
            }
        }

        return links;
    }

    private bool HasExcessiveRepetition(string content)
    {
        var words = content.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        if (words.Length < 10) return false;

        var wordFrequency = words.GroupBy(w => w.ToLower())
            .ToDictionary(g => g.Key, g => g.Count());

        // إذا كانت أي كلمة تتكرر أكثر من 20% من المحتوى
        var maxFrequency = wordFrequency.Values.Max();
        return (double)maxFrequency / words.Length > 0.2;
    }

    private bool HasExcessiveCapitalization(string content)
    {
        if (string.IsNullOrWhiteSpace(content)) return false;

        var upperCount = content.Count(char.IsUpper);
        var letterCount = content.Count(char.IsLetter);

        if (letterCount == 0) return false;

        // إذا كان أكثر من 50% من الأحرف كبيرة
        return (double)upperCount / letterCount > 0.5;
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

    private double CalculateReadability(string content)
    {
        var wordCount = CountWords(content);
        var sentenceCount = CountSentences(content);

        if (sentenceCount == 0) return 0;

        var avgSentenceLength = (double)wordCount / sentenceCount;
        var avgWordLength = content.Split(' ').Average(w => w.Length);

        // صيغة مبسطة
        var score = 100 - (avgSentenceLength * 1.5) - (avgWordLength * 5);
        return Math.Max(0, Math.Min(100, score));
    }

    private double CalculateQualityScore(ContentQualityDto quality)
    {
        double score = 0;

        // عدد الكلمات (30 نقطة)
        if (quality.WordCount >= 500 && quality.WordCount <= 2000)
            score += 30;
        else if (quality.WordCount >= 300)
            score += 20;
        else if (quality.WordCount >= 100)
            score += 10;

        // قابلية القراءة (25 نقطة)
        score += (quality.ReadabilityScore / 100) * 25;

        // الوسائط (20 نقطة)
        if (quality.HasImages) score += 10;
        if (quality.HasLinks) score += 10;

        // البنية (25 نقطة)
        if (quality.ParagraphCount >= 3) score += 15;
        if (quality.SentenceCount >= 10) score += 10;

        return Math.Min(100, score);
    }

    private List<string> GenerateQualitySuggestions(ContentQualityDto quality)
    {
        var suggestions = new List<string>();

        if (quality.WordCount < 300)
            suggestions.Add("İçerik kısa, daha fazla ayrıntı eklemeyi deneyin");

        if (quality.WordCount > 2000)
            suggestions.Add("İçerik çok uzun, bölümlere ayırmayı deneyin");

        if (!quality.HasImages)
            suggestions.Add("İçeriği daha çekici yapmak için görsel ekleyin");

        if (quality.ParagraphCount < 3)
            suggestions.Add("Okunabilirliği artırmak için içeriği daha çok paragrafa bölün");

        if (quality.ReadabilityScore < 50)
            suggestions.Add("Dili sadeleştirip cümleleri kısaltmayı deneyin");

        return suggestions;
    }
}
