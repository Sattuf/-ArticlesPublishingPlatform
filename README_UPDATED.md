# 📚 منصة نشر المقالات - Articles Publishing Platform

> منصة حديثة لنشر وقراءة المقالات مع دعم الذكاء الاصطناعي وتسجيل الدخول عبر Google

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![.NET](https://img.shields.io/badge/.NET-8.0-purple.svg)](https://dotnet.microsoft.com/)
[![React](https://img.shields.io/badge/React-18.2-blue.svg)](https://reactjs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Latest-blue.svg)](https://www.postgresql.org/)

---

## ✨ الميزات الرئيسية

### 🔐 المصادقة والأمان
- ✅ **تسجيل دخول بضغطة واحدة عبر Google OAuth** (جديد في v1.2.0)
- ✅ تسجيل دخول تقليدي بالبريد الإلكتروني وكلمة المرور
- ✅ استعادة كلمة المرور
- ✅ تأكيد البريد الإلكتروني (للمستخدمين التقليديين فقط)
- ✅ JWT للمصادقة
- ✅ نظام أدوار (Reader, Author, Admin)

### 📝 إدارة المقالات
- ✅ محرر نصوص غني مع TipTap
- ✅ دعم الصور والروابط
- ✅ نظام المسودات والنشر
- ✅ التصنيفات والوسوم
- ✅ السلاسل (Series) لتنظيم المقالات المترابطة
- ✅ البحث المتقدم

### 🤖 الذكاء الاصطناعي
- ✅ اقتراحات تحسين المحتوى
- ✅ توليد عناوين جذابة
- ✅ تحليل المشاعر
- ✅ توصيات المقالات المشابهة

### 💬 التفاعل الاجتماعي
- ✅ نظام التعليقات
- ✅ الإعجابات والمشاركات
- ✅ متابعة الكتّاب
- ✅ صفحات الكتّاب الشخصية

### 📊 التحليلات
- ✅ إحصائيات المقالات
- ✅ تتبع المشاهدات
- ✅ لوحة تحكم للمشرفين

---

## 🚀 البدء السريع

### المتطلبات الأساسية

- [.NET 8.0 SDK](https://dotnet.microsoft.com/download)
- [Node.js 18+](https://nodejs.org/)
- [PostgreSQL 14+](https://www.postgresql.org/)
- [Redis](https://redis.io/) (اختياري للتخزين المؤقت)

### التثبيت

#### 1. استنساخ المستودع

```bash
git clone https://github.com/Sattuf/-ArticlesPublishingPlatform.git
cd -ArticlesPublishingPlatform
```

#### 2. إعداد Backend

```bash
cd backend/ArticlesApp.API

# Restore packages
dotnet restore

# إعداد قاعدة البيانات
# قم بتحديث connection string في appsettings.json
dotnet ef database update

# (اختياري) إعداد Google OAuth
dotnet user-secrets set "Authentication:Google:ClientId" "your-client-id"
dotnet user-secrets set "Authentication:Google:ClientSecret" "your-client-secret"

# تشغيل Backend
dotnet run
```

Backend سيعمل على: `http://localhost:5001`

#### 3. إعداد Frontend

```bash
cd frontend

# تثبيت الحزم
npm install

# (اختياري) إنشاء ملف .env للـ Google OAuth
cp .env.example .env
# قم بتحديث VITE_GOOGLE_CLIENT_ID في .env

# تشغيل Frontend
npm run dev
```

Frontend سيعمل على: `http://localhost:5173`

---

## 🔧 الإعدادات

### Backend Configuration

قم بتحديث `appsettings.json`:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Host=localhost;Database=ArticlesAppDb;Username=postgres;Password=yourpassword"
  },
  "JwtSettings": {
    "SecretKey": "your-secret-key-here",
    "Issuer": "ArticlesApp",
    "Audience": "ArticlesAppUsers",
    "ExpiryInMinutes": 60
  },
  "EmailSettings": {
    "SmtpHost": "smtp.gmail.com",
    "SmtpPort": 587,
    "FromAddress": "your-email@gmail.com",
    "Username": "your-email@gmail.com",
    "Password": "your-app-password"
  },
  "FrontendSettings": {
    "BaseUrl": "http://localhost:5173"
  }
}
```

### Frontend Configuration

قم بإنشاء ملف `.env`:

```env
VITE_GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
VITE_API_BASE_URL=http://localhost:5001/api
```

---

## 📖 التوثيق

### دلائل شاملة:

- 📘 [دليل إعداد Google OAuth](GOOGLE_OAUTH_SETUP.md) - **جديد!**
- 📗 [دليل البدء السريع](QUICK_START.md)
- 📙 [دليل النشر](DEPLOYMENT.md)
- 📕 [دليل الأمان](SECURITY.md)
- 📔 [التحسينات المعمارية](ARCHITECTURE_IMPROVEMENTS.md)

### سجل التغييرات:

- 📋 [الإصدار 1.2.0](CHANGELOG_v1.2.0.md) - **أحدث إصدار**
- 📋 [سجل التغييرات الكامل](CHANGELOG.md)

---

## 🏗️ البنية المعمارية

```
ArticlesPublishingPlatform/
├── backend/
│   └── ArticlesApp.API/
│       ├── Controllers/        # API Controllers
│       ├── Services/           # Business Logic
│       ├── Models/             # Data Models
│       ├── DTOs/               # Data Transfer Objects
│       ├── Data/               # Database Context
│       ├── Migrations/         # EF Core Migrations
│       ├── Middleware/         # Custom Middleware
│       └── Configuration/      # App Configuration
├── frontend/
│   └── src/
│       ├── components/         # React Components
│       ├── pages/              # Page Components
│       ├── services/           # API Services
│       ├── store/              # Redux Store
│       └── constants/          # Constants
└── docs/                       # Documentation
```

---

## 🛠️ التقنيات المستخدمة

### Backend:
- **Framework**: ASP.NET Core 8.0
- **ORM**: Entity Framework Core
- **Database**: PostgreSQL
- **Authentication**: ASP.NET Identity + JWT + Google OAuth
- **Caching**: Redis
- **AI**: ML.NET (للتوصيات)

### Frontend:
- **Framework**: React 18.2
- **State Management**: Redux Toolkit
- **Routing**: React Router
- **Styling**: Tailwind CSS
- **Rich Text Editor**: TipTap
- **HTTP Client**: Axios
- **OAuth**: @react-oauth/google

### DevOps:
- **Containerization**: Docker
- **Reverse Proxy**: Caddy / Nginx
- **CI/CD**: GitHub Actions (قريباً)

---

## 🎯 خارطة الطريق

### ✅ الإصدار 1.2.0 (الحالي)
- [x] تسجيل الدخول عبر Google OAuth
- [x] تعيين كلمة مرور لمستخدمي Google
- [x] تحسينات على نظام المصادقة

### 🚧 الإصدار 1.3.0 (قيد التطوير)
- [ ] دعم Facebook OAuth
- [ ] دعم Twitter OAuth
- [ ] Rate Limiting
- [ ] Two-Factor Authentication (2FA)

### 📅 الإصدار 1.4.0 (مخطط)
- [ ] Progressive Web App (PWA)
- [ ] Offline Mode
- [ ] Push Notifications
- [ ] تحسينات الأداء

---

## 🤝 المساهمة

نرحب بمساهماتكم! يرجى اتباع الخطوات التالية:

1. Fork المستودع
2. أنشئ branch جديد (`git checkout -b feature/amazing-feature`)
3. Commit التغييرات (`git commit -m 'Add amazing feature'`)
4. Push إلى Branch (`git push origin feature/amazing-feature`)
5. افتح Pull Request

---

## 📝 الترخيص

هذا المشروع مرخص تحت [MIT License](LICENSE).

---

## 👥 الفريق

- **المطور الرئيسي**: [Sattuf](https://github.com/Sattuf)

---

## 🙏 شكر وتقدير

شكراً لجميع المساهمين والمستخدمين الذين ساعدوا في تحسين هذا المشروع!

---

## 📞 التواصل

- **GitHub Issues**: [افتح issue](https://github.com/Sattuf/-ArticlesPublishingPlatform/issues)
- **GitHub Discussions**: [شارك في المناقشات](https://github.com/Sattuf/-ArticlesPublishingPlatform/discussions)

---

## 🌟 ادعمنا

إذا أعجبك المشروع، لا تنسَ إعطائه ⭐ على GitHub!

---

**آخر تحديث:** 24 نوفمبر 2025  
**الإصدار:** 1.2.0
