# Changelog — Ohrid Pulse

All notable updates to **Ohrid Pulse** are documented here.

---

## [v1.8.0] — Pearl Ivory Report Detail Sheet, Transit Delay Digest, My Reports & Offline Outbox (2027-01-01)

Completes every architectural and UX upgrade from the dual-agent Impeccable v1.7 critique while strictly preserving Ohrid Pulse's quiet *Pearl & Velvet* civic identity:

- **Pearl Ivory Report Detail Sheet (`ReportDetailSheet.tsx`, `MapReportsView.tsx`):**
  - Replaced cramped `269px` Leaflet popups with a spacious Pearl Ivory side sheet (desktop `384px`) / bottom sheet (mobile `78dvh`) uniting photos, `+1 Still active`, `Call Vodovod/EVN`, `Share`, owner/SuperAdmin `Edit`/`Delete`, SuperAdmin status selector (with quiet `"Status is updated by city admin"` footnote for citizens), and inline chronological `Community Updates` comments.
  - Works identically for both pinned and unpinned reports (fixing unpinned edit/delete parity), keeps `<Marker key={report.id}>` stable so updates never slam details shut, and tapping empty map space dismisses an open sheet without triggering an accidental Quick Pin.
  - Upgraded comment deletion to a `44×44px` target with inline `Confirm / Cancel`, and added a real `Retry` state on failed live comment fetches.
- **Live Transit Delay Digest (`TransitView.tsx`):**
  - Added a calm 1-line Cobalt digest strip at the top of `Bus Timetables` whenever active delays exist, with one-tap `Jump to route →` (plus desktop `/` shortcut to focus bilingual search).
- **`"My Reports"` Quick Filter & Home Update Counts (`MapReportsView.tsx`, `HomeView.tsx`):**
  - Signed-in users get a `My reports` (`Мои пријави`) filter chip on Map & List; Home's Neighborhood Register now displays `Updates (N)` counts alongside confirmations.
- **Offline Lakeside Report Outbox (`useReports.ts`, `App.tsx`):**
  - Reports and delays submitted while `!navigator.onLine` (e.g. St. Naum / Pestani dead zones) queue safely in `localStorage` and auto-submit on `'online'` with a confirmation toast.
- **A11y, Localization & Draft Hardening (`useDialogA11y.ts`, `errors.ts`, `time.ts`, `EditReportModal.tsx`, `ChangePasswordModal.tsx`, `ReportModal.tsx`, `MobileHeader.tsx`, `SidebarRail.tsx`):**
  - Added shared `useDialogA11y` focus trap/restore + sticky footers to `EditReportModal` (with discard guard + photo remove/replace) and `ChangePasswordModal` (with show/hide password toggles + `aria-invalid`).
  - Fixed Macedonian relative timestamps (`пред X мин` / `ч` / `д`), added `localizeError(err, lang)` for all API/network error toasts, persisted `ReportModal` drafts to `sessionStorage`, switched `<640px` `MobileHeader` language toggle to a single `44×44px` button so `Охрид Пулс` never truncates at `375px`, removed the redundant online Guest top banner, and added desktop shortcuts (`1`/`2`/`3` tabs, `n` new report).

---

## [v1.7.0] — Community Comments, Moderation, Confirmation Deduping & CI (2027-01-01)

Completes the full local civic feature set and production hardening ahead of Render hosting:

- **Report Comments (`report_comments` table, `ReportCommentsModal.tsx`):**
  - Added public `GET /api/reports/{id}/comments`, authenticated `POST /api/reports/{id}/comments` (2–600 chars, rate-limited), and owner/SuperAdmin `DELETE /api/reports/{id}/comments/{commentId}`.
  - Accessible from every Map pin popup and Map List Drawer row with live comment counts, `Super Admin` comment badges, and guest read-only `"Sign in to post an update"` gating.
- **Report Editing & Spam Moderation (`EditReportModal.tsx`, `MapReportsView.tsx`):**
  - Added `PUT /api/reports/{id}` and `DELETE /api/reports/{id}` restricted to the report's author or a `SuperAdmin` (`403 Forbidden` otherwise), with inline 2-click delete confirmation in the UI.
