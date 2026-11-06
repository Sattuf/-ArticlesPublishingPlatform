using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ArticlesApp.API.Migrations
{
    /// <inheritdoc />
    public partial class FixInvertedArticleVisibility : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // The editor sent 1 for Public and 0 for Private, the reverse of ArticleVisibility.
            migrationBuilder.Sql("UPDATE \"Articles\" SET \"Visibility\" = 1 - \"Visibility\";");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("UPDATE \"Articles\" SET \"Visibility\" = 1 - \"Visibility\";");
        }
    }
}
