# RoadWatch v29 — Reversible Scroll + Rich Interactions

This is a **dashboard-only update** built on RoadWatch v28. No API, model, Flutter, or database change.

## Install
1. Back up `C:\Systems\RoadWatch_Project\dashboard`.
2. Copy contents of `dashboard/` into that folder, overwriting only matching frontend files. **Do not delete locally installed vendor/gsap/gsap.min.js.**
3. Run your usual terminals (FastAPI backend and `python -m http.server 8080` frontend). Do not run an extra BAT server simultaneously.
4. In Chrome perform Ctrl+Shift+R and, if stale, unregister RoadWatch service worker in Application > Service Workers and refresh.
5. For demo, scroll down and then scroll *up* on Login, Home, Analytics, Activity, Reports and YOLO Detection. Move pointer over cards/buttons.

## Important
- Replaced two legacy once-only scroll script references with `js/roadwatch-v29-motion.js` (with CSS `css/roadwatch-v29-motion.css`).
- Home is embedded in a same-origin iframe; motion follows the parent page's scrolling, not the iframe viewport.
- Leaflet maps, marker coordinates, canvas charts, app roots, records and inference endpoints are deliberately excluded from layout animations.
- Hover spotlight and directional entrance transitions respect `prefers-reduced-motion`, touch devices and visibility.
- GSAP core is used when installed (`window.gsap`), with browser-native/CSS fallbacks; no GSAP ScrollTrigger dependency.
- Console diagnostics: `RoadWatchMotion29.stats()` and `RoadWatchMotion29.setIntensity('full'|'calm'|'off')`.

## Test plan
- Login and Home: reveal on scroll down, reverse when leaving, replay on scroll up; buttons and controls clickable.
- Operational modules: headings and selected text/content animate without the map or chart canvases moving.
- Overview and Detection Map: verify pan, wheel zoom, marker clicks, popups and no flickering.
- YOLO Detection: upload image; Analyze; observe real status/boxes; no auto-save.
- Reduced motion: OS setting skips effects and leaves content visible.
- Offline: after GSAP and files are locally cached, browser-native motion requires no network. Map tiles and backend separately require resources.
