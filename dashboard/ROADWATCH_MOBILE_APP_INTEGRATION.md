# RoadWatch Mobile App Introduction — November 26, 2026

This build adds a public APK showcase/download interface to the existing RoadWatch dashboard. Existing monitoring logic, backend integrations, and admin authentication are untouched.

## Added

- Public **Mobile App** introduction on the sign-in landing page (scroll down after the interactive mobile demo).
- **Mobile App** top-navigation route: `index.html#mobile-app` for authorized users and read-only guests.
- Standalone, shareable public download page: `mobile-app.html`. No login, API, or server database access required.
- Direct-to-file Google Drive link and scannable offline PNG QR image.
- Installation guide, interface preview gallery, responsive layout, and reduced-motion support.
- Home presentation CTA linking to the standalone app page.

## APK

The button/QR uses the user-provided Google Drive file link, not the parent folder:

https://drive.google.com/file/d/1Uqab3jTI6KGehH_ncYnGiZqx8QHTP0Xm/view?usp=sharing

Before publishing, confirm Google Drive file sharing is set to **Anyone with the link → Viewer**, and test download from a different phone/account. The APK is hosted on Drive and is NOT bundled into this dashboard ZIP.

## Run and test on Windows

1. Extract ZIP, maintaining the `dashboard/` folder layout.
2. Open a terminal inside `dashboard/` and run `py -m http.server 8080`.
3. Open `http://localhost:8080/mobile-app.html` to test the public page.
4. Open `http://localhost:8080/` and scroll down to the APK teaser on the public login page.
5. Sign in or choose Guest, then select **Mobile App** from the top navigation.
6. For a deployed site, upload the complete updated `dashboard` folder, replacing the old frontend.

Google Drive file links can display Google's preview or download confirmation before transferring an APK. An internet connection is required for this download. An installed APK's server synchronization still depends on the Android app's configured FastAPI backend being reachable; sharing the APK does not host FastAPI/PostgreSQL.

**Security:** The public download page contains no admin-only data and does not grant monitoring access. The Android app and the dashboard remain separate applications.
