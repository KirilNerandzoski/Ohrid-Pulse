namespace OhridPulse.Api.Services;

public sealed class SkopjeTimeProvider : ISkopjeTimeProvider
{
    private static readonly TimeZoneInfo SkopjeTimeZone = ResolveSkopjeTimeZone();

    public DateTimeOffset GetCurrentSkopjeTime()
    {
        return TimeZoneInfo.ConvertTime(DateTimeOffset.UtcNow, SkopjeTimeZone);
    }

    private static TimeZoneInfo ResolveSkopjeTimeZone()
    {
        // Linux / macOS use IANA timezone IDs; Windows uses "Central European Standard Time"
        if (TimeZoneInfo.TryFindSystemTimeZoneById("Europe/Skopje", out var ianaZone))
        {
            return ianaZone;
        }

        if (TimeZoneInfo.TryFindSystemTimeZoneById("Central European Standard Time", out var windowsZone))
        {
            return windowsZone;
        }

        return TimeZoneInfo.CreateCustomTimeZone(
            "Europe/Skopje",
            TimeSpan.FromHours(1),
            "Central European Time",
            "Central European Time");
    }
}
