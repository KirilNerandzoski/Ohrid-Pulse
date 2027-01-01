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
            .Include(r => r.User)
            .Include(r => r.Comments);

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
            .Include(r => r.Comments)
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

    public async Task<Report?> UpdateDetailsAsync(
        int id,
        string category,
        string title,
        string? description,
        string? photoUrl,
        CancellationToken ct = default)
    {
        var existing = await dbContext.Reports
            .Include(r => r.Route)
            .Include(r => r.User)
            .Include(r => r.Comments)
            .FirstOrDefaultAsync(r => r.Id == id, ct);

        if (existing is null)
        {
            return null;
        }

        existing.Category = category;
        existing.Title = title;
        existing.Description = description;
        existing.PhotoUrl = photoUrl;
        await dbContext.SaveChangesAsync(ct);
        return existing;
    }

    public async Task<Report?> UpdateStatusAsync(int id, string status, CancellationToken ct = default)
    {
        var existing = await dbContext.Reports
            .Include(r => r.Route)
            .Include(r => r.User)
            .Include(r => r.Comments)
            .FirstOrDefaultAsync(r => r.Id == id, ct);

        if (existing is null)
        {
            return null;
        }

        existing.Status = status;
        await dbContext.SaveChangesAsync(ct);
        return existing;
    }

    public async Task<Report?> ConfirmByUserAsync(int reportId, int userId, CancellationToken ct = default)
    {
        var existing = await dbContext.Reports
            .Include(r => r.Route)
            .Include(r => r.User)
            .Include(r => r.Comments)
            .FirstOrDefaultAsync(r => r.Id == reportId, ct);

        if (existing is null)
        {
            return null;
        }

        // True server-side deduplication: one confirmation per (report_id, user_id)
        var alreadyConfirmed = await dbContext.ReportConfirmations
            .AnyAsync(c => c.ReportId == reportId && c.UserId == userId, ct);

        if (!alreadyConfirmed)
        {
            dbContext.ReportConfirmations.Add(new ReportConfirmation
            {
                ReportId = reportId,
                UserId = userId,
                CreatedAt = DateTimeOffset.UtcNow
            });
            existing.Confirmations += 1;
            await dbContext.SaveChangesAsync(ct);
        }

        return existing;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken ct = default)
    {
        var existing = await dbContext.Reports.FirstOrDefaultAsync(r => r.Id == id, ct);
        if (existing is null)
        {
            return false;
        }

        dbContext.Reports.Remove(existing);
        await dbContext.SaveChangesAsync(ct);
        return true;
    }

    public async Task<IReadOnlyList<ReportComment>> GetCommentsAsync(int reportId, CancellationToken ct = default)
    {
        return await dbContext.ReportComments
            .AsNoTracking()
            .Include(c => c.User)
            .Where(c => c.ReportId == reportId)
            .OrderBy(c => c.CreatedAt)
            .ThenBy(c => c.Id)
            .ToListAsync(ct);
    }

    public async Task<ReportComment?> GetCommentByIdAsync(int commentId, CancellationToken ct = default)
    {
        return await dbContext.ReportComments
            .AsNoTracking()
            .Include(c => c.User)
            .FirstOrDefaultAsync(c => c.Id == commentId, ct);
    }

    public async Task<ReportComment> AddCommentAsync(ReportComment comment, CancellationToken ct = default)
    {
        dbContext.ReportComments.Add(comment);
        await dbContext.SaveChangesAsync(ct);

        if (comment.UserId.HasValue)
        {
            await dbContext.Entry(comment).Reference(c => c.User).LoadAsync(ct);
        }

        return comment;
    }

    public async Task<bool> DeleteCommentAsync(int commentId, CancellationToken ct = default)
    {
        var existing = await dbContext.ReportComments.FirstOrDefaultAsync(c => c.Id == commentId, ct);
        if (existing is null)
        {
            return false;
        }

        dbContext.ReportComments.Remove(existing);
        await dbContext.SaveChangesAsync(ct);
        return true;
    }
}
