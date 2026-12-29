# Ohrid Pulse

Mobile-first civic web application for residents of **Ohrid, North Macedonia** combining:
1. **Local bus departure schedules** with live `Europe/Skopje` (CET/CEST) countdowns, Winter/Summer toggles, and one-tap delay/cancellation reporting.
2. **City issue & utility outage reporting** pinned on an interactive OpenStreetMap view centered on Ohrid (`41.1231, 20.8016`) with live status updates.

---

## Monorepo Structure

```text
.
├── backend/       # C# .NET 10 Web API (EF Core + Npgsql, Controllers/Services/Data/DTOs)
├── frontend/      # React + TypeScript + Vite + Tailwind CSS + React-Leaflet + Lucide
└── database/
    └── init.sql   # Standalone PostgreSQL schema + seed data for Supabase SQL Editor
```

---

## 1. Database Setup (Supabase / PostgreSQL)

1. Create a new project in [Supabase](https://supabase.com) (or start a local PostgreSQL 15+ instance).
2. Open the **SQL Editor**, paste the full contents of [`database/init.sql`](database/init.sql), and click **Run**.
   - Creates `bus_routes` and `reports` with all `CHECK` constraints, FK (`ON DELETE SET NULL`), and indexes.
   - Seeds 5 Ohrid bus routes (`Struga`, `Skopje`, `Pestani`, `St. Naum`, `Ohrid Airport`) for both **Winter** and **Summer**, plus 6 realistic Ohrid sample reports.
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

*(Optional)* Apply EF Core migrations against an empty PostgreSQL database:
```bash
cd backend
dotnet ef database update
```

### Frontend (React + Vite)

Prerequisites: [Node.js 20+](https://nodejs.org/)

```bash
cd frontend
cp .env.example .env
# Confirm VITE_API_BASE_URL=http://localhost:5000 in .env

npm install
npm run dev
```

Open **http://localhost:5173** in your browser (or mobile device on the same LAN).

---

## API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/routes?season={Winter\|Summer\|All}` | Returns matching bus routes with `nextDeparture` (`HH:mm`), `minutesUntilNext`, and `isTomorrow` computed in `Europe/Skopje` time. |
| `GET` | `/api/reports?type={Issue\|Outage\|BusDelay}&status={Open\|InProgress\|Resolved}` | Returns filtered reports newest-first, including `route` summary when `routeId` is linked. |
| `POST` | `/api/reports` | Validates and creates a new report. Returns `201 Created` with the created DTO. |
| `PATCH` | `/api/reports/{id}/status` | Updates report status (`Open`, `InProgress`, `Resolved`). Returns `200 OK` or `404 Not Found`. |
| `GET` | `/health` | Lightweight health check returning current `Europe/Skopje` server time. |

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
3. Add **Environment Variable**:
   - `VITE_API_BASE_URL`: `https://ohrid-pulse-api.onrender.com` (your Render URL, no trailing slash)
4. Click **Deploy**. Update `CORS_ALLOWED_ORIGINS` on Render if Vercel assigns a custom production domain.
