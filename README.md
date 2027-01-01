# Ohrid Pulse

Mobile-first civic web application for residents and visitors of **Ohrid, North Macedonia** combining:
1. **Bidirectional local bus departure schedules** (`From Ohrid` / `To Ohrid`) with live `Europe/Skopje` (CET/CEST) countdowns, Winter/Summer toggles, key stops, Sunday/Holiday notes, offline PWA caching, and one-tap delay/cancellation reporting (auto-expiring after 2 hours).
2. **City issue & utility outage reporting** pinned on an interactive OpenStreetMap view centered on Ohrid (`41.1231, 20.8016`) with open read-only guest access, resident account authentication (JWT + PBKDF2-SHA256) to prevent spam, Super Admin–only status management, `+1 Still active` community verification, direct mobile camera photo compression (EXIF-stripped), shareable Viber/WhatsApp deep links (`?report=<id>`, `?route=<id>`), full **English / Macedonian (`EN / МК`)** localization, and an Ohrid emergency & utility direct-dial directory.

See [`CHANGELOG.md`](CHANGELOG.md) for the complete release notes and architecture summary.

---

## Monorepo Structure

```text
.
├── backend/       # C# .NET 10 Web API (EF Core + Npgsql, Controllers/Services/Data/DTOs)
├── frontend/      # React + TypeScript + Vite + Tailwind CSS + React-Leaflet + Lucide + PWA
├── database/
│   └── init.sql   # Standalone PostgreSQL schema + seed data for Supabase SQL Editor
├── CHANGELOG.md   # Detailed release notes & feature/polish documentation
└── DESIGN.md      # Pearl & Velvet design system specification
```

---

## 1. Database Setup (Supabase / PostgreSQL)

