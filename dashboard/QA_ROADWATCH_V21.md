# RoadWatch v21 — QA summary (2026-11-08)

## Completed checks

- New Reports page, 1440px and 390px: filtering by confidence, CSV download, no horizontal overflow, no JavaScript errors.
- New Sync Center, 1440px and 390px: uses received records and marks unavailable device telemetry accurately, no horizontal overflow, no JavaScript errors.
- Digital Road Lab virtual camera, 1440px and 390px: Overview, Follow vehicle, Inspect pothole buttons respond; existing Detect / Locate / Connect modes remain usable; hole projection exposed.
- Pothole Map in isolated Leaflet browser test: four mock GPS observations, density toggle and marker toggle function, confidence filtering reduces display to two; no page-level errors.
- Router mocked test: Reports and Sync Center load with authenticated route handling; mocked Guest Mode triggers no detection API request for the Sync Center.
- No changed mobile app files or new mobile requests; the ZIP contains dashboard frontend files only.

## Tests restricted by environment

- Chromium blocked all direct local/file/HTTP page navigation. Isolated component tests loaded HTML/CSS/JS source into browser pages instead.
- Browser GPU WebGL playback of the complete 3D renderer was unavailable. A detailed Canvas2D fallback was tested.
- Live FastAPI login, PostgreSQL data and real Flutter queue/inference metrics were not tested; these require verification on your machine.
- Browser Save as PDF action invokes the print dialog; a real PDF print was not completed in the isolated automated suite.

## Data integrity

- Browser test previews use four deliberately fabricated **test observations** and must not be presented as live RoadWatch metrics.
- Report computations use only API-returned data when deployed, never fallback demo records.
- Sync Center can't inspect pending uploads unless future API telemetry is implemented; it never displays an invented pending count.
- Original v20 operational API and detection scripts remain unmodified.
