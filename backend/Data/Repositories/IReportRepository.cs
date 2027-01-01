using OhridPulse.Api.Data.Entities;

namespace OhridPulse.Api.Data.Repositories;

public interface IReportRepository
{
    Task<IReadOnlyList<Report>> GetFilteredAsync(string? reportType, string? status, CancellationToken ct = default);
    Task<Report?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<Report> AddAsync(Report report, CancellationToken ct = default);
    Task<Report?> UpdateDetailsAsync(int id, string category, string title, string? description, string? photoUrl, CancellationToken ct = default);
    Task<Report?> UpdateStatusAsync(int id, string status, CancellationToken ct = default);
    Task<Report?> ConfirmByUserAsync(int reportId, int userId, CancellationToken ct = default);
    Task<bool> DeleteAsync(int id, CancellationToken ct = default);

    Task<IReadOnlyList<ReportComment>> GetCommentsAsync(int reportId, CancellationToken ct = default);
    Task<ReportComment?> GetCommentByIdAsync(int commentId, CancellationToken ct = default);
    Task<ReportComment> AddCommentAsync(ReportComment comment, CancellationToken ct = default);
    Task<bool> DeleteCommentAsync(int commentId, CancellationToken ct = default);
}
