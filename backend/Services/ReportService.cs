using OhridPulse.Api.Data.Entities;
using OhridPulse.Api.Data.Repositories;
using OhridPulse.Api.DTOs;

namespace OhridPulse.Api.Services;

public sealed class ReportService(
    IReportRepository reportRepository,
    IBusRouteRepository routeRepository) : IReportService
{
    private static readonly Dictionary<string, string> AllowedReportTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Issue"] = "Issue",
        ["Outage"] = "Outage",
        ["BusDelay"] = "BusDelay"
    };

    private static readonly Dictionary<string, string> AllowedStatuses = new(StringComparer.OrdinalIgnoreCase)
    {
        ["Open"] = "Open",
        ["InProgress"] = "InProgress",
        ["Resolved"] = "Resolved"
    };

    public async Task<ServiceResult<IReadOnlyList<ReportDto>>> GetReportsAsync(
        string? reportType,
        string? status,
        CancellationToken ct = default)
    {
        string? normalizedType = null;
        string? normalizedStatus = null;

        if (!string.IsNullOrWhiteSpace(reportType))
        {
            if (!AllowedReportTypes.TryGetValue(reportType.Trim(), out normalizedType))
            {
                return ServiceResult<IReadOnlyList<ReportDto>>.ValidationError(
                    "Invalid report type. Allowed values are: Issue, Outage, BusDelay.");
            }
        }

        if (!string.IsNullOrWhiteSpace(status))
        {
            if (!AllowedStatuses.TryGetValue(status.Trim(), out normalizedStatus))
            {
                return ServiceResult<IReadOnlyList<ReportDto>>.ValidationError(
                    "Invalid status filter. Allowed values are: Open, InProgress, Resolved.");
            }
        }

        var reports = await reportRepository.GetFilteredAsync(normalizedType, normalizedStatus, ct);
        var dtos = reports.Select(MapToDto).ToList();

        return ServiceResult<IReadOnlyList<ReportDto>>.Ok(dtos);
    }

    public async Task<ServiceResult<ReportDto>> CreateReportAsync(
        CreateReportRequest request,
        int userId,
        CancellationToken ct = default)
    {
        if (!AllowedReportTypes.TryGetValue(request.ReportType.Trim(), out var normalizedType))
        {
            return ServiceResult<ReportDto>.ValidationError(
                "Invalid reportType. Allowed values are: Issue, Outage, BusDelay.");
        }

        var category = request.Category.Trim();
        if (string.IsNullOrWhiteSpace(category))
        {
            return ServiceResult<ReportDto>.ValidationError("Category is required.");
        }

        var title = request.Title.Trim();
        if (title.Length < 3)
        {
            return ServiceResult<ReportDto>.ValidationError("Title must be at least 3 characters.");
        }

        if (request.Lat.HasValue != request.Lng.HasValue)
        {
            return ServiceResult<ReportDto>.ValidationError(
                "Both latitude and longitude must be provided together.");
        }

        var photoResult = SanitizePhotoUrl(request.PhotoUrl);
        if (!photoResult.IsSuccess)
        {
            return ServiceResult<ReportDto>.ValidationError(photoResult.ErrorMessage!);
        }

        if (request.RouteId.HasValue)
        {
            var route = await routeRepository.GetByIdAsync(request.RouteId.Value, ct);
            if (route is null)
            {
                return ServiceResult<ReportDto>.ValidationError(
                    $"Bus route with id {request.RouteId.Value} was not found.");
            }
        }

        var entity = new Report
        {
            ReportType = normalizedType,
            Category = category,
            Title = title,
            Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim(),
            Lat = request.Lat,
            Lng = request.Lng,
            RouteId = request.RouteId,
            UserId = userId,
            PhotoUrl = photoResult.Value,
            Status = "Open",
            Confirmations = 1,
            CreatedAt = DateTimeOffset.UtcNow
        };

        var created = await reportRepository.AddAsync(entity, ct);
        return ServiceResult<ReportDto>.Ok(MapToDto(created));
    }

    public async Task<ServiceResult<ReportDto>> UpdateReportAsync(
        int id,
        UpdateReportRequest request,
        int actorUserId,
        bool isSuperAdmin,
        CancellationToken ct = default)
    {
        var existing = await reportRepository.GetByIdAsync(id, ct);
        if (existing is null)
        {
            return ServiceResult<ReportDto>.NotFound($"Report with id {id} was not found.");
        }

        if (!isSuperAdmin && existing.UserId != actorUserId)
        {
            return ServiceResult<ReportDto>.Forbidden("You can only edit your own reports.");
        }

        var category = request.Category.Trim();
        var title = request.Title.Trim();
        if (string.IsNullOrWhiteSpace(category))
        {
            return ServiceResult<ReportDto>.ValidationError("Category is required.");
        }

        if (title.Length < 3)
        {
            return ServiceResult<ReportDto>.ValidationError("Title must be at least 3 characters.");
        }

        var photoResult = SanitizePhotoUrl(request.PhotoUrl);
        if (!photoResult.IsSuccess)
        {
            return ServiceResult<ReportDto>.ValidationError(photoResult.ErrorMessage!);
        }

        var updated = await reportRepository.UpdateDetailsAsync(
            id,
            category,
            title,
            string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim(),
            photoResult.Value,
            ct);

        if (updated is null)
        {
            return ServiceResult<ReportDto>.NotFound($"Report with id {id} was not found.");
        }

        return ServiceResult<ReportDto>.Ok(MapToDto(updated));
    }

    public async Task<ServiceResult<ReportDto>> UpdateStatusAsync(
        int id,
        UpdateReportStatusRequest request,
        CancellationToken ct = default)
    {
        if (!AllowedStatuses.TryGetValue(request.Status.Trim(), out var normalizedStatus))
        {
            return ServiceResult<ReportDto>.ValidationError(
                "Invalid status. Allowed values are: Open, InProgress, Resolved.");
        }

        var updated = await reportRepository.UpdateStatusAsync(id, normalizedStatus, ct);
        if (updated is null)
        {
            return ServiceResult<ReportDto>.NotFound($"Report with id {id} was not found.");
        }

        return ServiceResult<ReportDto>.Ok(MapToDto(updated));
    }

    public async Task<ServiceResult<ReportDto>> ConfirmReportAsync(
        int id,
        int userId,
        CancellationToken ct = default)
    {
        var updated = await reportRepository.ConfirmByUserAsync(id, userId, ct);
        if (updated is null)
        {
            return ServiceResult<ReportDto>.NotFound($"Report with id {id} was not found.");
        }

        return ServiceResult<ReportDto>.Ok(MapToDto(updated));
    }

    public async Task<ServiceResult<bool>> DeleteReportAsync(
        int id,
        int actorUserId,
        bool isSuperAdmin,
        CancellationToken ct = default)
    {
        var existing = await reportRepository.GetByIdAsync(id, ct);
        if (existing is null)
        {
            return ServiceResult<bool>.NotFound($"Report with id {id} was not found.");
        }

        if (!isSuperAdmin && existing.UserId != actorUserId)
        {
            return ServiceResult<bool>.Forbidden("You can only delete your own reports.");
        }

        await reportRepository.DeleteAsync(id, ct);
        return ServiceResult<bool>.Ok(true);
    }

    public async Task<ServiceResult<IReadOnlyList<CommentDto>>> GetCommentsAsync(
        int reportId,
        CancellationToken ct = default)
    {
        var report = await reportRepository.GetByIdAsync(reportId, ct);
        if (report is null)
        {
            return ServiceResult<IReadOnlyList<CommentDto>>.NotFound($"Report with id {reportId} was not found.");
        }

        var comments = await reportRepository.GetCommentsAsync(reportId, ct);
        return ServiceResult<IReadOnlyList<CommentDto>>.Ok(comments.Select(MapCommentToDto).ToList());
    }

    public async Task<ServiceResult<CommentDto>> AddCommentAsync(
        int reportId,
        CreateCommentRequest request,
        int userId,
        CancellationToken ct = default)
    {
        var report = await reportRepository.GetByIdAsync(reportId, ct);
        if (report is null)
        {
            return ServiceResult<CommentDto>.NotFound($"Report with id {reportId} was not found.");
        }

        var body = request.Body.Trim();
        if (body.Length < 2 || body.Length > 600)
        {
            return ServiceResult<CommentDto>.ValidationError("Comment must be between 2 and 600 characters.");
        }

        var created = await reportRepository.AddCommentAsync(new ReportComment
        {
            ReportId = reportId,
            UserId = userId,
            Body = body,
            CreatedAt = DateTimeOffset.UtcNow
        }, ct);

        return ServiceResult<CommentDto>.Ok(MapCommentToDto(created));
    }

    public async Task<ServiceResult<bool>> DeleteCommentAsync(
        int reportId,
        int commentId,
        int actorUserId,
        bool isSuperAdmin,
        CancellationToken ct = default)
    {
        var existing = await reportRepository.GetCommentByIdAsync(commentId, ct);
        if (existing is null || existing.ReportId != reportId)
        {
            return ServiceResult<bool>.NotFound("Comment not found.");
        }

        if (!isSuperAdmin && existing.UserId != actorUserId)
        {
            return ServiceResult<bool>.Forbidden("You can only delete your own comments.");
        }

        await reportRepository.DeleteCommentAsync(commentId, ct);
        return ServiceResult<bool>.Ok(true);
    }

    private static ServiceResult<string?> SanitizePhotoUrl(string? photoUrl)
    {
        if (string.IsNullOrWhiteSpace(photoUrl))
        {
            return ServiceResult<string?>.Ok(null);
        }

        var trimmedUrl = photoUrl.Trim();
        var isSafeDataImage =
            (trimmedUrl.StartsWith("data:image/jpeg;base64,", StringComparison.OrdinalIgnoreCase) ||
             trimmedUrl.StartsWith("data:image/png;base64,", StringComparison.OrdinalIgnoreCase) ||
             trimmedUrl.StartsWith("data:image/webp;base64,", StringComparison.OrdinalIgnoreCase)) &&
            trimmedUrl.Length <= 450_000;

        var isHttpUrl =
            Uri.TryCreate(trimmedUrl, UriKind.Absolute, out var parsedUri) &&
            (parsedUri.Scheme == Uri.UriSchemeHttp || parsedUri.Scheme == Uri.UriSchemeHttps);

        if (!isSafeDataImage && !isHttpUrl)
        {
            return ServiceResult<string?>.ValidationError(
                "photoUrl must be a valid http(s) URL or a compressed JPEG/PNG/WebP image.");
        }

        return ServiceResult<string?>.Ok(trimmedUrl);
    }

    private static ReportDto MapToDto(Report report)
    {
        RouteSummaryDto? routeSummary = report.Route is null
            ? null
            : new RouteSummaryDto(
                report.Route.Id,
                report.Route.Origin,
                report.Route.Destination,
                report.Route.Operator,
                report.Route.Season);

        return new ReportDto(
            report.Id,
            report.ReportType,
            report.Category,
            report.Title,
            report.Description,
            report.Lat,
            report.Lng,
            report.RouteId,
            routeSummary,
            report.PhotoUrl,
            report.Status,
            report.Confirmations,
            report.Comments?.Count ?? 0,
            report.UserId,
            report.User?.DisplayName,
            report.CreatedAt);
    }

    private static CommentDto MapCommentToDto(ReportComment comment) =>
        new(
            comment.Id,
            comment.ReportId,
            comment.UserId,
            comment.User?.DisplayName ?? "Ohrid Resident",
            comment.User?.Role ?? UserRoles.Resident,
            comment.Body,
            comment.CreatedAt);
}
