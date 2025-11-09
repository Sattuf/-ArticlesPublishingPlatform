using ArticlesApp.API.Models;
using Microsoft.AspNetCore.Identity;

namespace ArticlesApp.API.Data;

public static class SeedData
{
    public static async Task Initialize(IServiceProvider serviceProvider)
    {
        var roleManager = serviceProvider.GetRequiredService<RoleManager<IdentityRole>>();
        var userManager = serviceProvider.GetRequiredService<UserManager<ApplicationUser>>();

        // Seed roles
        string[] roleNames = { "Admin", "Author", "Reader" };
        foreach (var roleName in roleNames)
        {
            if (!await roleManager.RoleExistsAsync(roleName))
            {
                await roleManager.CreateAsync(new IdentityRole(roleName));
            }
        }

        // Seed admin user
        var adminEmail = "admin@articlesapp.com";
        var adminUser = await userManager.FindByEmailAsync(adminEmail);

        if (adminUser == null)
        {
            adminUser = new ApplicationUser
            {
                UserName = adminEmail,
                Email = adminEmail,
                DisplayName = "System Administrator",
                EmailConfirmed = true,
                IsActive = true
            };

            var result = await userManager.CreateAsync(adminUser, "Admin@123");
            if (result.Succeeded)
            {
                await userManager.AddToRoleAsync(adminUser, "Admin");
            }
        }

        // Seed sample author
        var authorEmail = "author@articlesapp.com";
        var authorUser = await userManager.FindByEmailAsync(authorEmail);

        if (authorUser == null)
        {
            authorUser = new ApplicationUser
            {
                UserName = authorEmail,
                Email = authorEmail,
                DisplayName = "Sample Author",
                EmailConfirmed = true,
                IsActive = true
            };

            var result = await userManager.CreateAsync(authorUser, "Author@123");
            if (result.Succeeded)
            {
                await userManager.AddToRoleAsync(authorUser, "Author");
            }
        }
    }
}
