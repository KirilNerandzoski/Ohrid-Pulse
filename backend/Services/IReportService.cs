using OhridPulse.Api.DTOs;

namespace OhridPulse.Api.Services;

public interface IReportService
{
    Task<ServiceResult<IReadOnlyList<ReportDto>>> GetReportsAsync(
        string? reportType,
        string? status,
        CancellationToken ct = default);

    Task<ServiceResult<ReportDto>> CreateReportAsync(
        CreateReportRequest request,
        int userId,
        CancellationToken ct = default);

    Task<ServiceResult<ReportDto>> UpdateReportAsync(
        int id,
        UpdateReportRequest request,
        int actorUserId,
        bool isSuperAdmin,
        CancellationToken ct = default);

    Task<ServiceResult<ReportDto>> UpdateStatusAsync(
        int id,
        UpdateReportStatusRequest request,
        CancellationToken ct = default);

    Task<ServiceResult<ReportDto>> ConfirmReportAsync(
        int id,
        int userId,
        CancellationToken ct = default);

    Task<ServiceResult<bool>> DeleteReportAsync(
        int id,
        int actorUserId,
        bool isSuperAdmin,
        CancellationToken ct = default);

    Task<ServiceResult<IReadOnlyList<CommentDto>>> GetCommentsAsync(
        int reportId,
        CancellationToken ct = default);

    Task<ServiceResult<CommentDto>> AddCommentAsync(
        int reportId,
        CreateCommentRequest request,
        int userId,
        CancellationToken ct = default);

    Task<ServiceResult<bool>> DeleteCommentAsync(
        int reportId,
        int commentId,
        int actorUserId,
        bool isSuperAdmin,
        CancellationToken ct = default);
}
