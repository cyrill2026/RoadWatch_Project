# RoadWatch v26 — Quality Assurance Notes

## Root-cause investigation

Input recording: `RoadWatch _ Road Intelligence - Google Chrome 2026-11-09 23-15-49.mp4` — 16.9868 seconds, 1920×1220, 60 fps. Reviewed the full timeline, sampling two frames per second. The visible issues include repeated content fades over the map filters/workspace while scrolling, and rapidly changing map tiles when the map is accidentally mouse-wheel zoomed during page scrolling.

Relevant source modules:

- v12: `roadwatch-scroll-motion.js` removed `rwfx-in` and re-added `rwfx-out` whenever content scrolled out.
- v20: `roadwatch-v20-cinematic.js` repeatedly assigned `data-rw20-visible=false` at different IO bounds.
- v22: `roadwatch-precision-motion.js` repeatedly assigned `data-rw22-visible=false`, also removing a title-visible class.
- Additional route fade triggers: `app.js` View Transition plus `rw-page-enter`/`rw-panel-enter`, v9 and polish section entrances, and v21 hero/panel entrances.
- Leaflet in `js/map.js` and `js/dashboard.js`: default scroll-wheel zoom turned normal page-scrolling movement into an unexpected change of tile zoom level.

## Tests performed

| Test | Result |
| --- | --- |
| Original v25 repeat-scroll fixture: minimum relevant section opacity | 0 (reproduced disappearance) |
| v26 repeat-scroll fixture: 15 snapshots per viewport | 1.0 minimum at 390/768/1440 pixels |
| v26 actual Leaflet drag + marker popup with motion CSS | Passed at 390/768/1440 |
| Navigation between Overview and Pothole Map with real marker click | Passed: four consecutive route switches |
| Both maps: mouse-wheel zoom disabled; zoom controls retained | Passed |
| Pothole Map marker/density/filter/reset/re-entry | Passed |
| Detection Records search and sorting | Passed at 390/1440 |
| Reports filtering/CSV/reset | Passed at 390/1440 |
| Sync Center snapshot and unknown queue information | Passed at 390/1440 |
| Login/Home static layout smoke tests | Passed at 390/1440 |
| Dashboard route/layout sweep | 27/27 checks, nine pages × 390/768/1440 |
| JavaScript syntax | Passed: 42 first-party JS files |
| CSS parsing | Passed: 42 CSS files |
| Offline service-worker simulated installation | Passed: 148 same-origin shell files cached; no API/OSM intercept |
| Live FastAPI, external OSM tile latency, physical GPU | **Not tested here** |

The broad 36-case original audit script exceeded the execution timeout. It is not represented as a pass. The subsequent efficient route sweep completed 27/27 tests successfully.

## Manual acceptance checks on the user's machine

1. Start the local frontend and backend, clear old v25 page resources by refreshing after the v26 service worker activates.
2. Scroll up/down through each dashboard page multiple times: heading and cards should **never fade back to zero opacity**.
3. Hover over the Map and use the mouse wheel: it should **scroll the page without changing the Leaflet map zoom**. Pan with drag; zoom via +/− buttons; click each GPS marker for details.
4. Switch repeatedly between Overview and Pothole Map, and between marker/density mode. Marker clicks should still work.
5. Open Detection Records, Analytics, Reports, Sync Center, Activity, Subscriptions, Settings and confirm no unexpectedly blank regions.
6. Test disconnected internet: the site shell should still load from local serving/cache, with the documented offline basemap fallback and real records only when local FastAPI/PostgreSQL is running.
7. Test Login/Home and Digital Road Lab on the target PC/GPU for any platform-specific WebGL issues.
