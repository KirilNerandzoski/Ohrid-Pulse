---
name: Ohrid Pulse
description: Quiet European civic concierge in Midnight Velvet, Burnished Brass, and Pearl Ivory for Ohrid bus timetables, utility outages, and community city reports.
colors:
  velvet-abyss: "#0B1723"
  midnight-velvet: "#122334"
  velvet-hover: "#1A3147"
  brass-luster: "#E2C686"
  champagne-brass: "#D4B26A"
  brass-mid: "#C5A257"
  burnished-brass: "#A8843E"
  antique-brass: "#7D6027"
  deep-brass: "#654C1D"
  garnet-tint: "#FDF6F5"
  garnet-border: "#E8C5C2"
  garnet-ink: "#9E2A2B"
  garnet-deep: "#7F1D1D"
  ochre-ink: "#9A4310"
  cobalt-tint: "#EFF3FA"
  cobalt-ink: "#1E468A"
  cobalt-deep: "#16356B"
  pine-tint: "#EEF7F2"
  pine-border: "#BBDCC9"
  pine-ink: "#0E6245"
  pure-white: "#FFFFFF"
  pearl-veil: "#FBF9F5"
  pearl-ivory: "#F8F6F1"
  pearl-wash: "#ECE7DC"
  parchment-hairline: "#DDD6C8"
  stone-rule: "#C6BDAC"
  slate-ink: "#344250"
  graphite-ink: "#4C5864"
  muted-ink: "#5A6570"
  velvet-mist: "#B8C7D6"
typography:
  page-title:
    fontFamily: "Spectral, Georgia, serif"
    fontSize: "2.75rem"
    fontWeight: 400
    lineHeight: 1.06
    letterSpacing: "-0.02em"
  departure-time:
    fontFamily: "Spectral, Georgia, serif"
    fontSize: "2.375rem"
    fontWeight: 400
    lineHeight: 1
    fontFeature: '"tnum" 1'
  wordmark:
    fontFamily: "Spectral, Georgia, serif"
    fontSize: "1.875rem"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "-0.015em"
  corridor-heading:
    fontFamily: "Spectral, Georgia, serif"
    fontSize: "1.375rem"
    fontWeight: 500
    lineHeight: 1.35
  register-title:
    fontFamily: "Spectral, Georgia, serif"
    fontSize: "1.1875rem"
    fontWeight: 500
    lineHeight: 1.35
  clock-display:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "1.375rem"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "-0.025em"
    fontFeature: '"tnum" 1'
  body:
    fontFamily: "Manrope, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  body-compact:
    fontFamily: "Manrope, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.6
  ui-label:
    fontFamily: "Manrope, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.33
  section-label:
    fontFamily: "Manrope, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 700
    lineHeight: 1.33
    letterSpacing: "0.1em"
  mono-data:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, monospace"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.33
    fontFeature: '"tnum" 1'
rounded:
  xs: "2px"
  sm: "4px"
  md: "6px"
  lg: "8px"
  brand: "10px"
  full: "9999px"
spacing:
  2xs: "4px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "24px"
  2xl: "32px"
  sheet-x: "56px"
