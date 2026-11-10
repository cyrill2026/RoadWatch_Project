# RoadWatch Aurora v20 — Precise Detection & Cinematic Motion

## What this build changes

### 1) Detection scene — actual alignment fix

- Corrected the **main cause of the floating reticle drift**: the old detector HUD defined its own `--rw19-hole-x` and `--rw19-hole-y` values, overriding the projected position written to the enclosing stage. The new code sets these properties **on the HUD itself**.
- The reticle dimensions now come from the pothole's projected perimeter rather than a hard-coded square. It follows the same world-space position when the camera shifts.
- Raised the dark pothole surface so it is visible *above* the asphalt depth layer. Earlier versions drew its dark interior below the road, which made the detection rectangle surround apparently empty pavement.
- Stopped scan-grid lines from drawing across the central cavity so the defect remains recognizable.
- Replaced the fixed, offset scan wedge with a dynamic WebGL triangle fan originating near the vehicle's phone/camera and ending at the sample crater.
- Corrected additive car lamps so red rear lights do not shine through the car and appear disconnected.
- Disabled an extra CSS 3D tilt on top of the renderer's live camera; pointer movement continues to drive the **real 3D camera**, so the overlay does not receive double perspective.
- Improved edge contrast, indicator sizing, and subtle information-label lighting.

### 2) Site-wide cinematic scroll and interaction upgrade

- Added a shared motion director for **Login, Home, Guest Mode, and all dynamically loaded dashboard pages**.
- Editorial headings now reveal **word by word**, while preserving nested colored or gradient `<em>` words.
- Additional content panels animate on arrival and replay on an upward or downward return to their section.
- The existing v12 scroll-reveal engine remains active; v20 avoids applying a second animation to elements already owned by v12.
- Pointer-responsive ambient lighting gently follows the mouse and scroll progress.
- Refined card hover illumination, stage framing, buttons, page-transition easing, and responsive mobile distances.
- Added reduced-motion fallbacks and respected the existing **Cinematic / Calm** setting.
- Excluded Leaflet maps, chart canvases, table rows, dialogs, and real data components from transforms that could interfere with position or interaction.
- Same-origin Home iframe tracks the actual containing viewport where accessible, not merely its internal iframe viewport.

### 3) Preserved functionality

The API, authentication, router, Record operations, Map, Analytics, Activity, Settings, Guest permissions and original car/motorcycle GLB modules were preserved **byte-for-byte** from v19. Subscription plan examples are unchanged; they remain illustrative.

The Digital Road Lab is an **illustration**, not a real-time GPS or pothole camera feed. New animations do not send data to the server.

## Install or update

1. Back up your currently working `dashboard` folder.
2. Extract the **contents** of this ZIP into the same web folder containing the RoadWatch `index.html` file. Retain the `assets`, `components`, `css`, `js`, `vendor`, and `home-experience` directories.
3. Run your usual static development server. For example, from the `dashboard` folder, run `python -m http.server 8080`.
4. Open `http://127.0.0.1:8080/` and do a hard refresh: **Ctrl + Shift + R**.
5. Use `preview-3d-road-lab.html` to test the synthetic road demonstration without login.
6. Verify Car/Motorcycle/Replay on the login presentation, the three Digital Road Lab modes, guest restrictions, and authenticated modules using your own FastAPI instance.

### Main changes

- `js/roadwatch-v18-webgl.js` — visible pothole, dynamic targeted scan, depth-correct lighting, computed projection bounds.
- `js/roadwatch-v19-presentation.js` — reticle alignment and projected target sizing.
- `js/roadwatch-v20-cinematic.js` — **new** global scroll/heading/atmosphere director.
- `css/roadwatch-v20-cinematic.css` — **new** detection visuals and motion system.
- `index.html`, `home-experience/index.html`, `preview-3d-road-lab.html` — load v20 assets.

## Testing limitations

Browser integration tests in this environment used **the 2D fallback** because hardware WebGL and local-server navigation were blocked. The WebGL source was validated for JavaScript syntax and the key world-coordinate alignment was reviewed, but full GPU rendering should be tested in Chrome on your computer. Test the real FastAPI integration separately; source preservation alone does not prove a live deployment is error-free.

See `QA_ROADWATCH_V20.md` for recorded checks.
