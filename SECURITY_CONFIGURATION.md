# 🔒 Güvenlik ve Yapılandırma

Bu belge, platformdaki güvenlik önlemlerini ve üretime geçmeden önce yapılması gerekenleri özetler.

---

## ✅ Uygulamada bulunan önlemler

| Önlem | Ayrıntı |
|---|---|
| Şifre saklama | ASP.NET Identity ile özetlenerek (hash) saklanır; şifre en az 8 karakter ve bir rakam içermelidir. |
| Hesap kilitleme | 5 hatalı denemeden sonra hesap 15 dakika kilitlenir. |
| Hesap sızdırmama | Yanlış şifre ve kayıtsız e-posta için aynı yanıt verilir. |
| E-posta doğrulama | E-postayla açılan hesap, adrese gönderilen 6 haneli kod girilmeden kullanılamaz. Yalnızca `Development` ortamında SMTP ayarlı değilse atlanır. |
| Şifre sıfırlama | 6 haneli kod birkaç dakika geçerlidir, bir kez kullanılır ve önceki oturumları kapatır. 5 hatalı koddan sonra hesap için kod girişi 15 dakika durur. SMTP için `SMTP_*` ayarlanmalıdır. |
| JWT denetimi | Belirteç her istekte hesabın güncel durumuyla (aktif/pasif, rol) karşılaştırılır. |
| İstek sınırlama | IP başına dakikada: genel 300, giriş 10, yerel yapay zekâ araçları 60 istek. Ücretli LLM araçları (`/api/academic-ai`) kullanıcı başına dakikada 20 istekle sınırlıdır (`AISettings:RequestsPerMinute`). |
| XSS koruması | Makale HTML'i sunucuda temizlenir; yalnızca YouTube gömmelerine izin verilir. |
| Güvenlik başlıkları | `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`. |
| Gizli anahtarlar | Gemini anahtarı yalnızca git dışı `gemini.env` dosyasında tutulur ve URL yerine istek başlığında gönderilir. |
| Hata mesajları | Sunucu iç ayrıntıları kullanıcıya göstermez; mesajlar Türkçe veya Arapça döner. |

---

## ⚙️ CORS

Geliştirme ortamında izin verilen adresler `appsettings.Development.json` içindedir:

```json
"Cors": {
  "AllowedOrigins": [ "http://localhost:5173", "http://127.0.0.1:5173" ]
}
```

Üretimde yalnızca sitenin gerçek adresi tanımlanmalıdır:

```bash
Cors__AllowedOrigins__0=https://alanadiniz.com
```

---

## 🔑 Gizli bilgiler

Aşağıdaki değerler **asla** `appsettings.json` dosyasına veya git'e yazılmamalıdır; ortam değişkeni veya `.env` dosyası (git dışı) kullanılmalıdır:

```bash
DB_CONNECTION=Host=...;Database=ArticlesAppDb;Username=...;Password=...
JWT_SECRET_KEY=en-az-32-baytlik-rastgele-anahtar   # openssl rand -base64 48
GEMINI_API_KEY=...
GOOGLE_CLIENT_ID=...
```

---

## 🌐 HTTPS

Üretimde HTTPS zorunludur. Projedeki `Caddyfile`, Caddy ters vekil sunucusuyla Let's Encrypt sertifikasını otomatik alır.
API yalnızca Caddy üzerinden erişilebilir olmalıdır (istemci IP'si `X-Forwarded-For` başlığından okunur).

---

## 🚀 Üretim öncesi kontrol listesi

1. `Cors:AllowedOrigins` yalnızca gerçek alan adını içeriyor.
2. Site HTTPS üzerinden sunuluyor.
3. Tüm gizli bilgiler ortam değişkenlerinde; `.env` git'e eklenmemiş.
4. `ASPNETCORE_ENVIRONMENT=Production` (örnek veriler bu ortamda yoktur).
5. `ADMIN_EMAIL` ilk yöneticinin e-postasıyla ayarlanmış.
