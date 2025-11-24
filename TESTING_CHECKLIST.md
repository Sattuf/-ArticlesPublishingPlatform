# ✅ قائمة الاختبار - Testing Checklist

## 🔍 نظرة عامة

هذا المستند يحتوي على قائمة شاملة لاختبار جميع التغييرات المطبقة في الإصدار 1.2.0.

---

## 🔐 اختبارات المصادقة

### 1. تسجيل الدخول عبر Google OAuth

#### الخطوات:
1. [ ] افتح صفحة `/login`
2. [ ] انقر على زر "تسجيل الدخول عبر Google"
3. [ ] اختر حساب Google
4. [ ] تحقق من التوجيه إلى `/dashboard`
5. [ ] تحقق من عرض اسم المستخدم في الواجهة

#### النتائج المتوقعة:
- ✅ يتم تسجيل الدخول بنجاح
- ✅ يتم إنشاء JWT Token
- ✅ يتم حفظ بيانات المستخدم في localStorage
- ✅ يتم التوجيه إلى Dashboard

#### اختبار قاعدة البيانات:
```sql
SELECT 
    Email, 
    DisplayName, 
    OAuthProvider, 
    OAuthProviderId, 
    IsOAuthUser, 
    HasPassword,
    EmailConfirmed
FROM AspNetUsers
WHERE Email = 'your-google-email@gmail.com';
```

**النتائج المتوقعة:**
- `OAuthProvider` = "Google"
- `OAuthProviderId` = Google User ID
- `IsOAuthUser` = true
- `HasPassword` = false
- `EmailConfirmed` = true

---

### 2. تسجيل الدخول التقليدي (للتأكد من عدم التأثر)

#### الخطوات:
1. [ ] افتح صفحة `/register`
2. [ ] أدخل بيانات التسجيل (اسم، بريد Gmail، كلمة مرور)
3. [ ] انقر على "إنشاء حساب"
4. [ ] تحقق من رسالة "يرجى التحقق من بريدك الإلكتروني"
5. [ ] افتح البريد الإلكتروني وانقر على رابط التفعيل
6. [ ] حاول تسجيل الدخول بالبريد وكلمة المرور

#### النتائج المتوقعة:
- ✅ يتم إنشاء الحساب بنجاح
- ✅ يتم إرسال بريد التفعيل
- ✅ يتم تفعيل الحساب بعد النقر على الرابط
- ✅ يتم تسجيل الدخول بنجاح

#### اختبار قاعدة البيانات:
```sql
SELECT 
    Email, 
    DisplayName, 
    OAuthProvider, 
    IsOAuthUser, 
    HasPassword,
    EmailConfirmed
FROM AspNetUsers
WHERE Email = 'your-traditional-email@gmail.com';
```

**النتائج المتوقعة:**
- `OAuthProvider` = NULL
- `IsOAuthUser` = false
- `HasPassword` = true
- `EmailConfirmed` = true (بعد التفعيل)

---

### 3. تعيين كلمة مرور لمستخدمي Google

#### الخطوات:
1. [ ] سجل الدخول عبر Google
2. [ ] انتقل إلى `/set-password`
3. [ ] أدخل كلمة مرور جديدة
4. [ ] أدخل تأكيد كلمة المرور
5. [ ] انقر على "تعيين كلمة المرور"
6. [ ] سجل الخروج
7. [ ] حاول تسجيل الدخول بالبريد الإلكتروني وكلمة المرور الجديدة

#### النتائج المتوقعة:
- ✅ يتم تعيين كلمة المرور بنجاح
- ✅ يتم التوجيه إلى `/profile`
- ✅ يمكن تسجيل الدخول بالطريقة التقليدية

#### اختبار قاعدة البيانات:
```sql
SELECT 
    Email, 
    HasPassword,
    PasswordHash
FROM AspNetUsers
WHERE Email = 'your-google-email@gmail.com';
```

**النتائج المتوقعة:**
- `HasPassword` = true
- `PasswordHash` != NULL

---

### 4. استعادة كلمة المرور (للتأكد من عدم التأثر)

