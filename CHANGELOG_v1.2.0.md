# 📋 سجل التغييرات - الإصدار 1.2.0

## 🎉 الميزات الجديدة

### 1. تسجيل الدخول عبر Google OAuth ⭐

تم إضافة إمكانية تسجيل الدخول بضغطة واحدة عبر Google، مما يوفر:

- ✅ **تسجيل دخول سريع** - بدون الحاجة لإنشاء كلمة مرور
- ✅ **تأكيد بريد إلكتروني تلقائي** - المستخدمون المسجلون عبر Google مؤكدون مسبقاً
- ✅ **أمان محسّن** - الاعتماد على مصادقة Google
- ✅ **تجربة مستخدم محسّنة** - تقليل خطوات التسجيل

#### التغييرات في Backend:

**ملفات جديدة:**
- `Migrations/20251124120000_AddOAuthFields.cs` - Migration لإضافة حقول OAuth

**ملفات محدثة:**
- `Models/ApplicationUser.cs`:
  - إضافة `OAuthProvider` (string)
  - إضافة `OAuthProviderId` (string)
  - إضافة `IsOAuthUser` (bool)
  - إضافة `HasPassword` (bool)

- `DTOs/AuthDTOs.cs`:
  - إضافة `GoogleLoginRequest`
  - إضافة `SetPasswordRequest`

- `Services/IAuthService.cs`:
  - إضافة `GoogleLoginAsync()`
  - إضافة `SetPasswordAsync()`

- `Services/AuthService.cs`:
  - تنفيذ `GoogleLoginAsync()` - التحقق من Google ID Token
  - تنفيذ `SetPasswordAsync()` - تعيين كلمة مرور لمستخدمي OAuth
  - تحديث `RegisterAsync()` لإضافة حقول OAuth الجديدة

- `Controllers/AuthController.cs`:
  - إضافة endpoint `POST /api/auth/google-login`
  - إضافة endpoint `POST /api/auth/set-password`

- `ArticlesApp.API.csproj`:
  - إضافة package `Google.Apis.Auth` (v1.68.0)

#### التغييرات في Frontend:

**ملفات جديدة:**
- `components/GoogleLoginButton.jsx` - مكون زر تسجيل الدخول عبر Google
- `pages/Auth/SetPasswordPage.jsx` - صفحة تعيين كلمة مرور لمستخدمي Google
- `.env.example` - مثال لملف البيئة مع Google Client ID

**ملفات محدثة:**
- `main.jsx`:
  - إضافة `GoogleOAuthProvider` wrapper
  - تكوين Google Client ID من environment variables

- `App.jsx`:
  - إضافة route `/set-password`

- `pages/Auth/LoginPage.jsx`:
  - إضافة زر "تسجيل الدخول عبر Google"
  - إعادة تنظيم الواجهة لدعم خيارات متعددة

- `store/slices/authSlice.js`:
  - إضافة `googleLogin` async thunk
  - إضافة `setPassword` async thunk
  - إضافة reducers لـ Google login

- `package.json`:
  - إضافة `@react-oauth/google` (v0.12.1)

---

### 2. تحسينات على نظام المصادقة 🔐

#### إزالة إلزامية تأكيد البريد الإلكتروني لمستخدمي Google:

- ✅ المستخدمون المسجلون عبر Google **لا يحتاجون** لتأكيد البريد
- ✅ المستخدمون التقليديون **ما زالوا يحتاجون** لتأكيد البريد
- ✅ تحسين تجربة المستخدم بتقليل الخطوات

#### إضافة خيار تعيين كلمة مرور لمستخدمي Google:

- ✅ صفحة جديدة `/set-password` لمستخدمي Google
- ✅ إمكانية تسجيل الدخول بالطريقة التقليدية بعد تعيين كلمة المرور
- ✅ مرونة أكبر للمستخدمين

---

## 🛠️ التحسينات التقنية

### 1. قاعدة البيانات:

- ✅ إضافة 4 أعمدة جديدة إلى جدول `AspNetUsers`:
  - `OAuthProvider` (text, nullable)
  - `OAuthProviderId` (text, nullable)
  - `IsOAuthUser` (boolean, default: false)
  - `HasPassword` (boolean, default: true)

