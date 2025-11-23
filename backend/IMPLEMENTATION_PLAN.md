# 📋 خطة تفعيل تأكيد الإيميل (Email Confirmation) - خطوة بخطوة

## نظرة عامة
تفعيل نظام تأكيد الإيميل عند إنشاء حساب جديد في مشروع ASP.NET Core Identity مع JWT Authentication.

---

## ✅ الخطوة 1: تفعيل Identity مع شرط تأكيد الإيميل

### الموقع: `Program.cs`

```csharp
// Identity configuration
builder.Services.AddIdentity<ApplicationUser, IdentityRole>(options =>
{
    // Password requirements
    options.Password.RequireDigit = true;
    options.Password.RequiredLength = 8;
    options.Password.RequireNonAlphanumeric = false;
    options.Password.RequireUppercase = true;
    options.Password.RequireLowercase = true;
    
    // User requirements
    options.User.RequireUniqueEmail = true;
    
    // ⚠️ هذا السطر يفرض تأكيد الإيميل (مفعّل افتراضيًا في Identity)
    options.SignIn.RequireConfirmedEmail = true;  // ← تأكيد الإيميل مطلوب
    
    // Lockout settings
    options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
    options.Lockout.MaxFailedAccessAttempts = 5;
})
.AddEntityFrameworkStores<ApplicationDbContext>()
.AddDefaultTokenProviders();  // ← مهم لتوليد توكنات التأكيد
```

**✔️ تم التنفيذ:** نعم، موجود في السطور 97-109 من `Program.cs`

---

## ✅ الخطوة 2: إعداد خدمة إرسال البريد SMTP

### 2.1 إنشاء كلاس الإعدادات

**الموقع:** `Configuration/EmailSettings.cs`

```csharp
namespace ArticlesApp.API.Configuration;

public class EmailSettings
{
    public string SmtpHost { get; set; } = string.Empty;
    public int SmtpPort { get; set; } = 587;
    public bool UseSsl { get; set; } = true;
    public string FromAddress { get; set; } = string.Empty;
    public string FromName { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
}
```

**✔️ تم التنفيذ:** نعم

### 2.2 إنشاء واجهة وخدمة الإيميل

**الموقع:** `Services/IEmailSender.cs`

```csharp
namespace ArticlesApp.API.Services;

public interface IEmailSender
{
    Task SendEmailAsync(string toEmail, string subject, string htmlBody);
}
```

**الموقع:** `Services/SmtpEmailSender.cs`

```csharp
using System.Net;
using System.Net.Mail;
using ArticlesApp.API.Configuration;
using Microsoft.Extensions.Options;

namespace ArticlesApp.API.Services;

public class SmtpEmailSender : IEmailSender
{
    private readonly EmailSettings _settings;

    public SmtpEmailSender(IOptions<EmailSettings> options)
    {
        _settings = options.Value;
    }

    public async Task SendEmailAsync(string toEmail, string subject, string htmlBody)
    {
        if (string.IsNullOrWhiteSpace(_settings.SmtpHost) || 
            string.IsNullOrWhiteSpace(_settings.FromAddress))
        {
            return; // تجاهل إذا لم تكن الإعدادات موجودة
        }

        using var client = new SmtpClient(_settings.SmtpHost, _settings.SmtpPort)
        {
            EnableSsl = _settings.UseSsl,
            Credentials = new NetworkCredential(_settings.Username, _settings.Password)
        };

        var message = new MailMessage
        {
            From = new MailAddress(_settings.FromAddress, _settings.FromName),
            Subject = subject,
            Body = htmlBody,
            IsBodyHtml = true
        };

        message.To.Add(toEmail);

        await client.SendMailAsync(message);
    }
}
```

**✔️ تم التنفيذ:** نعم

### 2.3 تسجيل الخدمة في DI Container

**الموقع:** `Program.cs`

```csharp
// Email configuration
builder.Services.Configure<EmailSettings>(builder.Configuration.GetSection("EmailSettings"));
builder.Services.AddScoped<IEmailSender, SmtpEmailSender>();
```

**✔️ تم التنفيذ:** نعم، السطور 111-113 من `Program.cs`

### 2.4 إضافة الإعدادات في appsettings

**الموقع:** `appsettings.json` أو `appsettings.Development.json`

