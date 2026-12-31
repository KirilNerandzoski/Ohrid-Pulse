using Microsoft.EntityFrameworkCore;
using OhridPulse.Api.Data.Entities;

namespace OhridPulse.Api.Data.Repositories;

public sealed class ReportRepository(AppDbContext dbContext) : IReportRepository
{
    public async Task<IReadOnlyList<Report>> GetFilteredAsync(
        string? reportType,
        string? status,
        CancellationToken ct = default)
    {
        IQueryable<Report> query = dbContext.Reports
            .AsNoTracking()
            .Include(r => r.Route)
            .Include(r => r.User);

        if (!string.IsNullOrWhiteSpace(reportType))
        {
            query = query.Where(r => r.ReportType == reportType);
        }

        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(r => r.Status == status);
        }

        return await query
            .OrderByDescending(r => r.CreatedAt)
            .ThenByDescending(r => r.Id)
            .ToListAsync(ct);
    }

    public async Task<Report?> GetByIdAsync(int id, CancellationToken ct = default)
    {
        return await dbContext.Reports
            .AsNoTracking()
            .Include(r => r.Route)
            .Include(r => r.User)
            .FirstOrDefaultAsync(r => r.Id == id, ct);
    }

    public async Task<Report> AddAsync(Report report, CancellationToken ct = default)
    {
        dbContext.Reports.Add(report);
        await dbContext.SaveChangesAsync(ct);

        if (report.RouteId.HasValue)
        {
            await dbContext.Entry(report).Reference(r => r.Route).LoadAsync(ct);
        }

        if (report.UserId.HasValue)
        {
            await dbContext.Entry(report).Reference(r => r.User).LoadAsync(ct);
        }

        return report;
    }

    public async Task<Report?> UpdateStatusAsync(int id, string status, CancellationToken ct = default)
    {
        var existing = await dbContext.Reports
            .Include(r => r.Route)
            .Include(r => r.User)
            .FirstOrDefaultAsync(r => r.Id == id, ct);

        if (existing is null)
        {
            return null;
        }

        existing.Status = status;
        await dbContext.SaveChangesAsync(ct);
        return existing;
    }

    public async Task<Report?> IncrementConfirmationsAsync(int id, CancellationToken ct = default)
    {
        var existing = await dbContext.Reports
            .Include(r => r.Route)
            .Include(r => r.User)
            .FirstOrDefaultAsync(r => r.Id == id, ct);

        if (existing is null)
        {
            return null;
        }

        existing.Confirmations += 1;
        await dbContext.SaveChangesAsync(ct);
        return existing;
    }
}
