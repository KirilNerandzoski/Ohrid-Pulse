---
version: 1
slug: "frontend-src"
primary_target: "frontend/src"
related_targets: ["frontend/index.html","frontend/tailwind.config.js"]
---

# Surface Brief — Ohrid Pulse Web App

- **Scope:** `frontend/src` (3-tab civic Operate app: Right Now, Transit, Map & Reports)
- **Mode:** Operate
- **Audience:** Ohrid residents & commuters on mobile (390px) and desktop (1280px+)
- **Job:** Check next bus departures (with live rider delays), inspect/track utility outages & city issues on a map, and file a report in under 30 seconds.
- **Constraints:** Preserve all API contracts (`GET /api/routes`, `GET/POST /api/reports`, `PATCH /api/reports/{id}/status`), zero-login v1, bilingual EN/MK toggle, WCAG AA contrast, >=44px mobile touch targets.

## Direction contract

- **THESIS:** Quiet European civic luxury inspired by Ohrid's handmade pearl ateliers—replacing boxed SaaS dashboards with a commanding midnight lake-velvet navigation rail framing unboxed, hairline-ruled pearl-ivory departure and incident sheets.
- **OWN-WORLD:** Deep midnight lake-velvet sidebar & mobile chrome (`#122334`), burnished champagne-brass rules & primary rail CTA (`#A8843E` / `#D4B26A`), luminous warm pearl-ivory sheet (`#F8F6F1`), parchment-stone hairlines (`#DDD6C8`), deep garnet outage ink (`#9E2A2B`), Spectral editorial serif (Latin + Cyrillic) for display headings and oversized tabular departure times, Manrope for crisp UI body, and JetBrains Mono for clocks, countdowns, and coordinates.
- **STORY:** Residents open into a calm, architectural civic concierge: active utility outages sit in a clear top bulletin, next Ohrid departures read at oversized serif scale beside an unboxed 2-column neighborhood incident register, and one tap jumps straight into chunked schedules or the live map.
- **FIRST VIEWPORT:** Desktop: persistent 268px midnight-velvet left sidebar (brand, nav, gold `+ File a Report`, live Ohrid clock, `EN · МК`) beside a luminous pearl-ivory sheet with `Spectral` `44px` heading, active outage notice, and an unboxed 2-column split (Next Bus Departures left, Neighborhood Register right). Mobile: midnight-velvet header + pearl sheet + midnight-velvet bottom dock with gold top rule.
- **FORM:** Pearl & Velvet (candidate 3 of 7, assigned index 3; seed:74cb7193c39d9d7a; chosen sketch `.impeccable/mocks/decision/pearl-velvet.html`).
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
