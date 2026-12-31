using System.Security.Claims;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using OhridPulse.Api.Data;
using OhridPulse.Api.Data.Repositories;
using OhridPulse.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// Configure PostgreSQL (Supabase-compatible via ConnectionStrings__DefaultConnection or DATABASE_URL)
var rawConnectionString = builder.Configuration.GetConnectionString("DefaultConnection");
if (string.IsNullOrWhiteSpace(rawConnectionString))
{
    rawConnectionString = Environment.GetEnvironmentVariable("DATABASE_URL");
}

if (string.IsNullOrWhiteSpace(rawConnectionString))
{
    throw new InvalidOperationException(
        "Database connection string is not configured. Set ConnectionStrings__DefaultConnection.");
}

var npgsqlConnectionString = NormalizePostgresConnectionString(rawConnectionString);

builder.Services.AddDbContext<AppDbContext>(options =>
{
    options.UseNpgsql(npgsqlConnectionString, npgsql =>
    {
        npgsql.EnableRetryOnFailure(maxRetryCount: 3);
    });
});

// Register repositories and domain services
builder.Services.AddSingleton<ISkopjeTimeProvider, SkopjeTimeProvider>();
builder.Services.AddSingleton<IPasswordHasher, PasswordHasher>();
builder.Services.AddSingleton<IJwtTokenService, JwtTokenService>();
builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<IBusRouteRepository, BusRouteRepository>();
builder.Services.AddScoped<IReportRepository, ReportRepository>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IBusRouteService, BusRouteService>();
builder.Services.AddScoped<IReportService, ReportService>();

// Configure JWT Bearer authentication (zero external package dependencies)
builder.Services
    .AddAuthentication(JwtAuthenticationDefaults.SchemeName)
    .AddScheme<AuthenticationSchemeOptions, JwtAuthenticationHandler>(
        JwtAuthenticationDefaults.SchemeName,
        _ => { });

builder.Services.AddAuthorization();

// Anti-spam rate limiting: strict limits on auth attempts and authenticated write endpoints
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    options.AddPolicy("auth", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 10,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));

    options.AddPolicy("writes", httpContext =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: httpContext.User.FindFirstValue(ClaimTypes.NameIdentifier)
                ?? httpContext.Connection.RemoteIpAddress?.ToString()
                ?? "anonymous",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 15,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));
});

// Configure CORS from appsettings (Cors:AllowedOrigins) and/or CORS_ALLOWED_ORIGINS env var
var allowedOrigins = ResolveAllowedOrigins(builder.Configuration);
const string FrontendCorsPolicy = "FrontendCorsPolicy";

builder.Services.AddCors(options =>
{
    options.AddPolicy(FrontendCorsPolicy, policy =>
    {
        if (allowedOrigins.Length > 0)
        {
            policy.WithOrigins(allowedOrigins)
                .AllowAnyHeader()
                .AllowAnyMethod();
        }
        else
        {
            policy.AllowAnyOrigin()
                .AllowAnyHeader()
                .AllowAnyMethod();
        }
    });
});

builder.Services.AddControllers();
builder.Services.AddProblemDetails();
builder.Services.AddOpenApi();

var app = builder.Build();

app.UseExceptionHandler();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors(FrontendCorsPolicy);
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();
app.MapControllers();

// Lightweight health check endpoint for Render and local diagnostics
app.MapGet("/health", (ISkopjeTimeProvider timeProvider) => Results.Ok(new
{
    status = "healthy",
    service = "Ohrid Pulse API",
    skopjeTime = timeProvider.GetCurrentSkopjeTime().ToString("yyyy-MM-dd HH:mm:ss zzz")
}));

// Ensure default SuperAdmin account is seeded idempotently
await SuperAdminSeeder.EnsureSeededAsync(app.Services);

app.Run();

static string[] ResolveAllowedOrigins(IConfiguration configuration)
{
    var origins = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

    var configured = configuration.GetSection("Cors:AllowedOrigins").Get<string[]>();
    if (configured is not null)
    {
        foreach (var origin in configured)
        {
            var cleaned = origin?.Trim().TrimEnd('/');
            if (!string.IsNullOrWhiteSpace(cleaned))
            {
                origins.Add(cleaned);
            }
        }
    }

    var envOrigins = Environment.GetEnvironmentVariable("CORS_ALLOWED_ORIGINS");
    if (!string.IsNullOrWhiteSpace(envOrigins))
    {
        foreach (var origin in envOrigins.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
        {
            var cleaned = origin.TrimEnd('/');
            if (!string.IsNullOrWhiteSpace(cleaned))
            {
                origins.Add(cleaned);
            }
        }
    }

    return origins.ToArray();
}

static string NormalizePostgresConnectionString(string connectionString)
{
    var trimmed = connectionString.Trim();
    if (!trimmed.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase) &&
        !trimmed.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase))
    {
        return trimmed;
    }

    var uri = new Uri(trimmed);
    var userInfo = uri.UserInfo.Split(':', 2);
    var csBuilder = new NpgsqlConnectionStringBuilder
    {
        Host = uri.Host,
        Port = uri.Port > 0 ? uri.Port : 5432,
        Database = uri.AbsolutePath.TrimStart('/'),
        Username = Uri.UnescapeDataString(userInfo[0]),
        Password = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : string.Empty,
        SslMode = SslMode.Require
    };

    return csBuilder.ConnectionString;
}