1. Create a new project in [Supabase](https://supabase.com) (or start a local PostgreSQL 15+ instance).
2. Open the **SQL Editor**, paste the full contents of [`database/init.sql`](database/init.sql), and click **Run**.
   - Creates `bus_routes` and `reports` (including `confirmations`) with all `CHECK` constraints, FK (`ON DELETE SET NULL`), and indexes.
   - Seeds **20 bidirectional Ohrid bus routes** (`Ohrid ↔ Struga`, `Skopje`, `Pestani`, `St. Naum`, `Ohrid Airport`) for both **Winter** and **Summer**, plus 6 realistic Ohrid sample reports.
3. Copy your PostgreSQL connection string (in Supabase: **Project Settings → Database → Connection string**).

---

## 2. Run Locally

### Backend (.NET 10 Web API)

Prerequisites: [.NET 10 SDK](https://dotnet.microsoft.com/download/dotnet/10.0)

```bash
cd backend

# Option A: Export connection string via environment variable (recommended)
export ConnectionStrings__DefaultConnection="Host=db.<your-supabase-ref>.supabase.co;Port=5432;Database=postgres;Username=postgres;Password=<your-password>;SSL Mode=Require;Trust Server Certificate=true"

# Option B: Or edit backend/appsettings.Development.json directly

dotnet restore
dotnet run --urls http://localhost:5000
```

Verify the API is running:
```bash
curl http://localhost:5000/health
curl "http://localhost:5000/api/routes?season=Winter"
curl http://localhost:5000/api/reports
```

*(Optional)* Apply EF Core migrations against an existing PostgreSQL database (adds `confirmations` column if upgrading from v1.0):
```bash
cd backend
dotnet ef database update
```

### Frontend (React + Vite + PWA)

Prerequisites: [Node.js 20+](https://nodejs.org/)

```bash
cd frontend
cp .env.example .env
# Confirm VITE_API_BASE_URL=http://localhost:5000 in .env
# Optional: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (public bucket `report-photos`)
# to upload compressed citizen photos to Supabase Storage instead of inline JPEG data URLs.

npm install
npm run dev
```

Open **http://localhost:5173** in your browser (or mobile device on the same LAN).

> **Offline & PWA Mode:** Production builds (`npm run build`) register `/sw.js` and `/manifest.webmanifest`, and bus schedules are cached in `localStorage` so residents can view timetables in low-signal lakeside areas like St. Naum and Pestani.

---

## API Reference

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public (rate-limited) | Creates a `Resident` account and returns a signed JWT (`201 Created`). |
| `POST` | `/api/auth/login` | Public (rate-limited) | Authenticates an existing account (`Resident` or `SuperAdmin`) and returns a JWT (`200 OK`). |
| `GET` | `/api/auth/me` | Authenticated | Returns the signed-in user's profile and role. |
| `POST` | `/api/auth/change-password` | Authenticated (rate-limited) | Updates the signed-in user's password after verifying the current password. |
| `GET` | `/api/routes?season={Winter\|Summer\|All}` | Public | Returns matching bidirectional bus routes with `nextDeparture` (`HH:mm`), `minutesUntilNext`, and `isTomorrow` computed in `Europe/Skopje` time. |
| `GET` | `/api/reports?type={Issue\|Outage\|BusDelay}&status={Open\|InProgress\|Resolved}` | Public | Returns filtered reports newest-first, including `confirmations`, `commentCount`, `authorId`, `authorName`, and `route` summary. |
| `POST` | `/api/reports` | Authenticated (rate-limited) | Validates and creates a new report (accepts `http(s)` URLs or compressed base64 JPEG/PNG/WebP photos up to 450 KB). Returns `201 Created`. |
| `PUT` | `/api/reports/{id}` | Owner or SuperAdmin | Updates a report's category, title, description, or photo (`403 Forbidden` for other users). |
| `DELETE` | `/api/reports/{id}` | Owner or SuperAdmin | Permanently deletes a report and its comments/confirmations (`204 No Content`). |
| `PATCH` | `/api/reports/{id}/status` | **SuperAdmin only** | Updates report status (`Open`, `InProgress`, `Resolved`). Returns `200 OK`, `403 Forbidden` for non-admins, or `404 Not Found`. |
| `POST` | `/api/reports/{id}/confirm` | Authenticated (rate-limited) | Records a server-deduplicated `(report_id, user_id)` confirmation (`+1 Still active`). |
| `GET` | `/api/reports/{id}/comments` | Public | Lists chronological resident & admin update comments on a report. |
| `POST` | `/api/reports/{id}/comments` | Authenticated (rate-limited) | Posts a new comment (2–600 chars) on a report (`201 Created`). |
| `DELETE` | `/api/reports/{id}/comments/{commentId}` | Owner or SuperAdmin | Deletes a comment (`204 No Content`). |
| `GET` | `/health` | Public | Lightweight health check returning current `Europe/Skopje` server time. |

### Shareable Deep Links
- `/?report=<id>` — Opens **Map & Reports**, flies directly to the report pin, and opens its details popup.
- `/?route=<id>` — Opens **Bus Timetables**, switches to the matching direction (`From Ohrid` / `To Ohrid`), and expands the route's full timetable.

---

## 3. Deploy to Production

### Backend → Render (Docker Web Service)

1. Push this repository to GitHub.
2. In [Render](https://render.com), click **New + → Web Service** and connect the repository.
3. Configure the service:
   - **Root Directory:** `backend`
   - **Runtime:** `Docker` (uses [`backend/Dockerfile`](backend/Dockerfile), which bundles `tzdata` for `Europe/Skopje`)
   - **Health Check Path:** `/health`
4. Add **Environment Variables**:
   - `ConnectionStrings__DefaultConnection`: Your Supabase PostgreSQL connection string (or pooler URI with `SSL Mode=Require`)
   - `AUTH_JWT_SECRET`: A strong random secret string (32+ characters) used to sign JWT sessions
   - `AUTH_SUPERADMIN_EMAIL` & `AUTH_SUPERADMIN_PASSWORD`: *(Optional)* Override the seeded Super Admin credentials (`admin@ohridpulse.mk` by default)
   - `CORS_ALLOWED_ORIGINS`: `https://<your-vercel-domain>.vercel.app` (comma-separated if multiple)
   - `ASPNETCORE_ENVIRONMENT`: `Production`
5. Deploy and copy your Render service URL (e.g., `https://ohrid-pulse-api.onrender.com`).

### Frontend → Vercel

1. In [Vercel](https://vercel.com), click **Add New → Project** and import the same repository.
2. Configure the project:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add **Environment Variables**:
   - `VITE_API_BASE_URL`: `https://ohrid-pulse-api.onrender.com` (your Render URL, no trailing slash)
   - *(Optional)* `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY`: Enables direct upload of EXIF-stripped citizen report photos to a public `report-photos` Supabase Storage bucket.
4. Click **Deploy**. Update `CORS_ALLOWED_ORIGINS` on Render if Vercel assigns a custom production domain.