```json
{
  "EmailSettings": {
    "SmtpHost": "smtp.gmail.com",
    "SmtpPort": 587,
    "UseSsl": true,
    "FromAddress": "no-reply@yourdomain.com",
    "FromName": "Articles App",
    "Username": "your-email@gmail.com",
    "Password": "your-app-password"
  },
  "FrontendSettings": {
    "BaseUrl": "http://localhost:5173"
  }
}
```

**⚠️ يجب على المستخدم:** إضافة هذه الإعدادات يدويًا في ملف `appsettings.Development.json`

---

## ✅ الخطوة 3: تعديل التسجيل لتوليد توكن وإرسال رسالة التأكيد

### 3.1 إضافة DTO للتأكيد

**الموقع:** `DTOs/AuthDTOs.cs`

```csharp
public class ConfirmEmailRequest
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Token { get; set; } = string.Empty;
}
```

**✔️ تم التنفيذ:** نعم، السطور 63-71

### 3.2 تعديل RegisterAsync في AuthService

**الموقع:** `Services/AuthService.cs`

```csharp
public async Task<(bool Success, string? Error, LoginResponse? Response)> RegisterAsync(RegisterRequest request)
{
    var existingUser = await _userManager.FindByEmailAsync(request.Email);
    if (existingUser != null)
    {
        return (false, "User with this email already exists", null);
    }

    var user = new ApplicationUser
    {
        UserName = request.Email,
        Email = request.Email,
        DisplayName = request.DisplayName,
        IsActive = true
    };

    var result = await _userManager.CreateAsync(user, request.Password);
    if (!result.Succeeded)
    {
        return (false, string.Join(", ", result.Errors.Select(e => e.Description)), null);
    }

    await _userManager.AddToRoleAsync(user, "Reader");

    // 🔹 توليد توكن التأكيد
    var emailToken = await _userManager.GenerateEmailConfirmationTokenAsync(user);
    var encodedToken = Uri.EscapeDataString(emailToken);
    
    // 🔹 إنشاء رابط التأكيد
    var frontendUrl = _configuration["FrontendSettings:BaseUrl"] ?? string.Empty;
    var confirmationLink = string.IsNullOrWhiteSpace(frontendUrl)
        ? $"/confirm-email?email={Uri.EscapeDataString(user.Email!)}&token={encodedToken}"
        : $"{frontendUrl.TrimEnd('/')}/confirm-email?email={Uri.EscapeDataString(user.Email!)}&token={encodedToken}";

    // 🔹 إرسال الإيميل
    var subject = "Confirm your ArticlesApp account";
    var body = $"<p>Hello {user.DisplayName ?? user.Email},</p>" +
               "<p>Please confirm your email by clicking the link below:</p>" +
               $"<p><a href='{confirmationLink}'>Confirm Email</a></p>" +
               "<p>If you did not create this account, you can ignore this email.</p>";

    await _emailSender.SendEmailAsync(user.Email!, subject, body);

    // ⚠️ لا نصدر JWT حتى يتم تأكيد الإيميل
    return (true, null, null);
}
```

**✔️ تم التنفيذ:** نعم، السطور 24-66 من `AuthService.cs`

### 3.3 تعديل Register Controller

**الموقع:** `Controllers/AuthController.cs`

```csharp
[HttpPost("register")]
public async Task<IActionResult> Register([FromBody] RegisterRequest request)
{
    var (success, error, response) = await _authService.RegisterAsync(request);

    if (!success)
    {
        return BadRequest(new { message = error });
    }

    // لا نرجع JWT، فقط رسالة
    return Ok(new { message = "Registration successful. Please check your email to confirm your account." });
}
```

**✔️ تم التنفيذ:** نعم، السطور 18-29

---

## ✅ الخطوة 4: إنشاء API endpoint لتأكيد البريد

### 4.1 إضافة الدالة في IAuthService

**الموقع:** `Services/IAuthService.cs`

```csharp
Task<(bool Success, string? Error)> ConfirmEmailAsync(ConfirmEmailRequest request);
```

**✔️ تم التنفيذ:** نعم، السطر 11

### 4.2 تنفيذ ConfirmEmailAsync

**الموقع:** `Services/AuthService.cs`

