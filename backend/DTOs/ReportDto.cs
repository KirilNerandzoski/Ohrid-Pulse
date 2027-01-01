namespace OhridPulse.Api.DTOs;

public sealed record RouteSummaryDto(
    int Id,
    string Origin,
    string Destination,
    string? Operator,
    string Season);

public sealed record ReportDto(
    int Id,
    string ReportType,
    string Category,
    string Title,
    string? Description,
    double? Lat,
    double? Lng,
    int? RouteId,
    RouteSummaryDto? Route,
    string? PhotoUrl,
    string Status,
    int Confirmations,
    int CommentCount,
    int? AuthorId,
    string? AuthorName,
    DateTimeOffset CreatedAt);