### 2. الأمان:

- ✅ التحقق من Google ID Token في Backend
- ✅ عدم الثقة في Frontend للمصادقة
- ✅ استخدام `Google.Apis.Auth.GoogleJsonWebSignature.ValidateAsync()`

### 3. التوثيق:

- ✅ إضافة `GOOGLE_OAUTH_SETUP.md` - دليل شامل لإعداد Google OAuth
- ✅ تحديث `CHANGELOG` بالتغييرات الجديدة

---

## 🔄 التوافق مع الإصدارات السابقة

### ✅ متوافق تماماً:

- المستخدمون الحاليون **لن يتأثروا** بالتحديث
- التسجيل التقليدي **ما زال متاحاً**
- تسجيل الدخول التقليدي **يعمل كما هو**
- Migration تضيف أعمدة جديدة بقيم افتراضية آمنة

### ⚠️ يتطلب إعداد:

- يجب إعداد Google OAuth Credentials للاستفادة من الميزة الجديدة
- راجع `GOOGLE_OAUTH_SETUP.md` للتفاصيل

---

## 📦 خطوات الترقية

### Backend:

1. **Pull التحديثات**:
   ```bash
   git pull origin main
   ```

2. **Restore packages**:
   ```bash
   cd backend/ArticlesApp.API
   dotnet restore
   ```

3. **تطبيق Migration**:
   ```bash
   dotnet ef database update
   ```

4. **إعداد Google OAuth** (اختياري):
   ```bash
   dotnet user-secrets set "Authentication:Google:ClientId" "your-client-id"
   dotnet user-secrets set "Authentication:Google:ClientSecret" "your-client-secret"
   ```

5. **تشغيل Backend**:
   ```bash
   dotnet run
   ```

### Frontend:

1. **Pull التحديثات**:
   ```bash
   git pull origin main
   ```

2. **تثبيت packages جديدة**:
   ```bash
   cd frontend
   npm install
   ```

3. **إنشاء ملف `.env`** (اختياري):
   ```bash
   cp .env.example .env
   # ثم قم بتعديل .env وإضافة Google Client ID
   ```

4. **تشغيل Frontend**:
   ```bash
   npm run dev
   ```

---

## 🐛 إصلاحات الأخطاء

لا توجد إصلاحات أخطاء في هذا الإصدار - فقط ميزات جديدة.

---

## 📊 الإحصائيات

### الملفات المضافة:
- Backend: 3 ملفات
- Frontend: 4 ملفات
- Documentation: 2 ملفات
- **المجموع**: 9 ملفات جديدة

### الملفات المحدثة:
- Backend: 5 ملفات
- Frontend: 5 ملفات
- **المجموع**: 10 ملفات محدثة

### الأسطر المضافة:
- Backend: ~400 سطر
- Frontend: ~350 سطر
- Documentation: ~300 سطر
- **المجموع**: ~1050 سطر جديد

---

## 🎯 الخطوات التالية (مخطط لها)

### الإصدار 1.3.0:

- [ ] إضافة دعم لـ Facebook OAuth
- [ ] إضافة دعم لـ Twitter OAuth
- [ ] Rate Limiting على endpoints المصادقة
- [ ] Two-Factor Authentication (2FA)
- [ ] تحسين Logging مع Serilog

### الإصدار 1.4.0:

- [ ] Progressive Web App (PWA) support
- [ ] Offline mode للقراءة
- [ ] Push Notifications
- [ ] تحسين الأداء مع Redis caching

---

## 🙏 شكر خاص

شكراً لجميع المساهمين والمستخدمين الذين ساعدوا في تحسين المنصة!

---

## 📞 التواصل

- **Issues**: [افتح issue في المستودع](https://github.com/Sattuf/-ArticlesPublishingPlatform/issues)
- **Discussions**: [شارك في المناقشات](https://github.com/Sattuf/-ArticlesPublishingPlatform/discussions)

---

**تاريخ الإصدار:** 24 نوفمبر 2025  
**الإصدار:** 1.2.0  
**نوع الإصدار:** Minor Release (ميزات جديدة)
