# 📚 Varak · Akademik Yayın Platformu

> Yapay zekâ destekli, e-posta veya Google hesabıyla giriş yapılabilen modern bir makale yazma ve okuma platformu.
> Arayüz varsayılan olarak **Türkçe** açılır; üst menüdeki dil düğmesiyle **Arapça**ya (sağdan sola) geçilebilir.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![.NET](https://img.shields.io/badge/.NET-10.0-purple.svg)](https://dotnet.microsoft.com/)
[![React](https://img.shields.io/badge/React-18-blue.svg)](https://react.dev/)

---

## ✨ Özellikler

### 🔐 Kimlik doğrulama ve güvenlik
- E-posta ve şifreyle **kayıt ve giriş** (şifreler özetlenerek saklanır; 5 hatalı denemeden sonra hesap 15 dakika kilitlenir)
- **Google ile tek tıkla giriş**: "Google ile devam et" düğmesi ve tarayıcıda açık Google oturumu için **One Tap** penceresi.
  İlk girişte hesap otomatik açılır; kurulum için [GOOGLE_OAUTH_SETUP.md](GOOGLE_OAUTH_SETUP.md)
- JWT tabanlı oturum; her istekte hesabın güncel durumu (aktif/pasif, rol) denetlenir
- Rol sistemi: **Okuyucu (Reader)**, **Yazar (Author)**, **Yönetici (Admin)**
- İstek sınırlama: giriş uç noktalarında dakikada 10, yerel yapay zekâ araçlarında dakikada 60 istek (IP başına);
  ücretli LLM araçlarında kullanıcı başına dakikada 20 istek
- Makale HTML'i sunucuda temizlenir (XSS koruması); yalnızca YouTube gömmelerine izin verilir

### 📝 Makale ve kitap yönetimi
- TipTap tabanlı zengin metin düzenleyici (başlıklar, listeler, bağlantılar, görseller, YouTube videoları)
- Taslak → incelemede → yayınlandı → arşivlendi iş akışı; kategoriler, etiketler ve makale serileri
- **Kitaplar**: sıralı bölümler, içindekiler tablosu, bölümler arası gezinmeli okuyucu ve kitap/bölüm editörü

### 🤖 Akademik yapay zekâ araçları (Gemini / OpenAI)
- **Özet + ana noktalar** (kısa / orta / ayrıntılı); uzun metinler parçalanıp birleştirilir (map-reduce)
- **Anahtar kavramlar** (tanım, önem derecesi, ilişkili kavramlar) ve **etkileşimli tekrar soruları** (çoktan seçmeli, doğru/yanlış, açık uçlu; anında puanlama)
- **Dil bilgisi denetimi, üslup iyileştirme ve yeniden yazım**; sonuç tek tıkla editördeki metnin yerine konur
- Sonuçlar metnin kendi dilinde üretilir; aynı istek önbellekten döner
- Gemini yoğunsa önce yedek modele, o da yanıt vermezse **yerel algoritmalara** (TextRank vb.) geçilir; arayüz hangi sağlayıcının kullanıldığını gösterir
- Ayrıca: başlık/etiket önerileri, okunabilirlik analizi, intihal ve içerik denetimi, kişiye özel ve benzer makale önerileri

### 💬 Etkileşim ve analiz
- Yorumlar ve yanıtlar, beğeniler, yazar sayfaları
- Yazar için akıllı analiz paneli, yönetici için kullanıcı yönetimi ve istatistik paneli

### 🌍 Çoklu dil
- Arayüz metinleri `frontend/src/i18n/locales/{tr,ar}/*.json` dosyalarındadır
- Dil seçimi tarayıcıda saklanır; Arapça seçildiğinde sayfa yönü otomatik olarak sağdan sola döner
- Sunucu, hata mesajlarını isteğin `Accept-Language` başlığına göre Türkçe (varsayılan) veya Arapça döndürür

---

## 🖼️ Ekran görüntüleri

Görüntüler platformun yerelde çalışan sürümünden alınmıştır. Arayüz **Varak** kimliğiyle yenilendi (*varak*: kitabın yaprağı, sayfası): ana sayfada her tüy bir eserdir (uzunluğu okuma süresi), okuma sayfalarında ilerleme çubuğu, içindekiler ve kalan süre ile gündüz / gece / kâğıt kipleri, kütüphanede başlıktan üretilen mozaik kapaklar vardır. Menü dört bölümden oluşur: Keşfet, Makaleler, Kitaplar, Stüdyo.

> 05–08 numaralı görüntüler gerçek Gemini yanıtlarını gösterir ve yeni renklerden önce alınmıştır; diğerleri yeni arayüzdendir.

| Ana sayfa (tüy: her tüy bir eser) | Giriş (e-posta veya Google ile tek tık) |
|---|---|
| ![Ana sayfa](docs/screenshots/01-ana-sayfa.png) | ![Giriş](docs/screenshots/02-giris-google.png) |

| Makale editörü | Yayımlanan makale |
|---|---|
| ![Editör](docs/screenshots/03-editor.png) | ![Makale](docs/screenshots/04-makale.png) |

**Makalenin altında Akıllı Okuma Asistanı:** özet ve ana noktalar, kavramlar, tekrar soruları

| Özet | Kavramlar | Tekrar soruları |
|---|---|---|
| ![Özet](docs/screenshots/05-ozet.png) | ![Kavramlar](docs/screenshots/06-kavramlar.png) | ![Sorular](docs/screenshots/07-sorular.png) |

| Yapay zekâ stüdyosu: dil bilgisi denetimi | Kütüphane |
|---|---|
| ![Stüdyo](docs/screenshots/08-ai-studyo-dil-bilgisi.png) | ![Kitaplar](docs/screenshots/09-kitaplar.png) |

| Kitap bölümü okuyucu (kâğıt kipi) | Stüdyo: yazar paneli |
|---|---|
| ![Bölüm](docs/screenshots/10-bolum-okuyucu.png) | ![Panel](docs/screenshots/11-yazar-paneli.png) |

| Yönetici istatistikleri | Arapça arayüz (sağdan sola, gece kipi) | Mobil |
|---|---|---|
| ![İstatistik](docs/screenshots/12-yonetici-istatistik.png) | ![Arapça](docs/screenshots/13-arapca-arayuz.png) | ![Mobil](docs/screenshots/14-mobil.png) |

---

## 🚀 Hızlı başlangıç (yerel deneme)

PostgreSQL, Docker veya Google hesabı gerekmez; yalnızca **.NET 10 SDK** ve **Node.js 22+** yeterlidir.

```powershell
# Windows
.\run-local.ps1
```

```bash
# macOS / Linux
./run-local.sh
```

- İlk çalıştırmada betik bir **Gemini API anahtarı** ve isteğe bağlı olarak **Google istemci kimliği** ister (https://aistudio.google.com/apikey) ve bunları `gemini.env` / `google.env` dosyalarına kaydeder.
  Bu dosyalar git'e dahil edilmez. Anahtarı değiştirmek için dosyayı silin. Anahtar girmeden Enter'a basarsanız özetleme yerel sağlayıcıyla çalışır.
- Varsayılan model `gemini-3.5-flash-lite`'tır; `GEMINI_MODEL` ortam değişkeniyle değiştirilebilir. Ana model yoğunluk nedeniyle (503/429) yanıt vermezse bir kez `GEMINI_FALLBACK_MODEL` (varsayılan `gemini-3.1-flash-lite`) denenir; o da başarısız olursa yerel algoritmaya geçilir.
- http://localhost:5173/login adresini açın. **Yeni hesap** sekmesinden kayıt olun veya Google ile giriş yapın.
- Yeni hesaplar **Okuyucu** rolüyle başlar. `ADMIN_EMAIL` adresiyle giriş yapan hesap yönetici olur ve **Kullanıcı Yönetimi** sayfasından diğer rolleri değiştirir.
- Hesap doğrulama ve **Şifremi unuttum** e-postaları için kök klasörde git dışı bir `local.env` dosyası oluşturun (Gmail'de normal şifre değil, [uygulama şifresi](https://myaccount.google.com/apppasswords) gerekir):

  ```env
  ADMIN_EMAIL=siz@gmail.com
  SMTP_HOST=smtp.gmail.com
  SMTP_PORT=587
  SMTP_USER=siz@gmail.com
  SMTP_PASSWORD=uygulamasifresi
  ```

  SMTP ayarlıysa yeni hesaplar e-posta doğrulaması ister. Yerelde SMTP yoksa doğrulama atlanır ve şifre sıfırlama kullanılamaz.
- Şifre kuralı: en az 8 karakter ve en az bir rakam.
- Veriler `backend/ArticlesApp.API/articles-local.db` (SQLite) dosyasında saklanır ve yeniden başlatmada korunur. Temiz bir veritabanı için bu dosyayı silin.
- Örnek veriler yalnızca `Development` ortamında vardır; üretimde bulunmaz.
- Örnek içerik: Türkçe, Arapça ve İngilizce üç kitap (her biri yaklaşık 20 sayfa) ile 15 makale, `backend/ArticlesApp.API/Data/SampleContent/` altındaki Markdown dosyalarından "Deneme Yazar" hesabına yüklenir. `DevTools:SeedSampleData` ile açılıp kapatılır; aynı içerik ikinci kez eklenmez.

---

## 🏭 Üretim kurulumu

### 1. Ortam değişkenleri

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env
```

`.env` içinde doldurulacaklar: `JWT_SECRET_KEY` (en az 32 bayt), `GOOGLE_CLIENT_ID`, `ADMIN_EMAIL`.
Docker olmadan çalıştırmak için `DB_CONNECTION`, Docker ile çalıştırmak için `POSTGRES_PASSWORD` ekleyin.
`frontend/.env` içindeki `VITE_GOOGLE_CLIENT_ID` değeri `GOOGLE_CLIENT_ID` ile aynı olmalıdır.

`ADMIN_EMAIL` ile belirtilen hesap ilk girişte (e-posta veya Google ile) yönetici olur; diğer hesaplar oradan yükseltilir.
Varsayılan hesap veya kayıtlı şifre yoktur. `appsettings.json` içine hiçbir gizli bilgi yazmayın.

### 2. Çalıştırma

```bash
# Sunucu: veritabanı geçişlerini açılışta otomatik uygular (DB_CONNECTION gerekir)
cd backend/ArticlesApp.API
dotnet run

# Arayüz
cd frontend
npm ci
npm run dev

# veya her şey Docker ile
docker compose up -d --build
```

### 3. Testler

```bash
cd backend/ArticlesApp.API.Tests
dotnet test                      # 101 test

cd frontend
npm run lint && npm run build    # ESLint + TypeScript + derleme
```

Örnek API istekleri: [AI_TESTS.http](AI_TESTS.http).

---

## 🏗️ Proje yapısı

```
ArticlesPublishingPlatform/
├── backend/
│   ├── ArticlesApp.API/
│   │   ├── Controllers/        # API denetleyicileri (uç noktalar)
│   │   ├── Services/           # İş mantığı
│   │   ├── AI/                 # Yapay zekâ servisleri ve sağlayıcıları (Gemini, yerel)
│   │   ├── Localization/       # Türkçe/Arapça sunucu mesajları
│   │   ├── Models/             # Veri modelleri (EF Core varlıkları)
│   │   ├── DTOs/               # Veri aktarım nesneleri
│   │   ├── Data/               # Veritabanı bağlamı ve örnek veriler (SampleContent/: örnek kitap ve makaleler)
│   │   ├── Migrations/         # PostgreSQL geçişleri
│   │   └── Middleware/         # Hata yakalama ara katmanı
│   └── ArticlesApp.API.Tests/  # xUnit entegrasyon testleri
├── frontend/
│   └── src/
│       ├── components/         # React bileşenleri
│       ├── pages/              # Sayfalar
│       ├── i18n/               # Çeviri altyapısı ve dil dosyaları (tr, ar)
│       ├── services/           # API istemcileri
│       ├── store/              # Redux durum yönetimi
│       └── constants/          # Sabitler
└── docs/                       # Belgeler
```

---

## 🛠️ Kullanılan teknolojiler

**Sunucu:** ASP.NET Core 10, Entity Framework Core (yerelde SQLite, üretimde PostgreSQL), ASP.NET Identity + JWT + Google OAuth, xUnit

**Arayüz:** React 18, Vite, Redux Toolkit, React Router, Tailwind CSS, TipTap, Axios, i18next

**Altyapı:** Docker, Caddy (ters vekil sunucu)

---

## 📖 Belgeler

- [Proje tanımı, mimari ve API uç noktaları](PROJE.md)
- [Google ile giriş kurulumu](GOOGLE_OAUTH_SETUP.md)
- [Güvenlik ve yapılandırma](SECURITY_CONFIGURATION.md)
- [Belge dizini](docs/README.md)

---

## 📝 Lisans

Bu proje [MIT Lisansı](LICENSE) ile lisanslanmıştır.

## 👤 Geliştirici

- [Sattuf](https://github.com/Sattuf)
