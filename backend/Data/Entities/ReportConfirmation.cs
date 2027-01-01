namespace OhridPulse.Api.Data.Entities;

public sealed class ReportConfirmation
{
    public int ReportId { get; set; }
    public int UserId { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public Report? Report { get; set; }
    public User? User { get; set; }
}
