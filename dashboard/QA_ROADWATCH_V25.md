# RoadWatch v25 — Offline Build QA / November 9, 2026

## Tests passed
1. **Pothole Map real DOM click + density**: 3 correct pins visible, interactive and selectable in Marker and Density modes; invalid GPS excluded; confidence filter/reset; SPA reentry; mobile and desktop isolated Chromium tests.
2. **Offline Map grid**: in a Chrome isolated test with `navigator.onLine=false`, zero external tiles requested, marker still visible and click popup opened at 1440px and 390px.
3. **Offline Map drag**: real mouse dragging moved the geographic center from longitude 125.5 to 124.83 in the isolated test.
4. **App-shell service worker logic**: mocked service-worker install cached 146 same-origin resources, offline request returned cached `index.html` and Detection Records component; excluded FastAPI authentication and external OSM tiles.
5. **Records, Reports, Sync Center**: isolated browser tests passed at 1440px and 390px using fixture records; CSV report download worked.
6. **Landing/Login**: desktop and mobile visual smoke checks passed (no horizontal overflow, headings readable).
7. **JavaScript syntax**: all 48 JS files passed `node --check`; **CSS**: all 43 stylesheets parsed with tinycss2.
8. ZIP CRC check: both full and install archives contain identical runtime content.

## Not tested / limitations
- The environment blocks Chromium navigation to local HTTP addresses (`ERR_BLOCKED_BY_ADMINISTRATOR`). Thus an end-to-end browser service-worker activation and reload with the actual local server was **not** testable here; the SW cache was executed under an isolated deterministic mock instead. Test real Chrome install/activation after extracting on your own computer.
- No live FastAPI/PostgreSQL server or authentication was available for integration testing. Offline login is not bypassed. Fresh records require the running backend.
- Detailed offline street-map tiles are not bundled and cannot be downloaded in bulk from standard OpenStreetMap servers under their tile policy. The locally rendered coordinate grid with accurate GPS pins is the supported offline fallback.
- External Three.js modules and 3D vehicle GLBs are NOT bundled because source ZIP did not include them and retrieval was unavailable; the offline introductory visualization is an illustrated fallback. Local Road Lab WebGL remains bundled separately.
- Hardware WebGL scene performance and client device deployment were not measured.

## Source changes vs v24
- New: `service-worker.js`, `js/roadwatch-v25-offline.js`, `css/roadwatch-v25-offline.css`, `START_ROADWATCH_OFFLINE_WINDOWS.bat`, `OFFLINE_START_HERE.txt`, `README_ROADWATCH_V25.md`, `sw-assets-v25.json`.
- Updated: `index.html`, `home-experience/index.html`, `js/app.js`, `js/dashboard.js`, `js/map.js`, `js/auth.js`, `assets/roadwatch-scene-3d.js`.
- All other runtime source files remain identical to v24.

## Acceptance test on user's machine
- Run the local server from the new Windows launcher; load the page in Chrome.
- DevTools > Application > Service Workers: confirm active worker `service-worker.js` and Cache Storage `rw-v25-shell-2026-11-09`.
- Turn off Wi-Fi/internet, keep local server and FastAPI working: login works, markers and pin info work; base map grid appears if tiles unavailable.
- Turn off FastAPI and refresh: Guest Mode should still work; the site must not show private detections.
- Stop local static server only after service worker activates, refresh the same origin: cached frontend should be served by the SW. Restart local server for installation updates.
