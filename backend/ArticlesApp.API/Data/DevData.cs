using ArticlesApp.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace ArticlesApp.API.Data;

/// <summary>
/// Uygulamayı yerelde denemek için şifresiz hesaplar. Yalnızca Development ortamında erişilebilir.
/// </summary>
public static class DevAccounts
{
    private static readonly Dictionary<string, (string Email, string DisplayName)> Accounts = new()
    {
        ["Admin"] = ("dev-admin@local.test", "Deneme Yönetici"),
        ["Author"] = ("dev-author@local.test", "Deneme Yazar"),
        ["Reader"] = ("dev-reader@local.test", "Deneme Okuyucu")
    };

    public static bool IsKnownRole(string role) => Accounts.ContainsKey(role);

    public static async Task<ApplicationUser> EnsureAsync(UserManager<ApplicationUser> users, string role)
    {
        var (email, displayName) = Accounts[role];
        var user = await users.FindByEmailAsync(email);
        if (user != null)
        {
            return user;
        }

        user = new ApplicationUser
        {
            UserName = email,
            Email = email,
            DisplayName = displayName,
            EmailConfirmed = true,
            HasPassword = false,
            PromotedToAuthorAt = role == "Author" ? DateTime.UtcNow : null
        };

        var result = await users.CreateAsync(user);
        if (!result.Succeeded)
        {
            throw new InvalidOperationException(string.Join(", ", result.Errors.Select(e => e.Description)));
        }

        await users.AddToRoleAsync(user, role);
        return user;
    }
}