```csharp
public async Task<(bool Success, string? Error)> ConfirmEmailAsync(ConfirmEmailRequest request)
{
    var user = await _userManager.FindByEmailAsync(request.Email);
    if (user == null)
    {
        return (false, "Invalid email or token");
    }

    // 🔹 تأكيد الإيميل باستخدام التوكن
    var result = await _userManager.ConfirmEmailAsync(user, request.Token);
    if (!result.Succeeded)
    {
        return (false, string.Join(", ", result.Errors.Select(e => e.Description)));
    }

    return (true, null);
}
```

**✔️ تم التنفيذ:** نعم، السطور 131-146

### 4.3 إضافة Endpoint في Controller

**الموقع:** `Controllers/AuthController.cs`

```csharp
[HttpPost("confirm-email")]
public async Task<IActionResult> ConfirmEmail([FromBody] ConfirmEmailRequest request)
{
    var (success, error) = await _authService.ConfirmEmailAsync(request);

    if (!success)
    {
        return BadRequest(new { message = error });
    }

    return Ok(new { message = "Email confirmed successfully" });
}
```

**✔️ تم التنفيذ:** نعم، السطور 70-81

---

## ✅ الخطوة 5: حماية تسجيل الدخول من الدخول قبل التأكيد

**الموقع:** `Services/AuthService.cs` - دالة `LoginAsync`

```csharp
public async Task<(bool Success, string? Error, LoginResponse? Response)> LoginAsync(LoginRequest request)
{
    var user = await _userManager.FindByEmailAsync(request.Email);
    if (user == null)
    {
        return (false, "Invalid email or password", null);
    }

    if (!user.IsActive)
    {
        return (false, "Your account has been deactivated. Please contact support.", null);
    }

    // 🔹 التحقق من تأكيد الإيميل (قابل للتعطيل في Development)
    var requireEmailConfirmation = _configuration.GetValue<bool>("AuthSettings:RequireEmailConfirmation", true);
    if (requireEmailConfirmation && !user.EmailConfirmed)
    {
        return (false, "Please confirm your email before logging in.", null);
    }

    var isPasswordValid = await _userManager.CheckPasswordAsync(user, request.Password);
    if (!isPasswordValid)
    {
        return (false, "Invalid email or password", null);
    }

    user.LastLoginAt = DateTime.UtcNow;
    await _userManager.UpdateAsync(user);

    var loginResponse = await GenerateJwtToken(user);
    return (true, null, loginResponse);
}
```

**✔️ تم التنفيذ:** نعم، السطور 68-97

---

## ✅ الخطوة 6: إضافة إعادة إرسال رسالة التأكيد

### 6.1 إضافة الدالة في IAuthService

```csharp
Task<(bool Success, string? Error)> ResendConfirmationEmailAsync(string email);
```

**✔️ تم التنفيذ:** نعم، السطر 12

### 6.2 تنفيذ ResendConfirmationEmailAsync

**الموقع:** `Services/AuthService.cs`

```csharp
public async Task<(bool Success, string? Error)> ResendConfirmationEmailAsync(string email)
{
    var user = await _userManager.FindByEmailAsync(email);
    if (user == null)
    {
        // لا نكشف عن وجود المستخدم
        return (true, null);
    }

    if (user.EmailConfirmed)
    {
        return (false, "Email is already confirmed");
    }

    // توليد توكن جديد وإرسال الإيميل
    var emailToken = await _userManager.GenerateEmailConfirmationTokenAsync(user);
    var encodedToken = Uri.EscapeDataString(emailToken);
    var frontendUrl = _configuration["FrontendSettings:BaseUrl"] ?? string.Empty;
    var confirmationLink = string.IsNullOrWhiteSpace(frontendUrl)
        ? $"/confirm-email?email={Uri.EscapeDataString(user.Email!)}&token={encodedToken}"
        : $"{frontendUrl.TrimEnd('/')}/confirm-email?email={Uri.EscapeDataString(user.Email!)}&token={encodedToken}";

    var subject = "Confirm your ArticlesApp account";
    var body = $"<p>Hello {user.DisplayName ?? user.Email},</p>" +
               "<p>Please confirm your email by clicking the link below:</p>" +
               $"<p><a href='{confirmationLink}'>Confirm Email</a></p>" +
               "<p>If you did not create this account, you can ignore this email.</p>";

    await _emailSender.SendEmailAsync(user.Email!, subject, body);

    return (true, null);
}
```

**✔️ تم التنفيذ:** نعم، السطور 148-179