#### الخطوات:
1. [ ] افتح صفحة `/forgot-password`
2. [ ] أدخل البريد الإلكتروني
3. [ ] انقر على "إرسال رابط إعادة التعيين"
4. [ ] افتح البريد الإلكتروني وانقر على الرابط
5. [ ] أدخل كلمة مرور جديدة
6. [ ] حاول تسجيل الدخول بكلمة المرور الجديدة

#### النتائج المتوقعة:
- ✅ يتم إرسال بريد إعادة التعيين
- ✅ يتم تغيير كلمة المرور بنجاح
- ✅ يمكن تسجيل الدخول بكلمة المرور الجديدة

---

## 🔄 اختبارات التكامل

### 5. ربط حساب Google بحساب تقليدي موجود

#### السيناريو: مستخدم مسجل بالطريقة التقليدية يحاول تسجيل الدخول عبر Google بنفس البريد

#### الخطوات:
1. [ ] أنشئ حساباً بالطريقة التقليدية بـ `test@gmail.com`
2. [ ] فعّل الحساب عبر البريد الإلكتروني
3. [ ] سجل الخروج
4. [ ] حاول تسجيل الدخول عبر Google بنفس البريد `test@gmail.com`

#### النتائج المتوقعة:
- ✅ يتم ربط حساب Google بالحساب الموجود
- ✅ يتم تحديث `OAuthProvider` و `OAuthProviderId`
- ✅ يتم تسجيل الدخول بنجاح

#### اختبار قاعدة البيانات:
```sql
SELECT 
    Email, 
    OAuthProvider, 
    OAuthProviderId, 
    IsOAuthUser, 
    HasPassword
FROM AspNetUsers
WHERE Email = 'test@gmail.com';
```

**النتائج المتوقعة:**
- `OAuthProvider` = "Google"
- `OAuthProviderId` != NULL
- `IsOAuthUser` = true
- `HasPassword` = true (لأن الحساب كان تقليدياً أصلاً)

---

## 🛡️ اختبارات الأمان

### 6. التحقق من Google ID Token

#### الاختبار: محاولة إرسال token مزيف

#### الخطوات:
1. [ ] افتح Developer Tools
2. [ ] أرسل POST request إلى `/api/auth/google-login` مع token مزيف:
   ```javascript
   fetch('http://localhost:5001/api/auth/google-login', {
     method: 'POST',
     headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({ idToken: 'fake-token-12345' })
   })
   ```

#### النتائج المتوقعة:
- ✅ يتم رفض الطلب
- ✅ رسالة خطأ: "Invalid Google token"
- ✅ لا يتم إنشاء حساب

---

### 7. حماية endpoint `/api/auth/set-password`

#### الاختبار: محاولة تعيين كلمة مرور لمستخدم تقليدي

#### الخطوات:
1. [ ] سجل الدخول بحساب تقليدي
2. [ ] احصل على userId من localStorage
3. [ ] أرسل POST request إلى `/api/auth/set-password`:
   ```javascript
   fetch('http://localhost:5001/api/auth/set-password', {
     method: 'POST',
     headers: { 
       'Content-Type': 'application/json',
       'Authorization': 'Bearer ' + localStorage.getItem('token')
     },
     body: JSON.stringify({ 
       userId: 'user-id-here', 
       newPassword: 'NewPassword123!' 
     })
   })
   ```

#### النتائج المتوقعة:
- ✅ يتم رفض الطلب
- ✅ رسالة خطأ: "This endpoint is only for OAuth users"

---

## 🎨 اختبارات الواجهة

### 8. عرض زر Google في صفحة تسجيل الدخول

#### الخطوات:
1. [ ] افتح `/login`
2. [ ] تحقق من وجود زر "تسجيل الدخول عبر Google"
3. [ ] تحقق من أن الزر يحتوي على شعار Google
4. [ ] تحقق من أن الزر يعمل عند النقر

#### النتائج المتوقعة:
- ✅ الزر موجود وواضح
- ✅ التصميم متناسق مع باقي الواجهة
- ✅ يفتح نافذة Google OAuth عند النقر

---