/// <summary>
/// Yeni bir yerel veritabanında gösterilecek bir şey olsun diye örnek içerik.
/// </summary>
public static class DevDataSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        var db = services.GetRequiredService<ApplicationDbContext>();
        var users = services.GetRequiredService<UserManager<ApplicationUser>>();

        await SeedBasicsAsync(db, users);
        await SampleContentSeeder.SeedAsync(db, users);
    }

    private static async Task SeedBasicsAsync(ApplicationDbContext db, UserManager<ApplicationUser> users)
    {
        if (!await db.Books.IgnoreQueryFilters().AnyAsync())
        {
            await SeedBooksAsync(db, await DevAccounts.EnsureAsync(users, "Author"));
        }

        if (await db.Articles.IgnoreQueryFilters().AnyAsync())
        {
            return;
        }

        await DevAccounts.EnsureAsync(users, "Admin");
        var author = await DevAccounts.EnsureAsync(users, "Author");
        var reader = await DevAccounts.EnsureAsync(users, "Reader");

        var tech = new Category { Name = "Teknoloji", Slug = "tech" };
        var culture = new Category { Name = "Kültür", Slug = "culture" };
        var tag = new Tag { Name = "Programlama", Slug = "programming" };

        var first = Article("Programlama öğrenmeye başlamak", "learning-to-code", author, tech, ArticleStatus.Published, 3,
            "<h2>Nereden başlamalı?</h2><p>En iyi başlangıç, gerçekten ihtiyaç duyduğunuz küçük bir proje seçip onu geliştirirken öğrenmektir.</p>");
        var second = Article("Kolay anlaşılan kod yazmak", "readable-code", author, tech, ArticleStatus.Published, 2,
            "<h2>Önce açıklık</h2><p>Kod yazıldığından çok daha fazla okunur; bu yüzden isim seçmeye yeterince zaman ayırmak gerekir.</p>");
        var third = Article("Günlük okuma alışkanlığı", "daily-reading", author, culture, ArticleStatus.Published, 1,
            "<h2>On dakika yeter</h2><p>Az ama düzenli okumak, uzun ve aralıklı oturumlardan daha kalıcı bir etki bırakır.</p>");
        var draft = Article("Henüz yayınlanmamış taslak", "unpublished-draft", author, culture, ArticleStatus.Draft, 0,
            "<p>Bu taslağı yalnızca yazarı ve yönetici görebilir.</p>");

        db.Articles.AddRange(first, second, third, draft);
        await db.SaveChangesAsync();

        var series = new ArticleSeries { Title = "Programlamanın temelleri", Description = "Yeni başlayanlar için kısa bir seri", AuthorId = author.Id };
        db.ArticleSeries.Add(series);
        await db.SaveChangesAsync();

        db.ArticleSeriesItems.AddRange(
            new ArticleSeriesItem { SeriesId = series.Id, ArticleId = first.Id, Order = 1 },
            new ArticleSeriesItem { SeriesId = series.Id, ArticleId = second.Id, Order = 2 });
        db.ArticleTags.AddRange(
            new ArticleTag { ArticleId = first.Id, Tag = tag },
            new ArticleTag { ArticleId = second.Id, Tag = tag });
        db.Reactions.Add(new Reaction { ArticleId = first.Id, UserId = reader.Id });

        var comment = new Comment { ArticleId = first.Id, UserId = reader.Id, Content = "Faydalı bir makale, teşekkürler." };
        db.Comments.Add(comment);
        await db.SaveChangesAsync();

        db.Comments.Add(new Comment { ArticleId = first.Id, UserId = author.Id, Content = "Okuduğunuz için teşekkürler.", ParentId = comment.Id });
        await db.SaveChangesAsync();
    }

    private static async Task SeedBooksAsync(ApplicationDbContext db, ApplicationUser author)
    {
        var book = new Book
        {
            Title = "Yapay Zekâya Giriş",
            Subtitle = "Temel Kavramlar ve Büyük Dil Modelleri",
            Slug = "yapay-zekaya-giris",
            Description = "Lisans öğrencileri için yapay zekânın tarihini, makine öğrenmesinin temel yöntemlerini ve büyük dil modellerinin çalışma ilkelerini anlatan giriş kitabı.",
            Language = "tr",
            Publisher = "Deneme Yayınları",
            PublicationYear = 2026,
            AuthorId = author.Id,
            Status = BookStatus.Published,
            PublishedAt = DateTime.UtcNow.AddDays(-5)
        };
        book.Chapters.Add(Chapter(1, "Bölüm 1: Yapay Zekânın Kısa Tarihi",
            "<p>Yapay zekâ, insan zekâsı gerektiren görevleri yerine getirebilen bilgisayar sistemlerinin tasarlanmasını amaçlayan bir bilim dalıdır. Alanın resmi başlangıcı genellikle 1956 yılında düzenlenen Dartmouth Konferansı olarak kabul edilir. Bu konferansta John McCarthy, Marvin Minsky ve arkadaşları, öğrenmenin ve zekânın her yönünün bir makine tarafından taklit edilebileceği varsayımını ortaya koymuştur.</p>" +
            "<p>İlk dönemde araştırmacılar sembolik yapay zekâ yaklaşımını benimsemiştir. Sembolik yaklaşımda bilgi, kurallar ve mantıksal ifadeler biçiminde açıkça temsil edilir. Uzman sistemler bu yaklaşımın en başarılı uygulamalarıdır; örneğin MYCIN sistemi, bakteriyel enfeksiyonların teşhisinde yüzlerce kural kullanmıştır. Ancak kuralların elle yazılması pahalıydı ve sistemler belirsizlikle başa çıkmakta zorlanıyordu.</p>" +
            "<p>1970'lerin ortasında ve 1980'lerin sonunda beklentilerin karşılanamaması, yapay zekâ kışı olarak adlandırılan dönemlere yol açmıştır. Bu dönemlerde araştırma fonları önemli ölçüde azalmıştır. 1990'lardan itibaren ise istatistiksel yöntemler ve makine öğrenmesi öne çıkmıştır. Makine öğrenmesinde sistem, kuralları doğrudan programlanmak yerine verilerden örüntüler öğrenir.</p>" +
            "<p>2012 yılında derin sinir ağlarının ImageNet görüntü tanıma yarışmasında elde ettiği başarı, derin öğrenme çağını başlatmıştır. Grafik işlemcilerin gücü ve büyük veri kümelerinin varlığı bu başarının temel nedenleridir. Günümüzde yapay zekâ; sağlık, eğitim, ulaşım ve finans gibi pek çok alanda kullanılmaktadır.</p>"));
        book.Chapters.Add(Chapter(2, "Bölüm 2: Makine Öğrenmesinin Temelleri",
            "<p>Makine öğrenmesi, bilgisayarların açıkça programlanmadan deneyimden öğrenmesini sağlayan yöntemlerin genel adıdır. Tom Mitchell'in tanımına göre bir program, bir görevdeki performansı deneyimle birlikte artıyorsa o görevden öğreniyor demektir. Makine öğrenmesi yöntemleri genellikle üç ana gruba ayrılır: denetimli öğrenme, denetimsiz öğrenme ve pekiştirmeli öğrenme.</p>" +
            "<p>Denetimli öğrenmede model, girdi ve doğru çıktı çiftlerinden oluşan etiketli veriyle eğitilir. Sınıflandırma ve regresyon bu grubun temel problemleridir. Örneğin e-postaların istenmeyen ileti olup olmadığını belirlemek bir sınıflandırma problemidir. Denetimsiz öğrenmede ise veri etiketsizdir ve amaç verideki gizli yapıyı keşfetmektir; kümeleme algoritmaları bu gruba örnektir.</p>" +
            "<p>Pekiştirmeli öğrenmede bir ajan, çevresiyle etkileşime girerek ödül sinyallerine göre davranışını iyileştirir. Satranç ve Go oynayan sistemler bu yaklaşımın bilinen örnekleridir. Her üç yaklaşımda da aşırı öğrenme önemli bir risktir. Aşırı öğrenme, modelin eğitim verisini ezberleyip yeni verilere genelleme yapamamasıdır. Bu sorunu azaltmak için doğrulama kümeleri, düzenlileştirme ve çapraz doğrulama gibi teknikler kullanılır.</p>"));
        book.Chapters.Add(Chapter(3, "Bölüm 3: Büyük Dil Modelleri",
            "<p>Büyük dil modelleri, çok büyük metin derlemleri üzerinde eğitilen ve bir metinde sıradaki kelimeyi tahmin etmeyi öğrenen derin sinir ağlarıdır. Bu modellerin temelinde 2017 yılında önerilen Transformer mimarisi bulunur. Transformer mimarisinin kilit bileşeni olan dikkat mekanizması, modelin bir cümledeki her kelimenin diğer kelimelerle ilişkisini ağırlıklandırmasını sağlar.</p>" +
            "<p>Büyük dil modelleri iki aşamada geliştirilir. Ön eğitim aşamasında model, etiketsiz metinlerden dilin genel yapısını öğrenir. İnce ayar aşamasında ise model, belirli görevler veya insan geri bildirimi ile daha yararlı ve güvenli yanıtlar verecek şekilde uyarlanır. Bu süreç sayesinde aynı model özetleme, çeviri, soru yanıtlama ve metin düzenleme gibi farklı görevleri yerine getirebilir.</p>" +
            "<p>Bununla birlikte büyük dil modellerinin önemli sınırlılıkları vardır. Modeller zaman zaman gerçekte var olmayan bilgiler üretebilir; bu duruma halüsinasyon denir. Ayrıca eğitim verisindeki önyargılar model çıktılarına yansıyabilir. Bu nedenle akademik çalışmalarda büyük dil modelleri bir yardımcı araç olarak kullanılmalı, üretilen bilgiler mutlaka birincil kaynaklarla doğrulanmalıdır.</p>"));

        db.Books.Add(book);
        await db.SaveChangesAsync();
    }

    private static BookChapter Chapter(int order, string title, string content) => new()
    {
        Order = order,
        Title = title,
        Content = content,
        WordCount = ArticlesApp.API.Services.AI.TextTools.CountWords(ArticlesApp.API.Services.AI.TextTools.HtmlToPlainText(content))
    };

    private static Article Article(
        string title, string slug, ApplicationUser author, Category category, ArticleStatus status, int daysAgo, string content)
    {
        return new Article
        {
            Title = title,
            Slug = slug,
            Content = content,
            Excerpt = title,
            Author = author,
            Category = category,
            Status = status,
            PublishedAt = status == ArticleStatus.Published ? DateTime.UtcNow.AddDays(-daysAgo) : null
        };
    }
}
