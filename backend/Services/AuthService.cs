using System.Net.Mail;
using OhridPulse.Api.Data.Entities;
using OhridPulse.Api.Data.Repositories;
using OhridPulse.Api.DTOs;

namespace OhridPulse.Api.Services;

public sealed class AuthService(
    IUserRepository userRepository,
    IPasswordHasher passwordHasher,
    IJwtTokenService jwtTokenService) : IAuthService
{
    public async Task<ServiceResult<AuthResponseDto>> RegisterAsync(
        RegisterRequest request,
        CancellationToken ct = default)
    {
        var displayName = request.DisplayName.Trim();
        if (displayName.Length < 2 || displayName.Length > 80)
        {
            return ServiceResult<AuthResponseDto>.ValidationError(
                "Display name must be between 2 and 80 characters.");
        }

        var normalizedEmail = NormalizeEmail(request.Email);
        if (string.IsNullOrWhiteSpace(normalizedEmail) || !IsValidEmail(normalizedEmail))
        {
            return ServiceResult<AuthResponseDto>.ValidationError(
                "Please enter a valid email address.");
        }

        if (string.IsNullOrEmpty(request.Password) || request.Password.Length < 8)
        {
            return ServiceResult<AuthResponseDto>.ValidationError(
                "Password must be at least 8 characters long.");
        }

        if (await userRepository.ExistsByEmailAsync(normalizedEmail, ct))
        {
            return ServiceResult<AuthResponseDto>.Conflict(
                "An account with this email address already exists.");
        }

        var user = new User
        {
            DisplayName = displayName,
            Email = normalizedEmail,
            PasswordHash = passwordHasher.HashPassword(request.Password),
            Role = UserRoles.Resident,
            CreatedAt = DateTimeOffset.UtcNow
        };

        var created = await userRepository.AddAsync(user, ct);
        var (token, expiresAt) = jwtTokenService.CreateToken(created);

        return ServiceResult<AuthResponseDto>.Ok(
            new AuthResponseDto(token, expiresAt, MapToDto(created)));
    }

    public async Task<ServiceResult<AuthResponseDto>> LoginAsync(
        LoginRequest request,
        CancellationToken ct = default)
    {
        var normalizedEmail = NormalizeEmail(request.Email);
        if (string.IsNullOrWhiteSpace(normalizedEmail) || string.IsNullOrEmpty(request.Password))
        {
            return ServiceResult<AuthResponseDto>.Unauthorized("Invalid email or password.");
        }

        var user = await userRepository.GetByEmailAsync(normalizedEmail, ct);
        if (user is null || !passwordHasher.VerifyPassword(request.Password, user.PasswordHash))
        {
            return ServiceResult<AuthResponseDto>.Unauthorized("Invalid email or password.");
        }

        var (token, expiresAt) = jwtTokenService.CreateToken(user);
        return ServiceResult<AuthResponseDto>.Ok(
            new AuthResponseDto(token, expiresAt, MapToDto(user)));
    }

    public async Task<ServiceResult<UserDto>> GetCurrentUserAsync(
        int userId,
        CancellationToken ct = default)
    {
        var user = await userRepository.GetByIdAsync(userId, ct);
        if (user is null)
        {
            return ServiceResult<UserDto>.Unauthorized("Session is no longer valid.");
        }

        return ServiceResult<UserDto>.Ok(MapToDto(user));
    }

    public async Task<ServiceResult<bool>> ChangePasswordAsync(
        int userId,
        ChangePasswordRequest request,
        CancellationToken ct = default)
    {
        if (string.IsNullOrEmpty(request.NewPassword) || request.NewPassword.Length < 8)
        {
            return ServiceResult<bool>.ValidationError("New password must be at least 8 characters long.");
        }

        var user = await userRepository.GetByIdAsync(userId, ct);
        if (user is null)
        {
            return ServiceResult<bool>.Unauthorized("Session is no longer valid.");
        }

        if (!passwordHasher.VerifyPassword(request.CurrentPassword, user.PasswordHash))
        {
            return ServiceResult<bool>.ValidationError("Current password is incorrect.");
        }

        var nextHash = passwordHasher.HashPassword(request.NewPassword);
        var updated = await userRepository.UpdatePasswordHashAsync(userId, nextHash, ct);
        return updated
            ? ServiceResult<bool>.Ok(true)
            : ServiceResult<bool>.NotFound("Account not found.");
    }

    private static string NormalizeEmail(string email) => email.Trim().ToLowerInvariant();

    private static bool IsValidEmail(string email)
    {
        try
        {
            var addr = new MailAddress(email);
            return string.Equals(addr.Address, email, StringComparison.OrdinalIgnoreCase);
        }
        catch
        {
            return false;
        }
    }

    private static UserDto MapToDto(User user) =>
        new(user.Id, user.DisplayName, user.Email, user.Role, user.CreatedAt);
}
