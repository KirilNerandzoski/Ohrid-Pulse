using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using OhridPulse.Api.DTOs;
using OhridPulse.Api.Services;

namespace OhridPulse.Api.Controllers;

[ApiController]
[Route("api/auth")]
[Produces("application/json")]
public sealed class AuthController(IAuthService authService) : ControllerBase
{
    /// <summary>
    /// Creates a new resident account and returns a signed JWT session token.
    /// </summary>
    [HttpPost("register")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<AuthResponseDto>> Register(
        [FromBody] RegisterRequest request,
        CancellationToken ct)
    {
        var result = await authService.RegisterAsync(request, ct);
        if (!result.IsSuccess)
        {
            return result.ErrorType switch
            {
                ServiceErrorType.Conflict => Problem(
                    title: "Account already exists",
                    detail: result.ErrorMessage,
                    statusCode: StatusCodes.Status409Conflict),
                _ => Problem(
                    title: "Registration failed",
                    detail: result.ErrorMessage,
                    statusCode: StatusCodes.Status400BadRequest)
            };
        }

        return Created("/api/auth/me", result.Value);
    }

    /// <summary>
    /// Signs in an existing resident account and returns a signed JWT session token.
    /// </summary>
    [HttpPost("login")]
    [AllowAnonymous]
    [EnableRateLimiting("auth")]
    [ProducesResponseType(typeof(AuthResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<AuthResponseDto>> Login(
        [FromBody] LoginRequest request,
        CancellationToken ct)
    {
        var result = await authService.LoginAsync(request, ct);
        if (!result.IsSuccess)
        {
            return Problem(
                title: "Authentication failed",
                detail: result.ErrorMessage,
                statusCode: StatusCodes.Status401Unauthorized);
        }

        return Ok(result.Value);
    }

    /// <summary>
    /// Returns the currently authenticated resident profile.
    /// </summary>
    [HttpGet("me")]
    [Authorize]
    [ProducesResponseType(typeof(UserDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<UserDto>> Me(CancellationToken ct)
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(sub, out var userId))
        {
            return Unauthorized();
        }

        var result = await authService.GetCurrentUserAsync(userId, ct);
        if (!result.IsSuccess)
        {
            return Problem(
                title: "Session invalid",
                detail: result.ErrorMessage,
                statusCode: StatusCodes.Status401Unauthorized);
        }

        return Ok(result.Value);
    }

    /// <summary>
    /// Updates the signed-in user's password after verifying their current password.
    /// </summary>
    [HttpPost("change-password")]
    [Authorize]
    [EnableRateLimiting("auth")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult> ChangePassword(
        [FromBody] ChangePasswordRequest request,
        CancellationToken ct)
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(sub, out var userId))
        {
            return Unauthorized();
        }

        var result = await authService.ChangePasswordAsync(userId, request, ct);
        if (!result.IsSuccess)
        {
            return result.ErrorType switch
            {
                ServiceErrorType.Unauthorized => Problem(
                    title: "Session invalid",
                    detail: result.ErrorMessage,
                    statusCode: StatusCodes.Status401Unauthorized),
                _ => Problem(
                    title: "Password update failed",
                    detail: result.ErrorMessage,
                    statusCode: StatusCodes.Status400BadRequest)
            };
        }

        return Ok(new { updated = true });
    }
}
