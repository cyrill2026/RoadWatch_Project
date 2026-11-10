# RoadWatch v26 — GSAP + Higgsfield beginner guide

This ZIP is your **existing v26 website, plus a small OPTIONAL motion layer**. It is NOT a redesign. The original v26 map stability fixes remain intact, and the app is still plain HTML, CSS, and JavaScript.

## What has been added (already installed in this ZIP)

- `css/roadwatch-gsap-starter-v26.css` — subtle cursor-following glow on existing summary cards; active navigation underline animation.
- `js/roadwatch-gsap-starter-v26.js` — hover movement for stat icons and nav icons, press feedback on buttons, and a short pulse when actual values change.
- The existing `index.html` loads these two files at the end of the old assets. The existing service worker now includes them and uses a fresh cache name.
- No application logic, API, database, map, or page templates were modified. No fake records or statistics were added.

**GSAP setup:** The official GSAP library is downloaded *automatically* by the included Windows launcher on the first run with internet, then stored locally for offline use. If the download fails, the dashboard continues with its native Web Animations fallback and retries on the next launch. The downloadable third-party GSAP library file is not physically included in this ZIP.

## Run it on Windows

1. Keep your original v26 ZIP as your backup.
2. Extract this ZIP into a NEW folder. Do not mix it into the old v26 folder until tested.
3. From the new folder, double-click `START_ROADWATCH_OFFLINE_WINDOWS.bat`, or run a local web server such as VS Code Live Server. Do not double-click `index.html` via `file://`.
4. Open the local URL given by the launcher, often `http://127.0.0.1:8080`.
5. Chrome: press Ctrl+Shift+R. If an old service worker is still active, go to F12 -> Application -> Service Workers -> Update and refresh.
6. Log in using your existing FastAPI backend, or use any available existing demo/guest mode to inspect the visual interface. No API setup has been changed.
7. Open Overview. Move the cursor over the statistic cards and top navigation. Try clicking buttons; real stats will pulse when they change. Open the map and check drag/pin/zoom, then scroll the page.

## How to see whether GSAP is active

With the site open, press F12 -> Console, and enter:

```js
RoadWatchGSAPStarter.engine
```

You will see `GSAP` when the library loads, or `Web Animations fallback` if offline or blocked. **The site works either way.**

## Is GSAP installed?

Open the site and use F12 -> Console -> `RoadWatchGSAPStarter.engine`. `GSAP` indicates the official GSAP file loaded; `Web Animations fallback` means RoadWatch is using its native animation layer. Run the included Windows launcher while connected to the internet to install automatically.

If you prefer VS Code Live Server, you can run `python tools/install_gsap.py` just once, then launch normally. No npm or React is needed.

## How to use Higgsfield

Higgsfield **does not install into the website as an animation library**. It creates image/video assets. To use it in ChatGPT, open the Plugins Directory, install Higgsfield, sign into your Higgsfield account, authorize, then request an animation. Its provider documentation currently indicates that a paid subscription is needed for the connected workflow and generations can consume credits.

Start with a screenshot of the RoadWatch dashboard and the following prompt:

> Generate one seamless, subtle 5-second looping cinematic overlay asset: futuristic cyan road-scan particles and soft illuminated trajectories. The asset is for the existing RoadWatch v26 pothole monitoring dashboard. Preserve the design and do not generate the entire dashboard or fake map markers, GPS coordinates, or metrics. Keep the animation gentle and background-only; avoid busy motion behind text.

Export an appropriate WEBM/MP4 video asset. Do **not** embed it across the map or active dashboard controls. Any actual integration should use a separate, decorative `<video muted loop autoplay playsinline aria-hidden="true">` layer placed safely behind an existing non-interactive decoration, with pointer-events:none and a static/reduced-motion fallback.

## What not to do

- Do not animate `#page-content`, `.leaflet-container`, `.leaflet-pane`, or the ancestor of a map or canvas.
- Do not change the FastAPI/API or alter pothole records to generate artificial activity.
- Do not add a second independent scroll-reveal engine. v26 deliberately fixed flickering caused by overlapping ones.
- Do not add Higgsfield videos to map marker hit targets or interactive control layers.

## Testing notes

Source-level checks were run for the new JS and original JS; the actual user FastAPI server, real map tiles, and remote GSAP CDN were **not** available in this environment for end-to-end verification. Prefer testing the new ZIP in a separate folder before deployment.

## Remove these enhancements if needed

In `index.html`, delete the `css/roadwatch-gsap-starter-v26.css` link and `js/roadwatch-gsap-starter-v26.js` script tag. The underlying website remains v26.
