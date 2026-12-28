# LLM Destekli Akademik Makale ve Kitap Yayın Platformu

## Proje Özeti

Bu proje, akademik makale ve kitapların yönetimini sağlayan, okuyucu ve yazarlara büyük dil modelleri (LLM API) entegrasyonu ile akıllı araçlar sunan web tabanlı bir platformdur.

Yazarlar makale ve kitap (bölümlerden oluşan) yayımlayabilir; okuyucular bu içerikleri okurken yapay zekâ destekli özet, kavram ve soru araçlarını kullanabilir; yazarlar ise metinlerini akademik dil ve üslup açısından iyileştirebilir.

## Temel Özellikler ve LLM API Kullanımı

### 1. Otomatik Özetleme
- Makaleler ve kitap bölümleri için **kısa / orta / ayrıntılı** özet ve ana noktalar.
- Uzun metinler (ör. kitap bölümleri) parçalara ayrılır, her parça ayrı özetlenir ve özetler tek bir tutarlı özette birleştirilir (**map-reduce**). 200.000 karaktere kadar metin desteklenir.
- Özet, metnin kendi dilinde üretilir (Türkçe, İngilizce, Arapça...).

### 2. Kavram Çıkarımı ve Soru Üretimi
- Metindeki **anahtar kavramlar**: tanım, önem derecesi (1–5) ve ilişkili kavramlar; ayrıca dizinleme için anahtar kelimeler.
- İçeriğe dayalı **etkileşimli kontrol soruları**: çoktan seçmeli, doğru/yanlış ve açık uçlu; zorluk seviyesi (kolay/orta/zor) seçilebilir.
- Okuyucu soruları sayfada çözer; cevaplar anında puanlanır ve her soru için açıklama gösterilir. Açık uçlu sorularda örnek cevap görüntülenir.

### 3. Akademik Dil ve Stil Düzenleme
- **Dil bilgisi kontrolü:** dil bilgisi, yazım ve noktalama hataları; her düzeltme için açıklama ve 0–100 arası dil kalitesi puanı.
- **Stil iyileştirme:** akademik / resmî / özlü / daha açık hedefleri. Atıflar, sayılar ve terimler korunur.
- **Yeniden yazım (paraphrasing):** akademik, standart, sadeleştirme ve genişletme modları; alternatif ifadeler.
- Sonuç tek tıkla editördeki metnin yerine konabilir.

### 4. Makale ve Kitap Yönetimi
- Zengin metin editörü (TipTap), taslak/yayın durumları, kategoriler, etiketler, makale serileri, yorumlar ve beğeniler.
- **Kitaplar:** başlık, alt başlık, açıklama, kapak, ISBN, yayınevi, yıl, dil; sıralı bölümler, bölüm ekleme/düzenleme/silme ve yeniden sıralama.
- Kütüphane sayfası (arama ve sayfalama), içindekiler tablosu ve bölümler arası gezinmeli okuyucu.
- Rol tabanlı yetkilendirme: Okuyucu, Yazar, Yönetici.

## Kullanılan Teknolojiler

| Katman | Teknoloji |
|---|---|
| Backend | ASP.NET Core Web API (.NET 10), Entity Framework Core, ASP.NET Identity, JWT |
| Veritabanı | PostgreSQL (yerel denemede SQLite) |
| Frontend | React 18 + TypeScript, Redux Toolkit, React Router, Tailwind CSS, Vite |
| Yapay Zekâ | OpenAI Chat Completions API (ve uyumlu servisler), Google Gemini API |
| Dağıtım | Docker Compose, Caddy, GitHub Actions |

> Not: Proje başlangıçta .NET 9 olarak planlanmış, ardından güncel LTS (uzun süreli destek) sürümü olan .NET 10'a yükseltilmiştir.

## Mimari

```
React + TypeScript (Vite)
   │  Axios (JWT)
   ▼
ASP.NET Core API ── BooksController / ArticlesController ── EF Core ── PostgreSQL
   │
   └─ AcademicAIController
        └─ AcademicAssistantService
             ├─ Önbellek (IMemoryCache, metnin SHA-256 özeti ile)
             ├─ ILlmClientResolver ─┬─ OpenAILlmClient  → api.openai.com
             │                      └─ GeminiLlmClient  → generativelanguage.googleapis.com
             └─ LocalAcademicEngine (API anahtarı yoksa veya LLM hata verirse yedek)
```

**Tasarım kararları**
- **Sağlayıcı soyutlaması:** `ILlmClient` arayüzü sayesinde OpenAI ve Gemini arasında yapılandırma ile geçiş yapılır; OpenAI uyumlu her servis (Azure OpenAI, OpenRouter, Ollama) `OPENAI_BASE_URL` ile kullanılabilir.
- **Yapılandırılmış çıktı:** Modelden JSON formatında yanıt istenir (OpenAI `response_format`, Gemini `responseMimeType`), yanıt doğrulanır; geçersiz sorular ayıklanır, geçersiz JSON'da bir kez yeniden denenir.
- **Prompt injection'a karşı:** Kullanıcı metni `<source_text>` etiketleri arasında veri olarak gönderilir; sistem talimatı modelin metindeki talimatlara uymamasını söyler.
- **Maliyet kontrolü:** Aynı istek için sonuç önbellekten döner; kullanıcı başına dakikada 20 LLM isteği sınırı vardır.
- **Erişim kontrolü:** Araçlar makale veya bölüm kimliği ile çağrıldığında içerik sunucuda yüklenir ve yalnızca kullanıcının okuma yetkisi varsa işlenir.
- **Yedek mod:** API anahtarı yoksa araçlar basit yerel algoritmalarla (TextRank özet, frekans tabanlı kavramlar, boşluk doldurma soruları, kural tabanlı yazım denetimi) çalışır ve arayüz bunu açıkça belirtir.

