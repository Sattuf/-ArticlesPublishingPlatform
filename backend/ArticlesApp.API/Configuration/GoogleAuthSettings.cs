namespace ArticlesApp.API.Configuration;

public class GoogleAuthSettings
{
    /// <summary>
    /// Google kimlik belirteçlerinin verilmiş olması gereken OAuth istemci kimliği.
    /// </summary>
    public string ClientId { get; set; } = string.Empty;

    /// <summary>
    /// Giriş yaptığında yönetici olan Google hesabı; böylece yeni bir
    /// kurulum, kayıtlı bir şifre olmadan ilk yöneticisine sahip olur.
    /// </summary>
    public string BootstrapAdminEmail { get; set; } = string.Empty;
}