components:
  button-rail-cta:
    backgroundColor: "{colors.champagne-brass}"
    textColor: "{colors.midnight-velvet}"
    typography: "{typography.ui-label}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "46px"
  button-rail-cta-hover:
    backgroundColor: "{colors.brass-luster}"
    textColor: "{colors.midnight-velvet}"
  button-primary:
    backgroundColor: "{colors.midnight-velvet}"
    textColor: "{colors.pearl-ivory}"
    typography: "{typography.ui-label}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.velvet-hover}"
    textColor: "{colors.pearl-ivory}"
  button-secondary:
    backgroundColor: "{colors.pure-white}"
    textColor: "{colors.midnight-velvet}"
    typography: "{typography.ui-label}"
    rounded: "{rounded.sm}"
    padding: "0 14px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "{colors.pearl-wash}"
    textColor: "{colors.midnight-velvet}"
  chip-filter:
    backgroundColor: "{colors.pure-white}"
    textColor: "{colors.midnight-velvet}"
    typography: "{typography.ui-label}"
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "40px"
  chip-filter-active:
    backgroundColor: "{colors.midnight-velvet}"
    textColor: "{colors.pure-white}"
    typography: "{typography.ui-label}"
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "40px"
  badge-category:
    textColor: "{colors.garnet-ink}"
    typography: "{typography.section-label}"
  input-text:
    backgroundColor: "{colors.pure-white}"
    textColor: "{colors.midnight-velvet}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "42px"
  segmented-track:
    backgroundColor: "{colors.pearl-wash}"
    rounded: "{rounded.sm}"
    padding: "2px"
  segmented-option-active:
    backgroundColor: "{colors.midnight-velvet}"
    textColor: "{colors.pure-white}"
    typography: "{typography.ui-label}"
    rounded: "{rounded.sm}"
    padding: "0 16px"
    height: "42px"
  departure-row:
    backgroundColor: "{colors.pearl-ivory}"
    textColor: "{colors.midnight-velvet}"
    padding: "16px 8px"
  sidebar-rail:
    backgroundColor: "{colors.midnight-velvet}"
    textColor: "{colors.pearl-ivory}"
    width: "268px"
    padding: "32px 24px"
  bottom-nav:
    backgroundColor: "{colors.midnight-velvet}"
    textColor: "{colors.pearl-ivory}"
    height: "56px"
    padding: "0 4px"
  toast-banner:
    backgroundColor: "{colors.midnight-velvet}"
    textColor: "{colors.pearl-ivory}"
    typography: "{typography.ui-label}"
    rounded: "{rounded.sm}"
    padding: "10px 16px"
---

# Design System: Ohrid Pulse

## Overview

**Creative North Star: "Pearl & Velvet"**

Ohrid Pulse is shaped as a quiet European civic concierge inspired by Ohrid's handmade pearl ateliers. Instead of enclosing municipal data inside boxed SaaS cards, the interface pairs a commanding Midnight Velvet navigation rail (`#122334`) edged in Burnished Brass (`#A8843E`) with an unboxed, hairline-ruled Pearl Ivory reading sheet (`#F8F6F1`). Residents land directly in active utility notices, oversized editorial serif departure times, and a parchment-ruled neighborhood register with zero login wall.

Every surface balances atelier refinement with outdoor Mediterranean daylight legibility on 390px smartphones and calm architectural scanning on 1280px+ desktops. Chrome wears deep lake velvet and warm brass; content sits directly on warm pearl paper divided by 1px Parchment Hairlines (`#DDD6C8`). Civic urgency speaks through Garnet Ink (`#9E2A2B`), Issue Ochre (`#9A4310`), Delay Cobalt (`#1E468A`), and Pine Resolved (`#0E6245`). We reject boxed dashboard card grids, drop-shadowed resting rows, glassmorphic blurs, decorative hero gradients, and eyebrow kickers stacked above page headings.

**Key Characteristics:**
- Persistent `268px` Midnight Velvet desktop sidebar (`#122334`) and matching mobile header/bottom dock edged with 1px Burnished Brass (`#A8843E`) structural rules.
- Unboxed Pearl Ivory workspace (`#F8F6F1`) where departures, timetables, and neighborhood reports are partitioned directly by 1px Parchment Hairlines (`#DDD6C8`) rather than floating card boxes.
- Three-voice bilingual Latin and Macedonian Cyrillic typography: `Spectral` editorial serif for display headings, report titles, and oversized tabular departure numerals; `Manrope` for UI copy and uppercase brass labels; and `JetBrains Mono` for clocks, countdowns, timetable chips, counters, and coordinates.
- Magnitude-ranked geometric map pins (36px Garnet diamond for Outages, 32px Cobalt square for Bus Delays, 30px Ochre circle for Issues) paired with warm sepia-muted OpenStreetMap cartography.

## Colors

A high-contrast atelier palette pairing deep Midnight Velvet chrome and graduated Burnished Brass accents against luminous Pearl Ivory paper, reserving Garnet, Ochre, Cobalt, and Pine strictly for civic signals and statuses.

