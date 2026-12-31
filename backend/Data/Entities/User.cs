namespace OhridPulse.Api.Data.Entities;

public static class UserRoles
{
    public const string Resident = "Resident";
    public const string SuperAdmin = "SuperAdmin";
}

public sealed class User
{
    public int Id { get; set; }
    public string DisplayName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string Role { get; set; } = UserRoles.Resident;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public ICollection<Report> Reports { get; set; } = new List<Report>();
}
