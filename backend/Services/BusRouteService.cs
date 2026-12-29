using System.Globalization;
using OhridPulse.Api.Data.Entities;
using OhridPulse.Api.Data.Repositories;
using OhridPulse.Api.DTOs;

namespace OhridPulse.Api.Services;

public sealed class BusRouteService(
    IBusRouteRepository routeRepository,
    ISkopjeTimeProvider timeProvider) : IBusRouteService
{
    private static readonly Dictionary<string, string> AllowedSeasons = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Winter"] = "Winter",
        ["Summer"] = "Summer",
        ["All"] = "All"
    };

    private static readonly string[] TimeFormats = ["HH:mm", "H:mm"];

    public async Task<ServiceResult<IReadOnlyList<BusRouteDto>>> GetRoutesAsync(
        string? season,
        CancellationToken ct = default)
    {
        string? normalizedSeason = null;

        if (!string.IsNullOrWhiteSpace(season))
        {
            if (!AllowedSeasons.TryGetValue(season.Trim(), out normalizedSeason))
            {
                return ServiceResult<IReadOnlyList<BusRouteDto>>.ValidationError(
                    "Invalid season filter. Allowed values are: Winter, Summer, All.");
            }
        }

        var routes = await routeRepository.GetBySeasonAsync(normalizedSeason, ct);
        var skopjeNow = timeProvider.GetCurrentSkopjeTime();
        var currentTime = TimeOnly.FromDateTime(skopjeNow.DateTime);

        var dtos = routes
            .Select(route => MapToDto(route, currentTime))
            .OrderBy(dto => dto.MinutesUntilNext ?? int.MaxValue)
            .ThenBy(dto => dto.Destination, StringComparer.OrdinalIgnoreCase)
            .ToList();

        return ServiceResult<IReadOnlyList<BusRouteDto>>.Ok(dtos);
    }

    private static BusRouteDto MapToDto(BusRoute route, TimeOnly currentSkopjeTime)
    {
        var parsedDepartures = route.DepartureTimes
            .Select(raw => (Raw: raw?.Trim() ?? string.Empty, Parsed: TryParseTime(raw)))
            .Where(x => x.Parsed.HasValue)
            .Select(x => x.Parsed!.Value)
            .Distinct()
            .OrderBy(t => t)
            .ToList();

        var formattedDepartures = parsedDepartures
            .Select(t => t.ToString("HH:mm", CultureInfo.InvariantCulture))
            .ToList();

        if (parsedDepartures.Count == 0)
        {
            return new BusRouteDto(
                route.Id,
                route.Origin,
                route.Destination,
                route.Operator,
                route.Season,
                formattedDepartures,
                null,
                null,
                false);
        }

        // Find earliest departure today that hasn't passed yet (handles 00:00 safely)
        var matchedIndex = parsedDepartures.FindIndex(t => t >= currentSkopjeTime);
        string nextDeparture;
        int minutesUntilNext;
        bool isTomorrow;

        if (matchedIndex >= 0)
        {
            var target = parsedDepartures[matchedIndex];
            nextDeparture = target.ToString("HH:mm", CultureInfo.InvariantCulture);
            var diff = target.ToTimeSpan() - currentSkopjeTime.ToTimeSpan();
            minutesUntilNext = Math.Max(0, (int)Math.Ceiling(diff.TotalMinutes));
            isTomorrow = false;
        }
        else
        {
            var firstTomorrow = parsedDepartures[0];
            nextDeparture = firstTomorrow.ToString("HH:mm", CultureInfo.InvariantCulture);
            var diff = TimeSpan.FromDays(1) - currentSkopjeTime.ToTimeSpan() + firstTomorrow.ToTimeSpan();
            minutesUntilNext = Math.Max(1, (int)Math.Ceiling(diff.TotalMinutes));
            isTomorrow = true;
        }

        return new BusRouteDto(
            route.Id,
            route.Origin,
            route.Destination,
            route.Operator,
            route.Season,
            formattedDepartures,
            nextDeparture,
            minutesUntilNext,
            isTomorrow);
    }

    private static TimeOnly? TryParseTime(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        return TimeOnly.TryParseExact(
            value.Trim(),
            TimeFormats,
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out var time)
            ? time
            : null;
    }
}
