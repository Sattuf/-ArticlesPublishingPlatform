namespace ArticlesApp.API.Configuration;

/// <summary>
/// Giden e-posta (SMTP) ayarları. Değerler SMTP_* ortam değişkenlerinden gelir.
/// </summary>
public class EmailSettings
{
    public string Host { get; set; } = string.Empty;
    public int Port { get; set; } = 587;
    public string User { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public string From { get; set; } = string.Empty;
}
