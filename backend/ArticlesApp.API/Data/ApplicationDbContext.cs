using ArticlesApp.API.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace ArticlesApp.API.Data;

public class ApplicationDbContext : IdentityDbContext<ApplicationUser>
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<Article> Articles { get; set; }
    public DbSet<Category> Categories { get; set; }
    public DbSet<Tag> Tags { get; set; }
    public DbSet<ArticleTag> ArticleTags { get; set; }
    public DbSet<Comment> Comments { get; set; }
    public DbSet<Reaction> Reactions { get; set; }
    public DbSet<Upload> Uploads { get; set; }
    public DbSet<AuditLog> AuditLogs { get; set; }
    public DbSet<ArticleSeries> ArticleSeries { get; set; }
    public DbSet<ArticleSeriesItem> ArticleSeriesItems { get; set; }
    public DbSet<Book> Books { get; set; }
    public DbSet<BookChapter> BookChapters { get; set; }

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        // Makale yapılandırması
        builder.Entity<Article>(entity =>
        {
            entity.HasIndex(e => e.Slug).IsUnique();
            entity.HasIndex(e => e.PublishedAt);
            entity.HasIndex(e => e.Status);
            entity.HasIndex(e => e.AuthorId);

            entity.HasOne(e => e.Author)
                .WithMany(u => u.Articles)
                .HasForeignKey(e => e.AuthorId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(e => e.Category)
                .WithMany(c => c.Articles)
                .HasForeignKey(e => e.CategoryId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasQueryFilter(e => !e.IsDeleted);
        });

        // Kategori yapılandırması
        builder.Entity<Category>(entity =>
        {
            entity.HasIndex(e => e.Slug).IsUnique();
        });

        // Etiket yapılandırması
        builder.Entity<Tag>(entity =>
        {
            entity.HasIndex(e => e.Slug).IsUnique();
        });

        // ArticleTag (çoka-çok) yapılandırması
        builder.Entity<ArticleTag>(entity =>
        {
            entity.HasKey(at => new { at.ArticleId, at.TagId });

            entity.HasOne(at => at.Article)
                .WithMany(a => a.ArticleTags)
                .HasForeignKey(at => at.ArticleId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(at => at.Tag)
                .WithMany(t => t.ArticleTags)
                .HasForeignKey(at => at.TagId)
                .OnDelete(DeleteBehavior.Cascade);

            // Silinmiş (soft delete) makalenin bağlı kayıtları da gizlenir; aksi hâlde Article gezintisi null kalır.
            entity.HasQueryFilter(e => !e.Article.IsDeleted);
        });

        // Yorum yapılandırması
        builder.Entity<Comment>(entity =>
        {
            entity.HasIndex(e => e.ArticleId);
            entity.HasIndex(e => e.CreatedAt);

            entity.HasOne(e => e.Article)
                .WithMany(a => a.Comments)
                .HasForeignKey(e => e.ArticleId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.User)
                .WithMany(u => u.Comments)
                .HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(e => e.Parent)
                .WithMany(c => c.Replies)
                .HasForeignKey(e => e.ParentId)
                .OnDelete(DeleteBehavior.Restrict);

            // Silinmiş (soft delete) makalenin bağlı kayıtları da gizlenir; aksi hâlde Article gezintisi null kalır.
            entity.HasQueryFilter(e => !e.Article.IsDeleted);
        });

        // Tepki yapılandırması
        builder.Entity<Reaction>(entity =>
        {
            entity.HasIndex(e => new { e.ArticleId, e.UserId }).IsUnique();

            entity.HasOne(e => e.Article)
                .WithMany(a => a.Reactions)
                .HasForeignKey(e => e.ArticleId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.User)
                .WithMany()
                .HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            // Silinmiş (soft delete) makalenin bağlı kayıtları da gizlenir; aksi hâlde Article gezintisi null kalır.
            entity.HasQueryFilter(e => !e.Article.IsDeleted);
        });

        // Yükleme yapılandırması
        builder.Entity<Upload>(entity =>
        {
            entity.HasOne(e => e.Uploader)
                .WithMany(u => u.Uploads)
                .HasForeignKey(e => e.UploadedBy)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // Makale serisi yapılandırması
        builder.Entity<ArticleSeries>(entity =>
        {
            entity.HasOne(e => e.Author)
                .WithMany(u => u.ArticleSeries)
                .HasForeignKey(e => e.AuthorId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // ArticleSeriesItem yapılandırması (ek alanlı çoka-çok)
        builder.Entity<ArticleSeriesItem>(entity =>
        {
            entity.HasKey(e => new { e.SeriesId, e.ArticleId });

            entity.HasOne(e => e.Series)
                .WithMany(s => s.Items)
                .HasForeignKey(e => e.SeriesId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.Article)
                .WithMany(a => a.SeriesItems)
                .HasForeignKey(e => e.ArticleId)
                .OnDelete(DeleteBehavior.Restrict); // Bir serinin parçası olan makalenin silinmesini engelle

            entity.HasIndex(e => new { e.SeriesId, e.Order }).IsUnique(); // Seri içinde sıranın benzersiz olmasını sağla
            entity.Property(e => e.Order).IsRequired();

            // Silinmiş (soft delete) makalenin bağlı kayıtları da gizlenir; aksi hâlde Article gezintisi null kalır.
            entity.HasQueryFilter(e => !e.Article.IsDeleted);
        });

        // Kitap yapılandırması
        builder.Entity<Book>(entity =>
        {
            entity.HasIndex(e => e.Slug).IsUnique();
            entity.HasIndex(e => e.Status);
            entity.HasIndex(e => e.AuthorId);

            entity.HasOne(e => e.Author)
                .WithMany()
                .HasForeignKey(e => e.AuthorId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(e => e.Category)
                .WithMany()
                .HasForeignKey(e => e.CategoryId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasQueryFilter(e => !e.IsDeleted);
        });

        builder.Entity<BookChapter>(entity =>
        {
            entity.HasIndex(e => new { e.BookId, e.Order });

            entity.HasOne(e => e.Book)
                .WithMany(b => b.Chapters)
                .HasForeignKey(e => e.BookId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasQueryFilter(e => !e.Book.IsDeleted);
        });

        // Denetim günlüğü yapılandırması
        builder.Entity<AuditLog>(entity =>
        {
            entity.HasIndex(e => e.ActorId);
            entity.HasIndex(e => e.CreatedAt);
            entity.HasIndex(e => new { e.ResourceType, e.ResourceId });
        });
    }
}
