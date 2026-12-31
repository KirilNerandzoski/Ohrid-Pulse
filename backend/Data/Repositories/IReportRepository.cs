using OhridPulse.Api.Data.Entities;

namespace OhridPulse.Api.Data.Repositories;

public interface IReportRepository
{
    Task<IReadOnlyList<Report>> GetFilteredAsync(string? reportType, string? status, CancellationToken ct = default);
    Task<Report?> GetByIdAsync(int id, CancellationToken ct = default);
    Task<Report> AddAsync(Report report, CancellationToken ct = default);
    Task<Report?> UpdateStatusAsync(int id, string status, CancellationToken ct = default);
    Task<Report?> IncrementConfirmationsAsync(int id, CancellationToken ct = default);
}