### Primary (Velvet Chrome & Burnished Brass)
- **Velvet Abyss** (`#0B1723`): Recessed dark control wells inside the sidebar and mobile header (`rgba(11, 23, 35, 0.5)` for clock and language tracks) and modal backdrop scrim (`rgba(11, 23, 35, 0.6)`).
- **Midnight Velvet** (`#122334`): Primary architectural chrome (desktop sidebar rail, mobile header, mobile bottom dock, modal headers, dark confirmation toast), primary ink on pearl surfaces (`--ink`), primary Pearl-sheet action buttons (mobile report CTA, floating map CTA, modal submit buttons), and active state fill for season toggles, filter chips, report-type selectors, and next-bus timetable pills.
- **Velvet Hover** (`#1A3147`): Hover fill for Midnight Velvet primary action buttons (`--velvet-hover`).
- **Champagne Brass** (`#D4B26A`): Primary desktop rail CTA fill (`+ File a Report`), active navigation indicators (`2px` left sidebar bar and `2.5px` top mobile dock bar), active navigation icon tint, active EN/МК language pill fill on velvet, floating map CTA plus icon, toast confirmation icon, and favicon pearl accent.
- **Brass Luster** (`#E2C686`): Hover fill on the Champagne Brass rail CTA, desktop sidebar subtitle, active Summer tab text, active count numerals on Midnight Velvet chips, next-bus timetable text on Midnight Velvet, and browser text-selection highlight.
- **Brass Mid** (`#C5A257`): Hairline underline on the seasonal window label, floating map CTA border (`80%` opacity), and confirmation toast border (`70%` opacity).
- **Burnished Brass** (`#A8843E`): Structural chrome boundary borders separating Midnight Velvet from Pearl Ivory (sidebar right rule, mobile header bottom rule, mobile dock top rule, modal frame and header rule), route corridor arrows, pinned favorite stars, `InProgress` status dot, and global `:focus-visible` `2px` outline.
- **Antique Brass** (`#7D6027`): WCAG-AA brass ink on Pearl Ivory for uppercase `11px` section headers (`Next Bus Departures`, `Neighborhood Register`), form field labels, timetable period labels (`Morning`, `Midday`, `Evening`), season window label, and utility icon accents (`--brass-text`).
- **Deep Brass** (`#654C1D`): Hover ink for clickable departure corridors and report headlines on Pearl Ivory, and `InProgress` status text.

### Secondary (Civic Signal & Status Families)
- **Garnet Ink** (`#9E2A2B`), **Garnet Deep** (`#7F1D1D`), **Garnet Tint** (`#FDF6F5`), **Garnet Border** (`#E8C5C2`): Reserved for utility outages (water, power), 36px diamond map markers, the top Outage Bulletin banner, API error banners, form validation errors, discard confirmations, cancelled-bus toggle selection, and inline active bus-delay warnings on Home and Transit views.
- **Ochre Ink** (`#9A4310`): Reserved for neighborhood city issues (potholes, streetlights, trash, stray dogs), 30px circular map markers, and borderless Issue category badges.
- **Cobalt Ink** (`#1E468A`), **Cobalt Deep** (`#16356B`), **Cobalt Tint** (`#EFF3FA`): Reserved for `BusDelay` 32px rounded-square map markers, borderless Bus Delay category badges, and linked bus-route tags inside map popups.
- **Pine Ink** (`#0E6245`), **Pine Tint** (`#EEF7F2`), **Pine Border** (`#BBDCC9`): Reserved for `Resolved` report status dots/labels, imminent bus departures leaving within 20 minutes, and inline resolve confirmation prompts.

### Neutral (Pearl Paper, Parchment & Ink)
- **Pure White** (`#FFFFFF`): Text inputs, selects, secondary action buttons, unselected map filter chips, neighborhood preset chips, expanded timetable well (`--surface`), and primary white text on Midnight Velvet.
- **Pearl Veil** (`#FBF9F5`): Subtle surface lift (`--surface-subtle`) for sticky modal footers, map drawer header, map loading pill, upcoming timetable pills, Leaflet zoom controls, and Leaflet popup cards.
- **Pearl Ivory** (`#F8F6F1`): Root application canvas (`--bg`), Home and Transit reading sheets, map filter bar, map drawer list background, modal body canvas, SVG marker white-ivory strokes, and primary button text on Midnight Velvet.
- **Pearl Wash** (`#ECE7DC`): Sample preview notice bar (`75%` opacity), season switcher track (`70%` opacity), standard departure countdown chips, mobile next-bus highlight well, unselected filter count pills, mobile dock active-report badge, skeleton placeholders, and interactive hairline row hover wash (`45%` opacity).
- **Parchment Hairline** (`#DDD6C8`): Universal 1px horizontal divider between departure rows, neighborhood register entries, Transit corridors, hero headers, modal sections, and expanded timetable borders (`--border`).
- **Stone Rule** (`#C6BDAC`): Emphasized 1px border for text inputs, selects, secondary buttons, unselected chips, season switcher track, Leaflet zoom/popup frames, and custom scrollbars (`--border-strong`).
- **Slate Ink** (`#344250`): Civic Info modal prose, preview banner text, unselected modal toggles, and filter chip count text (`--ink-secondary`).
- **Graphite Ink** (`#4C5864`): Page subtitles, bus operator captions, report descriptions, modal notes, and map attribution.
- **Muted Ink** (`#5A6570`): Relative timestamps, passed timetable times (with strikethrough), input placeholders, inactive favorite stars, and unpinned location captions (`--ink-muted`).
- **Velvet Mist** (`#B8C7D6`): Muted cool steel-blue text and icon ink on Midnight Velvet chrome for inactive rail links, inactive language buttons, modal subtitles, and close/info icons.

