namespace OhridPulse.Api.Data.Entities;

public sealed class BusRoute
{
    public int Id { get; set; }
    public string Origin { get; set; } = string.Empty;
    public string Destination { get; set; } = string.Empty;
    public string? Operator { get; set; }
    public string Season { get; set; } = "All";
    public string[] DepartureTimes { get; set; } = [];

    public ICollection<Report> Reports { get; set; } = new List<Report>();
}
