using System.Text.RegularExpressions;
using ArticlesApp.API.DTOs;

namespace ArticlesApp.API.Services.AI;

/// <summary>
/// Offline heuristics used when no LLM API key is configured or the LLM call fails.
/// They keep every tool usable in local development and demos; results are clearly marked as fallback.
/// </summary>
public static partial class LocalAcademicEngine
{
    private static readonly HashSet<string> StopWords = new(StringComparer.OrdinalIgnoreCase)
    {
        // English
        "the","and","for","that","this","with","from","are","was","were","have","has","had","not","but","they","their",
        "there","which","what","when","where","will","would","could","should","been","being","into","than","then","them",
        "these","those","also","such","more","most","other","some","only","over","very","about","after","before","between",
        "each","both","many","much","while","because","however","therefore","thus","within","without","through","its","our",
        "your","can","may","might","must","does","did","just","like","however","although","among","upon","whose","whom",
        // Turkish
        "için","ile","olan","olarak","gibi","daha","çok","bir","ve","veya","ama","ancak","fakat","bu","şu","o","da","de",
        "ki","mi","ne","her","hem","ise","kadar","sonra","önce","göre","üzere","bunu","bunun","buna","olan","olduğu",
        "oldu","olur","olması","olmak","ayrıca","yani","çünkü","diğer","başka","bazı","tüm","bütün","nasıl","neden",
        "değil","var","yok","şekilde","arasında","üzerinde","tarafından","ilgili","sadece","bile","hiç","yine",
        // Arabic
        "في","من","على","إلى","عن","مع","هذا","هذه","ذلك","التي","الذي","الذين","كان","كانت","يكون","أن","إن","لا",
        "ما","لم","لن","قد","كل","بين","حتى","أو","ثم","بعد","قبل","عند","هو","هي","هم","نحن","أنت","كما","أيضا",
        "أيضاً","لكن","ذات","فيها","فيه","به","بها","لها","له","وهو","وهي","التى","وفي","ومن"
    };

    private static readonly (string From, string To)[] AcademicRewrites =
    {
        ("a lot of", "a considerable number of"), ("lots of", "numerous"), ("kind of", "somewhat"), ("sort of", "somewhat"),
        ("really", "considerably"), ("very important", "crucial"), ("big", "substantial"), ("get", "obtain"),
        ("show", "demonstrate"), ("shows", "demonstrates"), ("think", "contend"), ("things", "aspects"),
        ("look at", "examine"), ("find out", "determine"), ("go up", "increase"), ("go down", "decrease"),
        ("don't", "do not"), ("doesn't", "does not"), ("can't", "cannot"), ("won't", "will not"), ("isn't", "is not"),
        ("aren't", "are not"), ("it's", "it is"), ("we're", "we are"), ("there's", "there is"), ("didn't", "did not"),
        ("bence", "bu çalışmaya göre"), ("yani", "başka bir deyişle"), ("bayağı", "oldukça"), ("baya", "oldukça"),
        ("kocaman", "kapsamlı"), ("şey", "unsur"), ("falan", "ve benzeri"),
    };

    [GeneratedRegex(@"\b(\p{L}+)(\s+\1\b)+", RegexOptions.IgnoreCase)]
    private static partial Regex RepeatedWord();

    [GeneratedRegex(@"[ \t]{2,}")]
    private static partial Regex MultiSpace();

    [GeneratedRegex(@"\s+([,.;:!?،؛؟])")]
    private static partial Regex SpaceBeforePunctuation();

    [GeneratedRegex(@"([,;:،؛])(\p{L})")]
    private static partial Regex MissingSpaceAfterComma();

    [GeneratedRegex(@"([.!?])([A-ZÇĞİÖŞÜ])")]
    private static partial Regex MissingSpaceAfterStop();

    [GeneratedRegex(@"([!?؟])\1+|\.{4,}")]
    private static partial Regex RepeatedPunctuation();

    [GeneratedRegex(@"(^|[.!?]\s+)([a-zçğıöşü])", RegexOptions.Multiline)]
    private static partial Regex LowercaseSentenceStart();

    [GeneratedRegex(@"(?<=\s|^)i(?=\s|'|’)")]
    private static partial Regex LowercaseI();

    // ---------- Concepts ----------

    public static ConceptExtractionResult ExtractConcepts(string text, int maxConcepts)
    {
        var sentences = TextTools.SplitSentences(text);
        var terms = RankTerms(text, maxConcepts);
        var result = new ConceptExtractionResult { Keywords = terms.Take(15).Select(t => t.Term).ToList() };

        for (var i = 0; i < Math.Min(maxConcepts, terms.Count); i++)
        {
            var term = terms[i].Term;
            var context = sentences.FirstOrDefault(s => ContainsTerm(s, term)) ?? string.Empty;
            var related = terms
                .Where(t => t.Term != term && sentences.Any(s => ContainsTerm(s, term) && ContainsTerm(s, t.Term)))
                .Take(3)
                .Select(t => t.Term)
                .ToList();

            result.Concepts.Add(new ConceptDto
            {
                Term = term,
                Definition = Truncate(context, 280),
                Importance = Math.Max(1, 5 - i * 5 / Math.Max(1, maxConcepts)),
                RelatedTerms = related
            });
        }
        return result;
    }

