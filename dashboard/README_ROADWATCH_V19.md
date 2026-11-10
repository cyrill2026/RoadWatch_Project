# RoadWatch Aurora v19 — Precision Digital Twin Edition

This release builds directly on **RoadWatch Aurora v18** and adapts the previously approved dark-navy/teal conceptual design into a working frontend.

## What changed

### Interactive Digital Road Lab (Home and Login)
- Reworked the original custom WebGL road geometry with a recognizable sedan, visible cabin/windshield details, wheel and lamp geometry, cellphone/vision mount, improved asphalt, lane markings and guard rails.
- Added roadside trees, antenna structures, signal rings, and a connected-network visualization.
- Added a genuine irregular road-surface depression and a road-aligned evidence grid, with a synthetic scanning beam from the vehicle toward the pothole.
- Rebuilt the no-WebGL Canvas2D fallback as a detailed **2.5D road scene**. It renders without network or GPU dependency. The fallback is labeled “3D-STYLE PREVIEW” in the UI.
- Added **properly positioned HTML HUD cards** for detection and simulated geolocation. The reticle aligns with the pothole position projected from the scene. Callouts do not intercept pointer input.
- All three existing view modes remain interactive: Surface scan, GPS evidence, and Network.
- Added a visual mini-story illustration and context-specific checklist to the mode panel.

### Login and Home presentation
- Redesigned the plain Login-page discovery shortcuts as two rich interactive cards with explanatory text.
- Refined the existing RoadWatch scene framing, background gradients, borders, and atmospheric animation.
- Added responsive adjustments and reduced-motion handling.

### Operational dashboard
- Applied a more consistent border, focus, card-depth, and interaction style to Overview, Map, Records, Analytics, Activity, Settings, and Subscriptions.
- The v18 WebGL road environment is reused in workspace visual headers; richer geometry appears without moving Leaflet, charts, or actual data.
- Preserved the existing scroll-driven animation system, route transitions, marker clustering, record interactions, and guest presentation restrictions.

## Intentional non-changes

These operational scripts are identical to v18: `js/api.js`, `js/auth.js`, `js/app.js`, `js/map.js`, `js/detections.js`, `js/analytics.js`, `js/settings.js`, and `js/roadwatch-guest.js`. The existing Three.js car/motorcycle sources (`assets/roadwatch-scene-3d.js`, `assets/roadwatch-mobile-capture.js`) are also identical. There are **no backend changes**.

## Important accuracy notes

- The Digital Road Lab is a **synthetic interactive visualization**, not a live digital twin fed by RoadWatch measurements.
- All surface anomalies, coordinates, visuals, and network connections there are **illustrative**; it does not access camera, GPS, model inference or private detection records.
- The existing full-vehicle Three.js scene still depends on online model resources. The new Digital Road Lab itself is self-contained.
- Prices on the Subscriptions presentation remain illustrative, not active billing.

## Installation

1. Back up the deployed `dashboard/` folder (or the folder containing its `index.html`).
2. Copy the contents of this archive to that folder, preserving the directory structure.
3. Start the local web server. For example, from the frontend directory: `python -m http.server 8080`.
4. Open `http://127.0.0.1:8080` and hard-refresh (`Ctrl+Shift+R`).
5. To inspect the Digital Road Lab standalone, open `preview-3d-road-lab.html` from the server.
6. Verify a real administrator login, map, records and live 3D vehicle playback in the actual deployment environment.

## Validation performed

- Every first-party JavaScript file passed `node --check`.
- Every CSS file passed a CSS parser check.
- The Digital Road Lab rendered with no page-level errors at 1440px and 390px in an isolated Chromium test. Mode switching and aligned target HUD responded.
- No horizontal page overflow was observed in those tests.
- Local resource references checked on the principal HTML entry points.
- Critical operational and existing vehicle files were compared byte-for-byte with v18 and confirmed unchanged.

### Testing limitation

The local Chromium instance cannot initialize WebGL or visit the app via a local/network URL in this environment. The Canvas2D fallback was rendered and visually inspected in the browser; the real GPU WebGL scene and live FastAPI backend therefore remain **unverified in this environment**. They must be tested using a normal GPU-enabled Chrome browser and the user's actual backend.

## Design and third-party material

The new WebGL and fallback geometry, HUD design, and interaction code were authored for this project. The implementation uses standard Web APIs and draws on platform guidance for View Transitions and reduced-motion behavior; no proprietary website source was copied. Original supplied RoadWatch logos and existing assets are retained.
