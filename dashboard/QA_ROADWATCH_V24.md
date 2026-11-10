# RoadWatch v24 — Quality Assurance Record

## Regressions reproduced and resolved

1. **Detection Records heading** — v23 split `Every observation counts.` into nested `.rw18-reveal-word` and `.rw20-word` spans; the parent had transparent gradient text. In an isolated Chromium before/after comparison, v23 text was missing from rendering even though its textContent existed. With v24, native heading text is visible at 1489, 1024, 768 and 390 px.
2. **Pothole Map tablet toolbar overflow** — at width 768 px, the two-state Markers/Density toolbar protruded by ~23px. The responsive toolbar adjustment removed horizontal page overflow.
3. **Overview Map intermittent marker-click failure** — delayed map camera refits after `fitBounds` caused marker pixels to move before a click. Removed the late refit; repeated Overview → Map navigation and true pointer-marker clicks now pass.
4. **Home repeated Technology section** — removed a duplicate `id="technology"` section, preserving a single valid anchor.
5. **Mobile decorative branding crop** — hid the redundant workspace lockup on narrow screens while preserving the main logo elsewhere.

## Tests run

| Test | Scope | Result |
|---|---|---|
| JavaScript syntax | 46 JS files, `node --check` | PASS |
| CSS parse | 42 CSS files, `tinycss2` | PASS |
| HTML references / unique IDs | 17 HTML files, component URL resolution aware of injected-template paths | PASS |
| Core source preservation | SHA256 checks for API/auth/detection/map/analytics/activity/settings/guest modules | PASS |
| Monitoring page layout | 9 application routes × 390, 768, 1024, 1440 px; heading visibility and horizontal overflow | PASS |
| Login and Home | Desktop 1440, mobile 390 px, headings and horizontal overflow | PASS |
| Detection Records | Real module JS; search and sorting with controlled records at desktop/mobile sizes | PASS |
| Reports | Filter, reset, GPS count and CSV download using controlled records at desktop/mobile sizes | PASS |
| Sync Center | Received record count, recency list, unavailable telemetry indicators | PASS |
| Map gestures | Real Leaflet + real RoadWatch map scripts, mouse dragging, marker hover/click, popups, density, filtering, GPS-free records, desktop/mobile | PASS |
| Map route re-entry | Actual marker clicks after repeated Overview / Pothole Map switching | PASS, five separate repeats after final fix |
| ZIP integrity | ZIP CRC, required runtime files, full/slim runtime parity | See packaging verification |

## Testing environment and limits

Tests were conducted in headless Chromium using actual frontend source JS and bundled Leaflet, but **fixture detections** and a mocked API. Some tests use offline/blank map tiles because external map services cannot be accessed in the isolated browser. Therefore the results validate event handling, layout and basic UI behavior, not the live backend, external OpenStreetMap tile loading, actual GPS, external GLB models or device GPU speed.

Tests also do not constitute a full security audit or comprehensive accessibility certification.

## Release criteria for your PC

- Detection Records title remains legible during up/down scrolling and after multiple page visits.
- Neither Overview nor Pothole Map loses dragging, zoom, tags, popups or marker clicks.
- Switching Markers/Density does not hide the interactive detection pins.
- Switching pages and returning to Overview no longer makes marker hit areas drift.
- Maps without GPS-linked records remain usable, and no fake positions are added.
- Record sorting, CSV exports and authenticated access work with your live FastAPI data.
- Backend and mobile inference behavior stay unchanged.

If a regression occurs only on your actual site, inspect Chrome DevTools Console and Network, and provide those errors plus the current URL/viewport. Live environment checks are still necessary.
