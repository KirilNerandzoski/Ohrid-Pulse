using OhridPulse.Api.DTOs;

namespace OhridPulse.Api.Services;

public interface IBusRouteService
{
    Task<ServiceResult<IReadOnlyList<BusRouteDto>>> GetRoutesAsync(string? season, CancellationToken ct = default);
}