### 9. صفحة تعيين كلمة المرور

#### الخطوات:
1. [ ] سجل الدخول عبر Google
2. [ ] انتقل إلى `/set-password`
3. [ ] تحقق من عرض الصفحة بشكل صحيح
4. [ ] تحقق من وجود رسالة توضيحية
5. [ ] تحقق من validation على حقول كلمة المرور

#### النتائج المتوقعة:
- ✅ الصفحة تعرض بشكل صحيح
- ✅ الرسالة التوضيحية واضحة
- ✅ Validation يعمل بشكل صحيح

---

## 📊 اختبارات قاعدة البيانات

### 10. التحقق من Migration

#### الخطوات:
1. [ ] تحقق من تطبيق migration `AddOAuthFields`
2. [ ] تحقق من وجود الأعمدة الجديدة في جدول `AspNetUsers`

#### الأوامر:
```sql
-- التحقق من الأعمدة
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'AspNetUsers'
AND column_name IN ('OAuthProvider', 'OAuthProviderId', 'IsOAuthUser', 'HasPassword');
```

#### النتائج المتوقعة:
- ✅ `OAuthProvider` (text, nullable)
- ✅ `OAuthProviderId` (text, nullable)
- ✅ `IsOAuthUser` (boolean, not null, default: false)
- ✅ `HasPassword` (boolean, not null, default: true)

---

### 11. التحقق من البيانات الافتراضية للمستخدمين الحاليين

#### الخطوات:
1. [ ] تحقق من أن المستخدمين الحاليين لديهم قيم افتراضية صحيحة

#### الأوامر:
```sql
SELECT 
    COUNT(*) as TotalUsers,
    SUM(CASE WHEN IsOAuthUser = false THEN 1 ELSE 0 END) as TraditionalUsers,
    SUM(CASE WHEN IsOAuthUser = true THEN 1 ELSE 0 END) as OAuthUsers,
    SUM(CASE WHEN HasPassword = true THEN 1 ELSE 0 END) as UsersWithPassword
FROM AspNetUsers;
```

#### النتائج المتوقعة:
- ✅ جميع المستخدمين الحاليين: `IsOAuthUser` = false
- ✅ جميع المستخدمين الحاليين: `HasPassword` = true

---

## 🔧 اختبارات التوافق

### 12. التوافق مع المتصفحات

#### الخطوات:
1. [ ] اختبر على Chrome
2. [ ] اختبر على Firefox
3. [ ] اختبر على Safari
4. [ ] اختبر على Edge

#### النتائج المتوقعة:
- ✅ يعمل بشكل صحيح على جميع المتصفحات
- ✅ لا توجد أخطاء في Console

---

### 13. التوافق مع الأجهزة المحمولة

#### الخطوات:
1. [ ] افتح الموقع على جهاز محمول
2. [ ] جرب تسجيل الدخول عبر Google
3. [ ] تحقق من responsive design

#### النتائج المتوقعة:
- ✅ الواجهة responsive
- ✅ زر Google يعمل على الأجهزة المحمولة
- ✅ تجربة مستخدم سلسة

---

## 📝 ملخص النتائج

### ✅ الاختبارات الناجحة:
- [ ] تسجيل الدخول عبر Google
- [ ] تسجيل الدخول التقليدي
- [ ] تعيين كلمة مرور لمستخدمي Google
- [ ] استعادة كلمة المرور
- [ ] ربط حساب Google بحساب موجود
- [ ] التحقق من Google ID Token
- [ ] حماية endpoints
- [ ] عرض الواجهة
- [ ] Migration قاعدة البيانات
- [ ] التوافق مع المتصفحات
- [ ] التوافق مع الأجهزة المحمولة

### ❌ الاختبارات الفاشلة:
- (لا يوجد - سيتم تحديثها بعد الاختبار الفعلي)

### ⚠️ ملاحظات:
- (سيتم إضافة أي ملاحظات بعد الاختبار الفعلي)

---

**تاريخ الاختبار:** 24 نوفمبر 2025  
**المختبر:** Manus AI Agent  
**الإصدار المختبر:** 1.2.0
