# QA — RoadWatch v23 Map Interaction Restore

## Browser regression verification

Tested with headless Chromium, the bundled Leaflet 1.9.4 runtime, and the actual RoadWatch map modules. API responses and tile availability were mocked so interactions could be tested without exposing production records.

| Scenario | Result |
|---|---|
| Pothole Map pane and marker transforms remain active in computed CSS | PASS |
| Pothole Map mouse drag updates center and visibly moves map geometry | PASS |
| Marker hover shows tooltip with pothole confidence | PASS |
| Marker click opens corresponding popup | PASS |
| Density mode retains all markers and their click targets | PASS |
| Confidence filtering and reset preserve expected visible marker set | PASS |
| Invalid/missing GPS records do not produce markers | PASS |
| Empty full Map remains draggable | PASS |
| Overview map remains draggable with valid records | PASS |
| Overview map remains draggable with zero valid GPS records | PASS |
| Overview marker click opens popup | PASS |
| Map -> Overview -> Map -> Overview restores marker clicks after reentry | PASS |
| 1440 px desktop and 390 px phone isolated tests | PASS |
| Browser JavaScript errors in component tests | None observed |

### Root-cause comparison

Under v22 CSS, the Leaflet pane and detection markers had correct **inline** translate transforms, but the browser's computed transform was `none` due to old `!important` stylesheet overrides. After v23, computed transforms include the appropriate translation, so pins render in their geospatial positions and pan geometry visibly moves.

### Static checks

- First-party JavaScript syntax: PASS
- First-party stylesheet parse: PASS
- Local references in `index.html`, demo pages, and Home subpage: PASS
- Changes limited to map CSS, map/Overview logic, page stylesheet reference, and this documentation: PASS
- ZIP archive integrity: PASS after packaging

### Not covered

- Live FastAPI database content, authentication, or actual production deployment.
- Internet-dependent OpenStreetMap tiles and third-party markercluster CDN loading. The bundled fallback clustering module was tested.
- Physical phone gesture tests; CSS/interaction checks at phone viewport width were tested via Chromium mouse simulation.
