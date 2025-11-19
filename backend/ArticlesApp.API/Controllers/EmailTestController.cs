using ArticlesApp.API.Services;
using Microsoft.AspNetCore.Mvc;

namespace ArticlesApp.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EmailTestController : ControllerBase
{
    private readonly IEmailSender _emailSender;

    public EmailTestController(IEmailSender emailSender)
    {
        _emailSender = emailSender;
    }

    [HttpPost("send")]
    public async Task<IActionResult> SendTestEmail([FromBody] TestEmailRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.ToEmail))
        {
            return BadRequest(new { message = "ToEmail is required." });
        }

        try
        {
            var subject = "Test Email from ArticlesApp API";
            var body = $"<p>This is a test email sent from the ArticlesApp API at {DateTime.UtcNow}.</p>";
            
            await _emailSender.SendEmailAsync(request.ToEmail, subject, body);
            
            return Ok(new { message = $"Test email sent successfully to {request.ToEmail}. Check your spam folder." });
        }
        catch (Exception ex)
        {
            return StatusCode(500, new { message = $"Failed to send test email: {ex.Message}" });
        }
    }
}

public class TestEmailRequest
{
    public string ToEmail { get; set; } = string.Empty;
}
