using OhridPulse.Api.Data.Entities;

namespace OhridPulse.Api.Data.Repositories;

public interface IUserRepository
{
    Task<User?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<User?> GetByEmailAsync(string normalizedEmail, CancellationToken ct = default);
    Task<bool> ExistsByEmailAsync(string normalizedEmail, CancellationToken ct = default);
    Task<User> AddAsync(User user, CancellationToken ct = default);
    Task<bool> UpdatePasswordHashAsync(int userId, string passwordHash, CancellationToken ct = default);
}
