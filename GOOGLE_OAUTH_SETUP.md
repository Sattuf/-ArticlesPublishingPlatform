# 🔐 Google ile Giriş Kurulumu

Bu belge, platformda "Google ile giriş" özelliğinin nasıl etkinleştirileceğini açıklar.
Google ile giriş isteğe bağlıdır: yapılandırılmazsa giriş sayfasında yalnızca e-posta/şifre formu görünür.

---

## 1. Google Cloud Console'da istemci kimliği oluşturma

1. [Google Cloud Console](https://console.cloud.google.com/) adresine gidin ve bir proje oluşturun veya seçin.
2. **APIs & Services → OAuth consent screen** bölümünde onay ekranını yapılandırın.
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID** yolunu izleyin.
4. Uygulama türü olarak **Web application** seçin.
5. **Authorized JavaScript origins** alanına sitenin adreslerini ekleyin:

```
http://localhost:5173
https://alanadiniz.com
```

6. Oluşan **Client ID** değerini kopyalayın. **Client Secret gerekmez**: sunucu yalnızca Google kimlik belirtecini (ID token) doğrular.

---

## 2. Sunucu (ASP.NET Core)

Ana klasördeki `.env` dosyasına ekleyin:

```env
GOOGLE_CLIENT_ID=istemci-kimliginiz.apps.googleusercontent.com
ADMIN_EMAIL=yonetici@ornek.com
```

- Sunucu, gelen Google belirtecini `GOOGLE_CLIENT_ID` değerine karşı `Google.Apis.Auth` kütüphanesiyle doğrular.
  Hedef kitle (audience) denetimi sayesinde başka bir uygulamaya verilmiş belirteçler kabul edilmez.
- Google hesabındaki e-posta doğrulanmamışsa giriş reddedilir.
- `ADMIN_EMAIL` ile eşleşen hesap ilk girişte yönetici olur.

---

## 3. Arayüz (React)

`frontend/.env` dosyasına aynı istemci kimliğini yazın:

```env
VITE_GOOGLE_CLIENT_ID=istemci-kimliginiz.apps.googleusercontent.com
VITE_API_URL=http://localhost:5001/api
```

> ⚠️ `VITE_` ile başlayan her değer tarayıcıya ulaşır. Bu yüzden buraya hiçbir gizli bilgi (ör. Client Secret) yazılmamalıdır.

Google düğmesi, seçili arayüz dilinde (Türkçe veya Arapça) görüntülenir.

---

### Yerel denemede kısa yol

`./run-local.sh` (veya `.\run-local.ps1`) ilk çalıştırmada istemci kimliğini bir kez sorar ve git dışı `google.env` dosyasına yazar.
Aynı değer hem sunucuya (`GOOGLE_CLIENT_ID`) hem arayüze (`VITE_GOOGLE_CLIENT_ID`) verilir; `.env` dosyası düzenlemek gerekmez.
Kimliği değiştirmek veya girişi kapatmak için `google.env` dosyasını düzenleyin ya da silin.

---

## 4. Tek tıkla giriş nasıl çalışır?

1. Giriş sayfasında Google düğmesi ("Google ile devam et") ve tarayıcıda açık bir Google oturumu varsa
   sayfanın köşesinde **One Tap** penceresi ("… olarak devam et") görünür.
2. Kullanıcı tek tıklar; Google, imzalı bir kimlik belirteci (ID token, JWT) üretir.
3. Arayüz bu belirteci `POST /api/auth/google-login` uç noktasına gönderir.
4. Sunucu belirteci `Google.Apis.Auth` ile doğrular (imza, süre ve `GOOGLE_CLIENT_ID` hedef kitlesi).
5. E-posta ilk kez görülüyorsa **Okuyucu** rolüyle yeni hesap açılır; varsa mevcut hesaba bağlanır.
   Hesap Google `sub` değeriyle kalıcı olarak eşlenir, böylece aynı e-postayı başka bir Google hesabı ele geçiremez.
6. Sunucu platformun kendi JWT'sini döndürür; sonraki istekler bu belirteçle yapılır.

Şifre veya Client Secret hiçbir aşamada sunucuya ulaşmaz.

---

## 5. Deneme

1. Sunucuyu ve arayüzü başlatın (bkz. [README](README.md)).
2. http://localhost:5173/login adresini açın ve **Google ile giriş** düğmesine tıklayın.
3. Hesabınızı seçin. Okuyucular ana sayfaya, yazarlar ve yöneticiler kontrol paneline yönlendirilir.

---

## 🔍 Sorun giderme

| Belirti | Çözüm |
|---|---|
| Google düğmesi görünmüyor | `frontend/.env` (veya `google.env`) içinde istemci kimliği tanımlı mı? Değişiklikten sonra `npm run dev` yeniden başlatılmalıdır. Geliştirme ortamında giriş sayfası bu durumda bir uyarı gösterir. |
| One Tap penceresi çıkmıyor | Tarayıcıda açık bir Google oturumu olmalıdır; pencere kapatıldıysa Google bir süre yeniden göstermez. Düğme her zaman çalışır. |
| "Google ile giriş başarısız oldu" | `GOOGLE_CLIENT_ID` ile `VITE_GOOGLE_CLIENT_ID` aynı mı? Site adresi **Authorized JavaScript origins** listesinde mi? |
| CORS hatası | Site adresinin `Cors:AllowedOrigins` ayarında olduğundan emin olun (bkz. [Güvenlik ve yapılandırma](SECURITY_CONFIGURATION.md)). |
| Aynı e-postayla daha önce kayıt olunmuş | Google hesabı, aynı e-postalı mevcut hesaba otomatik olarak bağlanır. |

---

## 📚 Kaynaklar

- [Google Identity: Web için oturum açma](https://developers.google.com/identity/gsi/web)
- [@react-oauth/google](https://www.npmjs.com/package/@react-oauth/google)
- [ASP.NET Core kimlik doğrulaması](https://learn.microsoft.com/aspnet/core/security/authentication/)
