# RoadWatch Aurora v20 — QA Record

## Checks that passed

1. **File safety:** SHA-256 of 12 existing core scripts matched v19, including `api.js`, `auth.js`, `app.js`, `map.js`, `detections.js`, `analytics.js`, `settings.js`, `roadwatch-guest.js`, and all three v12 GLB vehicle modules.
2. **Syntax:** Node.js syntax checks passed for 34 first-party JavaScript files.
3. **CSS:** 36 local stylesheets parsed with `tinycss2` without stylesheet syntax errors.
4. **Asset references:** `index.html`, `home-experience/index.html`, and `preview-3d-road-lab.html` contain no missing relative `src`/`href` file references.
5. **Scene controls:** In isolated Chromium 2D-fallback tests at 1440px and 390px widths, Surface Scan, GPS Evidence and Network all switched active mode correctly; no page-level JS errors.
6. **Pothole frame:** The center of the HTML reticle followed the projected pothole center after multiple pointer movements. Error in the tests was approximately 0.02–0.13% of scene dimensions at 1440px and 390px.
7. **Scrolling:** In isolated desktop and mobile tests, the motion director registered its targets and correctly changed its direction from `down` to `up`; previously seen sections re-entered view. No horizontal overflow in those scroll tests.
8. **Headline readability:** Corrected animated word splitting to preserve italic gradient-color text; checked the full Digital Road Lab heading in the browser preview.
9. **Archive:** ZIP integrity and required files verified.

## Not fully verified in this environment

- **Hardware WebGL output**: Chromium was restricted to the 2D fallback in the isolated test; the primary GPU renderer needs a live browser check.
- **Full website navigation through HTTP**: local browser navigation was blocked by administrator policy. Tests used standalone injected markup and source audits instead.
- **Actual FastAPI/PostgreSQL operations and hosted GLB model playback**: no live backend test was possible, but original operational scripts and 3D vehicle model modules were not modified.

The included previews are **actual browser images of the 2D fallback**, not screenshots of the hardware WebGL renderer.