    private static List<(string Term, double Score)> RankTerms(string text, int max)
    {
        var words = TextTools.Words(text).Select(w => w.ToLowerInvariant().Trim('\'', '’', '-')).ToList();
        var scores = new Dictionary<string, double>();

        foreach (var w in words.Where(IsContentWord))
        {
            scores[w] = scores.GetValueOrDefault(w) + 1 + Math.Min(w.Length, 12) / 12.0;
        }

        for (var i = 0; i + 1 < words.Count; i++)
        {
            if (!IsContentWord(words[i]) || !IsContentWord(words[i + 1])) continue;
            var bigram = words[i] + " " + words[i + 1];
            scores[bigram] = scores.GetValueOrDefault(bigram) + 2.5;
        }

        var ranked = scores
            .Where(kv => !kv.Key.Contains(' ') || kv.Value >= 5) // bigrams must repeat
            .OrderByDescending(kv => kv.Value)
            .Select(kv => (kv.Key, kv.Value))
            .ToList();

        // Drop single words already covered by a stronger bigram.
        var picked = new List<(string, double)>();
        foreach (var (term, score) in ranked)
        {
            if (picked.Any(p => p.Item1.Contains(' ') && p.Item1.Split(' ').Contains(term))) continue;
            picked.Add((term, score));
            if (picked.Count >= Math.Max(max, 15)) break;
        }
        return picked;
    }

    private static bool IsContentWord(string w) => w.Length >= 4 && !StopWords.Contains(w) && !w.All(char.IsDigit);

    private static bool ContainsTerm(string sentence, string term) =>
        sentence.Contains(term, StringComparison.OrdinalIgnoreCase);

    // ---------- Questions ----------

    public static QuestionGenerationResult GenerateQuestions(string text, int count, IReadOnlyCollection<string> types)
    {
        var lang = TextTools.DetectLanguage(text);
        var labels = Labels(lang);
        var sentences = TextTools.SplitSentences(text)
            .Where(s => TextTools.CountWords(s) is >= 6 and <= 45)
            .ToList();
        var concepts = RankTerms(text, 20).Select(t => t.Term).ToList();
        var rng = new Random(text.Length * 31 + count);
        var allowed = types.Count > 0 ? types.ToList() : new List<string> { "multiple_choice", "true_false", "open_ended" };
        var result = new QuestionGenerationResult();

        var usedSentences = new HashSet<string>();
        var turn = 0;
        foreach (var concept in concepts)
        {
            if (result.Questions.Count >= count) break;
            var sentence = sentences.FirstOrDefault(s => !usedSentences.Contains(s) && ContainsTerm(s, concept));
            if (sentence == null) continue;

            var type = allowed[turn++ % allowed.Count];
            var others = concepts.Where(c => c != concept && !ContainsTerm(sentence, c)).OrderBy(_ => rng.Next()).ToList();
            GeneratedQuestionDto? q = type switch
            {
                "multiple_choice" when others.Count >= 3 => MultipleChoice(sentence, concept, others, rng, labels),
                "true_false" => TrueFalse(sentence, concept, others, rng, labels),
                "open_ended" or "multiple_choice" => OpenEnded(sentence, concept, labels),
                _ => null
            };
            if (q == null) continue;
            usedSentences.Add(sentence);
            result.Questions.Add(q);
        }
        return result;
    }

    private static GeneratedQuestionDto MultipleChoice(string sentence, string concept, List<string> others, Random rng, QuestionLabels l)
    {
        var options = others.Take(3).Append(concept).OrderBy(_ => rng.Next()).ToList();
        return new GeneratedQuestionDto
        {
            Type = "multiple_choice",
            Question = $"{l.FillBlank}\n\"{Blank(sentence, concept)}\"",
            Options = options,
            CorrectOptionIndex = options.IndexOf(concept),
            Answer = concept,
            Explanation = sentence
        };
    }

    private static GeneratedQuestionDto TrueFalse(string sentence, string concept, List<string> others, Random rng, QuestionLabels l)
    {
        var makeFalse = others.Count > 0 && rng.Next(2) == 0;
        var statement = makeFalse
            ? Regex.Replace(sentence, Regex.Escape(concept), others[0], RegexOptions.IgnoreCase)
            : sentence;
        return new GeneratedQuestionDto
        {
            Type = "true_false",
            Question = $"{l.TrueFalse}\n\"{statement}\"",
            Options = new List<string> { l.True, l.False },
            CorrectOptionIndex = makeFalse ? 1 : 0,
            Answer = makeFalse ? l.False : l.True,
            Explanation = sentence
        };
    }

    private static GeneratedQuestionDto OpenEnded(string sentence, string concept, QuestionLabels l) => new()
    {
        Type = "open_ended",
        Question = string.Format(l.Explain, concept),
        Answer = sentence,
        Explanation = sentence
    };

