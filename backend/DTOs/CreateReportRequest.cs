using System.ComponentModel.DataAnnotations;

namespace OhridPulse.Api.DTOs;

public sealed class CreateReportRequest
{
    [Required]
    [MaxLength(30)]
    public string ReportType { get; init; } = string.Empty;

    [Required]
    [MaxLength(50)]
    public string Category { get; init; } = string.Empty;

    [Required]
    [StringLength(150, MinimumLength = 3)]
    public string Title { get; init; } = string.Empty;

    [MaxLength(2000)]
    public string? Description { get; init; }

    [Range(-90.0, 90.0)]
    public double? Lat { get; init; }

    [Range(-180.0, 180.0)]
    public double? Lng { get; init; }

    public int? RouteId { get; init; }

    [MaxLength(450000)]
    public string? PhotoUrl { get; init; }
}
