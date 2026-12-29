using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace OhridPulse.Api.Data.Migrations;

/// <inheritdoc />
public partial class InitialCreate : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "bus_routes",
            columns: table => new
            {
                id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                origin = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                destination = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                @operator = table.Column<string>(name: "operator", type: "character varying(100)", maxLength: 100, nullable: true),
                season = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                departure_times = table.Column<string[]>(type: "text[]", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_bus_routes", x => x.id);
                table.CheckConstraint("ck_bus_routes_season", "season IN ('Winter', 'Summer', 'All')");
            });

        migrationBuilder.CreateTable(
            name: "reports",
            columns: table => new
            {
                id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                report_type = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                category = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                title = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                description = table.Column<string>(type: "text", nullable: true),
                lat = table.Column<double>(type: "double precision", nullable: true),
                lng = table.Column<double>(type: "double precision", nullable: true),
                route_id = table.Column<int>(type: "integer", nullable: true),
                photo_url = table.Column<string>(type: "text", nullable: true),
                status = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false, defaultValue: "Open"),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "NOW()")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_reports", x => x.id);
                table.CheckConstraint("ck_reports_report_type", "report_type IN ('Issue', 'Outage', 'BusDelay')");
                table.CheckConstraint("ck_reports_status", "status IN ('Open', 'InProgress', 'Resolved')");
                table.ForeignKey(
                    name: "FK_reports_bus_routes_route_id",
                    column: x => x.route_id,
                    principalTable: "bus_routes",
                    principalColumn: "id",
                    onDelete: ReferentialAction.SetNull);
            });

        migrationBuilder.CreateIndex(
            name: "idx_bus_routes_season",
            table: "bus_routes",
            column: "season");

        migrationBuilder.CreateIndex(
            name: "idx_reports_created_at",
            table: "reports",
            column: "created_at",
            descending: new[] { true });

        migrationBuilder.CreateIndex(
            name: "idx_reports_route_id",
            table: "reports",
            column: "route_id");

        migrationBuilder.CreateIndex(
            name: "idx_reports_type_status",
            table: "reports",
            columns: new[] { "report_type", "status" });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(name: "reports");
        migrationBuilder.DropTable(name: "bus_routes");
    }
}
