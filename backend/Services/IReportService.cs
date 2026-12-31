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

    Task<ServiceResult<ReportDto>> UpdateStatusAsync(
        int id,
        UpdateReportStatusRequest request,
        CancellationToken ct = default);

    Task<ServiceResult<ReportDto>> ConfirmReportAsync(
        int id,
        CancellationToken ct = default);
}
