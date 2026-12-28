using System.Net;
using System.Net.Mail;
using ArticlesApp.API.Configuration;
using Microsoft.Extensions.Options;

namespace ArticlesApp.API.Services;

public interface IEmailSender
{
    bool IsConfigured { get; }
    Task SendAsync(string to, string subject, string html);
}

/// <summary>SMTP üzerinden (STARTTLS) e-posta gönderir.</summary>
public class SmtpEmailSender : IEmailSender
{
    private readonly EmailSettings _settings;

    public SmtpEmailSender(IOptions<EmailSettings> settings)
    {
        _settings = settings.Value;
    }

    private string From => string.IsNullOrWhiteSpace(_settings.From) ? _settings.User : _settings.From;

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(_settings.Host)
        && !string.IsNullOrWhiteSpace(From)
        && (string.IsNullOrWhiteSpace(_settings.User) || !string.IsNullOrWhiteSpace(_settings.Password));

    public async Task SendAsync(string to, string subject, string html)
    {
        using var client = new SmtpClient(_settings.Host, _settings.Port) { EnableSsl = true };
        if (!string.IsNullOrWhiteSpace(_settings.User))
        {
            client.Credentials = new NetworkCredential(_settings.User, _settings.Password);
        }

        using var message = new MailMessage(new MailAddress(From, "Varak"), new MailAddress(to))
        {
            Subject = subject,
            Body = html,
            IsBodyHtml = true
        };
        // Yanıt vermeyen bir sunucu, sayfayı bekletmemelidir
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(20));
        await client.SendMailAsync(message, timeout.Token);
    }
}
