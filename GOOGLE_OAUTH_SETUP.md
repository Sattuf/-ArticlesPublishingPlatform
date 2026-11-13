# إعداد تسجيل الدخول عبر Google

تسجيل الدخول في المنصة يتم عبر Google فقط (لا توجد كلمات مرور).
في بيئة التطوير (`Development`) تظهر أيضًا لوحة دخول تجريبي (مدير / كاتب / قارئ) لا تحتاج أي إعداد.

## 1. إنشاء Client ID في Google Cloud

1. افتح https://console.cloud.google.com وأنشئ مشروعًا (أو اختر مشروعًا موجودًا).
2. **APIs & Services → OAuth consent screen**: اختر **External**، واكتب اسم التطبيق وبريد الدعم، واحفظ.
   - ما دام التطبيق في وضع **Testing**، أضف في **Test users** حسابات Google التي ستجرّب الدخول بها.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - **Application type**: Web application
   - **Authorized JavaScript origins**: أضف عنوان الموقع كما يظهر في المتصفح، بدون مسار ولا `/` في النهاية:
     - للتشغيل المحلي: `http://localhost:5173` و `http://localhost`
     - للنشر: `https://your-domain.com`
   - **Authorized redirect URIs**: اتركها فارغة (التطبيق لا يستخدم إعادة التوجيه).
4. انسخ **Client ID** (ينتهي بـ `.apps.googleusercontent.com`). لا تحتاج **Client secret**.

## 2. ضبط المتغيرات

ملف `.env` في جذر المستودع (للخلفية):

```env
GOOGLE_CLIENT_ID=xxxxxxxx.apps.googleusercontent.com
ADMIN_EMAIL=your.account@gmail.com
```

ملف `frontend/.env` (للواجهة):

```env
VITE_GOOGLE_CLIENT_ID=xxxxxxxx.apps.googleusercontent.com
```

يجب أن تكون القيمتان متطابقتين. أعد تشغيل الخلفية والواجهة بعد التعديل،
لأن Vite يقرأ متغيرات `VITE_` عند التشغيل أو البناء فقط.

## 3. الأدوار

| الدور | كيف يُمنح | ماذا يستطيع |
|---|---|---|
| Reader (قارئ) | تلقائيًا عند أول دخول | القراءة، التعليق، أدوات الذكاء الاصطناعي (الملخص، المفاهيم، الأسئلة، استوديو AI) |
| Author (كاتب) | يرقّيه المدير من صفحة **المستخدمين** | كتابة المقالات والكتب ونشرها + أدوات الكتابة الأكاديمية |
| Admin (مدير) | الحساب المحدد في `ADMIN_EMAIL` عند أول دخول | كل ما سبق + إدارة المستخدمين والإحصائيات |

## 4. حل المشكلات

| العَرَض | السبب والحل |
|---|---|
| زر Google لا يظهر | `VITE_GOOGLE_CLIENT_ID` غير مضبوط في `frontend/.env`، أو لم تُعِد تشغيل الواجهة |
| `Error 400: origin_mismatch` أو `The given origin is not allowed` | أضف عنوان الموقع بالضبط (مع المنفذ) إلى **Authorized JavaScript origins**، وانتظر بضع دقائق |
| `Access blocked: app has not completed verification` | أضف الحساب إلى **Test users** أو انشر شاشة الموافقة |
| الخادم يرفض الدخول (401) | `GOOGLE_CLIENT_ID` في `.env` مختلف عن `VITE_GOOGLE_CLIENT_ID`، أو غير مضبوط |
| الدخول ينجح لكن لا تظهر لوحة التحكم | الحساب ما زال Reader: رقِّه إلى Author من حساب المدير |
