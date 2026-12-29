using Microsoft.AspNetCore.Mvc;
using OhridPulse.Api.DTOs;
using OhridPulse.Api.Services;

namespace OhridPulse.Api.Controllers;

[ApiController]
[Route("api/routes")]
[Produces("application/json")]
public sealed class RoutesController(IBusRouteService busRouteService) : ControllerBase
{
    /// <summary>
    /// Returns matching bus routes with next departure and countdown computed in Europe/Skopje (CET/CEST) time.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<BusRouteDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<ActionResult<IReadOnlyList<BusRouteDto>>> GetRoutes(
        [FromQuery] string? season,
        CancellationToken ct)
    {
        var result = await busRouteService.GetRoutesAsync(season, ct);

        if (!result.IsSuccess)
        {
            return Problem(
                title: "Invalid query parameter",
                detail: result.ErrorMessage,
                statusCode: StatusCodes.Status400BadRequest);
        }

        return Ok(result.Value);
    }
}
