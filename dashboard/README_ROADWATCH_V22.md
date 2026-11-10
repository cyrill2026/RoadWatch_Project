# RoadWatch v22 — Precision in Motion / Map Reliability & Cinematic Interaction

## Source and scope

This release begins from the user-supplied `RoadWatch_Aurora_v21_Intelligent_Monitoring(3).zip` and implements the stability-first portion of the user's new master prompt. It enhances the existing RoadWatch platform; it is **not** a replacement for the Flutter mobile application, a new FastAPI backend, or a conceptual landing page.

The current supplied production frontend and API filter accept **potholes only**. Some earlier development materials describe four model classes; this release intentionally does **not** expose unimplemented categories or generate records. To enable additional classes in the future, verify that the deployed Flutter model, server schema, API responses and dashboards all support them together.

## Key corrections (map)

1. **Missing GPS is not (0, 0).** Previously `Number(null)` was incorrectly treated as a real coordinate. That could drag the map to the Gulf of Guinea and hide legitimate potholes. `validRoadWatchCoordinates` now consistently rejects missing/blank/out-of-range values. Valid zero coordinates are still permitted when explicitly supplied.
2. **Density does not remove marker interaction.** The prior density toggle detached the Leaflet marker-cluster layer, removing tooltips and clicks. The new canvas is an underlay; original markers stay on top and clickable in both modes.
3. **Filters keep the current map view.** Changing confidence, date or status no longer calls `fitBounds` on every change. The separate Fit All button remains available.
4. **Marker hover and keyboard selection.** Tooltip, focus outline, scale/highlight and correct layer stacking enhance the actual Leaflet icons.
5. **Route and reload resilience.** Stale API responses after navigation are ignored; reentering the Map rebuilds its overlay and markers without leaving orphan canvases. The new Refresh records action fetches live data from the existing API without changing records.
6. **GPS/data messaging.** A clear notice reports the number of records that cannot be mapped due to missing/invalid GPS; data are not deleted from Detection Records.
7. **Leaflet protection.** The legacy scroll-reveal engine now excludes map-containing wrappers. The new motion layer never transforms actual map panes, tiles or icons, or disables their pointer interaction.

## Motion design

RoadWatch Precision in Motion uses the established dark RoadWatch design and defines explicit accent tokens (`#080D16`, `#101B2B`, `#182539`, `#00D9FF`, `#4388FF`, `#F1F6FC`, `#FFB547`, `#FF5263`). Main motion durations: buttons 160–250ms, panels 350ms, section reveals ~860–890ms, staggered text per word ~52ms. Major sections enter further than in v21 and replay on upward scrolling. Decorative pointer light and background grid move independently of interactive content. All motion respects `prefers-reduced-motion`.

Interactions preserve route, records, data and any selected map elements. Markers never use synthetic coordinates or confidence values in production.

## File-level changes

| File | Details |
|---|---|
| `js/map.js` | Coordinate validation, safer reload/navigation, marker tooltip and click, no unexpected filter fit, status messages |
| `js/roadwatch-v21-map.js` | Rebuilt density renderer: reliable canvas lifecycle, no marker-cluster removal, preserved marker clicks, UI state |
| `js/roadwatch-scroll-motion.js` | Exclude map wrappers from transform/opacity interception |
| `components/detection-map.html` | Functional Refresh button and location-data feedback line |
| `css/roadwatch-v21-system.css` | Remove legacy density-overlay positioning that conflicts with Leaflet |
| `css/roadwatch-precision-motion.css` | New consolidated semantic colors, map stability, hover/focus, marker styling, directional reveal, reduced motion |
| `js/roadwatch-precision-motion.js` | New reusable motion director supporting main routes, Login scrolling and Home iframe scroll |
| `index.html` and `home-experience/index.html` | Load the v22 presentation layer after existing CSS/JS |
| `qa/test_map_isolated.py`, `qa/test_motion_isolated.py` | Reproducible offline-safe controlled browser checks with fake records; no production data |

Other frontend code and original assets are retained from v21 for compatibility. No Flutter files, server files or database migrations are included. In particular, `js/auth.js`, `js/api.js`, `js/detections.js`, `js/analytics.js`, `js/activity.js`, `js/settings.js`, Reports/Sync modules, original WebGL digital-twin code and original car/motorcycle scene are byte-identical to the source ZIP.

## Testing and acceptance

Controlled Chromium tests load the **real** local Leaflet, map module and motion module into an isolated page because this environment blocks navigation to local HTTP servers. Dummy fixture data in the tests are explicitly fake and never written to the application or backend. Tests cover: valid vs missing GPS, marker count, visible/clickable marker DOM, Density and Markers toggles, record selection, confidence filter, filter reset, page re-entry and desktop/mobile sizes. The motion tests cover downward entry, upward re-entry and reduced-motion preference.

**Still requires user-side live testing:** authenticated FastAPI/PostgreSQL operations, live OpenStreetMap tile loading, remote Three.js vehicle-model playback, and whole-page performance on the deployment device. Nothing in this release demonstrates a measured production FPS or guaranteed Core Web Vitals score.

### Local installation

1. Back up the current dashboard folder and database separately.
2. Extract the ZIP contents into the directory containing `index.html` (preserve nested folders).
3. Run the existing web server as before, confirm FastAPI is listening on its configured address, and hard-refresh Chrome (`Ctrl+Shift+R`).
4. Sign in. Test Map > Markers > Density > select a pin > filter confidence > Reset > Refresh records > navigate away and back. Confirm the legend and map controls remain clickable.
5. Scroll down/up on Home, Login, Records, Analytics and Reports; verify that animations are visible but do not disable navigation or move charts/maps.
6. If remote tiles cannot load, markers can still work against the plain map backdrop. Restore internet connectivity for actual map imagery.

### Architecture and security notes

- The API client and auth requirements were not loosened. Guest mode retains its read-only preview behavior.
- Do not commit live authentication SQLite files, secrets or `.env` files to GitHub.
- Real-time detection and mobile sync are unchanged; no additional mobile image-capture cost is introduced.
- The map continues to use Leaflet (bundled) with `leaflet.markercluster` where available, and the existing local fallback otherwise. See the maintained markercluster documentation for `zoomToShowLayer` and chunk loading.
