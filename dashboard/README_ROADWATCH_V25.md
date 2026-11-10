# RoadWatch v25 — Offline-Capable Frontend

## What works without internet
- Once loaded over http://127.0.0.1:8080, the browser registers the RoadWatch service worker and caches all same-origin frontend pages, JS, CSS, logos, Chart.js and Leaflet. After activation the UI can open offline in the same browser even if the static server temporarily stops.
- Dashboard pages and public Guest Mode remain available; all animations and illustrations that use bundled scripts remain available.
- Overview and Pothole Map stay draggable and GPS markers clickable when the local FastAPI backend (127.0.0.1:8000) supplies records. Without internet tiles, maps use a clearly labeled coordinate-grid backdrop; no roads are fabricated.
- FastAPI at localhost works when the *internet* is disconnected, as long as the FastAPI service and its database are still running on the same computer.

## Real limitations (important)
- Offline login without a running FastAPI auth server is NOT possible. Authentication is server-validated, not bypassed. The cached public Guest Mode remains available but does NOT show private data.
- With FastAPI stopped, no fresh data, saved private records, login, report updates, or edits. NO private API payload or token is stored by the service worker.
- Detailed OpenStreetMap raster tiles are NOT bundled or pre-fetched. OpenStreetMap public tile policy prohibits offline map downloads. Only GPS markers + geographical navigation on a grid remain without external tiles. To enable a detailed offline road basemap, supply appropriately licensed / self-hosted tile assets separately.
- Three.js and the independently hosted car and motorcycle GLB models are not in the supplied v24 archive and could not be retrieved for this build. When unavailable, a local **illustrative** roadway preview is used. This does NOT change your mobile detection pipeline.
- Do not open index.html via file://. Use http://127.0.0.1:8080 (python -m http.server 8080 or Live Server) at least once for the service worker to install.

## Install and test
1. Back up the existing dashboard folder. Extract/copy all v25 files into that folder; replace older files. Keep FastAPI files untouched.
2. On Windows, double-click `START_ROADWATCH_OFFLINE_WINDOWS.bat` (requires Python; keep the newly opened server console running) or, from the dashboard folder, run `python -m http.server 8080` (or VS Code Live Server on port 8080). Open `http://127.0.0.1:8080` using Chrome.
3. Load each page once; wait until the service worker is active (DevTools > Application > Service Workers). Refresh once.
4. Disable the computer's internet connection but leave local FastAPI and the static frontend server running. Reload and confirm login, page navigation, Map dragging, and GPS pins.
5. To test *without* the static server, first confirm SW controls the page, then stop `http.server` and refresh that same origin. The cached frontend still opens in Chrome; admin login still needs FastAPI.
6. With FastAPI stopped as well, use Guest Mode for offline public navigation. Private monitoring cannot work without its backend.

## Changed files
- `service-worker.js` NEW: same-origin app-shell cache (excludes API, tokens, private data, external tiles).
- `js/roadwatch-v25-offline.js` NEW: SW registration, connectivity state, grid fallback, tile lifecycle and canvas illustration.
- `css/roadwatch-v25-offline.css` NEW: offline presentation/Map grid styles.
- `index.html`, `home-experience/index.html`: offline support and optional lazy 3D module loader.
- `js/app.js`: remove unnecessary cache-busting for locally cached HTML components.
- `js/map.js`, `js/dashboard.js`: Map uses offline-aware base layer; preserves previous v23 pin/drag fixes.
- `assets/roadwatch-scene-3d.js`: accurate fallback wording.
- `js/auth.js`: bounded connection check so login does not hang indefinitely if local FastAPI is unavailable.
- `START_ROADWATCH_OFFLINE_WINDOWS.bat`: runs a local web server and opens Chrome/default browser without needing VS Code or internet.

See QA_ROADWATCH_V25.md for verification status.
