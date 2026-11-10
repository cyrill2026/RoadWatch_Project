# RoadWatch Aurora v12 — Scroll Motion Studio

## What changed

This is a frontend-only update to **Aurora v11**. RoadWatch's authentication,
API integration, Leaflet map, marker clustering, detection records, statistics,
settings, and guest-mode permission boundaries are unchanged.

### Scroll animation on every page

- As sections enter the real browser viewport, they reveal with a subtle fade,
  lift, slide from a side, or scale.
- **Replays in both directions**: after a section fully leaves the viewport,
  scrolling back to it triggers its animation again.
- **Home iframe is synchronized with the outer browser scroll**. Its full-height
  iframe would otherwise incorrectly count most Home sections as visible at
  once. The new controller uses the iframe's actual position relative to the
  parent page's viewport.
- Login scrolling is monitored inside its fixed, independent scroll panel.
- Newly rendered sections (including route changes and Guest Mode) are picked
  up automatically by a MutationObserver.
- Cards in a row have short, staggered reveals; visual art and copy use
  contrasting but coordinated animation directions.
- The system avoids CSS transforms on the Leaflet map surface, tiles, markers,
  charts, live table rows, input controls, modal dialogs and detail sheets.
- For accessibility, `prefers-reduced-motion` displays all content immediately.
- The UI remains visible even when JavaScript fails or scroll animations are
  unavailable (progressive enhancement).

### Native CSS effects

Decorative artwork uses native CSS scroll-driven animations where available;
content uses IntersectionObserver or the same-origin iframe viewport bridge.
Only opacity and transform are animated for the main reveal effects.

### Pages covered

1. Login introduction, About, FAQ, architecture and mobile showcase
2. Home hero, identity, About, technology, workflow, platform and closing
3. Overview
4. Pothole Map (not Leaflet's actual map layers)
5. Detection Records (filter controls, headings, cards — not live table rows)
6. Analytics
7. Activity
8. Settings
9. Subscriptions (concept only)
10. Guest public preview cards

## Files added

- `css/roadwatch-scroll-motion.css`
- `js/roadwatch-scroll-motion.js`

## Files updated

- `index.html` — loads new style and script
- `home-experience/index.html` — loads new style and script inside Home
- `preview-mobile-demo.html` — lightweight compatibility inclusion

## How to install

Back up the current frontend and extract this ZIP over your existing
`dashboard/` web root, preserving paths. Use your normal server on
`http://127.0.0.1:8080`, then hard refresh (`Ctrl + Shift + R`).

Scroll through Home, Login, Records and other workspaces in both directions.
The 3D car and motorcycle still depend on the same remote assets as v11.

## Testing performed

- JavaScript syntax passed (`node --check`).
- CSS parsed without errors using `tinycss2`.
- Chromium synthetic tests showed **downward and upward replay** on normal pages
  and within a tall Home iframe.
- Desktop (1440px) and phone (390px) component-layout checks on Overview,
  Records, Map, Analytics, Activity, Settings and Subscriptions detected no new
  horizontal overflow or page errors from the scroll script.
- Guest sections inserted after startup were discovered.
- Reduced-motion mode left all test content visible.
- Login's internal up/down direction tracking passed.

**Testing limitation:** Browser tests use static HTML and mocked environments.
The real backend, externally served 3D assets, and production map tiles must
still be checked in the deployed RoadWatch environment.

## Useful reference documentation

- https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API
- https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll-driven_animations/Timelines
- https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/scroll-entry-exit-effects
