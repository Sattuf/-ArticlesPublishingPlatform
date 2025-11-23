using System.Threading.Tasks;

namespace ArticlesApp.API.Services;

public interface IEmailSender
{
    Task SendEmailAsync(string toEmail, string subject, string htmlBody);
}