### Named Rules
**The Velvet-Frame, Pearl-Sheet Rule.** Midnight Velvet (`#122334`) with 1px Burnished Brass (`#A8843E`) edging is strictly reserved for persistent navigation chrome, modal headers, active toggle states, and primary dark actions; reading workspaces stay unboxed on Pearl Ivory (`#F8F6F1`) divided by Parchment Hairlines (`#DDD6C8`). Audit test: inspecting the Home and Transit reading sheets shows zero dark cards or white boxed card grids around individual departures or reports.

**The Brass-Luminance Split Rule.** Champagne Brass (`#D4B26A`) and Brass Luster (`#E2C686`) are used exclusively on Midnight Velvet (`#122334`) surfaces (CTA fill, active indicators, rail captions, active badges), while Antique Brass (`#7D6027`) and Deep Brass (`#654C1D`) carry all brass typography on Pearl Ivory (`#F8F6F1`) to preserve WCAG AA contrast in daylight.

**The Triple-Redundant Pin Rule.** Report types are always communicated simultaneously through semantic color, geometric shape (36px diamond for Outage, 32px rounded square for Bus Delay, 30px circle for Issue), and localized label across map markers, filter chips, report-type selectors, and borderless category badges.

## Typography

**Editorial Display & Departure Font:** `Spectral`, falling back to `Georgia, serif` (weights 400, 500, 600, with Latin and Macedonian Cyrillic support), giving display titles, report headlines, route corridors, and oversized departure numerals calm architectural authority.

**UI Body & Label Font:** `Manrope`, falling back to `system-ui, -apple-system, Segoe UI, sans-serif` (weights 400, 500, 600, 700), providing crisp geometric readability for controls, descriptions, and uppercase tracked Antique Brass labels.

**Telemetry & Mono Font:** `JetBrains Mono`, falling back to `ui-monospace, SFMono-Regular, monospace` (weights 500, 600, 700), paired with `font-variant-numeric: tabular-nums` for clocks, countdowns, timetable chips, counters, timestamps, and coordinates.

### Hierarchy
- **Page Title** (`Spectral` Regular 400, `44px` / `2.75rem` on `sm+` Home, `42px` on `sm+` Transit, `34px` mobile, line-height `1.06`, tracking `-0.02em`): Primary view headings (`Right Now in Ohrid`, `Bus Schedules`) anchored above a 1px Parchment Hairline.
- **Departure Time** (`Spectral` Regular 400, `38px` / `2.375rem` on `sm+` Home, `34px` on mobile Home and Transit, line-height `1`, `tabular-nums`): Primary oversized focal numeral for every upcoming bus departure.
- **Wordmark** (`Spectral` Medium 500, `30px` / `1.875rem` desktop rail, `20px` mobile header, line-height `1`, tracking `-0.015em`): Brand signature (`Ohrid Pulse`) set in crisp white over Midnight Velvet.
- **Corridor & Bulletin Heading** (`Spectral` Medium 500, `22px` / `1.375rem` Transit corridors, `21px` active Outage Bulletin headline, `20px` modal titles, line-height `1.35`): Secondary editorial anchors.
- **Register & Popup Title** (`Spectral` Medium 500, `19px` / `1.1875rem` Home neighborhood register, `18px` map popups, `17px` map drawer rows, line-height `1.35`): Scannable report headlines.
- **Clock Display** (`JetBrains Mono` Medium 500, `22px` / `1.375rem`, line-height `1`, tracking `-0.025em`, `tabular-nums`): Live Ohrid (`Europe/Skopje`) clock in the desktop rail footer.
- **Body** (`Manrope` Regular 400, `14px` / `0.875rem`, line-height `1.5`): View subtitles, form input text, Civic Info explanations, and empty-state guidance.
- **Compact Body** (`Manrope` Regular 400, `13px` / `0.8125rem` on Home descriptions & outage copy, `12px` on map drawer/popup descriptions and bus operators, line-height `1.6`): Dense secondary prose, clamped to 2 lines in the Home register.
- **UI Label** (`Manrope` Semibold 600, `12px` / `0.75rem`, line-height `1.33`): Buttons, filter chips, segmented switches, status selects, and action links.
- **Section & Badge Label** (`Manrope` Bold 700, `11px` / `0.6875rem`, uppercase, line-height `1.33`, tracking `0.07em`–`0.14em`): Antique Brass section headings (`Next Bus Departures`, `Neighborhood Register`), form field labels, timetable periods, and borderless `CategoryBadge`/`StatusBadge` metadata.
- **Mono Data** (`JetBrains Mono` Semibold 600, `12px` / `0.75rem` timetable chips, Transit countdowns, timestamps, rail counts; `11px` Home countdowns and picked coordinates, line-height `1.33`, `tabular-nums`): All compact numeric civic telemetry.

