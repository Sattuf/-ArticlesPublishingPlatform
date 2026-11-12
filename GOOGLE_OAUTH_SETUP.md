# 🔐 دليل إعداد Google OAuth

هذا الدليل يشرح كيفية إعداد تسجيل الدخول عبر Google OAuth في منصة نشر المقالات.

---

## 📋 المتطلبات الأساسية

1. حساب Google Developer
2. مشروع على Google Cloud Console
3. تفعيل Google+ API

---

## 🚀 خطوات الإعداد

### 1. إنشاء مشروع على Google Cloud Console

1. انتقل إلى [Google Cloud Console](https://console.cloud.google.com/)
2. قم بإنشاء مشروع جديد أو اختر مشروعاً موجوداً
3. تأكد من تفعيل **Google+ API** للمشروع

### 2. إنشاء OAuth 2.0 Credentials

1. في Google Cloud Console، انتقل إلى **APIs & Services** > **Credentials**
2. انقر على **Create Credentials** > **OAuth client ID**
3. اختر **Web application** كنوع التطبيق
4. قم بتعبئة البيانات التالية:

#### Authorized JavaScript origins:
```
http://localhost:5173
http://localhost:3000
https://yourdomain.com
```

#### Authorized redirect URIs:
```
http://localhost:5173
http://localhost:3000
https://yourdomain.com
```

5. احفظ **Client ID** و **Client Secret**

### 3. إعداد Backend (ASP.NET Core)

#### أ. إضافة Google Client ID و Secret إلى appsettings.json:

```json
{
  "Authentication": {
    "Google": {
      "ClientId": "your-google-client-id.apps.googleusercontent.com",
      "ClientSecret": "your-google-client-secret"
    }
  }
}
```

**⚠️ تحذير أمني:**
- **لا تضع** هذه القيم في `appsettings.json` في الإنتاج
- استخدم **User Secrets** في التطوير:
  ```bash
  dotnet user-secrets set "Authentication:Google:ClientId" "your-client-id"
  dotnet user-secrets set "Authentication:Google:ClientSecret" "your-client-secret"
  ```
- استخدم **Environment Variables** أو **Azure Key Vault** في الإنتاج

#### ب. التأكد من تثبيت الحزم المطلوبة:

الحزم التالية مثبتة بالفعل في المشروع:
- `Google.Apis.Auth` (v1.68.0)

### 4. إعداد Frontend (React)

#### أ. إنشاء ملف `.env` في مجلد frontend:

```env
VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
VITE_API_URL=http://localhost:5001/api
```

**⚠️ تحذير أمني:**
- **لا تضع** `.env` في Git (موجود بالفعل في `.gitignore`)
- لا تضع **Client Secret** في أي متغير `VITE_`، فكل ما يبدأ بهذا الاسم يصل إلى المتصفح. التطبيق لا يحتاج السر أصلًا
- الخلفية تتحقق من Google ID Token مقابل `GOOGLE_CLIENT_ID` الموجود في ملف `.env` الرئيسي
- أول مدير هو حساب Google المحدد في `ADMIN_EMAIL`

#### ب. تثبيت الحزم المطلوبة:

```bash
cd frontend
npm install
```

الحزم التالية مضافة إلى `package.json`:
- `@react-oauth/google` (v0.12.1)

---

## 🔄 تشغيل المشروع

### 1. تشغيل Backend:

```bash
cd backend/ArticlesApp.API
dotnet restore
dotnet ef database update  # تطبيق migrations
dotnet run
```

Backend سيعمل على: `http://localhost:5001`

### 2. تشغيل Frontend:

```bash
cd frontend
npm install
npm run dev
```

Frontend سيعمل على: `http://localhost:5173`

---

## 🧪 اختبار التكامل

### 1. اختبار تسجيل الدخول عبر Google:

1. افتح المتصفح على `http://localhost:5173/login`
2. انقر على زر **"تسجيل الدخول عبر Google"**
3. اختر حساب Google
4. يجب أن يتم تسجيل الدخول تلقائياً وتوجيهك إلى Dashboard

### 2. اختبار تعيين كلمة مرور لمستخدمي Google:

1. بعد تسجيل الدخول عبر Google، انتقل إلى `/set-password`
2. أدخل كلمة مرور جديدة
3. الآن يمكنك تسجيل الدخول باستخدام البريد الإلكتروني وكلمة المرور

---

## 🔍 استكشاف الأخطاء

### خطأ: "Invalid Google token"

**الحل:**
- تأكد من أن Google Client ID صحيح في `.env`
- تأكد من أن Authorized JavaScript origins صحيحة في Google Console

### خطأ: "CORS policy"

**الحل:**
- تأكد من إضافة `http://localhost:5173` إلى `AllowedOrigins` في `appsettings.json`:
  ```json
  {
    "Cors": {
      "AllowedOrigins": ["http://localhost:5173"]
    }
  }
  ```

### خطأ: "User with this email already exists"

**الحل:**
- هذا يعني أن المستخدم مسجل بالفعل بالطريقة التقليدية
- سيتم ربط حساب Google تلقائياً بالحساب الموجود

---

## 📊 التغييرات المطبقة

### Backend:

1. ✅ إضافة حقول OAuth إلى `ApplicationUser`:
   - `OAuthProvider`
   - `OAuthProviderId`
   - `IsOAuthUser`
   - `HasPassword`

2. ✅ إضافة endpoints جديدة:
   - `POST /api/auth/google-login`
   - `POST /api/auth/set-password`

3. ✅ إضافة migration `AddOAuthFields`

4. ✅ تحديث `AuthService` لدعم Google OAuth

### Frontend:

1. ✅ إضافة `GoogleLoginButton` component
2. ✅ إضافة `SetPasswordPage` لمستخدمي Google
3. ✅ تحديث `LoginPage` لإضافة زر Google
4. ✅ تحديث `authSlice` لدعم Google login
5. ✅ إضافة `GoogleOAuthProvider` في `main.jsx`

---

## 🔒 أفضل الممارسات الأمنية

### 1. حماية Secrets:

- ✅ استخدم **User Secrets** في التطوير
- ✅ استخدم **Environment Variables** في الإنتاج
- ✅ لا تضع secrets في Git
- ✅ استخدم **Azure Key Vault** أو **AWS Secrets Manager** في السحابة

### 2. التحقق من Google ID Token:

- ✅ التحقق يتم في Backend فقط
- ✅ استخدام `Google.Apis.Auth.GoogleJsonWebSignature.ValidateAsync()`
- ✅ عدم الثقة في Frontend

### 3. HTTPS في الإنتاج:

- ✅ استخدم HTTPS فقط في الإنتاج
- ✅ قم بتحديث Authorized redirect URIs في Google Console

---

## 📚 موارد إضافية

- [Google OAuth 2.0 Documentation](https://developers.google.com/identity/protocols/oauth2)
- [Google Sign-In for Websites](https://developers.google.com/identity/sign-in/web)
- [@react-oauth/google Documentation](https://www.npmjs.com/package/@react-oauth/google)
- [ASP.NET Core Authentication](https://learn.microsoft.com/en-us/aspnet/core/security/authentication/)

---

## 🆘 الدعم

إذا واجهت أي مشاكل:

1. راجع قسم **استكشاف الأخطاء** أعلاه
2. تحقق من console logs في المتصفح
3. تحقق من logs في Backend
4. افتح issue في المستودع

---

**آخر تحديث:** 24 نوفمبر 2025  
**الإصدار:** 1.2.0
