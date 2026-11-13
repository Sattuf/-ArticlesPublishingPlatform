# 📚 منصة نشر المقالات - Articles Publishing Platform

> منصة ويب لإدارة المقالات والكتب الأكاديمية، تقدم للقراء والكتّاب أدوات ذكية مدمجة مع نماذج اللغة الكبيرة (OpenAI / Gemini)

📄 **وثيقة المشروع بالتركية (Proje Dokümanı):** [PROJE.md](PROJE.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![.NET](https://img.shields.io/badge/.NET-10.0-purple.svg)](https://dotnet.microsoft.com/)
[![React](https://img.shields.io/badge/React-18.2-blue.svg)](https://reactjs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Latest-blue.svg)](https://www.postgresql.org/)

---

## ✨ الميزات الرئيسية

### 🔐 المصادقة والأمان
- ✅ **تسجيل دخول بضغطة واحدة عبر Google OAuth** (جديد في v1.2.0)
- ✅ JWT للمصادقة
- ✅ نظام أدوار (Reader, Author, Admin)

### 📝 إدارة المقالات
- ✅ محرر نصوص غني مع TipTap
- ✅ دعم الصور والروابط
- ✅ نظام المسودات والنشر
- ✅ التصنيفات والوسوم
- ✅ السلاسل (Series) لتنظيم المقالات المترابطة
- ✅ البحث المتقدم

### 📚 الكتب الأكاديمية
- ✅ إنشاء الكتب (العنوان، الوصف، الغلاف، ISBN، الناشر، اللغة) ونشرها
- ✅ فصول مرتبة مع محرر نصوص غني، وإعادة ترتيب الفصول وحذفها
- ✅ مكتبة عامة مع بحث، وصفحة كتاب بفهرس المحتويات، وقارئ فصول مع تنقل بين الفصول

### 🤖 أدوات الذكاء الاصطناعي (LLM API)
- ✅ **التلخيص التلقائي** للمقالات وفصول الكتب الطويلة (قصير/متوسط/مفصل) مع النقاط الرئيسية؛ النصوص الطويلة تُلخص على أجزاء ثم تُدمج (map-reduce)
- ✅ **استخراج المفاهيم** الأساسية مع تعريفها ودرجة أهميتها والمفاهيم المرتبطة بها
- ✅ **توليد أسئلة المراجعة** التفاعلية (اختيار من متعدد، صح/خطأ، أسئلة مفتوحة) مع التصحيح والتوضيح
- ✅ **التدقيق اللغوي** (نحو، إملاء، ترقيم) مع درجة لجودة اللغة
- ✅ **تحسين الأسلوب الأكاديمي** و**إعادة الصياغة** (paraphrasing)
- ✅ يدعم OpenAI (وأي واجهة متوافقة معه) وGoogle Gemini، مع بديل محلي يعمل دون مفتاح
- ✅ النتائج بلغة النص نفسه (التركية، الإنجليزية، العربية...)، وتخزين مؤقت للنتائج، وحد للطلبات لكل مستخدم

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

- [.NET 10.0 SDK](https://dotnet.microsoft.com/download)
- [Node.js 22+](https://nodejs.org/)
- [PostgreSQL 14+](https://www.postgresql.org/) للنشر فقط

### التثبيت

#### 1. استنساخ المستودع

```bash
git clone https://github.com/Sattuf/-ArticlesPublishingPlatform.git
cd -ArticlesPublishingPlatform
```

#### 2. التجربة المحلية السريعة

لا تحتاج PostgreSQL ولا Docker ولا حساب Google، ويكفي .NET 10 SDK وNode.js:

```powershell
.\run-local.ps1
```

افتح http://localhost:5173/login واختر حساب مدير أو كاتب أو قارئ من لوحة الدخول التجريبي.
تُحفظ البيانات في `backend/ArticlesApp.API/articles-local.db`، واحذف هذا الملف لتبدأ من جديد.
الدخول التجريبي والبيانات التجريبية يعملان في بيئة `Development` فقط، ولا وجود لهما في الإنتاج.

#### 3. إعداد المتغيرات للنشر

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env
```

عبّئ في `.env` الرئيسي: `JWT_SECRET_KEY` (32 بايت على الأقل) و`GOOGLE_CLIENT_ID` و`ADMIN_EMAIL`.
وللتشغيل دون Docker أضف `DB_CONNECTION`، وللتشغيل عبر Docker أضف `POSTGRES_PASSWORD`.
وعبّئ `VITE_GOOGLE_CLIENT_ID` في `frontend/.env` بقيمة `GOOGLE_CLIENT_ID` نفسها.

حساب Google المحدد في `ADMIN_EMAIL` يصبح مديرًا عند أول دخول، ومنه تُرقّى بقية الحسابات.
لا توجد حسابات افتراضية ولا كلمات مرور مخزنة. لا تكتب أي سر في `appsettings.json`.

#### 4. مفتاح نموذج اللغة (LLM)

أضف في `.env` واحدًا على الأقل من `OPENAI_API_KEY` أو `GEMINI_API_KEY`.
دون مفتاح تعمل الأدوات بخوارزميات محلية مبسطة، وتوضح الواجهة ذلك.
المتغيرات الاختيارية: `OPENAI_MODEL` و`OPENAI_BASE_URL` و`GEMINI_MODEL` و`AI_PROVIDER` (OpenAI أو Gemini أو Local).

#### 5. التشغيل

```bash
# الخلفية: تطبّق الترحيلات تلقائيًا عند الإقلاع، وتحتاج DB_CONNECTION
cd backend/ArticlesApp.API
dotnet run

# الواجهة
cd frontend
npm ci
npm run dev

# أو كل شيء عبر Docker
docker compose up -d --build
```

#### 6. الاختبارات

```bash
cd backend/ArticlesApp.API.Tests
dotnet test
```

---

## 📖 التوثيق

- [إعداد Google OAuth](GOOGLE_OAUTH_SETUP.md)
- [إعدادات الأمان](SECURITY_CONFIGURATION.md)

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
- **Framework**: ASP.NET Core 10.0
- **ORM**: Entity Framework Core
- **Database**: PostgreSQL
- **Authentication**: ASP.NET Identity + JWT + Google OAuth
- **AI**: OpenAI Chat Completions / Google Gemini API

### Frontend:
- **Framework**: React 18.2 + TypeScript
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
