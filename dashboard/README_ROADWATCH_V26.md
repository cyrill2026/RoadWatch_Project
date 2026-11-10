# RoadWatch v26 — Stable Transitions / Flicker Correction

## What changed and why

This version builds directly on the complete **v25 offline-capable frontend**, without changing the Flutter camera, YOLO/ONNX model, FastAPI API contracts, authentication, or database records.

The 16.99-second Chrome recording `RoadWatch _ Road Intelligence - Google Chrome 2026-11-09 23-15-49.mp4` shows repeated page-section disappear/reappear effects while scrolling and visible map-tile reloads as the cursor passes over the map. Several older motion controllers each observed the same dashboard content, reversing opacity and transforms when their IntersectionObserver thresholds changed. There were also overlapping route View Transition snapshots and panel entrance animations. Additionally, Leaflet's default mouse-wheel zoom caused unwanted changes in zoom level when attempting to scroll past a map, often forcing tile reloads.

### Corrective actions

- **Stable dashboard:** older scroll-reveal, route entrance, and nested panel effects can no longer fade out or transform operational cards or Map ancestors. The dashboard's first top-level heading can still enter once with a brief, subtle slide/fade. Cards retain meaningful border, lighting, hover, and focus feedback.
- **Reveal once:** v12, v20 and v22 motion engines now retain already-revealed sections instead of continuously hiding and re-triggering them on reverse scroll. This also improves the Login and Home storytelling sections.
- **Instant, predictable dashboard navigation:** disable DOM snapshot/View Transition capture of the entire monitoring workspace, and remove duplicate JS panel/route entrance choreography. This avoids capturing moving Leaflet panes as still images.
- **Both Map pages:** normal mouse-wheel scrolling now scrolls the PAGE, not the map. You can **drag the map, click pins and popups, zoom with the +/− controls, double-click to zoom, and pinch on touch devices**. Detection markers, clustering/density behavior, and location data are unchanged.
- **Offline cache version:** the service-worker shell cache advances to `rw-v26-shell-2026-11-09` so the corrected CSS and JavaScript are available in the locally hosted offline-capable site.

### Files edited

- `js/roadwatch-scroll-motion.js` — stop scroll-out hiding after the first reveal.
- `js/roadwatch-v20-cinematic.js` — retain visible sections instead of rearming scroll fades.
- `js/roadwatch-precision-motion.js` — one-way reveal of sections and editorial titles.
- `js/app.js` — remove the overlapping View Transition and page/card entrance stack.
- `js/map.js` — scroll-wheel no longer repeatedly zooms the full Pothole Map.
- `js/dashboard.js` — identical wheel-scrolling fix on the Overview map.
- `css/roadwatch-v26-stability.css` — last-in-cascade stabilization of dashboard content, without interfering with Leaflet's internal transforms.
- `js/roadwatch-v26-stability.js` — short, single-shot title entrance for each new route.
- `index.html`, `home-experience/index.html`, `preview-3d-road-lab.html` — asset integration/version identifiers.
- `service-worker.js` — versioned precache including new files.

## Install (Windows)

1. Back up your existing `dashboard` folder, including any files you edited yourself.
2. Extract **RoadWatch_v26_READY_TO_INSTALL.zip**. Copy **all its files and folders** into your existing RoadWatch dashboard folder (the one with `index.html`). Replace existing frontend files.
3. Continue running the site at your normal address (`http://127.0.0.1:8080`), using VS Code Live Server or the included `START_ROADWATCH_OFFLINE_WINDOWS.bat` launcher.
4. In Chrome press **Ctrl + Shift + R** to force a reload. Because v25 uses a service worker that caches files, allow the newer worker to activate, then close/reopen the tab and refresh once more if needed.
5. Open **Overview**, **Pothole Map**, **Detection Records**, **Analytics**, **Reports**, **Sync Center**, **Activity**, **Subscriptions**, and **Settings**. Scrolling should no longer hide/reveal the same sections repeatedly. Use +/− to zoom the maps; dragging/pin popups should continue to work.
6. Your original FastAPI and database must still be running to show real records. Administrator login still requires the actual backend. Map road tiles require an available tile source; v25's interactive offline geographic-grid fallback remains.

### If an old animation is still displayed

Chrome might still have the v25 service-worker cache active after the initial paste. Refresh twice; if necessary, go to **F12 → Application → Service Workers → Update**, then reload. Avoid clearing browser data unless necessary since it may sign you out.

## Scope of testing

- Analyzed the supplied 1920×1220, 60-fps, 16.99-second recording from start to finish (0.5-second review frames).
- Compared CSS/scroll opacity in the prior build (minimum 0) against v26 (minimum 1.0) under a repeat-scrolling fixture.
- v26 repeat-scroll scenarios at 390px, 768px, 1440px (15 snapshots each), with responsive map drag and marker click.
- 27 page/width checks (nine dashboard pages × three widths), with no disappearing content, major overflow, or page JS exceptions in those isolated tests.
- Functional regression tests for Overview Map and Pothole Map pin clicks and repeated re-entry, Density mode, records search/sorting, Reports filtering/CSV, Sync Center, Login and Home. Tested with controlled fixture records, not live FastAPI data.
- Service-worker simulation: 148 files cached, no API/auth requests or OSM tiles intercepted.
- All first-party JS files passed `node --check`; all CSS parsed.

**Not fully verified here:** the user's actual browser/GPU, live FastAPI/PostgreSQL instance, real public tile service timing, and full WebGL performance. This release corrects the identified frontend causes but cannot guarantee how external tiles behave during a network outage or how a particular device renders them.