- **True Server-Side Confirmation Deduplication (`report_confirmations` table):**
  - Enforced `PRIMARY KEY (report_id, user_id)` in PostgreSQL so each account can confirm a report at most once across devices.
- **Account Security & Dev-Only Preview Admin (`ChangePasswordModal.tsx`, `useAuth.ts`, `AuthController.cs`):**
  - Added `POST /api/auth/change-password` and a **Change Password** modal in both the desktop sidebar and mobile header menu.
  - Gated offline preview Super Admin seeding strictly behind `import.meta.env.DEV` so production bundles never embed dev admin credentials.
- **EF Core Migration & GitHub Actions CI:**
  - Added [`20270101000000_AddCommentsAndConfirmationTracking.cs`](backend/Data/Migrations/20270101000000_AddCommentsAndConfirmationTracking.cs) and [`.github/workflows/ci.yml`](.github/workflows/ci.yml) verifying `.NET 10` and `Vite` builds on every push.

---

## [v1.6.1] — Impeccable Audit Polish Pass (2026-12-31)

Resolves all P0, P1, and high-impact P2 findings from the dual-agent Impeccable v1.6 audit:

- **Live Macedonian Data Safety (`previewSeed.ts`):** Guarded `localizeSeedReport` strictly on `isPreviewMode` and exact seed title match so live PostgreSQL reports #1–#6 are never overwritten in `МК`.
- **Clean Citizen vs. Super Admin Map UI (`MapReportsView.tsx`):** Added `<StatusBadge />` to every Map List Drawer row; removed `"Super Admin"` lock clutter from regular citizen cards (status `<select>` renders only for signed-in Super Admins); fixed `<select>` vertical centering; auto-opened tap-to-pin popups; localized Leaflet marker `aria-label`/`title` live on `EN ↔ МК` switches; removed the `7px` mobile drawer left sliver; added GPS error toast feedback.
- **Emergency Access & Mobile Clock (`HomeView.tsx`, `TransitView.tsx`, `SidebarRail.tsx`, `MobileHeader.tsx`):** Added one-tap `Call JP Vodovod` / `Call EVN Power` `tel:` links directly inside Water/Power outage alerts, replaced the unlabeled `(i)` button with clearly labeled `Emergency & Guide` (`112`), surfaced the live Ohrid clock pill on `<640px` Home & Transit views, restored Midnight Velvet styling for the mobile Home CTA, and raised mobile header touch targets (`>=36–44px`).
- **Tokens, Modals, Toasts & Deep Links (`tailwind.config.js`, `AuthModal.tsx`, `ReportModal.tsx`, `DelayReportModal.tsx`, `App.tsx`, `useReports.ts`, `sw.js`):** Added missing `brass.50`/`brass.100` tokens; made `AuthModal` and `DelayReportModal` internally scrollable (`max-h-[88dvh]`) with top-to-bottom field validation and Macedonian error mapping; removed `capture="environment"` so mobile users can choose gallery photos; preserved report drafts on `401` re-auth; prioritized offline/sample notices on the top strip; scoped `confirmedIds` per user ID; moved mobile toasts to `top-16` (clear of `+ File Report` FAB) with hover/focus pause and close button; added cross-season `&season=` support and URL cleanup for shared deep links; bumped `sw.js` cache to `v1.6`.

---

## [v1.6.0] — Resident Accounts, Read-Only Guest Mode & Super Admin RBAC (2026-12-31)

Introduces account-gated writes and role-based access control to prevent database spam while keeping all civic schedules, map pins, and reports open to read without signing in.

### Database & Backend (.NET 10 + PostgreSQL)
- **Users Schema & Role Constraints (`database/init.sql`, `AppDbContext.cs`):**
  - Added `users` table (`id`, `display_name`, unique `email`, `password_hash`, `role IN ('Resident', 'SuperAdmin')`, `created_at`) and nullable `reports.user_id` (`FK -> users.id`, `ON DELETE SET NULL`).
  - Added EF Core migrations [`20261231000000_AddUsersAndReportAuthor.cs`](backend/Data/Migrations/20261231000000_AddUsersAndReportAuthor.cs) and [`20261231010000_AddUserRoles.cs`](backend/Data/Migrations/20261231010000_AddUserRoles.cs).
