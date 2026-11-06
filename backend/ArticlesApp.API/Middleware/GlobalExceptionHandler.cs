using System.Net;
using System.Text.Json;

namespace ArticlesApp.API.Middleware;

/// <summary>
/// معالج أخطاء عام للتطبيق
/// </summary>
public class GlobalExceptionHandler
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionHandler> _logger;
    private readonly IHostEnvironment _env;

    public GlobalExceptionHandler(
        RequestDelegate next,
        ILogger<GlobalExceptionHandler> logger,
        IHostEnvironment env)
    {
        _next = next;
        _logger = logger;
        _env = env;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            await HandleExceptionAsync(context, ex);
        }
    }

    private async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        _logger.LogError(exception, "حدث خطأ غير متوقع: {Message}", exception.Message);

        context.Response.ContentType = "application/json";
        
        var response = new ErrorResponse
        {
            Message = "Sunucu hatası oluştu",
            StatusCode = (int)HttpStatusCode.InternalServerError
        };

        switch (exception)
        {
            case ForbiddenException:
                response.StatusCode = (int)HttpStatusCode.Forbidden;
                response.Message = "Bu işlem için yetkiniz yok";
                break;

            case ArgumentNullException argNullEx:
                response.StatusCode = (int)HttpStatusCode.BadRequest;
                response.Message = "Eksik veri";
                response.Details = _env.IsDevelopment() ? argNullEx.Message : null;
                break;

            case ArgumentException argEx:
                response.StatusCode = (int)HttpStatusCode.BadRequest;
                response.Message = "Geçersiz veri";
                response.Details = _env.IsDevelopment() ? argEx.Message : null;
                break;

            case UnauthorizedAccessException:
                response.StatusCode = (int)HttpStatusCode.Unauthorized;
                response.Message = "Erişim yetkiniz yok";
                break;

            case KeyNotFoundException:
                response.StatusCode = (int)HttpStatusCode.NotFound;
                response.Message = "İstenen öğe bulunamadı";
                break;

            case InvalidOperationException invalidOpEx:
                response.StatusCode = (int)HttpStatusCode.BadRequest;
                response.Message = "Geçersiz işlem";
                response.Details = _env.IsDevelopment() ? invalidOpEx.Message : null;
                break;

            default:
                response.StatusCode = (int)HttpStatusCode.InternalServerError;
                response.Message = "Beklenmeyen bir hata oluştu";
                response.Details = _env.IsDevelopment() ? exception.Message : null;
                response.StackTrace = _env.IsDevelopment() ? exception.StackTrace : null;
                break;
        }

        context.Response.StatusCode = response.StatusCode;

        var options = new JsonSerializerOptions
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
            WriteIndented = true
        };

        var json = JsonSerializer.Serialize(response, options);
        await context.Response.WriteAsync(json);
    }
}

/// <summary>
/// يُرمى عندما يكون المستخدم مسجلاً لكنه لا يملك صلاحية تنفيذ الإجراء
/// </summary>
public class ForbiddenException : Exception
{
    public ForbiddenException(string message) : base(message)
    {
    }
}

/// <summary>
/// نموذج استجابة الخطأ
/// </summary>
public class ErrorResponse
{
    public int StatusCode { get; set; }
    public string Message { get; set; } = string.Empty;
    public string? Details { get; set; }
    public string? StackTrace { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}

/// <summary>
/// Extension method لتسهيل إضافة Middleware
/// </summary>
public static class GlobalExceptionHandlerExtensions
{
    public static IApplicationBuilder UseGlobalExceptionHandler(this IApplicationBuilder app)
    {
        return app.UseMiddleware<GlobalExceptionHandler>();
    }
}
