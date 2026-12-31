using Microsoft.AspNetCore.Mvc;
using OhridPulse.Api.DTOs;
using OhridPulse.Api.Services;

namespace OhridPulse.Api.Controllers;

[ApiController]
[Route("api/reports")]
[Produces("application/json")]
public sealed class ReportsController(IReportService reportService) : ControllerBase
{
    /// <summary>
    /// Returns city issue, utility outage, and bus delay reports sorted newest first.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<ReportDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<IReadOnlyList<ReportDto>>> GetReports(
        [FromQuery] string? type,
        [FromQuery] string? status,
        CancellationToken ct)
    {
        var result = await reportService.GetReportsAsync(type, status, ct);

        if (!result.IsSuccess)
        {
            return Problem(
                title: "Invalid query parameter",
                detail: result.ErrorMessage,
                statusCode: StatusCodes.Status400BadRequest);
        }

        return Ok(result.Value);
    }

    /// <summary>
    /// Creates a new Issue, Outage, or BusDelay report.
    /// </summary>
    [HttpPost]
    [ProducesResponseType(typeof(ReportDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<ReportDto>> CreateReport(
        [FromBody] CreateReportRequest request,
        CancellationToken ct)
    {
        var result = await reportService.CreateReportAsync(request, ct);

        if (!result.IsSuccess)
        {
            return Problem(
                title: "Validation failed",
                detail: result.ErrorMessage,
                statusCode: StatusCodes.Status400BadRequest);
        }

        var created = result.Value!;
        return Created($"/api/reports/{created.Id}", created);
    }

    /// <summary>
    /// Updates the status of an existing report (Open, InProgress, Resolved).
    /// </summary>
    [HttpPatch("{id:int}/status")]
    [ProducesResponseType(typeof(ReportDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ReportDto>> UpdateStatus(
        [FromRoute] int id,
        [FromBody] UpdateReportStatusRequest request,
        CancellationToken ct)
    {
        var result = await reportService.UpdateStatusAsync(id, request, ct);

        if (!result.IsSuccess)
        {
            return result.ErrorType switch
            {
                ServiceErrorType.NotFound => Problem(
                    title: "Report not found",
                    detail: result.ErrorMessage,
                    statusCode: StatusCodes.Status404NotFound),
                _ => Problem(
                    title: "Validation failed",
                    detail: result.ErrorMessage,
                    statusCode: StatusCodes.Status400BadRequest)
            };
        }

        return Ok(result.Value);
    }

    /// <summary>
    /// Increments the community "Still active / I see this too" confirmation count for a report.
    /// </summary>
    [HttpPost("{id:int}/confirm")]
    [ProducesResponseType(typeof(ReportDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ReportDto>> ConfirmReport(
        [FromRoute] int id,
        CancellationToken ct)
    {
        var result = await reportService.ConfirmReportAsync(id, ct);

        if (!result.IsSuccess)
        {
            return Problem(
                title: "Report not found",
                detail: result.ErrorMessage,
                statusCode: StatusCodes.Status404NotFound);
        }

        return Ok(result.Value);
    }
}
