-- ============================================================================
-- Ohrid Pulse — PostgreSQL / Supabase Initialization Script
-- ============================================================================
-- Paste this entire script into the Supabase SQL Editor (or run via psql) to
-- create the core schema, constraints, indexes, and realistic Ohrid seed data.
-- Safe to re-run: tables use IF NOT EXISTS and seed inserts only when empty.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Core Tables
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    display_name  VARCHAR(80)  NOT NULL,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash TEXT         NOT NULL,
    role          VARCHAR(20)  NOT NULL DEFAULT 'Resident' CHECK (role IN ('Resident', 'SuperAdmin')),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bus_routes (
    id              SERIAL PRIMARY KEY,
    origin          VARCHAR(100) NOT NULL,
    destination     VARCHAR(100) NOT NULL,
    operator        VARCHAR(100),
    season          VARCHAR(20)  NOT NULL CHECK (season IN ('Winter', 'Summer', 'All')),
    departure_times TEXT[]       NOT NULL
);

CREATE TABLE IF NOT EXISTS reports (
    id          SERIAL PRIMARY KEY,
    report_type VARCHAR(30)      NOT NULL CHECK (report_type IN ('Issue', 'Outage', 'BusDelay')),
    category    VARCHAR(50)      NOT NULL,
    title       VARCHAR(150)     NOT NULL,
    description TEXT,
    lat         DOUBLE PRECISION,
    lng         DOUBLE PRECISION,
    route_id      INT              REFERENCES bus_routes(id) ON DELETE SET NULL,
    user_id       INT              REFERENCES users(id) ON DELETE SET NULL,
    photo_url     TEXT,
    status        VARCHAR(20)      NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'InProgress', 'Resolved')),
    confirmations INT              NOT NULL DEFAULT 1 CHECK (confirmations >= 1),
    created_at    TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS report_comments (
    id         SERIAL PRIMARY KEY,
    report_id  INT          NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    user_id    INT          REFERENCES users(id) ON DELETE SET NULL,
    body       VARCHAR(600) NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS report_confirmations (
    report_id  INT         NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    user_id    INT         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (report_id, user_id)
);

-- ----------------------------------------------------------------------------
-- 2. Helpful Indexes
-- ----------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_users_email           ON users (email);
CREATE INDEX IF NOT EXISTS idx_bus_routes_season     ON bus_routes (season);
CREATE INDEX IF NOT EXISTS idx_reports_type_status   ON reports (report_type, status);
CREATE INDEX IF NOT EXISTS idx_reports_created_at    ON reports (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_route_id      ON reports (route_id);
CREATE INDEX IF NOT EXISTS idx_reports_user_id       ON reports (user_id);
CREATE INDEX IF NOT EXISTS idx_report_comments_rid   ON report_comments (report_id, created_at ASC);

-- ----------------------------------------------------------------------------
-- 3. Seed Data (5 Ohrid Bus Routes across Winter & Summer + 6 Sample Reports)
-- ----------------------------------------------------------------------------

DO $$
DECLARE
    v_struga_route_id INT;
BEGIN
    -- Seed default SuperAdmin account (admin@ohridpulse.mk / OhridAdmin!2026) if not already present
    INSERT INTO users (display_name, email, password_hash, role)
    VALUES (
        'Ohrid Super Admin',
        'admin@ohridpulse.mk',
        'pbkdf2-sha256$100000$gyyCLeC6dIB70HpZEj7c0g==$HLmTr/WmZILA2QE3415t8FdalRk/5/2I5wV8rMfq2lE=',
        'SuperAdmin'
    )
    ON CONFLICT (email) DO NOTHING;

    -- Seed bus_routes only if the table is currently empty
    IF NOT EXISTS (SELECT 1 FROM bus_routes) THEN
        INSERT INTO bus_routes (origin, destination, operator, season, departure_times)
        VALUES
            -- Winter Schedules (Oct - Apr)
            (
                'Ohrid',
                'Struga',
                'Galeb Ohrid',
                'Winter',
                ARRAY['06:00', '06:45', '07:30', '08:30', '09:30', '10:30', '11:30', '12:30', '13:30', '14:30', '15:30', '16:30', '17:30', '18:30', '19:30', '20:30', '21:30']
            ),
            (
                'Ohrid',
                'Skopje',
                'Galeb Ohrid / Classic Company',
                'Winter',
                ARRAY['05:30', '07:00', '09:00', '11:00', '13:00', '15:00', '17:00', '19:00']
            ),
            (
                'Ohrid',
                'Pestani',
                'JP Ohridski Komunalec / Local Line',
                'Winter',
                ARRAY['06:30', '08:00', '10:00', '12:00', '14:00', '15:30', '17:00', '19:00', '20:30']
            ),
            (
                'Ohrid',
                'St. Naum',
                'Galeb Ohrid',
                'Winter',
                ARRAY['07:00', '10:00', '13:00', '15:30', '17:30']
            ),
            (
                'Ohrid',
                'Ohrid Airport',
                'Ohrid Airport Shuttle',
                'Winter',
                ARRAY['05:45', '08:30', '11:45', '14:30', '18:15']
            ),

            -- Summer Schedules (May - Sep, increased lakeside & airport frequency)
            (
                'Ohrid',
                'Struga',
                'Galeb Ohrid',
                'Summer',
                ARRAY['05:45', '06:15', '06:45', '07:15', '07:45', '08:15', '09:00', '09:45', '10:30', '11:15', '12:00', '12:45', '13:30', '14:15', '15:00', '15:45', '16:30', '17:15', '18:00', '18:45', '19:30', '20:15', '21:00', '22:00', '23:00']
            ),
            (
                'Ohrid',
                'Skopje',
                'Galeb Ohrid / Classic Company',
                'Summer',
                ARRAY['05:00', '06:30', '08:00', '09:30', '11:00', '12:30', '14:00', '15:30', '17:00', '18:30', '20:00']
            ),
            (
                'Ohrid',
                'Pestani',
                'JP Ohridski Komunalec / Local Line',
                'Summer',
                ARRAY['06:00', '07:00', '08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00']
            ),
            (
                'Ohrid',
                'St. Naum',
                'Galeb Ohrid',
                'Summer',
                ARRAY['06:30', '08:00', '09:30', '11:00', '12:30', '14:00', '15:30', '17:00', '18:30', '20:00']
            ),
            (
                'Ohrid',
                'Ohrid Airport',
                'Ohrid Airport Shuttle',
                'Summer',
                ARRAY['04:45', '06:30', '08:15', '10:00', '12:00', '14:00', '16:15', '18:30', '20:45', '22:30']
            ),

            -- Return Schedules to Ohrid (Winter)
            (
                'Struga',
                'Ohrid',
                'Galeb Ohrid',
                'Winter',
                ARRAY['06:15', '07:00', '07:45', '08:45', '09:45', '10:45', '11:45', '12:45', '13:45', '14:45', '15:45', '16:45', '17:45', '18:45', '19:45', '20:45', '21:45']
            ),
            (
                'Skopje',
                'Ohrid',
                'Galeb Ohrid / Classic Company',
                'Winter',
                ARRAY['06:00', '08:00', '10:00', '12:30', '14:30', '16:30', '18:30', '20:00']
            ),
            (
                'Pestani',
                'Ohrid',
                'JP Ohridski Komunalec / Local Line',
                'Winter',
                ARRAY['07:00', '08:30', '10:30', '12:30', '14:30', '16:00', '17:30', '19:30', '21:00']
            ),
            (
                'St. Naum',
                'Ohrid',
                'Galeb Ohrid',
                'Winter',
                ARRAY['08:00', '11:00', '14:00', '16:30', '18:30']
            ),
            (
                'Ohrid Airport',
                'Ohrid',
                'Ohrid Airport Shuttle',
                'Winter',
                ARRAY['06:30', '09:15', '12:30', '15:15', '19:00']
            ),

            -- Return Schedules to Ohrid (Summer)
            (
                'Struga',
                'Ohrid',
                'Galeb Ohrid',
                'Summer',
                ARRAY['06:00', '06:30', '07:00', '07:30', '08:00', '08:30', '09:15', '10:00', '10:45', '11:30', '12:15', '13:00', '13:45', '14:30', '15:15', '16:00', '16:45', '17:30', '18:15', '19:00', '19:45', '20:30', '21:15', '22:15', '23:15']
            ),
            (
                'Skopje',
                'Ohrid',
                'Galeb Ohrid / Classic Company',
                'Summer',
                ARRAY['05:30', '07:00', '08:30', '10:00', '11:30', '13:00', '14:30', '16:00', '17:30', '19:00', '20:30']
            ),
            (
                'Pestani',
                'Ohrid',
                'JP Ohridski Komunalec / Local Line',
                'Summer',
                ARRAY['06:30', '07:30', '08:30', '09:30', '10:30', '11:30', '12:30', '13:30', '14:30', '15:30', '16:30', '17:30', '18:30', '19:30', '20:30', '21:30', '22:30']
            ),
            (
                'St. Naum',
                'Ohrid',
                'Galeb Ohrid',
                'Summer',
                ARRAY['07:30', '09:00', '10:30', '12:00', '13:30', '15:00', '16:30', '18:00', '19:30', '21:00']
            ),
            (
                'Ohrid Airport',
                'Ohrid',
                'Ohrid Airport Shuttle',
                'Summer',
                ARRAY['05:30', '07:15', '09:00', '10:45', '12:45', '14:45', '17:00', '19:15', '21:30', '23:15']
            );
    END IF;

    -- Grab the Ohrid -> Struga route ID for the sample bus delay report
    SELECT id INTO v_struga_route_id
    FROM bus_routes
    WHERE origin = 'Ohrid' AND destination = 'Struga'
    ORDER BY id ASC
    LIMIT 1;

    -- Seed reports only if the table is currently empty
    IF NOT EXISTS (SELECT 1 FROM reports) THEN
        INSERT INTO reports (report_type, category, title, description, lat, lng, route_id, photo_url, status, created_at)
        VALUES
            (
                'Outage',
                'Water',
                'Water outage on Blvd. Turisticka',
                'Complete water cut affecting residential buildings near the Blvd. Turisticka roundabout since 14:00. Crews were spotted near the main valve.',
                41.1195,
                20.8075,
                NULL,
                NULL,
                'Open',
                NOW() - INTERVAL '35 minutes'
            ),
            (
                'BusDelay',
                'LateBus',
                'Ohrid -> Struga departure delayed by 15 min',
                'Bus is held up in heavy traffic near Podmolje junction. Waiting passengers at the main bus station were advised of a 15-minute delay.',
                41.1256,
                20.8085,
                v_struga_route_id,
                NULL,
                'Open',
                NOW() - INTERVAL '1 hour 10 minutes'
            ),
            (
                'Issue',
                'Pothole',
                'Deep pothole on cobblestone approach to Upper Gate',
                'Wide, water-filled pothole right before the Upper Gate (Gorna Porta) entrance in Old Town. Risky for cyclists and low-clearance cars.',
                41.1149,
                20.7939,
                NULL,
                NULL,
                'Open',
                NOW() - INTERVAL '3 hours'
            ),
            (
                'Issue',
                'Streetlight',
                'Three streetlights out along Kej Makedonija',
                'Dark stretch along the lakeside promenade between the harbor pier and the city park. Makes evening walks unsafe.',
                41.1118,
                20.8018,
                NULL,
                NULL,
                'InProgress',
                NOW() - INTERVAL '7 hours'
            ),
            (
                'Issue',
                'StrayDogs',
                'Pack of stray dogs near Ohrid Green Market',
                'Five to six stray dogs congregating around the south entrance of the Green Market (Zelen Pazar), barking at pedestrians and delivery vans.',
                41.1168,
                20.8022,
                NULL,
                NULL,
                'Open',
                NOW() - INTERVAL '12 hours'
            ),
            (
                'Issue',
                'Trash',
                'Overflowing waste containers at Biljanini Izvori',
                'Public dumpsters near the parking area at Biljanini Izvori have been overflowing for two days and wind is scattering litter.',
                41.1072,
                20.8145,
                NULL,
                NULL,
                'Open',
                NOW() - INTERVAL '1 day'
            );
    END IF;
END $$;

COMMIT;