### Named Rules
**The Serif-Lead, Mono-Telemetry Rule.** Oversized next-departure times (`34px`–`38px`) are set in tabular `Spectral` serif so the departure sheet reads like an editorial timetable board, while all secondary numeric telemetry—clocks, countdown badges, expanded 24-hour timetable chips, counters, relative timestamps, and GPS coordinates—is strictly set in `JetBrains Mono` with `tabular-nums`.

## Layout

Ohrid Pulse runs inside a bounded `100dvh` responsive shell (`flex h-dvh flex-col overflow-hidden lg:flex-row`) that switches cleanly between mobile chrome and a persistent desktop rail:

- **Desktop Chrome (`≥1024px` / `lg`):** A fixed `268px` Midnight Velvet `SidebarRail` sits permanently on the left (wordmark, 3 vertical navigation links with route/active-report counts, Champagne Brass `+ File a Report` CTA, and footer with live Ohrid clock, EN/МК toggle, Info, and Refresh). The remaining flex column holds optional notice banners and an independent scrolling `<main>` workspace (locked to `overflow-hidden` on the Map tab so Leaflet owns pan/zoom).
- **Mobile & Tablet Chrome (`<1024px`):** A sticky `56px` Midnight Velvet `MobileHeader` sits at the top (wordmark, clock pill, EN/МК toggle, Info, Refresh) and a `56px` Midnight Velvet `BottomNav` anchors the bottom with safe-area padding (`max(0.35rem, env(safe-area-inset-bottom))`).
- **Reading Sheet Containers:** `HomeView` spans up to `1152px` (`max-w-6xl`) and `TransitView` up to `1024px` (`max-w-5xl`), both using `20px` mobile / `32px` `sm` / `56px` `lg` (`lg:px-14`) horizontal sheet margins and `28px` mobile / `44px` desktop top rhythm.
- **Editorial Splits:** At `1280px` (`xl`), `HomeView` arranges Next Bus Departures (`1.22fr`) beside the Neighborhood Register (`1fr`) with a `56px` column gutter. `TransitView` uses a `1fr auto` row split on `sm+` (`640px`) and a `92px 1fr` label-to-chip grid inside expanded timetables. `MapReportsView` docks its register drawer side-by-side (`320px` at `md`, `384px` at `lg`) and overlays it inside the bounded map frame below `768px`.
- **Spacing Rhythm & Breakpoints:** Built on a `4px` base grid (`8px`–`12px` control gaps, `16px`–`24px` row vertical padding, `36px`–`56px` major editorial gutters) across `sm` (`640px`), `md` (`768px`), `lg` (`1024px`), and `xl` (`1280px`).

## Elevation & Depth

Resting workspace content is completely flat and unboxed: visual hierarchy comes from the architectural contrast between Midnight Velvet chrome (`#122334`) and Pearl Ivory paper (`#F8F6F1`), reinforced by `1px` Parchment Hairlines (`#DDD6C8`) and subtle `Pearl Wash` (`#ECE7DC`) hover washes. Shadows appear strictly on elements that float above the Leaflet map or modal backdrop.

