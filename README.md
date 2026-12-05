# 📚 Makale Yayın Platformu

> Yapay zekâ destekli, e-posta veya Google hesabıyla giriş yapılabilen modern bir makale yazma ve okuma platformu.
> Arayüz varsayılan olarak **Türkçe** açılır; üst menüdeki dil düğmesiyle **Arapça**ya (sağdan sola) geçilebilir.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![.NET](https://img.shields.io/badge/.NET-10.0-purple.svg)](https://dotnet.microsoft.com/)
[![React](https://img.shields.io/badge/React-18-blue.svg)](https://react.dev/)

---

## ✨ Özellikler

### 🔐 Kimlik doğrulama ve güvenlik
- E-posta ve şifreyle **kayıt ve giriş** (şifreler özetlenerek saklanır; 5 hatalı denemeden sonra hesap 15 dakika kilitlenir)
- **Google ile tek tıkla giriş** (`VITE_GOOGLE_CLIENT_ID` tanımlıysa görünür)
- JWT tabanlı oturum; her istekte hesabın güncel durumu (aktif/pasif, rol) denetlenir
- Rol sistemi: **Okuyucu (Reader)**, **Yazar (Author)**, **Yönetici (Admin)**
- İstek sınırlama: giriş uç noktalarında dakikada 10, yapay zekâ uç noktalarında dakikada 60 istek
- Makale HTML'i sunucuda temizlenir (XSS koruması); yalnızca YouTube gömmelerine izin verilir

### 📝 Makale yönetimi
- TipTap tabanlı zengin metin düzenleyici (başlıklar, listeler, bağlantılar, görseller, YouTube videoları)
- Taslak → incelemede → yayınlandı → arşivlendi iş akışı
- Kategoriler, etiketler ve makale serileri
- Sayfalama ve arama

### 🤖 Yapay zekâ
- **Gemini** ile makale özeti ve ana noktalar (anahtar yoksa yerel TextRank algoritması)
- Özet, makalenin yazıldığı dilde üretilir (Türkçe makale → Türkçe özet)
- Başlık ve etiket önerileri, okunabilirlik analizi, intihal ve içerik denetimi
- Kişiye özel öneriler, benzer makaleler, eğilim analizi

### 💬 Etkileşim ve analiz
- Yorumlar ve yanıtlar, beğeniler
- Yazar sayfaları
- Yazar için akıllı analiz paneli, yönetici için istatistik paneli

### 🌍 Çoklu dil
- Arayüz metinleri `frontend/src/i18n/locales/{tr,ar}/*.json` dosyalarındadır
- Dil seçimi tarayıcıda saklanır; Arapça seçildiğinde sayfa yönü otomatik olarak sağdan sola döner
- Sunucu, hata mesajlarını isteğin `Accept-Language` başlığına göre Türkçe (varsayılan) veya Arapça döndürür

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

- İlk çalıştırmada betik bir **Gemini API anahtarı** ister (https://aistudio.google.com/apikey) ve onu `gemini.env` dosyasına kaydeder.
  Bu dosya git'e dahil edilmez. Anahtarı değiştirmek için dosyayı silin. Anahtar girmeden Enter'a basarsanız özetleme yerel sağlayıcıyla çalışır.
- Varsayılan model `gemini-3.5-flash-lite`'tır; `AISettings__GeminiModel` ortam değişkeniyle değiştirilebilir.
- http://localhost:5173/login adresini açın. **Yeni hesap** sekmesinden kayıt olabilir veya deneme giriş panelinden yönetici, yazar ya da okuyucu hesabını seçebilirsiniz.
- Yeni hesaplar **Okuyucu** rolüyle başlar. Yazar yapmak için deneme yönetici hesabıyla girip **Kullanıcı Yönetimi** sayfasından rolü değiştirin.
- Şifre kuralı: en az 8 karakter ve en az bir rakam.
- Veriler `backend/ArticlesApp.API/articles-local.db` (SQLite) dosyasında saklanır ve yeniden başlatmada korunur. Temiz bir veritabanı için bu dosyayı silin.
- Deneme girişi ve örnek veriler yalnızca `Development` ortamında vardır; üretimde bulunmaz.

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
dotnet test
```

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
│   │   ├── Data/               # Veritabanı bağlamı ve örnek veriler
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

- [Google ile giriş kurulumu](GOOGLE_OAUTH_SETUP.md)
- [Güvenlik ve yapılandırma](SECURITY_CONFIGURATION.md)
- [Belge dizini](docs/README.md)

---

## 📝 Lisans

Bu proje [MIT Lisansı](LICENSE) ile lisanslanmıştır.

## 👤 Geliştirici

- [Sattuf](https://github.com/Sattuf)
