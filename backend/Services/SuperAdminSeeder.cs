using Microsoft.EntityFrameworkCore;
using OhridPulse.Api.Data;
using OhridPulse.Api.Data.Entities;

namespace OhridPulse.Api.Services;

/// <summary>
/// Idempotently ensures the default SuperAdmin account exists on startup.
/// Credentials can be overridden via Auth:SuperAdminEmail / Auth:SuperAdminPassword
/// or AUTH_SUPERADMIN_EMAIL / AUTH_SUPERADMIN_PASSWORD environment variables.
/// </summary>
public static class SuperAdminSeeder
{
    public const string DefaultEmail = "admin@ohridpulse.mk";
    public const string DefaultPassword = "OhridAdmin!2026";
    public const string DefaultDisplayName = "Ohrid Super Admin";

    public static async Task EnsureSeededAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("SuperAdminSeeder");
        var configuration = scope.ServiceProvider.GetRequiredService<IConfiguration>();
        var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var passwordHasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher>();

        var email = (configuration["Auth:SuperAdminEmail"]
            ?? Environment.GetEnvironmentVariable("AUTH_SUPERADMIN_EMAIL")
            ?? DefaultEmail).Trim().ToLowerInvariant();

        var password = configuration["Auth:SuperAdminPassword"]
            ?? Environment.GetEnvironmentVariable("AUTH_SUPERADMIN_PASSWORD")
            ?? DefaultPassword;

        var displayName = (configuration["Auth:SuperAdminDisplayName"]
            ?? DefaultDisplayName).Trim();

        try
        {
            var existing = await dbContext.Users.FirstOrDefaultAsync(u => u.Email == email);
            if (existing is null)
            {
                dbContext.Users.Add(new User
                {
                    DisplayName = displayName,
                    Email = email,
                    PasswordHash = passwordHasher.HashPassword(password),
                    Role = UserRoles.SuperAdmin,
                    CreatedAt = DateTimeOffset.UtcNow
                });
                await dbContext.SaveChangesAsync();
                logger.LogInformation("Seeded SuperAdmin account ({Email}).", email);
            }
            else if (!string.Equals(existing.Role, UserRoles.SuperAdmin, StringComparison.Ordinal))
            {
                existing.Role = UserRoles.SuperAdmin;
                await dbContext.SaveChangesAsync();
                logger.LogInformation("Promoted existing account ({Email}) to SuperAdmin.", email);
            }
        }
        catch (Exception ex)
        {
            // Non-fatal if database tables have not been migrated yet
            logger.LogWarning(ex, "Skipped SuperAdmin seeding on startup.");
        }
    }
}
