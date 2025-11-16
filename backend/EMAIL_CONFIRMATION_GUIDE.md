# دليل تأكيد الإيميل - Email Confirmation Guide

## نظرة عامة

تم تفعيل نظام تأكيد الإيميل عند إنشاء حساب جديد. المستخدمون الجدد يجب أن يؤكدوا بريدهم الإلكتروني قبل تسجيل الدخول.

---

## الإعدادات المطلوبة

### 1. إعدادات SMTP في `appsettings.json` أو `appsettings.Development.json`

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
    "RequireEmailConfirmation": true
  }
}
```

### 2. إعدادات Gmail (إذا كنت تستخدم Gmail)

- اذهب إلى: https://myaccount.google.com/apppasswords
- أنشئ "App Password" جديد
- استخدم هذا الباسورد في `EmailSettings:Password`

---

## API Endpoints الجديدة

### 1. تسجيل حساب جديد
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "Password123",
  "displayName": "User Name"
}
```

**Response:**
```json
{
  "message": "Registration successful. Please check your email to confirm your account."
}
```

### 2. تأكيد الإيميل
```http
POST /api/auth/confirm-email
Content-Type: application/json

{
  "email": "user@example.com",
  "token": "CfDJ8..."
}
```

**Response:**
```json
{
  "message": "Email confirmed successfully"
}
```

### 3. إعادة إرسال رسالة التأكيد
```http
POST /api/auth/resend-confirmation-email
Content-Type: application/json

{
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "message": "Confirmation email sent if account exists and is not confirmed"
}
```

### 4. تسجيل الدخول
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "Password123"
}
```

**Response (إذا لم يتم تأكيد الإيميل):**
```json
{
  "message": "Please confirm your email before logging in."
}
```

---

## التعامل مع المستخدمين الموجودين مسبقًا

### الخيار 1: تعطيل شرط تأكيد الإيميل مؤقتًا (للتطوير فقط)

في `appsettings.Development.json`:

```json
{
  "AuthSettings": {
    "RequireEmailConfirmation": false
  }
}
```

### الخيار 2: تأكيد المستخدمين الموجودين يدويًا

استخدم SQL مباشرة على قاعدة البيانات:

```sql
-- تأكيد جميع المستخدمين الموجودين
UPDATE "AspNetUsers" 
SET "EmailConfirmed" = true 
WHERE "EmailConfirmed" = false;
```

أو لمستخدم محدد:

```sql
UPDATE "AspNetUsers" 
SET "EmailConfirmed" = true 
WHERE "Email" = 'user@example.com';
```

### الخيار 3: طلب إعادة إرسال رسالة التأكيد

المستخدمون الموجودون يمكنهم استخدام:
```http
POST /api/auth/resend-confirmation-email
```

---

## سيناريو الاستخدام الكامل

### للمستخدم الجديد:

1. **التسجيل:**
   - المستخدم يملأ نموذج التسجيل
   - يرسل `POST /api/auth/register`
   - يظهر له: "تم إنشاء الحساب، تحقق من بريدك"

2. **تأكيد الإيميل:**
   - المستخدم يفتح الإيميل
   - يضغط على الرابط
   - Frontend يستخرج `email` و `token` من URL
   - يرسل `POST /api/auth/confirm-email`
   - يظهر: "تم تأكيد البريد بنجاح"

3. **تسجيل الدخول:**
   - المستخدم يسجل دخول بـ email + password
   - يحصل على JWT Token
   - يدخل للتطبيق

### إذا لم يصل الإيميل:

- المستخدم يضغط "إعادة إرسال رسالة التأكيد"
- Frontend يرسل `POST /api/auth/resend-confirmation-email`
- يتم إرسال إيميل جديد

---

## ملاحظات أمنية

1. **لا تكشف عن وجود الإيميل:**
   - عند إعادة الإرسال، نرجع نفس الرسالة سواء كان الإيميل موجود أو لا

2. **التوكن صالح لمدة محدودة:**
   - ASP.NET Identity يولد توكنات صالحة لفترة محدودة (افتراضيًا 24 ساعة)

3. **في الإنتاج:**
   - استخدم Environment Variables لبيانات SMTP
   - لا تضع الباسوردات في `appsettings.json`
   - فعّل `RequireEmailConfirmation: true`

---

## استكشاف الأخطاء

### المشكلة: لا يتم إرسال الإيميل

**الحل:**
1. تحقق من إعدادات SMTP في `appsettings.json`
2. تأكد من صحة Username و Password
3. إذا كنت تستخدم Gmail، تأكد من استخدام App Password
4. تحقق من Logs في Console

### المشكلة: المستخدمون القدامى لا يستطيعون تسجيل الدخول

**الحل:**
- استخدم أحد الخيارات الثلاثة المذكورة أعلاه في قسم "التعامل مع المستخدمين الموجودين"

### المشكلة: التوكن غير صالح

**الحل:**
- اطلب إعادة إرسال رسالة التأكيد
- التوكن ينتهي بعد فترة، يجب طلب واحد جديد

---

## الخطوات التالية (Frontend)

يجب إضافة في Frontend:

1. **صفحة `/confirm-email`:**
   - تستخرج `email` و `token` من URL query parameters
   - ترسل `POST /api/auth/confirm-email`
   - تعرض رسالة نجاح أو فشل

2. **في صفحة Login:**
   - إذا جاء خطأ "Please confirm your email"
   - اعرض زر "إعادة إرسال رسالة التأكيد"
   - عند الضغط، نادِ `POST /api/auth/resend-confirmation-email`

3. **بعد التسجيل:**
   - لا تحاول تسجيل الدخول تلقائيًا
   - اعرض رسالة: "تحقق من بريدك لتأكيد الحساب"
