using System.ComponentModel.DataAnnotations;

namespace OhridPulse.Api.DTOs;

public sealed class UpdateReportStatusRequest
{
    [Required]
    [MaxLength(20)]
    public string Status { get; init; } = string.Empty;
}