- **Zero-Dependency Cryptography & JWT Auth:**
  - Added PBKDF2-SHA256 salted password hashing (`PasswordHasher.cs`, 100,000 iterations, constant-time verification) and RFC 7519 HS256 JWT signing/validation (`JwtTokenService.cs`, `JwtAuthenticationHandler.cs`).
  - Added `/api/auth/register`, `/api/auth/login`, and `/api/auth/me` (`AuthController.cs`).
- **Write Protection, Super Admin Seeder & Rate Limiting:**
  - Public reads (`GET /api/routes`, `GET /api/reports`) remain `[AllowAnonymous]`.
  - Report submission (`POST /api/reports`) and confirmations (`POST /api/reports/{id}/confirm`) require `[Authorize]`.
  - Report status updates (`PATCH /api/reports/{id}/status`) require `[Authorize(Roles = "SuperAdmin")]` (`403 Forbidden` for regular residents).
  - Added fixed-window anti-spam rate limiting (`10/min` per IP on auth, `15/min` per user on writes) in `Program.cs`.
  - Added idempotent startup `SuperAdminSeeder.cs` (default `admin@ohridpulse.mk`, configurable via `AUTH_SUPERADMIN_EMAIL` / `AUTH_SUPERADMIN_PASSWORD`).

### Frontend Read-Only Guest Mode & Role UI
- **Seamless Guest-to-Member Flow (`AuthModal.tsx`, `useAuth.ts`, `App.tsx`):**
  - Guests open directly into the dashboard to browse schedules, map pins, and reports with zero login wall.
  - Attempting any write action (`+ File a Report`, `Report delay`, `+1 Still active`) opens the Pearl & Velvet `AuthModal` with a contextual banner and automatically resumes the intended action once signed in.
- **Role-Aware Controls (`SidebarRail.tsx`, `MobileHeader.tsx`, `MapReportsView.tsx`):**
  - Guests see `Guest · Read-only` + `Sign in` in navigation and `Super Admin only · Sign in` on report status blocks.
  - Residents see their profile card, author attribution (`by <name>`) on filed reports, and a calm `Only Super Admin can change status` read-only indicator.
  - Super Admins display a Burnished Brass `SUPER ADMIN` badge and unlock the editable status `<select>` (`Open` / `In Progress` / `Resolved`) with Undo toast.
- **Stability Fix:** Wrapped Leaflet `MapFlyController` navigation inside `map.whenReady(...)` to eliminate transient `_leaflet_pos` animation errors on rapid tab switches.

---

## [v1.5.0] — Civic Utility & Craft Release (2026-12-30)

Built on top of the **Pearl & Velvet** civic design system (`#122334` Midnight Velvet, `#D4B26A` / `#A8843E` Burnished Brass, `#F8F6F1` Pearl Ivory, `Spectral` + `Manrope` + `JetBrains Mono`), v1.5 ships the full suite of Ohrid-specific civic features, end-to-end Macedonian localization, offline-first PWA timetables, and accessibility/polish fixes from our dual-agent Impeccable audit.

### Overlap Consolidations

Several proposed features shared data models or UI surfaces and were intentionally consolidated so the app stays calm, fast, and uncluttered:

1. **Community Verification + Map/Home Trust Signal (`confirmations`):** Instead of separate "upvote" and "verify outage" systems, a single `confirmations` counter (`+1 Still active`) powers the Home outage banner, Map pin popups, and the Map List rail, backed by one `POST /api/reports/{id}/confirm` endpoint and deduplicated per device in `localStorage`.
2. **Bus Delay TTL + Unified Cobalt Signal + Corridor Matching:** Instead of separate delay badges on Home vs. Transit and manual clearing of stale delays, a shared `utils/time.ts` helper (`findActiveDelaysForRoute`) applies a **120-minute auto-expiry TTL**, matches active delays by route ID *or* corridor across both tabs, and renders every delay with the same Cobalt (`#1E468A`) square indicator.
3. **Offline Lakeside Mode + Skeleton-Flash Fix:** Instead of adding an intrusive offline wizard, `useRoutes.ts` silently caches fetched `Winter`/`Summer` schedules in `localStorage` and pairs with a production Service Worker (`sw.js`) + `manifest.webmanifest`. The 60-second background poll now uses a separate `refreshing` state so schedules never flash blank skeletons mid-read, and an honest `"Saved offline · cached at HH:mm"` banner appears only when displaying cached schedules.
4. **Direct Mobile Camera Picker + Privacy + Future Storage Hook:** Replaced the raw-URL-only photo input with a single `processReportPhoto()` pipeline (`frontend/src/api/storage.ts`) that resizes images via `<canvas>` (automatically stripping EXIF metadata like personal GPS/device tags), uploads directly to Supabase Storage when `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are configured, and falls back seamlessly to a compact JPEG data URL (`<= 450 KB`) while keeping an optional URL input tucked behind a toggle.
5. **Emergency Direct-Dial Directory inside Civic Guide:** Consolidated Ohrid's emergency and municipal utility numbers (`tel:` links) directly into the existing `CivicInfoModal` (`i` button in header/sidebar) rather than adding a 4th navigation tab.

---

### Database & Backend (.NET 10 Web API)

- **Schema & Seed (`database/init.sql`):**
  - Added `confirmations INT NOT NULL DEFAULT 1 CHECK (confirmations >= 1)` to `reports`.
  - Added **10 return bus routes** (`Struga`, `Skopje`, `Pestani`, `St. Naum`, `Ohrid Airport` → `Ohrid`) across both **Winter** and **Summer** schedules (20 seeded routes total).
- **EF Core Migration:**
  - Added [`backend/Data/Migrations/20261230000000_AddReportConfirmations.cs`](backend/Data/Migrations/20261230000000_AddReportConfirmations.cs) + designer & updated `AppDbContextModelSnapshot.cs`.
- **New Endpoint:**
  - `POST /api/reports/{id}/confirm` — atomically increments `confirmations` and returns `200 OK` with the updated `ReportDto` (`404 Not Found` if missing).
- **Photo Validation (`backend/Services/ReportService.cs`, `backend/DTOs/CreateReportRequest.cs`):**
  - Accepts public `http://` / `https://` URLs **or** compressed `data:image/(jpeg|png|webp);base64,` payloads up to `450,000` characters while rejecting unsupported schemes.

---

### Frontend Civic Features

- **End-to-End Macedonian (`МК / EN`) Localization & Bilingual Search:**
  - Added [`frontend/src/i18n/ohridData.ts`](frontend/src/i18n/ohridData.ts) for Latin ↔ Cyrillic place names (`Охрид`, `Струга`, `Скопје`, `Пештани`, `Св. Наум`, `Аеродром Охрид`), operators (`Галеб Охрид`, `Пупе Компани`, `Охрид Локал Експрес`), intermediate stops, and bilingual search (`matchesRouteQuery` matches Cyrillic, Latin, or any intermediate stop).
  - Localized sample seed reports (`localizeSeedReport`), `document.title`, skip-to-content link, and all `aria-label` strings.
- **Bidirectional Timetables & Corridor Context (`TransitView.tsx`):**
  - Added `From Ohrid` / `To Ohrid` (`Од Охрид` / `Кон Охрид`) direction toggle; Home's "Next Departures from Ohrid" filters strictly to outbound departures.
  - Added estimated trip duration (`~20 min`, `~45 min`, etc.), expandable **Key Stops** strip, and **Sunday / Holiday frequency notes** (highlighted automatically on Sundays in `Europe/Skopje` time).
- **Shareable Deep Links (`App.tsx`, `HomeView.tsx`, `TransitView.tsx`, `MapReportsView.tsx`):**
  - Added `?report=<id>` and `?route=<id>` URL deep-link parsing on launch.
  - One-tap **Share** button uses Web Share API (`navigator.share`) on mobile and copies the link to clipboard with a Viber/WhatsApp toast fallback on desktop.
