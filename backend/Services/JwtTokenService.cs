using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using OhridPulse.Api.Data.Entities;

namespace OhridPulse.Api.Services;

public interface IJwtTokenService
{
    (string Token, DateTimeOffset ExpiresAt) CreateToken(User user);
    ClaimsPrincipal? ValidateToken(string token);
}

public sealed class JwtTokenService : IJwtTokenService
{
    private const string Issuer = "ohrid-pulse-api";
    private const string Audience = "ohrid-pulse-web";
    private static readonly TimeSpan TokenLifetime = TimeSpan.FromDays(7);

    private readonly byte[] _signingKey;

    public JwtTokenService(IConfiguration configuration, IHostEnvironment environment, ILogger<JwtTokenService> logger)
    {
        var configuredSecret = configuration["Auth:JwtSecret"];
        if (string.IsNullOrWhiteSpace(configuredSecret))
        {
            configuredSecret = Environment.GetEnvironmentVariable("AUTH_JWT_SECRET");
        }

        if (string.IsNullOrWhiteSpace(configuredSecret) || configuredSecret.Length < 32)
        {
            if (!environment.IsDevelopment())
            {
                throw new InvalidOperationException(
                    "Auth:JwtSecret (or AUTH_JWT_SECRET) must be configured with at least 32 characters in production.");
            }

            logger.LogWarning(
                "Auth:JwtSecret is not set. Using a local development fallback key. Set AUTH_JWT_SECRET before deploying.");
            configuredSecret = "ohrid-pulse-local-dev-signing-key-change-in-production-2026!";
        }

        _signingKey = Encoding.UTF8.GetBytes(configuredSecret);
    }

    public (string Token, DateTimeOffset ExpiresAt) CreateToken(User user)
    {
        var now = DateTimeOffset.UtcNow;
        var expiresAt = now.Add(TokenLifetime);

        var headerJson = JsonSerializer.Serialize(new Dictionary<string, object>
        {
            ["alg"] = "HS256",
            ["typ"] = "JWT"
        });

        var payloadJson = JsonSerializer.Serialize(new Dictionary<string, object>
        {
            ["sub"] = user.Id.ToString(),
            ["email"] = user.Email,
            ["name"] = user.DisplayName,
            ["role"] = string.IsNullOrWhiteSpace(user.Role) ? UserRoles.Resident : user.Role,
            ["iss"] = Issuer,
            ["aud"] = Audience,
            ["iat"] = now.ToUnixTimeSeconds(),
            ["exp"] = expiresAt.ToUnixTimeSeconds()
        });

        var headerSegment = Base64UrlEncode(Encoding.UTF8.GetBytes(headerJson));
        var payloadSegment = Base64UrlEncode(Encoding.UTF8.GetBytes(payloadJson));
        var signingInput = $"{headerSegment}.{payloadSegment}";
        var signature = ComputeSignature(signingInput);

        return ($"{signingInput}.{signature}", expiresAt);
    }

    public ClaimsPrincipal? ValidateToken(string token)
    {
        if (string.IsNullOrWhiteSpace(token))
        {
            return null;
        }

        var parts = token.Split('.');
        if (parts.Length != 3)
        {
            return null;
        }

        var signingInput = $"{parts[0]}.{parts[1]}";
        var expectedSignature = ComputeSignature(signingInput);

        if (!CryptographicOperations.FixedTimeEquals(
                Encoding.ASCII.GetBytes(parts[2]),
                Encoding.ASCII.GetBytes(expectedSignature)))
        {
            return null;
        }

        try
        {
            var payloadBytes = Base64UrlDecode(parts[1]);
            using var doc = JsonDocument.Parse(payloadBytes);
            var root = doc.RootElement;

            if (!root.TryGetProperty("exp", out var expElement) || !expElement.TryGetInt64(out var expUnix))
            {
                return null;
            }

            if (DateTimeOffset.UtcNow.ToUnixTimeSeconds() >= expUnix)
            {
                return null;
            }

            if (!root.TryGetProperty("iss", out var issElement) || issElement.GetString() != Issuer ||
                !root.TryGetProperty("aud", out var audElement) || audElement.GetString() != Audience)
            {
                return null;
            }

            var sub = root.TryGetProperty("sub", out var subEl) ? subEl.GetString() : null;
            var email = root.TryGetProperty("email", out var emailEl) ? emailEl.GetString() : null;
            var name = root.TryGetProperty("name", out var nameEl) ? nameEl.GetString() : null;
            var role = root.TryGetProperty("role", out var roleEl) ? roleEl.GetString() : UserRoles.Resident;

            if (string.IsNullOrWhiteSpace(sub) || !int.TryParse(sub, out _))
            {
                return null;
            }

            var claims = new List<Claim>
            {
                new(ClaimTypes.NameIdentifier, sub),
                new(ClaimTypes.Email, email ?? string.Empty),
                new(ClaimTypes.Name, name ?? string.Empty),
                new(ClaimTypes.Role, string.IsNullOrWhiteSpace(role) ? UserRoles.Resident : role)
            };

            var identity = new ClaimsIdentity(claims, JwtAuthenticationDefaults.SchemeName);
            return new ClaimsPrincipal(identity);
        }
        catch
        {
            return null;
        }
    }

    private string ComputeSignature(string input)
    {
        using var hmac = new HMACSHA256(_signingKey);
        var hash = hmac.ComputeHash(Encoding.UTF8.GetBytes(input));
        return Base64UrlEncode(hash);
    }

    private static string Base64UrlEncode(byte[] input)
    {
        return Convert.ToBase64String(input)
            .TrimEnd('=')
            .Replace('+', '-')
            .Replace('/', '_');
    }

    private static byte[] Base64UrlDecode(string input)
    {
        var padded = input.Replace('-', '+').Replace('_', '/');
        switch (padded.Length % 4)
        {
            case 2:
                padded += "==";
                break;
            case 3:
                padded += "=";
                break;
        }

        return Convert.FromBase64String(padded);
    }
}
