using ArticlesApp.API.Localization;
using System.Net;
using System.Text.Json;

namespace ArticlesApp.API.Middleware;

/// <summary>
/// Uygulama genelinde yakalanmamış hataları işleyen ara katman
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
        _logger.LogError(exception, "Beklenmeyen bir hata oluştu: {Message}", exception.Message);

        context.Response.ContentType = "application/json";
        
        var response = new ErrorResponse
        {
            Message = L.T("Sunucuda bir hata oluştu", "حدث خطأ في الخادم"),
            StatusCode = (int)HttpStatusCode.InternalServerError
        };

        switch (exception)
        {
            case ForbiddenException:
                response.StatusCode = (int)HttpStatusCode.Forbidden;
                response.Message = L.T("Bu işlemi gerçekleştirme yetkiniz yok", "ليس لديك صلاحية لتنفيذ هذا الإجراء");
                break;

            case ArgumentNullException argNullEx:
                response.StatusCode = (int)HttpStatusCode.BadRequest;
                response.Message = L.T("Eksik veri", "بيانات مفقودة");
                response.Details = _env.IsDevelopment() ? argNullEx.Message : null;
                break;

            case ArgumentException argEx:
                response.StatusCode = (int)HttpStatusCode.BadRequest;
                response.Message = L.T("Geçersiz veri", "بيانات غير صحيحة");
                response.Details = _env.IsDevelopment() ? argEx.Message : null;
                break;

            case UnauthorizedAccessException:
                response.StatusCode = (int)HttpStatusCode.Unauthorized;
                response.Message = L.T("Erişim yetkisi yok", "غير مصرح بالوصول");
                break;

            case KeyNotFoundException:
                response.StatusCode = (int)HttpStatusCode.NotFound;
                response.Message = L.T("İstenen öğe bulunamadı", "العنصر المطلوب غير موجود");
                break;

            case InvalidOperationException invalidOpEx:
                response.StatusCode = (int)HttpStatusCode.BadRequest;
                response.Message = L.T("Geçersiz işlem", "عملية غير صالحة");
                response.Details = _env.IsDevelopment() ? invalidOpEx.Message : null;
                break;

            default:
                response.StatusCode = (int)HttpStatusCode.InternalServerError;
                response.Message = L.T("Beklenmeyen bir hata oluştu", "حدث خطأ غير متوقع");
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
/// Kullanıcı giriş yapmış ancak işlemi yapma yetkisi olmadığında fırlatılır
/// </summary>
public class ForbiddenException : Exception
{
    public ForbiddenException(string message) : base(message)
    {
    }
}

/// <summary>
/// Hata yanıtı modeli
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
/// Ara katmanı kolayca eklemek için genişletme metodu
/// </summary>
public static class GlobalExceptionHandlerExtensions
{
    public static IApplicationBuilder UseGlobalExceptionHandler(this IApplicationBuilder app)
    {
        return app.UseMiddleware<GlobalExceptionHandler>();
    }
}
