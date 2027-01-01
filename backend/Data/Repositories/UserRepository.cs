using Microsoft.EntityFrameworkCore;
using OhridPulse.Api.Data.Entities;

namespace OhridPulse.Api.Data.Repositories;

public sealed class UserRepository(AppDbContext dbContext) : IUserRepository
{
    public async Task<User?> GetByIdAsync(int id, CancellationToken ct = default)
    {
        return await dbContext.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == id, ct);
    }

    public async Task<User?> GetByEmailAsync(string normalizedEmail, CancellationToken ct = default)
    {
        return await dbContext.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Email == normalizedEmail, ct);
    }

    public async Task<bool> ExistsByEmailAsync(string normalizedEmail, CancellationToken ct = default)
    {
        return await dbContext.Users
            .AsNoTracking()
            .AnyAsync(u => u.Email == normalizedEmail, ct);
    }

    public async Task<User> AddAsync(User user, CancellationToken ct = default)
    {
        dbContext.Users.Add(user);
        await dbContext.SaveChangesAsync(ct);
        return user;
    }

    public async Task<bool> UpdatePasswordHashAsync(int userId, string passwordHash, CancellationToken ct = default)
    {
        var existing = await dbContext.Users.FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (existing is null)
        {
            return false;
        }

        existing.PasswordHash = passwordHash;
        await dbContext.SaveChangesAsync(ct);
        return true;
    }
}
