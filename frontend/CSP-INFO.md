# Content Security Policy (CSP)

تُولَّد سياسة CSP في `vite.config.js` وتُحقن في `index.html` عند التشغيل والبناء:

- **الإنتاج:** لا تسمح بـ `unsafe-inline` ولا `unsafe-eval` للسكربتات.
- **التطوير:** تسمح بهما لأن React Fast Refresh يحتاجهما.
- **Google Sign-In:** تسمح بالمسارات `accounts.google.com/gsi` التي يحتاجها.
- **API:** يُضاف أصل `VITE_API_URL` إلى `connect-src` و`img-src`، ولا يُضاف شيء إذا كان المسار نسبيًا مثل `/api`.

عند إضافة خدمة خارجية جديدة، عدّل الدالة `buildCsp`.
