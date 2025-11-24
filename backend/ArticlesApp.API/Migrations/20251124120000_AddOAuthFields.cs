using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ArticlesApp.API.Migrations
{
    /// <inheritdoc />
    public partial class AddOAuthFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "OAuthProvider",
                table: "AspNetUsers",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "OAuthProviderId",
                table: "AspNetUsers",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "IsOAuthUser",
                table: "AspNetUsers",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "HasPassword",
                table: "AspNetUsers",
                type: "boolean",
                nullable: false,
                defaultValue: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "OAuthProvider",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "OAuthProviderId",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "IsOAuthUser",
                table: "AspNetUsers");

            migrationBuilder.DropColumn(
                name: "HasPassword",
                table: "AspNetUsers");
        }
    }
}