*Cartographic Treatment:* Leaflet renders OpenStreetMap tiles over a warm `#EDE9E0` ground muted with `.leaflet-tile-pane { filter: sepia(0.14) saturate(0.42) contrast(0.95) brightness(1.03); }` so streets recede into parchment warmth and Garnet/Cobalt/Ochre geometric pins lead immediately.

### Shadow Vocabulary
- **Loading Pill** (`0 1px 2px rgba(18, 35, 52, 0.06)`): Soft lift on the centered map loading indicator.
- **Map Control** (`0 3px 10px rgba(18, 35, 52, 0.1)`): Crisp lift on the Pearl Veil Leaflet zoom control box.
- **Pin Lift** (`drop-shadow(0 3px 5px rgba(18, 35, 52, 0.34))`): Grounding halo behind geometric SVG map markers (`0 2px 4px rgba(18, 35, 52, 0.36)` on draft picker pins).
- **Floating Map CTA** (`0 8px 24px -4px rgba(18, 35, 52, 0.5)`): Deep Midnight Velvet elevation under the bottom-right `+ Report` button over map tiles.
- **Map Popup** (`0 16px 36px -8px rgba(18, 35, 52, 0.24), 0 2px 6px rgba(18, 35, 52, 0.1)`): Elevated Pearl Veil popup card framed by a `1px solid #C6BDAC` border.
- **Toast & Mobile Drawer** (`0 20px 25px -5px rgba(18, 35, 52, 0.18), 0 8px 10px -6px rgba(18, 35, 52, 0.1)`): Elevation on the Velvet confirmation toast and `<768px` slide-over map drawer.
- **Modal Dialog** (`0 25px 50px -12px rgba(18, 35, 52, 0.32)` over `rgba(11, 23, 35, 0.6)` scrim): Full modal separation for Report, Delay, and Civic Info dialogs.

### Named Rules
**The Unboxed Sheet Rule.** Departure rows, neighborhood register items, Transit corridors, and active outage bulletins carry zero `box-shadow`; structural separation on Pearl Ivory comes strictly from 1px `#DDD6C8` hairlines and subtle `#ECE7DC` / `#FDF6F5` tonal surfaces.

## Shapes

Pearl & Velvet uses crisp, restrained architectural corners (`4px` default across nearly all interactive primitives—never bubbly pills) echoing hand-bound registers and brass plaques:
- **Micro (`2px`):** Rounded-square glyph inside Bus Delay badges.
- **Standard Control & Container (`4px`):** Primary, secondary, and rail CTA buttons; text inputs and selects; map filter chips; neighborhood presets; segmented switchers; countdown and timetable pills; Outage Bulletin banner; expanded timetable well; and confirmation toast.
- **Desktop Modals & Map Frames (`6px`):** Centered `sm+` modal dialogs (`ReportModal`, `DelayReportModal`, `CivicInfoModal`), Leaflet zoom control box, and Leaflet popup wrapper.
- **Mobile Bottom Sheets (`8px` top corners):** Dialogs dock to the bottom edge on `<640px` viewports with `8px` top corner radii before centering at `6px` on `sm+`.
- **Brand Mark (`10px`):** `64×64` Lake-Arch & Pearl SVG favicon emblem.
- **Circles (`9999px`):** Issue category glyphs, `6px`–`8px` status indicator dots, and `7px` Stone Rule scrollbar thumbs.

All structural borders are `1px solid`, using `#A8843E` (Burnished Brass) on velvet-to-pearl boundaries, `#DDD6C8` (Parchment Hairline) on reading-sheet dividers, and `#C6BDAC` (Stone Rule) on form fields and secondary buttons.

## Components

### Buttons
Crisp rectangular controls (`4px` radius, `Manrope` 600–700, `150ms` `cubic-bezier(0.16, 1, 0.3, 1)` transitions, `2px solid #A8843E` `:focus-visible` outline with `2px` offset):
- **Brass Rail CTA (`button-rail-cta`):** Full-width Champagne Brass (`#D4B26A`) fill inside the Midnight Velvet sidebar, Midnight Velvet (`#122334`) bold uppercase text (`12px`, `0.08em` tracking), `46px` height, `0 16px` padding. Hover shifts to Brass Luster (`#E2C686`).
- **Velvet Primary (`button-primary`):** Midnight Velvet (`#122334`) fill, Pearl Ivory (`#F8F6F1`) text, `44px` minimum height (`48px` with `border-brass-500/80` and floating shadow on the map `+ Report` CTA), `0 16px`–`20px` padding. Hover shifts to Velvet Hover (`#1A3147`); disabled drops to `60%` opacity.
- **Pearl Secondary (`button-secondary`):** Pure White (`#FFFFFF`) fill (or transparent on Transit `Report delay`), `1px solid #C6BDAC` border, Midnight Velvet text, `44px` height (`40px` in notice bar, `38px` for map `Locate`), `0 14px` padding. Hover washes to `Pearl Wash` (`#ECE7DC` at `70%` opacity).

