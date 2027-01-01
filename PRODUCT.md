# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary:** Year-round residents and daily commuters of Ohrid, North Macedonia checking local/intercity bus departures (Struga, Skopje, Pestani, St. Naum, Ohrid Airport) and reporting neighborhood issues or utility outages on mobile phones in outdoor daylight and at home on desktop.
- **Secondary:** Visitors and seasonal workers navigating Ohrid's Winter and Summer transit schedules.

## Product Purpose

Ohrid Pulse combines two everyday municipal utilities in one fast civic web app with open read-only guest browsing and resident accounts for spam-free writes:
1. Live 24-hour bidirectional local bus departure schedules with real-time Ohrid (`Europe/Skopje`) countdowns, seasonal switching, key stops, offline PWA caching, and crowd-reported delay visibility directly alongside departures.
2. Community city issue and utility outage reporting pinned on an interactive map of Ohrid with resident comments, `+1 Still active` confirmations, and Super Admin status tracking (`Open`, `InProgress`, `Resolved`).

## Positioning

Purpose-built for Ohrid's specific corridors, lakeside neighborhoods, seasonal timetable shifts, and bilingual (English + Macedonian Cyrillic) community—uniting transit timetables and neighborhood outage alerts into one immediate, zero-account civic tool.

## Operating Context

- Frequently used one-handed on 375–390px smartphones while walking to a bus stop or standing on Blvd. Turistička / Kej Makedonija in bright Mediterranean sunlight.
- Also used on desktop browsers for browsing the citywide map and updating report statuses.
- Connects to a .NET 10 + PostgreSQL (Supabase) backend API, with a clearly labeled offline sample preview fallback when the local backend is not running.

## Capabilities and Constraints

- **Read-only guest access + Resident/SuperAdmin RBAC:** Anyone can immediately browse schedules, map pins, reports, and comments with zero login wall. Filing reports, commenting, confirming active reports, and editing/deleting own reports require a free `Resident` account (JWT + PBKDF2-SHA256 + rate limiting). Updating report statuses (`Open`, `InProgress`, `Resolved`) and deleting any spam report/comment are restricted to `SuperAdmin` accounts.
- **Core data schema:** `users`, `bus_routes`, `reports`, `report_comments`, and `report_confirmations` (`PRIMARY KEY (report_id, user_id)`).
- **Bilingual support:** English primary with an instant Macedonian (`МК / EN`) header toggle and Cyrillic/Latin search.
- **Photo uploads:** Direct mobile camera/gallery picker with client-side canvas compression and automatic EXIF metadata stripping, uploading to Supabase Storage when configured or falling back to compact JPEG payloads.

## Brand Commitments

- **Name:** Ohrid Pulse.
- **Confirmed visual world (user-selected via Impeccable World-Builder):** *Pearl & Velvet* — inspired by Ohrid's handmade pearl ateliers and quiet European civic hospitality: a persistent midnight lake-velvet navigation rail (`#122334`) with burnished brass accents (`#A8843E` / `#D4B26A`) framing luminous pearl-ivory surfaces (`#F8F6F1`), **Spectral** editorial serif headings & departure numerals, **Manrope** UI sans, and **JetBrains Mono** telemetry.

## Evidence on Hand

- Realistic Ohrid seed routes and sample reports in `database/init.sql` and `frontend/src/data/previewSeed.ts` (labeled synthetic when previewing without the live backend).

## Product Principles

- **Immediate utility over ceremony:** Show active outages and the next departing buses within the first viewport with zero login walls.
- **Connect transit delays to schedules:** Riders checking departure times must see active route delays inline, never hidden on another tab.
- **Civic calm and clarity:** High-contrast outdoor legibility, plain citizen language (zero developer jargon), and honest disclosure of community-reported vs. live data.
- **Respect citizen time and attention:** Fast one-handed reporting with GPS/neighborhood shortcuts, protected drafts, and undoable status actions.

## Accessibility & Inclusion

- WCAG AA contrast (≥4.5:1 on all body and muted text, ≥3:1 on large text and UI controls) for outdoor glare legibility.
- ≥44px touch targets on mobile, full keyboard navigation with visible focus rings, focus-trapped dialogs, and `prefers-reduced-motion` support.
- Native Latin and Macedonian Cyrillic script support.
