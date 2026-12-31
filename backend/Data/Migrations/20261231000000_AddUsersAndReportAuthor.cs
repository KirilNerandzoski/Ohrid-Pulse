using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace OhridPulse.Api.Data.Migrations;

/// <inheritdoc />
public partial class AddUsersAndReportAuthor : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "users",
            columns: table => new
            {
                id = table.Column<int>(type: "integer", nullable: false)
                    .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                display_name = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                email = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                password_hash = table.Column<string>(type: "text", nullable: false),
                created_at = table.Column<DateTimeOffset>(type: "timestamptz", nullable: false, defaultValueSql: "NOW()")
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_users", x => x.id);
            });

        migrationBuilder.AddColumn<int>(
            name: "user_id",
            table: "reports",
            type: "integer",
            nullable: true);

        migrationBuilder.CreateIndex(
            name: "idx_users_email",
            table: "users",
            column: "email",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "idx_reports_user_id",
            table: "reports",
            column: "user_id");

        migrationBuilder.AddForeignKey(
            name: "FK_reports_users_user_id",
            table: "reports",
            column: "user_id",
            principalTable: "users",
            principalColumn: "id",
            onDelete: ReferentialAction.SetNull);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropForeignKey(
            name: "FK_reports_users_user_id",
            table: "reports");

        migrationBuilder.DropIndex(
            name: "idx_reports_user_id",
            table: "reports");

        migrationBuilder.DropColumn(
            name: "user_id",
            table: "reports");

        migrationBuilder.DropTable(
            name: "users");
    }
}
