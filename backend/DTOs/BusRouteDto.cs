namespace OhridPulse.Api.DTOs;

public sealed record BusRouteDto(
    int Id,
    string Origin,
    string Destination,
    string? Operator,
    string Season,
    IReadOnlyList<string> DepartureTimes,
    string? NextDeparture,
    int? MinutesUntilNext,
    bool IsTomorrow);
