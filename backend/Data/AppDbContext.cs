using Microsoft.EntityFrameworkCore;
using OhridPulse.Api.Data.Entities;

namespace OhridPulse.Api.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<BusRoute> BusRoutes => Set<BusRoute>();
    public DbSet<Report> Reports => Set<Report>();
    public DbSet<ReportComment> ReportComments => Set<ReportComment>();
    public DbSet<ReportConfirmation> ReportConfirmations => Set<ReportConfirmation>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            entity.ToTable("users", table =>
            {
                table.HasCheckConstraint(
                    "ck_users_role",
                    "role IN ('Resident', 'SuperAdmin')");
            });
            entity.HasKey(e => e.Id);

            entity.Property(e => e.Id)
                .HasColumnName("id")
                .UseIdentityByDefaultColumn();

            entity.Property(e => e.DisplayName)
                .HasColumnName("display_name")
                .HasMaxLength(80)
                .IsRequired();

            entity.Property(e => e.Email)
                .HasColumnName("email")
                .HasMaxLength(255)
                .IsRequired();

            entity.Property(e => e.PasswordHash)
                .HasColumnName("password_hash")
                .HasColumnType("text")
                .IsRequired();

            entity.Property(e => e.Role)
                .HasColumnName("role")
                .HasMaxLength(20)
                .HasDefaultValue(UserRoles.Resident)
                .IsRequired();

            entity.Property(e => e.CreatedAt)
                .HasColumnName("created_at")
                .HasColumnType("timestamptz")
                .HasDefaultValueSql("NOW()")
                .IsRequired();

            entity.HasIndex(e => e.Email)
                .IsUnique()
                .HasDatabaseName("idx_users_email");
        });

        modelBuilder.Entity<BusRoute>(entity =>
        {
            entity.ToTable("bus_routes", table =>
            {
                table.HasCheckConstraint(
                    "ck_bus_routes_season",
                    "season IN ('Winter', 'Summer', 'All')");
            });

            entity.HasKey(e => e.Id);

            entity.Property(e => e.Id)
                .HasColumnName("id")
                .UseIdentityByDefaultColumn();

            entity.Property(e => e.Origin)
                .HasColumnName("origin")
                .HasMaxLength(100)
                .IsRequired();

            entity.Property(e => e.Destination)
                .HasColumnName("destination")
                .HasMaxLength(100)
                .IsRequired();

            entity.Property(e => e.Operator)
                .HasColumnName("operator")
                .HasMaxLength(100);

            entity.Property(e => e.Season)
                .HasColumnName("season")
                .HasMaxLength(20)
                .IsRequired();

            entity.Property(e => e.DepartureTimes)
                .HasColumnName("departure_times")
                .HasColumnType("text[]")
                .IsRequired();

            entity.HasIndex(e => e.Season)
                .HasDatabaseName("idx_bus_routes_season");
        });

        modelBuilder.Entity<Report>(entity =>
        {
            entity.ToTable("reports", table =>
            {
                table.HasCheckConstraint(
                    "ck_reports_report_type",
                    "report_type IN ('Issue', 'Outage', 'BusDelay')");
                table.HasCheckConstraint(
                    "ck_reports_status",
                    "status IN ('Open', 'InProgress', 'Resolved')");
                table.HasCheckConstraint(
                    "ck_reports_confirmations",
                    "confirmations >= 1");
            });

            entity.HasKey(e => e.Id);

            entity.Property(e => e.Id)
                .HasColumnName("id")
                .UseIdentityByDefaultColumn();

            entity.Property(e => e.ReportType)
                .HasColumnName("report_type")
                .HasMaxLength(30)
                .IsRequired();

            entity.Property(e => e.Category)
                .HasColumnName("category")
                .HasMaxLength(50)
                .IsRequired();

            entity.Property(e => e.Title)
                .HasColumnName("title")
                .HasMaxLength(150)
                .IsRequired();

            entity.Property(e => e.Description)
                .HasColumnName("description")
                .HasColumnType("text");

            entity.Property(e => e.Lat)
                .HasColumnName("lat")
                .HasColumnType("double precision");

            entity.Property(e => e.Lng)
                .HasColumnName("lng")
                .HasColumnType("double precision");

            entity.Property(e => e.RouteId)
                .HasColumnName("route_id");

            entity.Property(e => e.UserId)
                .HasColumnName("user_id");

            entity.Property(e => e.PhotoUrl)
                .HasColumnName("photo_url")
                .HasColumnType("text");

            entity.Property(e => e.Status)
                .HasColumnName("status")
                .HasMaxLength(20)
                .HasDefaultValue("Open")
                .IsRequired();

            entity.Property(e => e.Confirmations)
                .HasColumnName("confirmations")
                .HasDefaultValue(1)
                .IsRequired();

            entity.Property(e => e.CreatedAt)
                .HasColumnName("created_at")
                .HasColumnType("timestamptz")
                .HasDefaultValueSql("NOW()")
                .IsRequired();

            entity.HasOne(e => e.Route)
                .WithMany(r => r.Reports)
                .HasForeignKey(e => e.RouteId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasOne(e => e.User)
                .WithMany(u => u.Reports)
                .HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(e => new { e.ReportType, e.Status })
                .HasDatabaseName("idx_reports_type_status");

            entity.HasIndex(e => e.CreatedAt)
                .IsDescending()
                .HasDatabaseName("idx_reports_created_at");

            entity.HasIndex(e => e.RouteId)
                .HasDatabaseName("idx_reports_route_id");

            entity.HasIndex(e => e.UserId)
                .HasDatabaseName("idx_reports_user_id");
        });

        modelBuilder.Entity<ReportComment>(entity =>
        {
            entity.ToTable("report_comments");
            entity.HasKey(e => e.Id);

            entity.Property(e => e.Id)
                .HasColumnName("id")
                .UseIdentityByDefaultColumn();

            entity.Property(e => e.ReportId)
                .HasColumnName("report_id")
                .IsRequired();

            entity.Property(e => e.UserId)
                .HasColumnName("user_id");

            entity.Property(e => e.Body)
                .HasColumnName("body")
                .HasMaxLength(600)
                .IsRequired();

            entity.Property(e => e.CreatedAt)
                .HasColumnName("created_at")
                .HasColumnType("timestamptz")
                .HasDefaultValueSql("NOW()")
                .IsRequired();

            entity.HasOne(e => e.Report)
                .WithMany(r => r.Comments)
                .HasForeignKey(e => e.ReportId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.User)
                .WithMany()
                .HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(e => new { e.ReportId, e.CreatedAt })
                .HasDatabaseName("idx_report_comments_rid");
        });

        modelBuilder.Entity<ReportConfirmation>(entity =>
        {
            entity.ToTable("report_confirmations");
            entity.HasKey(e => new { e.ReportId, e.UserId });

            entity.Property(e => e.ReportId)
                .HasColumnName("report_id");

            entity.Property(e => e.UserId)
                .HasColumnName("user_id");

            entity.Property(e => e.CreatedAt)
                .HasColumnName("created_at")
                .HasColumnType("timestamptz")
                .HasDefaultValueSql("NOW()")
                .IsRequired();

            entity.HasOne(e => e.Report)
                .WithMany(r => r.ConfirmationRecords)
                .HasForeignKey(e => e.ReportId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(e => e.User)
                .WithMany()
                .HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