### 6.3 إضافة Endpoint

**الموقع:** `Controllers/AuthController.cs`

```csharp
[HttpPost("resend-confirmation-email")]
public async Task<IActionResult> ResendConfirmationEmail([FromBody] ForgotPasswordRequest request)
{
    var (success, error) = await _authService.ResendConfirmationEmailAsync(request.Email);

    if (!success)
    {
        return BadRequest(new { message = error });
    }

    return Ok(new { message = "Confirmation email sent if account exists and is not confirmed" });
}
```

**✔️ تم التنفيذ:** نعم، السطور 83-94

---

## ✅ الخطوة 7: إضافة خيار تعطيل التأكيد في Development

**الموقع:** `appsettings.Development.json` (يضيفه المستخدم)

```json
{
  "AuthSettings": {
    "RequireEmailConfirmation": false
  }
}
```

**الاستخدام:** في بيئة التطوير، يمكن تعطيل شرط تأكيد الإيميل مؤقتًا للتجربة.

**✔️ تم التنفيذ:** نعم، الكود يدعم هذا الخيار في السطر 82 من `AuthService.cs`

---

## 🎯 النتيجة النهائية

### سيناريو الاستخدام الكامل:

1. **المستخدم ينشئ حسابًا:**
   - `POST /api/auth/register`
   - Response: `"Registration successful. Please check your email..."`

2. **يرسل النظام رسالة تأكيد إلى الإيميل:**
   - تحتوي على رابط: `http://localhost:5173/confirm-email?email=...&token=...`

3. **المستخدم يضغط على الرابط:**
   - Frontend يستخرج `email` و `token`
   - يرسل `POST /api/auth/confirm-email`

4. **يتم تفعيل الحساب:**
   - `EmailConfirmed = true`
   - Response: `"Email confirmed successfully"`

5. **يُسمح له بتسجيل الدخول:**
   - `POST /api/auth/login`
   - Response: JWT Token

---

## 📝 ما يجب على المستخدم فعله الآن:

### 1. إضافة إعدادات SMTP

في `appsettings.Development.json`:

```json
{
  "EmailSettings": {
    "SmtpHost": "smtp.gmail.com",
    "SmtpPort": 587,
    "UseSsl": true,
    "FromAddress": "no-reply@yourdomain.com",
    "FromName": "Articles App",
    "Username": "your-email@gmail.com",
    "Password": "your-app-password"
  },
  "FrontendSettings": {
    "BaseUrl": "http://localhost:5173"
  },
  "AuthSettings": {
    "RequireEmailConfirmation": false
  }
}
```

### 2. للمستخدمين الموجودين مسبقًا

**الخيار الأسهل:** تعطيل التأكيد مؤقتًا:
```json
"AuthSettings": {
  "RequireEmailConfirmation": false
}
```

**أو:** تأكيد المستخدمين يدويًا في قاعدة البيانات:
```sql
UPDATE "AspNetUsers" 
SET "EmailConfirmed" = true 
WHERE "EmailConfirmed" = false;
```

### 3. تطوير Frontend

يجب إضافة:
- صفحة `/confirm-email` تستقبل `email` و `token` من URL
- زر "إعادة إرسال رسالة التأكيد" في صفحة Login

---

## ✅ قائمة التحقق النهائية

- [x] تفعيل Identity مع `AddDefaultTokenProviders()`
- [x] إنشاء `EmailSettings` class
- [x] إنشاء `IEmailSender` و `SmtpEmailSender`
- [x] تسجيل الخدمة في DI
- [x] تعديل `RegisterAsync` لتوليد توكن وإرسال إيميل
- [x] إنشاء `ConfirmEmailAsync` API
- [x] حماية `LoginAsync` من الدخول قبل التأكيد
- [x] إضافة `ResendConfirmationEmailAsync`
- [x] إضافة خيار تعطيل التأكيد في Development
- [x] توثيق الخطة كاملة
- [ ] إضافة إعدادات SMTP (يقوم بها المستخدم)
- [ ] تطوير صفحة تأكيد الإيميل في Frontend (يقوم بها المستخدم)

---

## 📚 ملفات مرجعية

- `EMAIL_CONFIRMATION_GUIDE.md` - دليل الاستخدام التفصيلي
- `appsettings.Example.json` - مثال على الإعدادات المطلوبة
