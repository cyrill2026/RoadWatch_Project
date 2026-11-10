# RoadWatch Aurora v11 — Motion, Evidence & Guest Preview

This is a frontend upgrade of **RoadWatch Signature Studio 2026**. It preserves the existing page modules and 3D vehicle presentation, and adds the interaction work requested after Signature Studio.

## What's new

### 1. Page transitions and loading
- Same-document View Transitions on `#page-content` and the contextual breadcrumb, when supported.
- Graceful synchronous fallback for older browsers and `prefers-reduced-motion`.
- A short loader delay avoids flashing skeletons on fast page loads; longer requests show shimmering placeholders.
- Coordinated card/button states, keyboard focus outlines, click ripples, in-page feedback, and animated real-value metric changes.

### 2. Detection Records / Map
- Polished Records search, table, empty, and error states.
- Responsive, bottom-sheet-style record details on phones.
- Custom confirmation modal before a record is deleted, including cancel and keyboard support.
- Clear success/error toasts after backend actions.
- **Records → Map**: View on Map opens that record's map marker and details.
- **Map → Records**: Open record returns to the associated record details.
- Leaflet marker clustering with chunked loading when the plugin is available; **local zero-network clustering fallback** otherwise.
- Larger mobile action targets and responsive map-detail controls.

### 3. Guest mode (safe public preview)
- The Login page includes an **Explore as Guest** option.
- Guests can read Home/Subscriptions and public preview descriptions of all operational modules, and can navigate between pages.
- Guest view does **not** show real detection records, GPS points, operational status, or private dashboard data.
- Guest pages do **not** initialize the map/data modules or issue RoadWatch detection API requests.
- Buttons within the guest Home showcase and public subscription concept are disabled; the guest nav and Exit Guest remain available.
- Backend access is **not** granted by the guest option. All actual API authorization MUST remain server-enforced. For a future guest role that can see live records, build a dedicated restricted backend session and data-redaction policy.

## Important files

- `js/roadwatch-guest.js` — Public read-only preview and role-aware presentation
- `js/roadwatch-ux.js` — Dialogs, status feedback, metric transitions, button feedback
- `js/roadwatch-cluster-fallback.js` — Local clustering if the CDN plugin is unavailable
- `css/roadwatch-aurora.css` — New visual system across the app, phone behavior, map clusters
- `js/app.js` — Transition-aware routing and guest page handling
- `js/auth.js` — Guest entry/shell integration and unchanged backend login
- `js/api.js` — Defense-in-depth guard preventing guest API actions
- `js/map.js` / `js/detections.js` — Map clustering, cross-page record navigation, confirmation/toasts
- `components/detection-map.html` — Open record action
- `index.html` — Guest button, new CSS/JS dependencies

## Installation

1. Back up the existing working frontend.
2. Extract the ZIP to your web root (the folder containing `index.html`), preserving `components/`, `assets/`, `js/`, `css/`, and `vendor/` structure.
3. Run the existing local web server, e.g. `python -m http.server 8080` from that folder, and keep the FastAPI backend available on the configured address for administrator use.
4. Perform a hard refresh in Chrome (`Ctrl+Shift+R`).
5. Verify Login, Explore as Guest, Exit Guest, administrator sign-in, Records → Map, Map → Records, clusters at zoomed-out levels, and the confirmation action against your actual backend.

## Security and operational notes

- This ZIP **does not include** database migrations or a new backend guest role. A frontend `guest` mode is **never** a substitute for API authorization.
- Your backend must reject unauthorized calls to `/detections`, `/reports`, `/auth/change-password`, `/detections/{id}`, and other restricted endpoints. Guest pages do not request these endpoints.
- Do not commit `api/roadwatch_admin_auth.sqlite3`, `.env` credentials, or other private databases/secrets to a public Git repository.
- The Leaflet.markercluster CDN is optional at runtime. The independently implemented local fallback provides basic grouping if the CDN is blocked. The plugin is MIT-licensed by its maintainers (Leaflet.markercluster); see https://github.com/Leaflet/Leaflet.markercluster .
- Live map tiles still require an internet connection unless tiles are cached independently. Existing 3D car/motorcycle assets continue to load from their original online sources.
- Sample QA detections in `qa_aurora.py` and `qa_routes.py` are test fixtures only; they are not included in production pages or databases.

## Test summary

Browser tests using Chromium with mocked FastAPI responses checked:
- guest public Records and Map preview without detection API calls (desktop and phone)
- administrator route navigation across all existing pages
- Records drawer → Map focus, 3 marker render, clustered view after zoom out
- custom deletion confirmation, cancel path, and successful deletion/toast path
- horizontal overflow at 1440 and 390 CSS pixels
- no uncaught page-level JavaScript errors in the controlled tests

**Not verified here:** real FastAPI authentication and PostgreSQL operations, CDN/model loading in a user's live browser, real tile service availability, and end-to-end production authorization. Test these before deploying publicly.