- **Direct Camera / Gallery Photo Upload (`ReportModal.tsx`, `frontend/src/api/storage.ts`):**
  - Mobile-friendly `<input type="file" accept="image/*" capture="environment" />` with live compression feedback, thumbnail preview, KB size badge, and automatic EXIF stripping.
- **Offline-First PWA (`frontend/public/manifest.webmanifest`, `frontend/public/sw.js`, `frontend/index.html`, `frontend/src/main.tsx`):**
  - Installable standalone web app with Midnight Velvet `#122334` theme color, network-first `/api/*` caching, and stale-while-revalidate app shell caching in production builds.
- **Ohrid Emergency & Utility Directory (`CivicInfoModal.tsx`):**
  - Direct-dial `tel:` cards for **112** (Emergency), **JP Vodovod Ohrid** (Water), **EVN Macedonia** (Power), **JP Ohridski Komunalec** (Sanitation/Stray), and **Ohrid Main Bus Station (Galeb)**, with full keyboard `Tab` focus-trapping and focus restoration.
- **Map Enhancements (`MapReportsView.tsx`):**
  - **Radial pin spreading (`spreadOverlappingPins`)** adds a ~22m offset when 2+ reports share identical coordinates (such as multiple Bus Station delays).
  - Added **`Open only` / `All statuses`** filter toggle, **`Locate me`** GPS recenter button below Leaflet zoom controls, **tap-map-to-pin** quick marker, and a desktop geometric pin-shape legend.

---

### Craft, Reliability & Accessibility Fixes

- **State & Reliability:**
  - Fixed 60-second route polling flashing loading skeletons (`useRoutes.ts`).
  - Fixed offline/preview Refresh wiping locally created or edited reports (`useReports.ts`).
  - Fixed `ReportModal` `keydown` listener missing dependency array and included map coordinate changes in dirty-draft detection; added matching dirty-draft guard to `DelayReportModal`.
- **Visual & Touch Polish:**
  - Fixed Leaflet popup translucency/bleed-through by disabling Leaflet's fade opacity lag and enforcing solid opaque `#FBF9F5` surfaces (`index.css`).
  - Repositioned the mobile Home outage banner's `×` dismiss button to the top-right corner so the action row (`Still active`, `Inspect Pin`, `Share`) sits cleanly on a single line at `390px`.
  - Fixed `INSPECT PIN >` underline so it sits exclusively beneath the label text without clipping the chevron.
  - Raised touch targets on map filter chips, status confirm buttons, neighborhood chips, delay presets, Leaflet zoom/close buttons, and Toast `Undo` to `>= 40–44px`.
  - Fixed `ReportModal` helper copy (`"click the map above"`), matched draft pin SVG shapes (diamond/square/circle) to report type, auto-scrolled the photo section into view on expand, renamed the primary CTA to **`File a Report`** (`Нова пријава`), and replaced raw velvet/garnet hex utilities with semantic tokens (`velvet-mist`, `velvet-muted`, `velvet-light`, `garnet-body`) in `tailwind.config.js`.

---

### Verification Summary

- `frontend`: `tsc -b && vite build` — **0 errors** (`dist/assets/index-*.js` built cleanly in ~1.2s).
- `backend`: `dotnet build --no-restore` — **0 warnings, 0 errors**.
- `impeccable detect --json frontend/src` — **0 warnings**.
- Live browser verification (`1280×800` desktop & `390×844` mobile) — verified zero horizontal overflow across all 3 tabs, Cyrillic search, bidirectional routes, Cobalt delay badges, opaque Leaflet popups, single-row mobile outage controls, camera upload UI, and emergency `tel:` directory.

---

## [v1.0.0] — Initial Release (2026-12-29)

- Full-stack monorepo (`/backend` .NET 10 Web API with EF Core + Npgsql, `/frontend` React + TypeScript + Vite + Tailwind CSS + React-Leaflet, `/database/init.sql` for Supabase).
- Redesigned in the **Pearl & Velvet** visual world with live `Europe/Skopje` clock, seasonal bus timetables, interactive Ohrid OpenStreetMap pins, and no-login civic report submission & status tracking.
