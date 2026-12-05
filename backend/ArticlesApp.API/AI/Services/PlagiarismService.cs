using ArticlesApp.API.Localization;
using ArticlesApp.API.Data;
using ArticlesApp.API.DTOs;
using ArticlesApp.API.Models;
using Microsoft.EntityFrameworkCore;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// İntihal tespit servisi - kosinüs benzerliği kullanan ücretsiz sürüm
/// </summary>
public class PlagiarismService : IPlagiarismService
{
    private readonly ApplicationDbContext _context;
    private readonly ILogger<PlagiarismService> _logger;

    public PlagiarismService(ApplicationDbContext context, ILogger<PlagiarismService> logger)
    {
        _context = context;
        _logger = logger;
    }

    public async Task<PlagiarismReportDto> CheckPlagiarismAsync(string content)
    {
        try
        {
            var report = new PlagiarismReportDto
            {
                IsOriginal = true,
                OverallSimilarity = 0,
                SimilarSources = new List<SimilarArticleDto>(),
                CheckedAt = DateTime.UtcNow
            };

            // Yayınlanmış tüm makaleleri getir
            var existingArticles = await _context.Articles
                .Where(a => a.Status == ArticleStatus.Published && a.Visibility == ArticleVisibility.Public)
                .Select(a => new { a.Id, a.Title, a.Content })
                .ToListAsync();

            // Her makaleyle karşılaştır
            foreach (var article in existingArticles)
            {
                var similarity = CalculateCosineSimilarity(content, article.Content);

                // Benzerlik %30'dan fazlaysa
                if (similarity > 0.3)
                {
                    var matchedPhrases = FindMatchedPhrases(content, article.Content);
                    var matchedWords = CountMatchedWords(content, article.Content);

                    report.SimilarSources.Add(new SimilarArticleDto
                    {
                        ArticleId = article.Id,
                        Title = article.Title,
                        SimilarityPercentage = similarity * 100,
                        MatchedPhrases = matchedPhrases,
                        MatchedWordCount = matchedWords
                    });
                }
            }

            // Toplam benzerliği hesapla
            if (report.SimilarSources.Any())
            {
                report.OverallSimilarity = report.SimilarSources.Max(s => s.SimilarityPercentage);
                
                // Sonucu belirle
                report.Verdict = report.OverallSimilarity switch
                {
                    >= 85 => L.T("Kopya", "منسوخ"),
                    >= 50 => L.T("Şüpheli", "مشتبه به"),
                    _ => L.T("Özgün", "أصلي")
                };

                report.IsOriginal = report.OverallSimilarity < 85;
            }
            else
            {
                report.Verdict = L.T("Özgün", "أصلي");
            }

            // Kaynakları benzerliğe göre sırala
            report.SimilarSources = report.SimilarSources
                .OrderByDescending(s => s.SimilarityPercentage)
                .Take(10)
                .ToList();

            return report;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "İntihal denetiminde hata");
            throw;
        }
    }

    public async Task<double> GetSimilarityScoreAsync(string content1, string content2)
    {
        try
        {
            return await Task.FromResult(CalculateCosineSimilarity(content1, content2));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Benzerlik hesaplanırken hata");
            throw;
        }
    }

    public async Task<List<SimilarArticleDto>> FindSimilarArticlesAsync(string content, int maxResults = 5)
    {
        try
        {
            var similarArticles = new List<SimilarArticleDto>();

            var existingArticles = await _context.Articles
                .Where(a => a.Status == ArticleStatus.Published && a.Visibility == ArticleVisibility.Public)
                .Select(a => new { a.Id, a.Title, a.Content })
                .ToListAsync();

            foreach (var article in existingArticles)
            {
                var similarity = CalculateCosineSimilarity(content, article.Content);

                if (similarity > 0.2) // %20'den fazla benzerlik
                {
                    similarArticles.Add(new SimilarArticleDto
                    {
                        ArticleId = article.Id,
                        Title = article.Title,
                        SimilarityPercentage = similarity * 100,
                        MatchedPhrases = FindMatchedPhrases(content, article.Content).Take(3).ToList(),
                        MatchedWordCount = CountMatchedWords(content, article.Content)
                    });
                }
            }

            return similarArticles
                .OrderByDescending(a => a.SimilarityPercentage)
                .Take(maxResults)
                .ToList();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Benzer makaleler aranırken hata");
            throw;
        }
    }

    public async Task<bool> IsOriginalContentAsync(string content, double threshold = 0.85)
    {
        try
        {
            var report = await CheckPlagiarismAsync(content);
            return report.OverallSimilarity < (threshold * 100);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "İçerik özgünlüğü doğrulanırken hata");
            throw;
        }
    }

    // Yardımcı metotlar
    private double CalculateCosineSimilarity(string text1, string text2)
    {
        try
        {
            // Metinleri kelimelere ayır
            var words1 = TokenizeText(text1);
            var words2 = TokenizeText(text2);

            if (!words1.Any() || !words2.Any())
                return 0;

            // Tüm benzersiz kelimeleri al
            var allWords = words1.Union(words2).Distinct().ToList();

            // Vektörleri oluştur
            var vector1 = allWords.Select(w => words1.Count(x => x == w)).ToArray();
            var vector2 = allWords.Select(w => words2.Count(x => x == w)).ToArray();

            // Kosinüs benzerliğini hesapla
            var dotProduct = vector1.Zip(vector2, (a, b) => a * b).Sum();
            var magnitude1 = Math.Sqrt(vector1.Sum(x => x * x));
            var magnitude2 = Math.Sqrt(vector2.Sum(x => x * x));

            if (magnitude1 == 0 || magnitude2 == 0)
                return 0;

            return dotProduct / (magnitude1 * magnitude2);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Kosinüs benzerliği hesaplanırken hata");
            return 0;
        }
    }

    private List<string> FindMatchedPhrases(string content1, string content2)
    {
        var matches = new List<string>();

        try
        {
            var sentences1 = SplitIntoSentences(content1);
            var sentences2 = SplitIntoSentences(content2);

            foreach (var s1 in sentences1)
            {
                if (s1.Length < 30) continue; // Çok kısa cümleleri yok say

                foreach (var s2 in sentences2)
                {
                    var similarity = CalculateLevenshteinSimilarity(s1, s2);
                    
                    if (similarity > 0.75) // %75'ten fazla benzerlik
                    {
                        matches.Add(s1.Trim());
                        break;
                    }
                }

                if (matches.Count >= 5) break; // En fazla 5 cümle
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Eşleşen cümleler aranırken hata");
        }

        return matches;
    }

    private int CountMatchedWords(string content1, string content2)
    {
        var words1 = TokenizeText(content1).ToHashSet();
        var words2 = TokenizeText(content2).ToHashSet();

        return words1.Intersect(words2).Count();
    }

    private List<string> TokenizeText(string text)
    {
        if (string.IsNullOrWhiteSpace(text))
            return new List<string>();

        return text
            .ToLower()
            .Split(new[] { ' ', '\n', '\r', '\t', '.', ',', '!', '?', ';', ':', '-', '(', ')', '[', ']', '"', '\'', '<', '>' },
                   StringSplitOptions.RemoveEmptyEntries)
            .Where(w => w.Length > 2) // Çok kısa kelimeleri yok say
            .Where(w => !IsStopWord(w))
            .ToList();
    }

    private List<string> SplitIntoSentences(string text)
    {
        if (string.IsNullOrWhiteSpace(text))
            return new List<string>();

        return text
            .Split(new[] { '.', '!', '?', '\n' }, StringSplitOptions.RemoveEmptyEntries)
            .Select(s => s.Trim())
            .Where(s => s.Length > 20)
            .ToList();
    }

    private double CalculateLevenshteinSimilarity(string s1, string s2)
    {
        if (string.IsNullOrEmpty(s1) || string.IsNullOrEmpty(s2))
            return 0;

        var distance = CalculateLevenshteinDistance(s1, s2);
        var maxLength = Math.Max(s1.Length, s2.Length);

        return 1.0 - ((double)distance / maxLength);
    }

    private int CalculateLevenshteinDistance(string s1, string s2)
    {
        var n = s1.Length;
        var m = s2.Length;
        var d = new int[n + 1, m + 1];

        if (n == 0) return m;
        if (m == 0) return n;

        for (int i = 0; i <= n; i++)
            d[i, 0] = i;

        for (int j = 0; j <= m; j++)
            d[0, j] = j;

        for (int i = 1; i <= n; i++)
        {
            for (int j = 1; j <= m; j++)
            {
                var cost = (s2[j - 1] == s1[i - 1]) ? 0 : 1;

                d[i, j] = Math.Min(
                    Math.Min(d[i - 1, j] + 1, d[i, j - 1] + 1),
                    d[i - 1, j - 1] + cost);
            }
        }

        return d[n, m];
    }

    private bool IsStopWord(string word)
    {
        var stopWords = new HashSet<string>
        {
            // Yaygın Arapça kelimeler
            "في", "من", "إلى", "على", "عن", "مع", "هذا", "هذه", "ذلك", "التي", "الذي",
            "كان", "يكون", "هو", "هي", "أن", "إن", "لم", "لن", "قد", "كل", "بعض", "عند",
            "كما", "لكن", "أو", "بل", "حتى", "لأن", "إذا", "لو", "ما", "لا", "نعم",
            // Yaygın Türkçe kelimeler
            "ve", "bir", "bu", "şu", "için", "ile", "gibi", "daha", "çok", "olarak", "olan", "ama", "veya", "ancak", "kadar", "sonra", "önce", "her", "hem", "de", "da", "mi", "ne", "en", "o", "ki", "değil", "var", "yok",
            // Yaygın İngilizce kelimeler
            "the", "and", "for", "are", "but", "not", "you", "all", "can", "her", "was",
            "one", "our", "out", "day", "get", "has", "him", "his", "how", "man", "new",
            "now", "old", "see", "two", "way", "who", "boy", "did", "its", "let", "put"
        };

        return stopWords.Contains(word);
    }
}