### Borderless Shape-Coded Badges (`CategoryBadge` & `StatusBadge`)
Unboxed editorial metadata lines (`Manrope` `11px` uppercase) designed to sit cleanly inside hairline rows without pill clutter:
- **CategoryBadge:** Pairs an `8px` geometric glyph (rotated diamond for Outage in `#9E2A2B`, circle for Issue in `#9A4310`, `2px`-radius square for Bus Delay in `#1E468A`) with `700` bold uppercase label (`0.08em` tracking) in matching semantic ink.
- **StatusBadge:** Pairs a `6px` dot with `600` semibold uppercase label (`0.07em` tracking): Midnight Velvet (`#122334`) for `Open`, Burnished Brass dot + Deep Brass (`#654C1D`) text for `InProgress`, and Pine Ink (`#0E6245`) for `Resolved`.

### Map Filter Chips & Season Segmented Control
- **Map Filter Chips (`chip-filter`):** `4px` radius buttons (`38px` mobile / `40px` `sm+` height, `1px solid #C6BDAC`, `#FFFFFF` fill) pairing a geometric shape glyph, label, and `JetBrains Mono` count pill (`#ECE7DC` fill). Active state flips to Midnight Velvet (`#122334`) fill, white text, Champagne Brass (`#D4B26A`) shape glyph, and `rgba(255,255,255,0.15)` counter pill with Brass Luster (`#E2C686`) numerals.
- **Season Segmented Switcher (`segmented-track`):** `4px` radius `Pearl Wash` track (`1px solid #C6BDAC`, `2px` padding) containing `42px`-tall `Winter` and `Summer` buttons. Active option fills with Midnight Velvet (`#122334`) using pure white ink for Winter and Brass Luster (`#E2C686`) ink for Summer.

### Inputs & Selects
Pure White (`#FFFFFF`) fields framed by `1px solid #C6BDAC` (`4px` radius, `42px`–`44px` height, `0 12px` padding, `14px` Midnight Velvet text, `#5A6570` placeholders, Midnight Velvet caret). Focus deepens border to `#122334`; invalid fields switch border to `#9E2A2B` with an inline `role="alert"` message in Garnet Ink.

### Navigation (`SidebarRail`, `MobileHeader`, `BottomNav`)
- **Desktop Sidebar Rail (`sidebar-rail`):** `268px` Midnight Velvet (`#122334`) rail edged on the right with `1px solid rgba(168, 132, 62, 0.8)`. Top holds the `30px` `Spectral` white wordmark and `11px` Brass Luster subtitle, followed by `46px`-tall vertical nav buttons (active item gets a `2px` Champagne Brass left border, `rgba(255,255,255,0.09)` tint, white text, Champagne Brass icon, and Brass Luster mono count) and the Champagne Brass `+ File a Report` button. Footer displays the `22px` mono Ohrid clock, recessed `Velvet Abyss` EN/МК toggle (`#D4B26A` active fill), and `40px` Info/Refresh buttons.
- **Mobile Header (`<1024px`):** `56px` Midnight Velvet bar with `1px` Burnished Brass bottom rule, `20px` `Spectral` wordmark, and `44px`-tall clock pill, EN/МК switcher, Info, and Refresh buttons.
- **Mobile Bottom Dock (`bottom-nav`, `<1024px`):** `56px` Midnight Velvet 3-column dock with `1px` Burnished Brass top rule. Active tab displays white label, Champagne Brass icon, and a `2.5px` Champagne Brass top bar; Map tab carries a `Pearl Wash` (`#ECE7DC`) mono active-report badge with Midnight Velvet numerals.

