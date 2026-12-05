using System.Globalization;

namespace ArticlesApp.API.Localization;

/// <summary>
/// İsteğin "Accept-Language" başlığından arayüz dilini (UI culture) belirler.
/// Yalnızca UI dili değiştirilir; sayı/tarih biçimleri ve büyük-küçük harf dönüşümleri
/// (Türkçe "I/ı" sorunu) etkilenmesin diye CurrentCulture değişmeden bırakılır.
/// </summary>
public class RequestLanguageMiddleware
{
    private static readonly CultureInfo Turkish = CultureInfo.GetCultureInfo("tr-TR");
    private static readonly CultureInfo Arabic = CultureInfo.GetCultureInfo("ar");

    private readonly RequestDelegate _next;

    public RequestLanguageMiddleware(RequestDelegate next) => _next = next;

    public async Task InvokeAsync(HttpContext context)
    {
        var header = context.Request.Headers.AcceptLanguage.ToString();
        CultureInfo.CurrentUICulture =
            header.TrimStart().StartsWith("ar", StringComparison.OrdinalIgnoreCase) ? Arabic : Turkish;

        await _next(context);
    }
}
