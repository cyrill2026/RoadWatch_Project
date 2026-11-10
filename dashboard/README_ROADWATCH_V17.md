# RoadWatch Aurora v17 — v12 Vehicle Baseline + v14 Polish + Premium Interactions

## What this build preserves
- **Original v12 3D vehicles**. `assets/roadwatch-scene-3d.js`, `assets/roadwatch-vehicle-models.js`, `assets/roadwatch-mobile-capture.js`, `js/vision-final.js`, `home-experience/vision-home.js`, `css/vision-final.css`, and `home-experience/vision-home.css` are byte-for-byte identical to v12. Original vehicle controls, original scene overlays, camera movement, and GPS-related visual effects remain part of those modules.
- Login authentication, admin/guest routing, detection records, mapping, analytics, activity, settings and API logic from the v12 baseline.

## What was merged / added
- v14 informational subscriptions presentation, monthly/annual sample peso pricing, plan selector, feature comparisons and FAQ. These remain **concept prices**; no payment, subscriptions, account provisioning, or limits are implemented.
- v14 design refinements for headers, workspace brand, buttons and presentation cards. v14 overrides that resized/repositioned the Login vehicle stage were explicitly removed.
- v16 informational additions: an interactive RoadWatch workflow explorer and a separate 3D-style phone demonstration on Login and Home. The phone is a CSS-based illustration that does not access real camera, GPS, ML inference or backend data.
- v17 premium animation layer: atmospheric pointer-follow glow on authenticated dashboard, refined hover/active/focus feedback, editorial headings, careful scroll reveals for newly added information panels, and improved responsive/touch behavior. All these deliberately exclude v12 3D scenes, Leaflet maps and chart geometry.
- v12's original scroll-triggered transitions remain. The new editorial sections have been registered with the v12 scroll observer.

## Changed or added presentation files
- `components/subscriptions.html`
- `css/roadwatch-motion-upgrade.css`, `css/roadwatch-refined-v14.css`, `css/roadwatch-v17-marketing.css`, `css/roadwatch-v17-premium.css`
- `js/roadwatch-v9.js`, `js/roadwatch-v10-workspaces.js`, `js/roadwatch-motion-upgrade.js`, `js/roadwatch-v15-interactions.js`, `js/roadwatch-v16-vision.js`, `js/roadwatch-v17-premium.js`, `js/roadwatch-scroll-motion.js`
- `index.html`, `home-experience/index.html`

## Installation
1. Back up the existing `dashboard` directory.
2. Extract the contents of this archive **into the dashboard directory containing `index.html`**. Do not put a second `dashboard` folder inside it.
3. Start your existing development server and hard-refresh Chrome (`Ctrl+Shift+R`).
4. Test Login (Car/Motorcycle/Replay), Guest Mode, Home, Subscriptions and every operational page before deploying.
5. The Three.js library and vehicle GLB models are fetched from external hosts and require connectivity.

## Validation and limitations
- The v12 vehicle implementation was verified byte-for-byte against the supplied v12 ZIP.
- JavaScript syntax and CSS parsing checks passed; isolated Chromium UI tests showed Login Car/Motorcycle/Replay, an interactive mobile demonstration, subscriptions and mocked routes loading without page-level JS errors and without horizontal overflow at desktop and mobile sizes.
- **Live WebGL model playback could not be verified**: navigation to the local test server is blocked in this environment. Tests used a static in-memory page with mocked backend responses.
- This is a frontend-only ZIP. A deployed backend must independently enforce permissions, particularly for Guest Mode and administrative actions.
- Prices are illustrative only: do not advertise them as approved commercial rates or active billing without confirming the business terms.
