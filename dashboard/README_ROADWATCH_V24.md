# RoadWatch v24 — Stability & Readability Optimization

RoadWatch v24 is a **complete frontend update** based on v23. It targets the overlapping/invisible heading shown on the Detection Records page, prevents the same fault on other application pages, fixes a tablet Map toolbar overflow, and eliminates an intermittent Overview marker-click timing bug. The previously restored Leaflet dragging, marker tags, clustering and Density mode remain in place.

## What was wrong

The application had two independent motion systems inserting nested spans around the same dashboard headings. Older workspace styles set the parent text color to transparent for a clipped background gradient; that gradient was not applied correctly to the nested spans. In a reproducible browser test, the DOM contained the text `Every observation counts.` but the heading rendered invisibly. Depending on viewport, font paint timing and animation state, this also presented as clipped/overlapping text.

The v24 correction keeps dashboard/workspace headings as **native semantic text**, with a readable solid text color, so section motion effects no longer break individual words. Decorative marketing effects remain available.

Additional bugs identified during cross-page checks:

- On a tablet-width Pothole Map, the Markers/Density control could extend beyond the right viewport edge. The toolbar now wraps safely.
- On the Overview Map, a delayed `fitBounds`/view adjustment could move a detection marker *after* the browser had measured its position and just before the click landed. The delayed camera jump has been removed; resizing still invalidates Leaflet dimensions without changing the viewport unexpectedly.
- On Home, two identical Technology sections reused `id="technology"`; one duplicate section was removed.
- On small screens, a decorative branding lockup inside a workspace artwork could be cut off; this nonessential duplicate lockup is suppressed on narrow widths.
- Brief text blur on operational content during scroll transitions is disabled to preserve readability; non-text movement and opacity effects remain.

## Where the edits are

| File | Change |
|---|---|
| `js/roadwatch-v18-motion.js` | Skip word-by-word DOM mutation for application workspace/section headings. |
| `js/roadwatch-v20-cinematic.js` | Avoid a second word-splitting pass on authenticated monitoring headings. |
| `css/roadwatch-v24-stability.css` | Readable headings, tablet map toolbar wrapping, reduced-motion compatibility, mobile art clean-up; does not override Leaflet transforms. |
| `js/dashboard.js` | Remove delayed Overview map camera fit that intermittently moved pins before click. |
| `index.html` | Load the v24 stylesheet last and cache-bust the changed motion JS. |
| `home-experience/index.html` | Remove duplicated Technology section; refresh JS script versions. |
| `preview-3d-road-lab.html` | Refresh motion-script versions. |
| `QA_ROADWATCH_V24.md` | Testing details, results and limitations. |

All application functionality is preserved, including the v23 overview/full Map repairs and existing REST API integration. RoadWatch's **pothole-only production workflow** is unchanged. No Flutter mobile changes and no backend migrations are included.

## Install the complete frontend

1. Back up your current RoadWatch `dashboard` folder, particularly any local edits or configuration.
2. Extract either v24 ZIP so that `index.html`, `css/`, `js/`, `components/`, `assets/`, `vendor/` and `home-experience/` are directly inside your dashboard web root (not inside a second nested folder).
3. Copy/paste all files and allow replacement of previous frontend files. Do not replace your separate FastAPI or Flutter application directories.
4. Start your usual web server and API. In Chrome, press **Ctrl + Shift + R** to prevent the older animation scripts or styles from being served from cache.
5. Check Detection Records heading; open Overview and Pothole Map; drag, zoom and click markers; switch Markers/Density; test Records/Reports; try desktop and mobile width.

**Note:** ZIP is a web frontend, not a single executable app. Its data comes from your existing backend. The **FULL** ZIP includes additional QA screenshots/test assets; the **READY_TO_INSTALL** ZIP contains the same website runtime files while excluding QA screenshots and other non-runtime previews to make downloading easier.

## Testing scope

See `QA_ROADWATCH_V24.md`. Static checks, controlled Chromium component tests across nine monitoring pages / four viewport widths, login/home visual checks, real browser Leaflet gestures, activity/records/reports/sync interfaces and repeated Map navigation were performed with **sample data in an isolated environment**. This does **not** prove full live backend connectivity, tile loading from the external map provider, external 3D hardware rendering, or all real deployment environments.
