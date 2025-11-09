# Content Security Policy (CSP) - معلومات

## ℹ️ ما هو CSP؟

Content Security Policy هو طبقة أمان إضافية تساعد في منع هجمات XSS (Cross-Site Scripting) وحقن الأكواد الضارة.

## ⚠️ التحذير الذي تراه

```
Content Security Policy blocks the use of 'eval' in JavaScript
```

هذا تحذير **طبيعي في بيئة التطوير** ولا يؤثر على عمل التطبيق.

## 🔧 الحل المطبق

تم إضافة CSP مناسب في `index.html`:

```html
<meta http-equiv="Content-Security-Policy" content="
  default-src 'self'; 
  script-src 'self' 'unsafe-eval' 'unsafe-inline'; 
  style-src 'self' 'unsafe-inline'; 
  img-src 'self' data: blob: http://localhost:5001; 
  connect-src 'self' http://localhost:5001; 
  font-src 'self' data:;
">
```

### شرح التكوين:

- **`default-src 'self'`**: السماح بالموارد من نفس المصدر فقط
- **`script-src 'self' 'unsafe-eval' 'unsafe-inline'`**: 
  - `'unsafe-eval'`: للسماح بـ eval() (مطلوب لـ Vite في التطوير)
  - `'unsafe-inline'`: للسماح بـ inline scripts
- **`style-src 'self' 'unsafe-inline'`**: للسماح بـ inline styles
- **`img-src 'self' data: blob: http://localhost:5001`**: للصور من المصدر والـ API
- **`connect-src 'self' http://localhost:5001`**: للاتصال بالـ API
- **`font-src 'self' data:`**: للخطوط

## 🚀 للإنتاج (Production)

عند النشر للإنتاج، يجب تشديد CSP:

```html
<meta http-equiv="Content-Security-Policy" content="
  default-src 'self'; 
  script-src 'self'; 
  style-src 'self' 'unsafe-inline'; 
  img-src 'self' data: blob: https://your-api-domain.com; 
  connect-src 'self' https://your-api-domain.com; 
  font-src 'self' data:;
">
```

**ملاحظة**: إزالة `'unsafe-eval'` و `'unsafe-inline'` من `script-src` في الإنتاج.

## ✅ هل يجب القلق؟

**لا!** هذا التحذير:
- ✅ طبيعي في بيئة التطوير
- ✅ لا يؤثر على عمل التطبيق
- ✅ Vite يحتاج `eval()` للـ Hot Module Replacement (HMR)
- ✅ في الإنتاج، Vite يبني الكود بدون `eval()`

## 🔒 الأمان

التكوين الحالي آمن للتطوير. للإنتاج:
1. استخدم CSP أكثر صرامة
2. أزل `'unsafe-eval'` و `'unsafe-inline'`
3. استخدم nonces أو hashes للـ inline scripts
4. استخدم HTTPS فقط

## 📚 مزيد من المعلومات

- [MDN - Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/CSP)
- [Vite Security](https://vitejs.dev/guide/features.html#security)
