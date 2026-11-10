# RoadWatch Aurora v18 — Orbit / Real-Time 3D Experience

A **complete frontend** built from RoadWatch Aurora v17. Extract into the existing `dashboard` web root. This release adds a WebGL-based digital road visualization and a shared presentation/motion layer, while retaining v17 vehicle models and monitoring features.

## What's new

### 1. RoadWatch Digital Road Lab — Login and Home
- Two new interactive RoadWatch digital-twin sections with a genuine local **WebGL geometry renderer**.
- A synthetic curved road with lane markings, edge lights, 3D roadside signal towers, floating particles, mobile scanning device, scan light cone, and a recessed sample pothole.
- Modes: **Surface Scan**, **GPS Evidence**, and **Connected Network**. Each button changes the visual scene and a descriptive status panel.
- Mouse movement shifts the virtual camera; scrolling subtly changes the camera angle.
- Responsive phone, tablet, and laptop layouts; accessible fallback for browsers with WebGL disabled.
- All simulated visuals are illustrative. These scenes **do not access real detection data, GPS, or a phone camera**.

### 2. Dashboard-wide cinematic 3D
- A low-contrast digital-road background behind operational workspaces.
- WebGL visual inside each existing six workspace headers (Overview, Map, Records, Analytics, Activity, Settings), without moving Leaflet layers or chart canvases.
- Ambient camera and pointer motion, coordinated page View Transitions, button states, lighting, hover text effects, and scroll progress.
- Supports the existing v12 upward/downward scroll replays; new digital-twin content participates too.
- Animation pauses when offscreen or browser tab is hidden; renderer targets ~35 fps on regular settings and ~10 fps in Calm mode. Resolution is capped to avoid excessive GPU use.

### 3. Functional Settings controls
- New **Motion & 3D Display** section in Settings, with **Cinematic / Calm** and **3D On / Off** toggles.
- Choices are stored only in this browser using localStorage. They do **not** change any server settings, detect new potholes, or change user permissions.

### 4. V17 vehicle animations explicitly preserved
The following are SHA-256-identical to v17:
- `assets/roadwatch-scene-3d.js`
- `assets/roadwatch-vehicle-models.js`
- `assets/roadwatch-mobile-capture.js`
- `css/vision-final.css`
- `css/vehicle-3d-polish.css`
- `js/vision-final.js`
- `home-experience/vision-home.js`

Core `js/api.js`, `js/auth.js`, `js/detections.js`, `js/map.js`, `js/analytics.js`, `js/activity.js`, and `js/settings.js` are also unchanged.

## Integration files
- `js/roadwatch-v18-webgl.js` — native WebGL procedural 3D renderer, fallback renderer, and scene interaction controls.
- `js/roadwatch-v18-motion.js` — pointer, scrolling, motion preferences, and UI coordination.
- `css/roadwatch-v18-orbit.css` — new responsive design layer.
- `index.html` — embeds the Login Digital Road Lab and loads the new CSS/JS.
- `home-experience/index.html` — embeds the Home Digital Road Lab and loads the new CSS/JS.
- `components/settings.html` — the browser-only presentation preferences.
- `js/roadwatch-scroll-motion.js` — registers the additional sections in the existing scroll reveal system.

## Installation
1. **Back up your current dashboard** folder or Git branch.
2. Unzip the entire archive into the folder containing `dashboard/index.html`, preserving its file structure.
3. Use a local HTTP server (such as your existing port 8080). Avoid opening `index.html` with `file://` because dynamic page loading expects HTTP.
4. In Chrome, hard-refresh using **Ctrl+Shift+R**.
5. Test Login → Car/Motorcycle → Guest; then Home → new Digital Road Lab → Scan/Locate/Network; finally check Overview, Map, Records, Analytics, Activity, Settings, and Subscriptions.
6. On Settings, test Motion `Calm` and 3D `Off`, then reset to `Cinematic` and `On`.

## Browser compatibility and performance
- WebGL 1 is used for the new digital-twin module, with an automatic original Canvas2D pseudo-3D fallback when GPU/WebGL is disabled. No third-party JavaScript dependency is required for **the new module**.
- The existing v17 vehicle models still load through remote Three.js and GLB URLs. They **require internet access** and are not bundled in this ZIP. The new Digital Road Lab does not share those external dependencies.
- Browsers that prefer reduced motion are respected. Animations are paused when the page is not visible.
- Interactive scenes are visual demonstrations, not scientific simulation outputs or real detections.

## Pricing, privacy, and functional safety
- Subscription peso figures inherited from v17/v14 are **illustrative concepts**, not an operational billing system.
- Guest mode remains a public informational preview. Private records are not made accessible to guests by this release.
- This is a frontend-only update. Validate deployment against the real FastAPI backend, user authentication, browser console, and mobile devices before production use.

## Research/technical references
We reviewed official documentation and open reference techniques; the new shader, mesh geometry, and interaction code were written for RoadWatch rather than copied from unknown-license websites.
- Three.js examples and rendering concepts: https://threejs.org/examples/
- MDN View Transition API: https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API
- MDN Using View Transitions: https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using
- Existing CC0 vehicle asset pages: https://3dassets.dev/assets/transport-collection-hd-executive-sedan-cfa7dfcf ; 3DAssets.dev (CC0 assets)
- No additional unlicensed external models or effects are included in the new module.

## Verification performed
- Verified all new JavaScript with Node syntax checks and parsed new CSS using tinycss2.
- Tested the new Scan/Locate/Network buttons, Canvas2D fallback, and layout at 1440px and 390px in isolated Chromium tests.
- Tested Login and all seven dashboard/information page layouts with locally injected HTML and CSS at 1440px and 390px. No horizontal overflow or page-level JavaScript errors were found in these isolated tests.
- Tested new Settings preferences, including Calm and 3D Off, in an isolated browser context.
- Confirmed vehicle scene and operational JavaScript source files are byte-identical to v17.

### Limitations
Local `http://127.0.0.1` navigation was blocked by the browser testing environment. The isolated tests therefore did not use live page routing, backend authentication, Leaflet tiles, externally loaded GLB models, or hardware WebGL GPU playback. The fallback renderer and controls were directly visual-tested; **hardware WebGL playback remains to be verified on your computer**.
