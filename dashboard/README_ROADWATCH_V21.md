# RoadWatch Aurora v21 — Intelligent Monitoring Edition

This update extends the v20 dashboard frontend. **The Flutter/mobile application is not modified**, and there is **no new mobile image capture, compression, image upload, or additional inference work**.

## What's included

### 1. Digital Road Twin 2.0 (presentation)

- A three-way virtual camera selector: **Overview**, **Follow vehicle**, and **Inspect pothole**.
- Uses the existing synthetic 3D Digital Road Lab; the camera follows its simulated moving car or moves toward its sample pothole.
- The detection frame remains projected from the same 3D pothole coordinates.
- 2D fallback is still provided when WebGL is unavailable.
- This is a **demonstration**, not a live road image or GIS digital twin synchronized from real devices.

### 3. Advanced Pothole Map

- Existing individual markers and clustering preserved.
- Adds a local, browser-rendered observation-density overlay (no new external map library), and filters for date range and minimum model confidence.
- Existing status filter, record details, map-to-record navigation and database operations are retained.
- **Density represents the density of recorded GPS points, NOT damage severity or road risk.**
- Rendering bins nearby points to limit drawing cost on larger datasets.

### 4. Reports

- New authenticated **Reports** page using existing `GET /detections` data.
- Filters by date, confidence and verification status; shows totals, average model confidence, valid GPS records, verified count, observation timeline and status mixture.
- Exports full filtered results to UTF-8 CSV, with spreadsheet-formula injection safeguards.
- Print / Save PDF produces a browser-printable report including up to 250 sample rows; export CSV for the complete selected dataset.
- No server-side PDF generation or new report storage is required.

### 5. Mobile Sync Center (server-reception snapshot)

- New authenticated **Sync Center** page, which reads the existing `GET /detections` endpoint.
- Shows the number of records returned, latest recorded detection timestamp, count with client detection IDs, and a recent-event list.
- Shows **Not available** for connected phone sessions, pending offline uploads, upload failure totals, and real sync acknowledgments. Those fields are **not exposed by the current API**.
- There is no polling background task; the page fetches once on open and when a staff user presses Refresh.

### 6. Unified design components

- Adds `css/roadwatch-v21-system.css` and `js/roadwatch-v21-design.js` for a shared set of reusable cards, form controls, panels, timelines, filters, page headers, focus states, and responsive layouts.
- The previous visual layers remain for compatibility. This is **a gradual consolidation**; it does not yet remove all legacy CSS and JavaScript files.
- All new modules respect reduced-motion settings and don't move Leaflet tiles or charts.

## Files added or modified

**Added:**
- `components/reports.html`, `components/sync-center.html`
- `js/roadwatch-v21-reports.js`, `js/roadwatch-v21-sync.js`
- `js/roadwatch-v21-map.js`, `js/roadwatch-v21-twin.js`, `js/roadwatch-v21-design.js`
- `css/roadwatch-v21-system.css`

**Updated:**
- `components/navbar.html`, `components/detection-map.html`
- `js/app.js`, `js/map.js`, `js/roadwatch-final.js`, `js/roadwatch-guest.js`
- `js/roadwatch-v18-webgl.js` (virtual camera views only)
- `index.html`, `home-experience/index.html`, `preview-3d-road-lab.html`

**Preserved from v20:**
- `js/api.js`, `js/auth.js`, `js/detections.js`, `js/analytics.js`, `js/dashboard.js`, `js/activity.js`, `js/settings.js`, and the original GLB vehicle files.

## Installation

1. Back up your current `dashboard` directory.
2. Extract the ZIP **contents** into the folder containing `index.html` (maintain the asset, CSS, JS, components and vendor directories).
3. Open the dashboard through your usual static server (for example, `python -m http.server 8080`).
4. Keep your existing FastAPI server at its configured address; the current dashboard defaults to `http://127.0.0.1:8000` in `js/api.js`.
5. Hard refresh Chrome with `Ctrl+Shift+R`.
6. Log in as an authorized user. The new Reports and Sync Center tabs appear in top navigation (also discoverable through `Ctrl+K`).
7. Open Pothole Map for the additional date, confidence and density controls. Open `preview-3d-road-lab.html` to try virtual camera views without signing in.

## Security, privacy and readiness

- Admin record access is still protected by your existing FastAPI authentication. Guest Mode remains presentation-only and does not request detection records. Backend authorization must remain enforced for any deployment.
- Do not push SQLite authentication databases, `.env` files, login credentials or user data into GitHub.
- No new API routes or server database migrations are included. To show true device connection and upload queue telemetry in future, additional **server-enforced telemetry** would be necessary, ideally without changing the mobile camera pipeline.
- Large-scale production mapping should use an appropriately licensed tile service and follow its usage policies. The existing interactive map uses OpenStreetMap tiles; no bulk/offline tile downloads were added.

## Verification

See `QA_ROADWATCH_V21.md`. Browser testing in this environment used isolated components and **mocked detection data**, not a live FastAPI/PostgreSQL service; full site navigation through a real localhost URL and hardware WebGL were not available. Do not treat the preview values as actual pothole records.
