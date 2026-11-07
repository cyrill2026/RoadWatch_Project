# RoadWatch — Real 3D Vehicle Scene, Version 5

This revision **replaces the old Canvas 2D vehicle renderer**. It is based on the November 7 original geoROAD.ai motion reference, keeping the diagonal road and a steady cinematic viewpoint. It does not replicate that site's copyrighted footage or assets.

## What changed

- `assets/roadwatch-vehicle-models.js` **NEW** — real GLB vehicle asset loading, orientation, scaling, and wheel animation.
- `assets/roadwatch-scene-3d.js` **NEW** — Three.js scene, physically lit vehicle, textured road, irregular pothole, muted scanning beam, detection marker and timed driving sequence.
- `css/vehicle-3d-polish.css` **NEW** — minimal overlay positioning, smaller detection labels, mobile behavior, and correction for login status text wrapping.
- `index.html` and `home-experience/index.html` — only the new vehicle scripts, stylesheet, and import map were wired in.
- **Unchanged:** login API and form, authentication, the Overview, map, analytics, activities, detection records, and backend integration.

## Third-party libraries and actual vehicle assets

- Three.js 0.169.0 (MIT license): imported through jsDelivr.
  - `https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js`
  - `https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/loaders/GLTFLoader.js`
- Car: CC0 **Executive sedan**, [source](https://3dassets.dev/assets/transport-collection-hd-executive-sedan-cfa7dfcf), `https://cdn.3dassets.dev/assets/18684/v1/model.glb`.
- Motorcycle: CC0 **Road motorcycle**, [source](https://3dassets.dev/assets/transport-collection-hd-road-motorcycle-f23b671a), `https://cdn.3dassets.dev/assets/18683/v1/model.glb`.

These CC0 assets are published under [Creative Commons Zero](https://creativecommons.org/publicdomain/zero/1.0/). No brand logos are included in the models. The files are hosted remotely, **not bundled in this ZIP**. The user's browser must have internet access and support WebGL 2 for the 3D scene to run. This keeps the ZIP compact. If the resources cannot load, a clear message appears rather than falling back to the old ugly canvas drawing.

## How to try it

1. Back up the working frontend.
2. Replace it with the ZIP contents (preserving your backend and database configuration).
3. Run your existing local web server and open the RoadWatch login/Home page in Chrome.
4. Use Ctrl + Shift + R if you see an older cached version.
5. Observe the automatic drive → scan → detect → geotag sequence; switch Car/Motorcycle; click Replay.
6. Keep the browser connected to the internet the first time because models are served from 3DAssets.dev and Three.js is served from jsDelivr.

## Verification and known limitations

- JavaScript syntax and integration checks: **passed**.
- Desktop and mobile static layout tests using Chromium: **passed for widths and no horizontal overflow**.
- Full live WebGL playback and actual CDN model downloads: **not verified here** (remote asset/CDN access blocked in the testing environment). Please check these on your machine before replacing your production frontend.
- These are real GLB models rather than pseudo-3D canvas drawings, but their exact appearance in your browser still needs review.
- Detection location, confidence and timing shown in the animation are **illustrative** and do not represent live backend inference.

## Security and stability

The WebGL animation does not request or write backend records. Authentication remains in its existing JavaScript and FastAPI integration. No API contracts were altered. Reduced-motion visitors receive a static detection moment, and the animation stops rendering when its scene is off screen. If a device cannot use WebGL, a readable fallback appears.
