using System.ComponentModel.DataAnnotations;

namespace OhridPulse.Api.DTOs;

public sealed record CommentDto(
    int Id,
    int ReportId,
    int? AuthorId,
    string AuthorName,
    string AuthorRole,
    string Body,
    DateTimeOffset CreatedAt);

public sealed record CreateCommentRequest
{
    [Required]
    [StringLength(600, MinimumLength = 2)]
    public string Body { get; init; } = string.Empty;
}

public sealed record UpdateReportRequest
{
    [Required]
    [StringLength(50, MinimumLength = 2)]
    public string Category { get; init; } = string.Empty;

    [Required]
    [StringLength(150, MinimumLength = 3)]
    public string Title { get; init; } = string.Empty;

    [StringLength(2000)]
    public string? Description { get; init; }

    [StringLength(450000)]
    public string? PhotoUrl { get; init; }
}
