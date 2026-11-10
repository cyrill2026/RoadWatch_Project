# RoadWatch v23 — Map Interaction Restore

This release is intentionally limited to **Overview** and **Pothole Map** stability. It uses the complete RoadWatch v22 dashboard as its base and leaves the authentication, FastAPI client, Flutter detection pipeline, charts, reports, and 3D vehicle scenes unchanged.

## Root cause

Several legacy presentation styles from v17, v21, and the Signature layer set `transform: none` on Leaflet's `.leaflet-pane`, `.leaflet-container`, and `.leaflet-marker-icon`. Leaflet uses CSS transforms to position map tiles, translate the pane when dragging, and place each detection pin. This meant JavaScript map coordinates could update correctly while the **rendered map and pins appeared frozen or misplaced**.

## Fixes

- Removed the conflicting Leaflet transform declarations from legacy styles.
- Added a scoped map-interaction stylesheet that leaves Leaflet geometry under Leaflet's control, maintains pointer access to markers and zoom buttons, and ensures density artwork is non-interactive.
- Updated the Overview map's validation to reject missing or invalid GPS values without turning them into numeric zero.
- The Overview map now remains draggable with no valid GPS detections; its empty-state explanation is a compact non-blocking note.
- The full Map's loading and empty-state overlays are non-interactive, so they cannot silently intercept map gestures.
- Clicking a pothole opens its popup and updates the details panel **without automatically scrolling away from the map**.
- Map tags/pins remain interactive after filtering, switching to Density, and navigating away and back.
- Existing data and status filters are preserved. No new data or invented coordinates are introduced.

## Files changed

- `css/roadwatch-v17-premium.css` — remove the rule that overrides Leaflet pane/marker transforms.
- `css/roadwatch-signature.css` — remove Leaflet container transform override.
- `css/roadwatch-v21-system.css` — remove the broad Leaflet pane transform reset.
- `css/roadwatch-map-interactions-v23.css` — new map-scoped interaction and nonblocking empty-state rules.
- `js/dashboard.js` — valid GPS filtering and always-usable Overview base map.
- `js/map.js` — selected detection details no longer force-scroll away from the map.
- `index.html` — load new stylesheet last.

## Installation

1. Make a backup of your existing RoadWatch dashboard folder (and keep a separate copy of any local configuration changes).
2. Extract the complete v23 ZIP into the dashboard web root, replacing the frontend files.
3. Keep your existing FastAPI server and database running and open the dashboard through your normal local web server.
4. In Chrome, refresh with **Ctrl + Shift + R** to clear cached stylesheets.
5. Sign in, visit Pothole Map, drag the map, click a marker, switch to Density, reset filters, and navigate to Overview to test its map too.

## Limitations

Browser tests used the actual bundled Leaflet library and the real RoadWatch map JavaScript, with **mock detection records** and offline tile layers. This verifies the map interaction mechanics and browser rendering, but does not prove live FastAPI authentication, OSM tile loading, or production data in your local setup. If no valid GPS records are available, there will be no detection pins to display; the base map is still usable.
