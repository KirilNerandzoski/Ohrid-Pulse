namespace OhridPulse.Api.Data.Entities;

public sealed class ReportComment
{
    public int Id { get; set; }
    public int ReportId { get; set; }
    public int? UserId { get; set; }
    public string Body { get; set; } = string.Empty;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public Report? Report { get; set; }
    public User? User { get; set; }
}