## API Uç Noktaları

### Yapay Zekâ Araçları (`/api/academic-ai`, oturum gerekir)

| Yöntem | Yol | Açıklama |
|---|---|---|
| GET | `/status` | Etkin LLM sağlayıcısı |
| POST | `/summarize` | Özet + ana noktalar (`length`: short/medium/long) |
| POST | `/concepts` | Anahtar kavramlar (`maxConcepts`) |
| POST | `/questions` | Kontrol soruları (`count`, `types`, `difficulty`) |
| POST | `/grammar` | Dil bilgisi kontrolü |
| POST | `/style` | Stil iyileştirme (`goal`) |
| POST | `/paraphrase` | Yeniden yazım (`mode`) |

Her istek gövdesi şu kaynaklardan birini alır: `text`, `articleId` veya `chapterId`. İsteğe bağlı: `language`, `provider`.

```json
POST /api/academic-ai/questions
{ "chapterId": 3, "count": 5, "types": ["multiple_choice", "true_false"], "difficulty": "medium" }
```

### Kitaplar (`/api/books`)

| Yöntem | Yol | Yetki |
|---|---|---|
| GET | `/api/books?search=&page=` | Herkes (yayımlanmış kitaplar) |
| GET | `/api/books/mine` | Yazar/Yönetici |
| GET | `/api/books/{id veya slug}` | Herkes (taslaklar yalnızca sahibine) |
| POST, PUT, DELETE | `/api/books[/{id}]` | Yazar (kendi kitabı) / Yönetici |
| GET | `/api/books/{bookId}/chapters/{chapterId}` | Kitabı görebilen herkes |
| POST, PUT, DELETE | `/api/books/{bookId}/chapters[/{chapterId}]` | Kitabın sahibi / Yönetici |
| PUT | `/api/books/{bookId}/chapters/order` | Kitabın sahibi / Yönetici |

## Arayüz Sayfaları

| Sayfa | Yol |
|---|---|
| Kütüphane | `/books` |
| Kitap ve içindekiler | `/books/{slug}` |
| Bölüm okuyucu + akıllı okuma asistanı | `/books/{bookId}/chapters/{chapterId}` |
| Makale + akıllı okuma asistanı | `/article/{slug}` |
| Yapay zekâ stüdyosu (serbest metin) | `/ai-studio` |
| Kitaplarım / kitap ve bölüm editörü | `/dashboard/books`, `/dashboard/books/{id}` |
| Makale editörü + akademik yazım asistanı | `/dashboard/editor` |

## Kurulum ve Çalıştırma

### Hızlı yerel deneme (PostgreSQL gerekmez)
Gerekenler: .NET 10 SDK ve Node.js 22.

```bash
# 1) İsteğe bağlı: LLM anahtarı (kök dizinde .env dosyası)
echo "OPENAI_API_KEY=sk-..." >> .env      # veya GEMINI_API_KEY=...

# 2) Backend (Development ortamında SQLite ve örnek veriler otomatik oluşur)
cd backend/ArticlesApp.API
ASPNETCORE_ENVIRONMENT=Development dotnet run --urls http://localhost:5001

# 3) Frontend
cd frontend
npm ci
npm run dev
```

http://localhost:5173/login adresinden deneme hesabıyla (Yönetici / Yazar / Okuyucu) giriş yapılır. Örnek kitap "Yapay Zekâya Giriş" üç bölümüyle hazır gelir. Windows'ta `.\run-local.ps1` de kullanılabilir.

### Docker ile
`.env.example` dosyasını `.env` olarak kopyalayıp doldurun, ardından `docker compose up -d --build`.

### LLM ortam değişkenleri

| Değişken | Açıklama | Varsayılan |
|---|---|---|
| `OPENAI_API_KEY` | OpenAI API anahtarı | — |
| `OPENAI_MODEL` | Model adı | `gpt-4o-mini` |
| `OPENAI_BASE_URL` | OpenAI uyumlu uç nokta | `https://api.openai.com/v1` |
| `GEMINI_API_KEY` | Google Gemini API anahtarı | — |
| `GEMINI_MODEL` | Model adı | `gemini-3.5-flash-lite` |
| `GEMINI_FALLBACK_MODEL` | Ana model yoğunken (503/429) bir kez denenen yedek model; boş bırakılırsa kapalıdır | `gemini-3.1-flash-lite` |
| `AI_PROVIDER` | `OpenAI`, `Gemini` veya `Local` | anahtarı olan ilk sağlayıcı |

## Testler

```bash
cd backend/ArticlesApp.API.Tests && dotnet test     # 101 entegrasyon ve birim testi
cd frontend && npm run lint && npm run build         # ESLint + TypeScript tip kontrolü + derleme
```

Yapay zekâ testleri sahte bir LLM istemcisi kullanır: JSON ayrıştırma, önbellek, uzun metinlerin parçalı özetlenmesi, geçersiz soruların ayıklanması, LLM hatasında yerel yedeğe geçiş, makale görünürlük kuralları ve prompt injection koruması doğrulanır.
