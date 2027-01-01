using OhridPulse.Api.DTOs;

namespace OhridPulse.Api.Services;

public interface IAuthService
{
    Task<ServiceResult<AuthResponseDto>> RegisterAsync(
        RegisterRequest request,
        CancellationToken ct = default);

    Task<ServiceResult<AuthResponseDto>> LoginAsync(
        LoginRequest request,
        CancellationToken ct = default);

    Task<ServiceResult<UserDto>> GetCurrentUserAsync(
        int userId,
        CancellationToken ct = default);

    Task<ServiceResult<bool>> ChangePasswordAsync(
        int userId,
        ChangePasswordRequest request,
        CancellationToken ct = default);
}
