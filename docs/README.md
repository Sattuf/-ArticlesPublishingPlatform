# 📚 Belge Dizini

| Belge | İçerik |
|---|---|
| [README](../README.md) | Proje tanıtımı, yerel deneme, üretim kurulumu, proje yapısı |
| [Google ile giriş kurulumu](../GOOGLE_OAUTH_SETUP.md) | Google Cloud istemci kimliği ve ortam değişkenleri |
| [Güvenlik ve yapılandırma](../SECURITY_CONFIGURATION.md) | Güvenlik önlemleri, CORS, gizli bilgiler, üretim kontrol listesi |
| [PROJE.md](../PROJE.md) | Proje tanımı, mimari, API uç noktaları ve ortam değişkenleri |
| [AI_TESTS.http](../AI_TESTS.http) | Tüm yapay zekâ ve temel uç noktalar için doğrulanmış örnek istekler |
| [Ekran görüntüleri](screenshots/) | Platformun gerçek ekran görüntüleri (README içinde de gösterilir) |

## Dil desteği

- **Arayüz:** `frontend/src/i18n/` — `index.js` dil ayarlarını yapar; her bölümün metinleri `locales/tr/*.json` ve `locales/ar/*.json` dosyalarındadır.
  Yeni bir metin eklerken anahtarın her iki dilde de bulunması gerekir.
- **Sunucu:** `backend/ArticlesApp.API/Localization/` — `L.T("Türkçe", "العربية")` yardımcı metodu, isteğin `Accept-Language` başlığına göre metni seçer.
  Doğrulama mesajları `ValidationMessages` sınıfındadır.
