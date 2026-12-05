using System.Text.RegularExpressions;
using AngleSharp.Dom;
using Ganss.Xss;

namespace ArticlesApp.API.Services;

/// <summary>
/// Varsayılan temizleyici ve düzenleyiciden gelen YouTube gömmeleri. Diğer tüm iframe'ler kaldırılır.
/// </summary>
public static class ArticleHtmlSanitizer
{
    private static readonly Regex AllowedVideoSource = new(
        @"^https://www\.youtube-nocookie\.com/embed/[\w-]{6,20}(\?[\w=&%-]*)?$",
        RegexOptions.Compiled | RegexOptions.CultureInvariant);

    public static IHtmlSanitizer Create()
    {
        var sanitizer = new HtmlSanitizer();
        sanitizer.AllowedTags.Add("iframe");
        foreach (var attribute in new[] { "width", "height", "allowfullscreen", "frameborder", "data-youtube-video" })
        {
            sanitizer.AllowedAttributes.Add(attribute);
        }

        sanitizer.PostProcessNode += (_, e) =>
        {
            if (e.Node is IElement { TagName: "IFRAME" } frame
                && !AllowedVideoSource.IsMatch(frame.GetAttribute("src") ?? string.Empty))
            {
                frame.Remove();
            }
        };

        return sanitizer;
    }
}
