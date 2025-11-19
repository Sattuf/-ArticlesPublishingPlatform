using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ArticlesApp.API.Migrations
{
    /// <summary>
    /// Migration لإضافة Indexes لتحسين الأداء
    /// </summary>
    public partial class AddPerformanceIndexes : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Articles Indexes
            migrationBuilder.CreateIndex(
                name: "IX_Articles_AuthorId",
                table: "Articles",
                column: "AuthorId");

            migrationBuilder.CreateIndex(
                name: "IX_Articles_Slug",
                table: "Articles",
                column: "Slug",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Articles_CreatedAt",
                table: "Articles",
                column: "CreatedAt");

            migrationBuilder.CreateIndex(
                name: "IX_Articles_IsPublished",
                table: "Articles",
                column: "IsPublished");

            migrationBuilder.CreateIndex(
                name: "IX_Articles_ViewCount",
                table: "Articles",
                column: "ViewCount");

            // Comments Indexes
            migrationBuilder.CreateIndex(
                name: "IX_Comments_ArticleId",
                table: "Comments",
                column: "ArticleId");

            migrationBuilder.CreateIndex(
                name: "IX_Comments_UserId",
                table: "Comments",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_Comments_CreatedAt",
                table: "Comments",
                column: "CreatedAt");

            // Reactions Indexes
            migrationBuilder.CreateIndex(
                name: "IX_Reactions_ArticleId",
                table: "Reactions",
                column: "ArticleId");

            migrationBuilder.CreateIndex(
                name: "IX_Reactions_UserId",
                table: "Reactions",
                column: "UserId");

            // Composite index for unique user-article reaction
            migrationBuilder.CreateIndex(
                name: "IX_Reactions_UserId_ArticleId",
                table: "Reactions",
                columns: new[] { "UserId", "ArticleId" },
                unique: true);

            // Tags Indexes
            migrationBuilder.CreateIndex(
                name: "IX_Tags_Name",
                table: "Tags",
                column: "Name",
                unique: true);

            // Categories Indexes
            migrationBuilder.CreateIndex(
                name: "IX_Categories_Name",
                table: "Categories",
                column: "Name",
                unique: true);

            // UserActions Indexes
            migrationBuilder.CreateIndex(
                name: "IX_UserActions_UserId",
                table: "UserActions",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_UserActions_Timestamp",
                table: "UserActions",
                column: "Timestamp");

            // ArticleSeries Indexes
            migrationBuilder.CreateIndex(
                name: "IX_ArticleSeries_AuthorId",
                table: "ArticleSeries",
                column: "AuthorId");

            migrationBuilder.CreateIndex(
                name: "IX_ArticleSeries_CreatedAt",
                table: "ArticleSeries",
                column: "CreatedAt");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Articles Indexes
            migrationBuilder.DropIndex(
                name: "IX_Articles_AuthorId",
                table: "Articles");

            migrationBuilder.DropIndex(
                name: "IX_Articles_Slug",
                table: "Articles");

            migrationBuilder.DropIndex(
                name: "IX_Articles_CreatedAt",
                table: "Articles");

            migrationBuilder.DropIndex(
                name: "IX_Articles_IsPublished",
                table: "Articles");

            migrationBuilder.DropIndex(
                name: "IX_Articles_ViewCount",
                table: "Articles");

            // Comments Indexes
            migrationBuilder.DropIndex(
                name: "IX_Comments_ArticleId",
                table: "Comments");

            migrationBuilder.DropIndex(
                name: "IX_Comments_UserId",
                table: "Comments");

            migrationBuilder.DropIndex(
                name: "IX_Comments_CreatedAt",
                table: "Comments");

            // Reactions Indexes
            migrationBuilder.DropIndex(
                name: "IX_Reactions_ArticleId",
                table: "Reactions");

            migrationBuilder.DropIndex(
                name: "IX_Reactions_UserId",
                table: "Reactions");

            migrationBuilder.DropIndex(
                name: "IX_Reactions_UserId_ArticleId",
                table: "Reactions");

            // Tags Indexes
            migrationBuilder.DropIndex(
                name: "IX_Tags_Name",
                table: "Tags");

            // Categories Indexes
            migrationBuilder.DropIndex(
                name: "IX_Categories_Name",
                table: "Categories");

            // UserActions Indexes
            migrationBuilder.DropIndex(
                name: "IX_UserActions_UserId",
                table: "UserActions");

            migrationBuilder.DropIndex(
                name: "IX_UserActions_Timestamp",
                table: "UserActions");

            // ArticleSeries Indexes
            migrationBuilder.DropIndex(
                name: "IX_ArticleSeries_AuthorId",
                table: "ArticleSeries");

            migrationBuilder.DropIndex(
                name: "IX_ArticleSeries_CreatedAt",
                table: "ArticleSeries");
        }
    }
}
