using ArticlesApp.API.Localization;
using ArticlesApp.API.DTOs;
using System.Text.RegularExpressions;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// Akıllı içerik denetim servisi - ücretsiz sürüm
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

            // Yasaklı kelimeleri denetle
            var badWordsFound = await DetectBadWordsAsync(content);
            if (badWordsFound.Any())
            {
                result.IsApproved = false;
                result.DetectedBadWords = badWordsFound;
                result.Issues.Add(L.T($"{badWordsFound.Count} yasaklı kelime bulundu", $"تم العثور على {badWordsFound.Count} كلمة محظورة"));
                result.Confidence -= 0.3;
            }

            // Şüpheli bağlantıları denetle
            var suspiciousLinks = DetectSuspiciousLinks(content);
            if (suspiciousLinks.Any())
            {
                result.SuspiciousLinks = suspiciousLinks;
                result.Issues.Add(L.T($"{suspiciousLinks.Count} şüpheli bağlantı bulundu", $"تم العثور على {suspiciousLinks.Count} رابط مشبوه"));
                result.Confidence -= 0.2;
            }

            // Aşırı tekrarı denetle (spam)
            if (HasExcessiveRepetition(content))
            {
                result.HasSpam = true;
                result.Issues.Add(L.T("Aşırı tekrar eden içerik (spam)", "محتوى متكرر بشكل مفرط (spam)"));
                result.Confidence -= 0.2;
            }

            // Çok kısa içeriği denetle
            if (content.Split(' ').Length < 50)
            {
                result.Issues.Add(L.T("İçerik çok kısa", "المحتوى قصير جداً"));
                result.Confidence -= 0.1;
            }

            // Aşırı büyük harf kullanımını denetle
            if (HasExcessiveCapitalization(content))
            {
                result.Issues.Add(L.T("Aşırı büyük harf kullanımı", "استخدام مفرط للأحرف الكبيرة"));
                result.Confidence -= 0.1;
            }

            // Öneriyi belirle
            result.Confidence = Math.Max(0, result.Confidence);
            result.Recommendation = result.IsApproved 
                ? L.T("İçerik yayına uygun", "المحتوى مقبول للنشر") 
                : L.T("İçeriğin elle incelenmesi gerekiyor", "يحتاج المحتوى إلى مراجعة يدوية");

            return result;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Makale denetlenirken hata");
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

            // Yasaklı kelimeleri denetle
            var badWordsFound = await DetectBadWordsAsync(comment);
            if (badWordsFound.Any())
            {
                result.IsApproved = false;
                result.DetectedBadWords = badWordsFound;
                result.Issues.Add(L.T("Yorum uygunsuz kelimeler içeriyor", "تعليق يحتوي على كلمات غير لائقة"));
                result.Confidence = 0;
            }

            // Yorumlardaki bağlantıları denetle
            if (Regex.IsMatch(comment, @"https?://"))
            {
                result.Issues.Add(L.T("Yorum bağlantı içeriyor", "التعليق يحتوي على روابط"));
                result.Confidence -= 0.3;
            }

            // Tekrarı denetle
            if (HasExcessiveRepetition(comment))
            {
                result.IsApproved = false;
                result.HasSpam = true;
                result.Issues.Add(L.T("Spam yorum", "تعليق spam"));
                result.Confidence -= 0.5;
            }

            result.Recommendation = result.IsApproved 
                ? L.T("Yorum kabul edildi", "التعليق مقبول") 
                : L.T("Yorum reddedildi", "التعليق مرفوض");

            return result;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Yorum denetlenirken hata");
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

            // Temel analiz
            quality.WordCount = CountWords(content);
            quality.CharacterCount = content.Length;
            quality.SentenceCount = CountSentences(content);
            quality.ParagraphCount = CountParagraphs(content);

            // Medyayı denetle
            quality.HasImages = content.Contains("<img") || content.Contains("![");
            quality.HasLinks = content.Contains("http");

            // Okunabilirliği hesapla
            quality.ReadabilityScore = CalculateReadability(content);

            // Toplam puanı hesapla
            quality.OverallScore = CalculateQualityScore(quality);

            // Kalite düzeyini belirle
            quality.QualityLevel = quality.OverallScore switch
            {
                >= 80 => L.T("Mükemmel", "ممتاز"),
                >= 60 => L.T("İyi", "جيد"),
                >= 40 => L.T("Orta", "متوسط"),
                _ => L.T("Zayıf", "ضعيف")
            };

            // Öneriler ekle
            quality.Suggestions = GenerateQualitySuggestions(quality);

            return await Task.FromResult(quality);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "İçerik kalitesi değerlendirilirken hata");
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

    // Yardımcı metotlar
    private HashSet<string> LoadBadWordsList()
    {
        // Temel liste - bir dosyadan veya veritabanından yüklenebilir
        return new HashSet<string>
        {
            // Arapça kelimeler
            "غبي", "أحمق", "سيء", "قبيح",
            // Türkçe kelimeler
            "aptal", "salak", "gerizekalı", "ahmak",
            // İngilizce kelimeler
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

        // Herhangi bir kelime içeriğin %20'sinden fazla tekrar ediyorsa
        var maxFrequency = wordFrequency.Values.Max();
        return (double)maxFrequency / words.Length > 0.2;
    }

    private bool HasExcessiveCapitalization(string content)
    {
        if (string.IsNullOrWhiteSpace(content)) return false;

        var upperCount = content.Count(char.IsUpper);
        var letterCount = content.Count(char.IsLetter);

        if (letterCount == 0) return false;

        // Harflerin %50'sinden fazlası büyükse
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

        // Basitleştirilmiş formül
        var score = 100 - (avgSentenceLength * 1.5) - (avgWordLength * 5);
        return Math.Max(0, Math.Min(100, score));
    }

    private double CalculateQualityScore(ContentQualityDto quality)
    {
        double score = 0;

        // Kelime sayısı (30 puan)
        if (quality.WordCount >= 500 && quality.WordCount <= 2000)
            score += 30;
        else if (quality.WordCount >= 300)
            score += 20;
        else if (quality.WordCount >= 100)
            score += 10;

        // Okunabilirlik (25 puan)
        score += (quality.ReadabilityScore / 100) * 25;

        // Medya (20 puan)
        if (quality.HasImages) score += 10;
        if (quality.HasLinks) score += 10;

        // Yapı (25 puan)
        if (quality.ParagraphCount >= 3) score += 15;
        if (quality.SentenceCount >= 10) score += 10;

        return Math.Min(100, score);
    }

    private List<string> GenerateQualitySuggestions(ContentQualityDto quality)
    {
        var suggestions = new List<string>();

        if (quality.WordCount < 300)
            suggestions.Add(L.T("İçerik kısa, daha fazla ayrıntı eklemeyi deneyin", "المحتوى قصير، حاول إضافة المزيد من التفاصيل"));

        if (quality.WordCount > 2000)
            suggestions.Add(L.T("İçerik çok uzun, bölümlere ayırmayı deneyin", "المحتوى طويل جداً، حاول تقسيمه إلى أجزاء"));

        if (!quality.HasImages)
            suggestions.Add(L.T("İçeriği daha ilgi çekici yapmak için görseller ekleyin", "أضف صوراً لجعل المحتوى أكثر جاذبية"));

        if (quality.ParagraphCount < 3)
            suggestions.Add(L.T("Okunabilirliği artırmak için içeriği daha fazla paragrafa bölün", "قسّم المحتوى إلى فقرات أكثر لتحسين القراءة"));

        if (quality.ReadabilityScore < 50)
            suggestions.Add(L.T("Dili sadeleştirip cümleleri kısaltmayı deneyin", "حاول تبسيط اللغة وتقصير الجمل"));

        return suggestions;
    }
}
