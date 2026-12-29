using OhridPulse.Api.Data.Entities;

namespace OhridPulse.Api.Data.Repositories;

public interface IBusRouteRepository
{
    Task<IReadOnlyList<BusRoute>> GetBySeasonAsync(string? season, CancellationToken ct = default);
    Task<BusRoute?> GetByIdAsync(int id, CancellationToken ct = default);
}
