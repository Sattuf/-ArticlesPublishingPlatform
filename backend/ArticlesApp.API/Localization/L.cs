using System.Globalization;

namespace ArticlesApp.API.Localization;

/// <summary>
/// Kullanıcıya gösterilen sunucu mesajları için basit iki dilli yardımcı.
/// Varsayılan dil Türkçe'dir; istek "Accept-Language: ar" ile gelirse Arapça metin döner.
/// Dil seçimi <see cref="RequestLanguageMiddleware"/> tarafından her istek için yapılır.
/// </summary>
public static class L
{
    /// <summary>Geçerli isteğin dili Arapça mı?</summary>
    public static bool IsArabic => CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "ar";

    /// <summary>Geçerli isteğin dil kodu: "tr" veya "ar".</summary>
    public static string Lang => IsArabic ? "ar" : "tr";

    /// <summary>Geçerli dile göre Türkçe ya da Arapça metni seçer.</summary>
    public static string T(string tr, string ar) => IsArabic ? ar : tr;
}
