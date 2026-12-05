namespace ArticlesApp.API.Localization;

/// <summary>
/// Model doğrulama (DataAnnotations) hata mesajları. Öznitelikler sabit metin istediği için
/// mesajlar burada statik özellikler olarak tanımlanır ve istek diline göre seçilir:
/// [Required(ErrorMessageResourceType = typeof(ValidationMessages), ErrorMessageResourceName = nameof(ValidationMessages.NameRequired))]
/// </summary>
public static class ValidationMessages
{
    public static string NameRequired => L.T("Ad zorunludur", "الاسم مطلوب");
    public static string NameLength => L.T("Ad 2 ile 50 karakter arasında olmalıdır", "الاسم يجب أن يكون بين 2 و50 حرفاً");
    public static string EmailRequired => L.T("E-posta adresi zorunludur", "البريد الإلكتروني مطلوب");
    public static string EmailInvalid => L.T("Geçersiz e-posta adresi", "البريد الإلكتروني غير صالح");
    public static string PasswordRequired => L.T("Şifre zorunludur", "كلمة المرور مطلوبة");
    public static string PasswordLength => L.T("Şifre en az 8 karakter olmalıdır", "كلمة المرور يجب أن تكون 8 أحرف على الأقل");
    public static string TitleRequired => L.T("Makale başlığı zorunludur", "عنوان المقال مطلوب");
    public static string TitleMax => L.T("Başlık 200 karakteri geçmemelidir", "العنوان يجب ألا يتجاوز 200 حرف");
    public static string ContentRequired => L.T("Makale içeriği zorunludur", "محتوى المقال مطلوب");
    public static string SummaryMax => L.T("Özet 500 karakteri geçmemelidir", "الملخص يجب ألا يتجاوز 500 حرف");
}
