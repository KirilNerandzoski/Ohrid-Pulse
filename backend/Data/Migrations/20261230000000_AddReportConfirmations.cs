using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OhridPulse.Api.Data.Migrations;

/// <inheritdoc />
public partial class AddReportConfirmations : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<int>(
            name: "confirmations",
            table: "reports",
            type: "integer",
            nullable: false,
            defaultValue: 1);

        migrationBuilder.AddCheckConstraint(
            name: "ck_reports_confirmations",
            table: "reports",
            sql: "confirmations >= 1");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropCheckConstraint(
            name: "ck_reports_confirmations",
            table: "reports");

        migrationBuilder.DropColumn(
            name: "confirmations",
            table: "reports");
    }
}
