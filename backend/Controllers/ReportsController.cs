using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using OhridPulse.Api.Data.Entities;
using OhridPulse.Api.DTOs;
using OhridPulse.Api.Services;

namespace OhridPulse.Api.Controllers;

[ApiController]
[Route("api/reports")]
[Produces("application/json")]
public sealed class ReportsController(IReportService reportService) : ControllerBase
{
    /// <summary>
    /// Public read-only endpoint: returns city issue, utility outage, and bus delay reports sorted newest first.
    /// </summary>
    [HttpGet]
    [AllowAnonymous]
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
    /// Authenticated write endpoint: creates a new Issue, Outage, or BusDelay report linked to the signed-in account.
    /// </summary>
    [HttpPost]
    [Authorize]
    [EnableRateLimiting("writes")]
    [ProducesResponseType(typeof(ReportDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<ReportDto>> CreateReport(
        [FromBody] CreateReportRequest request,
        CancellationToken ct)
    {
        if (!TryGetCurrentUserId(out var userId))
        {
            return Unauthorized();
        }

        var result = await reportService.CreateReportAsync(request, userId, ct);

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
    /// Owner or SuperAdmin endpoint: updates an existing report's category, title, description, or photo.
    /// </summary>
    [HttpPut("{id:int}")]
    [Authorize]
    [EnableRateLimiting("writes")]
    [ProducesResponseType(typeof(ReportDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ReportDto>> UpdateReport(
        [FromRoute] int id,
        [FromBody] UpdateReportRequest request,
        CancellationToken ct)
    {
        if (!TryGetCurrentUserId(out var userId))
        {
            return Unauthorized();
        }

        var isSuperAdmin = User.IsInRole(UserRoles.SuperAdmin);
        var result = await reportService.UpdateReportAsync(id, request, userId, isSuperAdmin, ct);

        if (!result.IsSuccess)
        {
            return result.ErrorType switch
            {
                ServiceErrorType.NotFound => Problem(title: "Report not found", detail: result.ErrorMessage, statusCode: StatusCodes.Status404NotFound),
                ServiceErrorType.Forbidden => Problem(title: "Forbidden", detail: result.ErrorMessage, statusCode: StatusCodes.Status403Forbidden),
                _ => Problem(title: "Validation failed", detail: result.ErrorMessage, statusCode: StatusCodes.Status400BadRequest)
            };
        }

        return Ok(result.Value);
    }

    /// <summary>
    /// SuperAdmin-only endpoint: updates the status of an existing report (Open, InProgress, Resolved).
    /// </summary>
    [HttpPatch("{id:int}/status")]
    [Authorize(Roles = UserRoles.SuperAdmin)]
    [EnableRateLimiting("writes")]
    [ProducesResponseType(typeof(ReportDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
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
    /// Authenticated write endpoint: records a server-deduplicated "Still active" confirmation for the signed-in user.
    /// </summary>
    [HttpPost("{id:int}/confirm")]
    [Authorize]
    [EnableRateLimiting("writes")]
    [ProducesResponseType(typeof(ReportDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<ReportDto>> ConfirmReport(
        [FromRoute] int id,
        CancellationToken ct)
    {
        if (!TryGetCurrentUserId(out var userId))
        {
            return Unauthorized();
        }

        var result = await reportService.ConfirmReportAsync(id, userId, ct);

        if (!result.IsSuccess)
        {
            return Problem(
                title: "Report not found",
                detail: result.ErrorMessage,
                statusCode: StatusCodes.Status404NotFound);
        }

        return Ok(result.Value);
    }

    /// <summary>
    /// Owner or SuperAdmin endpoint: deletes a report (and cascades its comments & confirmations).
    /// </summary>
    [HttpDelete("{id:int}")]
    [Authorize]
    [EnableRateLimiting("writes")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult> DeleteReport(
        [FromRoute] int id,
        CancellationToken ct)
    {
        if (!TryGetCurrentUserId(out var userId))
        {
            return Unauthorized();
        }

        var isSuperAdmin = User.IsInRole(UserRoles.SuperAdmin);
        var result = await reportService.DeleteReportAsync(id, userId, isSuperAdmin, ct);

        if (!result.IsSuccess)
        {
            return result.ErrorType switch
            {
                ServiceErrorType.NotFound => Problem(title: "Report not found", detail: result.ErrorMessage, statusCode: StatusCodes.Status404NotFound),
                ServiceErrorType.Forbidden => Problem(title: "Forbidden", detail: result.ErrorMessage, statusCode: StatusCodes.Status403Forbidden),
                _ => Problem(title: "Delete failed", detail: result.ErrorMessage, statusCode: StatusCodes.Status400BadRequest)
            };
        }

        return NoContent();
    }

    /// <summary>
    /// Public read-only endpoint: lists comments for a specific report in chronological order.
    /// </summary>
    [HttpGet("{id:int}/comments")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(IReadOnlyList<CommentDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<IReadOnlyList<CommentDto>>> GetComments(
        [FromRoute] int id,
        CancellationToken ct)
    {
        var result = await reportService.GetCommentsAsync(id, ct);
        if (!result.IsSuccess)
        {
            return Problem(
                title: "Report not found",
                detail: result.ErrorMessage,
                statusCode: StatusCodes.Status404NotFound);
        }

        return Ok(result.Value);
    }

    /// <summary>
    /// Authenticated write endpoint: adds a resident/admin comment to a report.
    /// </summary>
    [HttpPost("{id:int}/comments")]
    [Authorize]
    [EnableRateLimiting("writes")]
    [ProducesResponseType(typeof(CommentDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<CommentDto>> AddComment(
        [FromRoute] int id,
        [FromBody] CreateCommentRequest request,
        CancellationToken ct)
    {
        if (!TryGetCurrentUserId(out var userId))
        {
            return Unauthorized();
        }

        var result = await reportService.AddCommentAsync(id, request, userId, ct);
        if (!result.IsSuccess)
        {
            return result.ErrorType switch
            {
                ServiceErrorType.NotFound => Problem(title: "Report not found", detail: result.ErrorMessage, statusCode: StatusCodes.Status404NotFound),
                _ => Problem(title: "Validation failed", detail: result.ErrorMessage, statusCode: StatusCodes.Status400BadRequest)
            };
        }

        var created = result.Value!;
        return Created($"/api/reports/{id}/comments/{created.Id}", created);
    }

    /// <summary>
    /// Comment owner or SuperAdmin endpoint: deletes a comment.
    /// </summary>
    [HttpDelete("{id:int}/comments/{commentId:int}")]
    [Authorize]
    [EnableRateLimiting("writes")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult> DeleteComment(
        [FromRoute] int id,
        [FromRoute] int commentId,
        CancellationToken ct)
    {
        if (!TryGetCurrentUserId(out var userId))
        {
            return Unauthorized();
        }

        var isSuperAdmin = User.IsInRole(UserRoles.SuperAdmin);
        var result = await reportService.DeleteCommentAsync(id, commentId, userId, isSuperAdmin, ct);

        if (!result.IsSuccess)
        {
            return result.ErrorType switch
            {
                ServiceErrorType.NotFound => Problem(title: "Comment not found", detail: result.ErrorMessage, statusCode: StatusCodes.Status404NotFound),
                ServiceErrorType.Forbidden => Problem(title: "Forbidden", detail: result.ErrorMessage, statusCode: StatusCodes.Status403Forbidden),
                _ => Problem(title: "Delete failed", detail: result.ErrorMessage, statusCode: StatusCodes.Status400BadRequest)
            };
        }

        return NoContent();
    }

    private bool TryGetCurrentUserId(out int userId)
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(sub, out userId);
    }
}
