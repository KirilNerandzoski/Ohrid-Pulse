namespace OhridPulse.Api.Data.Entities;

public sealed class Report
{
    public int Id { get; set; }
    public string ReportType { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public double? Lat { get; set; }
    public double? Lng { get; set; }
    public int? RouteId { get; set; }
    public int? UserId { get; set; }
    public string? PhotoUrl { get; set; }
    public string Status { get; set; } = "Open";
    public int Confirmations { get; set; } = 1;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public BusRoute? Route { get; set; }
    public User? User { get; set; }
    public ICollection<ReportComment> Comments { get; set; } = new List<ReportComment>();
    public ICollection<ReportConfirmation> ConfirmationRecords { get; set; } = new List<ReportConfirmation>();
}
