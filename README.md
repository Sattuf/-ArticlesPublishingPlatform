# 📝 منصة نشر المقالات - Articles Publishing Platform

منصة متكاملة لنشر وإدارة المقالات مبنية بـ ASP.NET Core و React.

## 🎯 المميزات الرئيسية

### للمستخدمين
- ✅ تسجيل دخول وإنشاء حساب آمن
- ✅ قراءة المقالات المنشورة
- ✅ التعليق على المقالات
- ✅ الإعجاب بالمقالات

### للكتّاب (Authors)
- ✅ محرر نصوص غني (TipTap) مع دعم Markdown
- ✅ رفع الصور مباشرة في المحرر
- ✅ حفظ المسودات
- ✅ إدارة المقالات (إنشاء، تعديل، حذف)
- ✅ حالات المقالات (مسودة، قيد المراجعة، منشور، مؤرشف)
- ✅ إحصائيات المشاهدات والتفاعلات

### للمديرين (Admins)
- ✅ إدارة المستخدمين (تغيير الأدوار، تفعيل/تعطيل الحسابات)
- ✅ مراجعة ونشر المقالات
- ✅ سجل التدقيق (Audit Logs)
- ✅ صلاحيات كاملة على المحتوى

## 🏗️ البنية التقنية

### Backend (ASP.NET Core 8)
- **Framework**: ASP.NET Core Web API
- **ORM**: Entity Framework Core
- **Database**: PostgreSQL (أو SQL Server)
- **Authentication**: ASP.NET Core Identity + JWT
- **Documentation**: Swagger/OpenAPI

### Frontend (React + Vite)
- **Framework**: React 18
- **Build Tool**: Vite
- **State Management**: Redux Toolkit
- **Routing**: React Router v6
- **Styling**: Tailwind CSS
- **Editor**: TipTap
- **Icons**: Lucide React

## 🚀 البدء السريع

### المتطلبات
- .NET 8.0 SDK
- Node.js 18+
- PostgreSQL (أو SQL Server)
- Docker (اختياري)

### التشغيل باستخدام Docker

```bash
# استنساخ المشروع
git clone <repository-url>
cd test1

# تشغيل جميع الخدمات
docker-compose up -d

# الوصول للتطبيق
# Frontend: http://localhost:5173
# Backend API: http://localhost:5001
# Swagger: http://localhost:5001/swagger
```

### التشغيل اليدوي

#### Backend

```bash
cd backend/ArticlesApp.API

# نسخ ملف الإعدادات وتحديث البيانات
cp appsettings.example.json appsettings.json
# قم بتحديث ConnectionStrings و JwtSettings في appsettings.json

# تطبيق Migrations
dotnet ef migrations add InitialCreate
dotnet ef database update

# تشغيل API
dotnet run
```

#### Frontend

```bash
cd frontend

# تثبيت الحزم
npm install

# تشغيل التطبيق
npm run dev
```

## 📚 الحسابات الافتراضية

> ⚠️ **تحذير أمني**: الحسابات التالية للتطوير فقط. يجب تغيير كلمات المرور في بيئة الإنتاج!

بعد تشغيل التطبيق لأول مرة:

**مدير النظام (Admin)**
- Email: `admin@articlesapp.com`
- Password: `Admin@123`

**كاتب (Author)**
- Email: `author@articlesapp.com`
- Password: `Author@123`

## 📖 الوثائق

- [Backend README](./backend/README.md)
- [Frontend README](./frontend/README.md)
- [API Documentation](http://localhost:5001/swagger) (بعد التشغيل)

## 🗂️ هيكل المشروع

```
test1/
├── backend/
│   └── ArticlesApp.API/
│       ├── Controllers/      # API Controllers
│       ├── Services/        # Business Logic
│       ├── Models/          # Domain Entities
│       ├── DTOs/            # Data Transfer Objects
│       ├── Data/            # DbContext & Migrations
│       └── Program.cs       # App Configuration
├── frontend/
│   └── src/
│       ├── components/      # React Components
│       ├── pages/          # Pages
│       ├── store/          # Redux Store
│       ├── services/       # API Services
│       └── App.jsx         # Main App
├── docker-compose.yml      # Docker Configuration
└── .github/
    └── workflows/
        └── ci-cd.yml       # CI/CD Pipeline
```

## 🔐 الأمان

- JWT Bearer Authentication
- Role-based Authorization (Admin, Author, Reader)
- Password Hashing (ASP.NET Core Identity)
- HTTPS Enforcement
- File Upload Validation
- XSS Protection
- CORS Configuration

## 🧪 الاختبار

### Backend Tests
```bash
cd backend/ArticlesApp.API
dotnet test
```

### Frontend Tests
```bash
cd frontend
npm run test
```

## 📦 النشر

### باستخدام Docker
```bash
docker-compose -f docker-compose.prod.yml up -d
```

### يدوياً
1. بناء Backend: `dotnet publish -c Release`
2. بناء Frontend: `npm run build`
3. نشر على الخادم المفضل

## 🛠️ التطوير

### إضافة Migration جديد
```bash
cd backend/ArticlesApp.API
dotnet ef migrations add MigrationName
dotnet ef database update
```

### إضافة صفحة جديدة
1. أنشئ component في `frontend/src/pages/`
2. أضف route في `App.jsx`

## 📝 خارطة الطريق

- [x] المصادقة والتخويل
- [x] CRUD للمقالات
- [x] محرر نصوص غني
- [x] التعليقات والتفاعلات
- [x] لوحة إدارة المستخدمين
- [ ] البحث المتقدم (ElasticSearch)
- [ ] الإشعارات الفورية
- [ ] التصنيفات المتقدمة
- [ ] تصدير المقالات (PDF)
- [ ] الإحصائيات التفصيلية

## 🤝 المساهمة

المساهمات مرحب بها! يرجى:
1. Fork المشروع
2. إنشاء branch للميزة (`git checkout -b feature/AmazingFeature`)
3. Commit التغييرات (`git commit -m 'Add some AmazingFeature'`)
4. Push للـ branch (`git push origin feature/AmazingFeature`)
5. فتح Pull Request

## 📄 الترخيص

هذا المشروع مرخص تحت رخصة MIT - انظر ملف [LICENSE](LICENSE) للتفاصيل.

Copyright (c) 2024 Sattuf Muhammed Hayr

## 📧 التواصل

للأسئلة والدعم، يرجى فتح issue في المستودع.

---

**صُنع بـ ❤️ باستخدام ASP.NET Core و React**