### Signature Component: Unboxed Hairline Departure & Register Rows
Zero-card editorial rows set directly on Pearl Ivory (`#F8F6F1`) between `1px solid #DDD6C8` hairlines (`hover:bg-pearl-200/45`):
- **Home Next Departure Row:** 3-column grid (`96px 1fr auto` mobile, `118px 1fr auto` `sm+`) aligning the oversized `34px`–`38px` `Spectral` tabular departure time on the left, `Origin → Destination` (with Burnished Brass arrow), operator caption, and optional Garnet inline delay dot/headline in the center, and a `JetBrains Mono` countdown chip (`Pearl Wash` standard, `Pine Tint`/`Pine Ink` when `≤20 min`) on the right.
- **Transit Expanded Timetable Well:** Nested Pure White (`#FFFFFF`) panel (`1px solid #DDD6C8`, `4px` radius, `16px` padding) grouping `Morning`, `Midday`, and `Evening` departures in `JetBrains Mono` pills: Midnight Velvet fill with Brass Luster text for the next bus, strikethrough Pearl Ivory with Muted Ink for passed times, and Pearl Veil bordered chips for upcoming departures.

### Modals & Confirmation Toast
- **Velvet-Capped Civic Dialogs (`ReportModal`, `DelayReportModal`, `CivicInfoModal`):** Focus-trapped, Escape-dismissible sheets (`max-h-[85dvh]`–`88dvh`, `1px solid rgba(168, 132, 62, 0.6)` frame) pairing a Midnight Velvet header (`Spectral` white title, Burnished Brass bottom rule) with a scrolling Pearl Ivory body and a sticky Pearl Veil footer (`1px solid #DDD6C8` top rule). `ReportModal` guards unsaved drafts with an inline Garnet Tint discard bar.
- **Confirmation Toast (`toast-banner`):** Fixed bottom-center Midnight Velvet banner (`4px` radius, `1px solid rgba(197, 162, 87, 0.7)`, Pearl Ivory `12px` semibold text, Champagne Brass checkmark) with an inline `Undo` button (`rgba(255,255,255,0.15)` fill) on status updates.

## Do's and Don'ts

### Do:
- **Do** frame the app with Midnight Velvet (`#122334`) navigation chrome edged in Burnished Brass (`#A8843E`) while keeping Home and Transit reading content unboxed on Pearl Ivory (`#F8F6F1`) divided by `1px solid #DDD6C8` hairlines.
- **Do** set primary display headings, report titles, and oversized next-departure numerals (`34px`–`38px`) in `Spectral` (`tabular-nums` for times), UI controls in `Manrope`, and all clocks, countdowns, timetable chips, counters, timestamps, and coordinates in `JetBrains Mono` (`tabular-nums`).
- **Do** restrict Champagne Brass (`#D4B26A`) and Brass Luster (`#E2C686`) to Midnight Velvet surfaces, and use Antique Brass (`#7D6027`) or Deep Brass (`#654C1D`) for all brass typography on Pearl Ivory.
- **Do** pair semantic color with magnitude-ranked geometric shapes (36px Garnet diamond for Outages, 32px Cobalt square for Bus Delays, 30px Ochre circle for Issues) and localized text everywhere report types appear.
- **Do** keep primary actions, navigation tabs, mobile header controls, modal submit/cancel buttons, and Home/Transit actions at `≥44px` touch height with `2px solid #A8843E` `:focus-visible` outlines and full `prefers-reduced-motion` collapse.
- **Do** preserve full Latin and Macedonian Cyrillic parity across `Spectral`, `Manrope`, and every bilingual control.

### Don't:
- **Don't** wrap individual departure rows, neighborhood register entries, or Transit corridors in shadowed or bordered card boxes on Pearl Ivory; keep them unboxed between `1px solid #DDD6C8` hairlines.
- **Don't** apply drop shadows to resting reading-sheet content; reserve shadows strictly for map overlays, pins, popups, mobile slide-over drawers, toasts, and modals.
- **Don't** use Champagne Brass (`#D4B26A`) or Brass Luster (`#E2C686`) as text ink on Pearl Ivory (`#F8F6F1`) or Pure White (`#FFFFFF`) surfaces where daylight contrast fails.
- **Don't** stack decorative eyebrow kickers above display `<h1>` page titles or modal headings, or introduce glassmorphic blurs, neon glows, or gradient hero banners.
- **Don't** place un-muted saturated map tiles beneath civic markers; keep Leaflet tiles sepia-warmed and desaturated (`sepia(0.14) saturate(0.42)`) so geometric pins lead visually.
- **Don't** let the interactive map or floating `+ Report` button overlap the mobile `BottomNav` dock or hide modal submit actions below the fold.
