using System.ComponentModel.DataAnnotations;

namespace OhridPulse.Api.DTOs;

public sealed record RegisterRequest
{
    [Required]
    [StringLength(80, MinimumLength = 2)]
    public string DisplayName { get; init; } = string.Empty;

    [Required]
    [EmailAddress]
    [StringLength(255)]
    public string Email { get; init; } = string.Empty;

    [Required]
    [StringLength(128, MinimumLength = 8)]
    public string Password { get; init; } = string.Empty;
}

public sealed record LoginRequest
{
    [Required]
    [EmailAddress]
    [StringLength(255)]
    public string Email { get; init; } = string.Empty;

    [Required]
    [StringLength(128, MinimumLength = 1)]
    public string Password { get; init; } = string.Empty;
}

public sealed record ChangePasswordRequest
{
    [Required]
    [StringLength(128, MinimumLength = 1)]
    public string CurrentPassword { get; init; } = string.Empty;

    [Required]
    [StringLength(128, MinimumLength = 8)]
    public string NewPassword { get; init; } = string.Empty;
}

public sealed record UserDto(
    int Id,
    string DisplayName,
    string Email,
    string Role,
    DateTimeOffset CreatedAt);

public sealed record AuthResponseDto(
    string Token,
    DateTimeOffset ExpiresAt,
    UserDto User);