    private static string Blank(string sentence, string concept) =>
        Regex.Replace(sentence, Regex.Escape(concept), "_____", RegexOptions.IgnoreCase);

    private record QuestionLabels(string FillBlank, string TrueFalse, string True, string False, string Explain);

    private static QuestionLabels Labels(string lang) => lang switch
    {
        "tr" => new("Boşluğa hangi kavram gelmelidir?", "Aşağıdaki ifade metne göre doğru mu, yanlış mı?", "Doğru", "Yanlış",
            "Metne göre \"{0}\" kavramını açıklayınız."),
        "ar" => new("أي مفهوم يكمل الفراغ؟", "هل العبارة التالية صحيحة أم خاطئة وفق النص؟", "صح", "خطأ",
            "اشرح مفهوم \"{0}\" كما ورد في النص."),
        _ => new("Which term best completes the statement?", "According to the text, is the following statement true or false?",
            "True", "False", "Explain the concept of \"{0}\" as discussed in the text.")
    };

    // ---------- Language ----------

    public static AcademicGrammarResult CheckGrammar(string text)
    {
        var issues = new List<LanguageIssueDto>();
        var corrected = text;

        corrected = Apply(corrected, RepeatedWord(), m => m.Groups[1].Value, "grammar", "Repeated word", issues);
        corrected = Apply(corrected, MultiSpace(), _ => " ", "punctuation", "Multiple spaces", issues);
        corrected = Apply(corrected, SpaceBeforePunctuation(), m => m.Groups[1].Value, "punctuation", "No space before punctuation", issues);
        corrected = Apply(corrected, MissingSpaceAfterComma(), m => m.Groups[1].Value + " " + m.Groups[2].Value, "punctuation", "Missing space after punctuation", issues);
        corrected = Apply(corrected, MissingSpaceAfterStop(), m => m.Groups[1].Value + " " + m.Groups[2].Value, "punctuation", "Missing space after sentence end", issues);
        corrected = Apply(corrected, RepeatedPunctuation(), m => m.Value.StartsWith('.') ? "..." : m.Value[..1], "style", "Repeated punctuation is informal", issues);
        corrected = Apply(corrected, LowercaseSentenceStart(), m => m.Groups[1].Value + Upper(m.Groups[2].Value), "spelling", "Sentence should start with a capital letter", issues);
        corrected = Apply(corrected, LowercaseI(), _ => "I", "spelling", "The pronoun \"I\" is capitalised", issues);

        var words = Math.Max(1, TextTools.CountWords(text));
        var score = (int)Math.Round(Math.Clamp(100 - issues.Count * 800.0 / words, 30, 100));
        return new AcademicGrammarResult { CorrectedText = corrected, Issues = issues.Take(50).ToList(), Score = score };
    }

    private static string Upper(string s) => s.ToUpperInvariant();

    private static string Apply(string text, Regex regex, Func<Match, string> fix, string type, string explanation, List<LanguageIssueDto> issues) =>
        regex.Replace(text, m =>
        {
            var replacement = fix(m);
            if (replacement != m.Value)
            {
                issues.Add(new LanguageIssueDto { Original = m.Value.Trim(), Suggestion = replacement.Trim(), Type = type, Explanation = explanation });
            }
            return replacement;
        });

    public static StyleImprovementResult ImproveStyle(string text)
    {
        var grammar = CheckGrammar(text);
        var (rewritten, changes) = Rewrite(grammar.CorrectedText);
        if (grammar.Issues.Count > 0) changes.Insert(0, $"{grammar.Issues.Count} punctuation/spacing corrections");

        foreach (var sentence in TextTools.SplitSentences(rewritten).Where(s => TextTools.CountWords(s) > 40).Take(3))
        {
            changes.Add($"Consider splitting this long sentence: \"{Truncate(sentence, 80)}\"");
        }
        return new StyleImprovementResult { ImprovedText = rewritten, Changes = changes };
    }

    public static ParaphraseResult Paraphrase(string text)
    {
        var (rewritten, _) = Rewrite(CheckGrammar(text).CorrectedText);
        return new ParaphraseResult { Paraphrased = rewritten };
    }

    private static (string Text, List<string> Changes) Rewrite(string text)
    {
        var changes = new List<string>();
        foreach (var (from, to) in AcademicRewrites)
        {
            var regex = new Regex($@"(?<![\p{{L}}']){Regex.Escape(from)}(?![\p{{L}}'])", RegexOptions.IgnoreCase);
            var count = 0;
            text = regex.Replace(text, m =>
            {
                count++;
                return char.IsUpper(m.Value[0]) ? char.ToUpper(to[0]) + to[1..] : to;
            });
            if (count > 0) changes.Add($"\"{from}\" → \"{to}\" ({count}×)");
        }
        return (text, changes);
    }

    private static string Truncate(string value, int max) => value.Length <= max ? value : value[..max].TrimEnd() + "…";
}
