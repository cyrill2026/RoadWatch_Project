# ROADWATCH AURORA v14 — PRECISION STUDIO

**Release:** 2026-11-08  
**Base:** Aurora v12 Scroll Motion Studio, extended with v13 subscription/identity work and v14 refinement.  
**Scope:** The RoadWatch **dashboard frontend**, not the Flutter application or the live FastAPI backend.

## Install
1. Back up the currently running dashboard directory.
2. Extract this ZIP directly into the existing `dashboard` directory (the one containing `index.html`), preserving subdirectories.
3. Start your normal web server on the dashboard directory; keep FastAPI running on the API endpoint the frontend already expects.
4. In Chrome use **Ctrl + Shift + R** to bypass cached CSS/JS.
5. Verify Login, Guest Mode, Home, Map, Records, Analytics, Activity, Settings and Subscriptions. Inspect the browser console and test against your own FastAPI service.

## v14 changes
- **Unified workspace branding**: replaced the isolated dark logo tile in the header/hero presentations with a lighter-weight metallic mark treatment that blends into each RoadWatch page background.
- **Subscriptions**: interactive monthly/annual *illustrative* Philippine peso pricing, three clearly differentiated concepts, comparison table, selected plan/summary, FAQ and scope explanation.
- **Login**: medium-height vehicle stage, Car and Motorcycle selector remains visible, and repaired password reveal button positioning.
- **Navigation**: removed excess hover underlines that were unintentionally appearing on inactive items.
- **All operational pages**: precise hover lighting and card feedback while protecting maps, chart canvases, forms, record tables and other active controls.
- **Animation safety**: pointer-responsive accents are restrained and disabled under reduced-motion preference; route transitions and scroll-driven effects from v11/v12 are retained.

## Subscription content status
The prices shown (Research ₱4,900 monthly / ₱49,000 annually; Institution ₱14,900 / ₱149,000; Program ₱39,000 / ₱390,000) are **illustrative planning figures** entered to demonstrate the tier presentation. They are not confirmed prices, not currently purchasable services, and do not represent backend-enforced permissions. No billing, payment collection or upgrade mechanism was added.

## Scope and preserved functionality
The existing authentication, API client, server-driven detection data, map clustering, record-to-map navigation, analytics, activity, guest-preview boundary and mobile demonstration were retained. This release primarily updates CSS, presentational JS, and subscription HTML.

### Key files
- `components/subscriptions.html` — revised subscription presentation
- `css/roadwatch-motion-upgrade.css` — initial cinematic layer
- `css/roadwatch-refined-v14.css` — scoped fixes and the final responsive/interaction refinement
- `js/roadwatch-motion-upgrade.js` — carefully scoped pointer lighting
- `js/roadwatch-v9.js` — plan selector and billing preview
- `js/roadwatch-v10-workspaces.js` — blended workspace wordmark
- `index.html` and `home-experience/index.html` — style and interaction references

## Testing performed
- JavaScript syntax checks using Node.js.
- CSS parsing and local resource-reference checks.
- Chromium isolated browser tests with **mocked backend responses**: login, all eight authenticated routes, subscription plan selection, monthly/annual switch, record deletion confirmation and success feedback.
- Layout checks for 1440px desktop and 390px mobile width found no horizontal overflow or page-level JavaScript errors in the tested flows.

**Not fully validated in this environment:** external 3D asset playback, the live FastAPI / PostgreSQL service, production account roles, real GPS-backed map content, and hosted deployment behavior. Verify these locally before shipping.
