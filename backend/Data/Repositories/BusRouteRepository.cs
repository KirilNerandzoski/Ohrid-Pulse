using Microsoft.EntityFrameworkCore;
using OhridPulse.Api.Data.Entities;

namespace OhridPulse.Api.Data.Repositories;

public sealed class BusRouteRepository(AppDbContext dbContext) : IBusRouteRepository
{
    public async Task<IReadOnlyList<BusRoute>> GetBySeasonAsync(string? season, CancellationToken ct = default)
    {
        IQueryable<BusRoute> query = dbContext.BusRoutes.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(season) &&
            !season.Equals("All", StringComparison.OrdinalIgnoreCase))
        {
            query = query.Where(r => r.Season == season || r.Season == "All");
        }

        return await query
            .OrderBy(r => r.Destination)
            .ThenBy(r => r.Id)
            .ToListAsync(ct);
    }

    public async Task<BusRoute?> GetByIdAsync(int id, CancellationToken ct = default)
    {
        return await dbContext.BusRoutes
            .AsNoTracking()
            .FirstOrDefaultAsync(r => r.Id == id, ct);
    }
}
