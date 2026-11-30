ROADWATCH MOBILE — PREMIUM WEB INTEGRATION (2026-11-26)

WHAT CHANGED
* Rebuilt the RoadWatch Mobile showcase with a premium dark / cyan visual design.
* Uses the original RoadWatch app icon and wordmark included in your own dashboard branding assets.
* Mobile App nav item now shows the official app icon.
* FIXED: "How to install" no longer navigates to #rw-app-install as a dashboard route.
  Clicking it scrolls to the installation section without changing #mobile-app.
  Its fallback href points to mobile-app.html#rw-app-install, so it still works without JS.
* Redesigned public login-page Android download teaser, mobile app hero, screenshot gallery,
  phone preview, installation guide, QR download card, and final CTA.
* Added click-to-enlarge mobile screenshots, copy-link control, and subtle pointer tilt.
* Accessible keyboard interactions and reduced-motion fallback.
* Bumped service-worker cache to pick up the new assets and CSS.
* No changes to FastAPI, PostgreSQL, authentication, detection models, or mobile APK.

INSTALL / OPEN
1. Back up your current dashboard folder.
2. Replace its FRONTEND dashboard files with the contents of this ZIP's dashboard/ folder.
3. Open a terminal in the dashboard folder and run: py -m http.server 8080
4. Public mobile showcase: http://localhost:8080/mobile-app.html
5. Public login landing page: http://localhost:8080
6. Admin/guest dashboard: use the Mobile App navigation item after entering the monitoring UI.
7. Press CTRL+SHIFT+R in the browser if older styles or pages remain cached.

ANDROID APK HOSTED EXTERNALLY (NOT INCLUDED IN ZIP)
https://drive.google.com/file/d/1Uqab3jTI6KGehH_ncYnGiZqx8QHTP0Xm/view?usp=sharing

Ensure this file is shared as Anyone with the link / Viewer for visitors to download it.
A downloadable APK does NOT host the FastAPI backend; mobile sync requires a reachable server.
