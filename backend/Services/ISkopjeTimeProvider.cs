namespace OhridPulse.Api.Services;

public interface ISkopjeTimeProvider
{
    DateTimeOffset GetCurrentSkopjeTime();
}
