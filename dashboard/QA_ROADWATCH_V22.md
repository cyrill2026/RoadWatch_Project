# RoadWatch v22 validation record

## Reproduced issues and fixes

- **Missing GPS centered map in the wrong place:** fixture record with `latitude: null` / `longitude: null` was previously coerced to `0,0` by `Number(null)`. Fixed and confirmed.
- **Pins disappeared in Density mode:** legacy mode removed the marker cluster layer. Fixed by treating density as a non-interactive underlay; markers never removed.
- **Scroll reveal could disable map interactions:** map container can be registered as a large fading transform target. Map-bearing surfaces are now excluded.
- **Filters moved the view:** stopped automatic `fitBounds` on each filter; Fit All is still manual.

## Isolated Chromium tests

- `qa/test_map_isolated.py`: **PASS**; 3 valid GPS fixtures mapped, 1 missing GPS excluded without deleting; marker click opened the real detail section, density switch preserved 3 interactive pins, confidence filter returned 1, reset restored 3, route re-entry restored 3, desktop 1360px/mobile 390px with no page-level JavaScript errors.
- `qa/test_motion_isolated.py`: **PASS**; real JS module revealed stage 1, revealed stage 5 after downward scroll, re-armed/revealed stage 1 after upward scroll, correct upward direction, no horizontal overflow at 1440px and 390px, reduced-motion remained visible.

## Source-level checks

- All 46 first-party and existing JavaScript files passed `node --check` (zero syntax failures).
- All 40 CSS files parsed without syntax errors (tinycss2).
- 4 component-relative HTML references from simple textual checks resolve correctly from the site root at runtime (component HTML is injected via `index.html`; these are not missing files).
- Authentication, API client, Records, Analytics, Activity, Settings, Reports, Sync, car/motorcycle and WebGL scene JS match uploaded v21 sources byte-for-byte.

## Limitations

The execution environment blocks navigating Chromium to a full local site URL, so the **complete integrated multi-page browser** and real authentication/remote map tile loading are not certified here. Browser tests instead loaded the real components and scripts in isolated pages with simulated records. Deployment must be smoke-tested on the user's PC and real backend before public rollout.
