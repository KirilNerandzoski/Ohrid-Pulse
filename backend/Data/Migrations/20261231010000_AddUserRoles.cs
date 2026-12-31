using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OhridPulse.Api.Data.Migrations;

/// <inheritdoc />
public partial class AddUserRoles : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "role",
            table: "users",
            type: "character varying(20)",
            maxLength: 20,
            nullable: false,
            defaultValue: "Resident");

        migrationBuilder.AddCheckConstraint(
            name: "ck_users_role",
            table: "users",
            sql: "role IN ('Resident', 'SuperAdmin')");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropCheckConstraint(
            name: "ck_users_role",
            table: "users");

        migrationBuilder.DropColumn(
            name: "role",
            table: "users");
    }
}
