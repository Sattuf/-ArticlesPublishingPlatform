using System.Net;
using System.Text.RegularExpressions;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// Plain-text helpers shared by the AI tools.
/// </summary>
public static partial class TextTools
{
    [GeneratedRegex(@"<(script|style)[^>]*>.*?</\1>", RegexOptions.IgnoreCase | RegexOptions.Singleline)]
    private static partial Regex ScriptOrStyle();

    [GeneratedRegex(@"<\s*(br|/p|/div|/h[1-6]|/li|/blockquote|/tr)\s*/?>", RegexOptions.IgnoreCase)]
    private static partial Regex BlockEnd();

    [GeneratedRegex(@"<[^>]+>")]
    private static partial Regex AnyTag();

    [GeneratedRegex(@"[ \t ]+")]
    private static partial Regex HorizontalSpace();

    [GeneratedRegex(@"\n{3,}")]
    private static partial Regex ManyNewlines();

    [GeneratedRegex(@"(?<=[.!?؟。])\s+")]
    private static partial Regex SentenceBoundary();

    [GeneratedRegex(@"[\p{L}\p{Mn}][\p{L}\p{Mn}\p{Nd}'’-]*")]
    private static partial Regex WordPattern();

    public static string HtmlToPlainText(string? input)
    {
        if (string.IsNullOrWhiteSpace(input)) return string.Empty;
        var text = input;
        if (text.Contains('<'))
        {
            text = ScriptOrStyle().Replace(text, " ");
            text = BlockEnd().Replace(text, "\n");
            text = AnyTag().Replace(text, " ");
        }
        text = WebUtility.HtmlDecode(text).Replace("\r\n", "\n").Replace('\r', '\n');
        text = HorizontalSpace().Replace(text, " ");
        text = string.Join('\n', text.Split('\n').Select(l => l.Trim()));
        text = ManyNewlines().Replace(text, "\n\n");
        return text.Trim();
    }

    public static int CountWords(string text) => string.IsNullOrWhiteSpace(text) ? 0 : WordPattern().Matches(text).Count;

    public static IEnumerable<string> Words(string text) => WordPattern().Matches(text).Select(m => m.Value);

    public static List<string> SplitSentences(string text) =>
        text.Split('\n')
            .SelectMany(p => SentenceBoundary().Split(p))
            .Select(s => s.Trim())
            .Where(s => s.Length > 0)
            .ToList();

    /// <summary>Splits text into chunks of about <paramref name="maxChars"/> characters on paragraph/sentence boundaries.</summary>
    public static List<string> Chunk(string text, int maxChars)
    {
        var chunks = new List<string>();
        var current = new System.Text.StringBuilder();
        foreach (var paragraph in text.Split("\n\n"))
        {
            var pieces = paragraph.Length <= maxChars ? new List<string> { paragraph } : SplitSentences(paragraph);
            foreach (var piece in pieces)
            {
                var part = piece;
                while (part.Length > maxChars)
                {
                    Flush();
                    chunks.Add(part[..maxChars]);
                    part = part[maxChars..];
                }
                if (current.Length + part.Length + 2 > maxChars) Flush();
                if (current.Length > 0) current.Append("\n\n");
                current.Append(part);
            }
        }
        Flush();
        return chunks;

        void Flush()
        {
            if (current.Length == 0) return;
            chunks.Add(current.ToString());
            current.Clear();
        }
    }

    /// <summary>Very small script-based guess: "ar", "tr" or "en".</summary>
    public static string DetectLanguage(string text)
    {
        var sample = text.Length > 4000 ? text[..4000] : text;
        int arabic = 0, turkish = 0, latin = 0;
        foreach (var c in sample)
        {
            if (c >= '؀' && c <= 'ۿ') arabic++;
            else if ("ğĞşŞıİçÇöÖüÜ".Contains(c)) turkish++;
            else if (c is >= 'a' and <= 'z' or >= 'A' and <= 'Z') latin++;
        }
        if (arabic > latin) return "ar";
        // Turkish-specific letters make up a few percent of Turkish text and are absent from English.
        return turkish >= 3 && turkish * 200 >= latin ? "tr" : "en";
    }

    /// <summary>
    /// Uzun bir Türkçe metinde ş, ğ ve ı harflerinin hiç geçmemesi, çıktının ASCII'ye
    /// düşürüldüğünü gösterir (ör. "çalisma", "Arastirma").
    /// </summary>
    public static bool LooksLikeAsciiTurkish(string? text)
    {
        if (string.IsNullOrWhiteSpace(text) || text.Length < 200) return false;
        return text.IndexOfAny(new[] { 'ş', 'Ş', 'ğ', 'Ğ', 'ı', 'İ' }) < 0;
    }

    public static string LanguageName(string code) => code.ToLowerInvariant() switch
    {
        "tr" => "Turkish",
        "ar" => "Arabic",
        "en" => "English",
        "de" => "German",
        "fr" => "French",
        "es" => "Spanish",
        _ => code
    };
}
