# RoadWatch v29 — QA Summary

Source baseline: RoadWatch v28 Final Premium UI Image YOLO dashboard.

## Verified
- JavaScript `node --check`: all source `.js` files passed syntax validation.
- Dashboard/index and Home iframe/index load new motion assets exactly once.
- Old once-only scroll modules are no longer included as scripts; underlying layout/stability CSS remains.
- Bidirectional scroll replay validated with isolated Chromium tests: Home, Login, return scrolling.
- Embedded Home iframe parent-scroll bridge validated with isolated Chromium test.
- Pointer hover creates a directional lighting layer and animated border without replacing functional controls.
- Reduced-motion setting returns fully visible content.
- Leaflet map node excluded from animation, unchanged in tests.
- Model inference, API, authentication, dashboard router, YOLO upload page and map source files are identical to v28.
- Service-worker cache key updated and new JS/CSS included; critical asset paths are network-first when available.
- ZIP integrity and file references verified.

## Limitations
- Browser navigation to local HTTP and file URLs is restricted in this test environment, so full authenticated Windows browser regression, real marker interaction and webcam/model performance were **not** tested end to end.
- No changes were made to inference quality or the backend.
- GSAP core is optional: verified fallback uses native CSS/WAAPI. Existing local GSAP installation remains preserved when applying the dashboard update.

## Manual Windows smoke test
1. Login: scroll to about / feature sections and back up; headings and cards should replay in both directions.
2. Home: scroll down and up; controls, embedded presentation and GSAP effects remain accessible.
3. YOLO: upload an image; verify model response and annotated box labels; navigate away and back.
4. Map: wheel zoom in/out, drag, click markers; verify no flicker or invisible pins.
5. Analytics & Activity: scroll both directions; records and charts stay visible.
6. F12 Console: `RoadWatchMotion29.stats()`; check scrollMode `bidirectional`.
