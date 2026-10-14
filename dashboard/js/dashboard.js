// ============================================================
// ROADWATCH — OVERVIEW DASHBOARD
// File: js/dashboard.js
// Production Scope: Pothole Detection
// ============================================================

let roadWatchOverviewMap = null;
let roadWatchOverviewMarkers = [];


// ============================================================
// INITIALIZE OVERVIEW
// ============================================================

async function initializeDashboard() {

    console.log(
        "Initializing RoadWatch Overview..."
    );


    await loadOverviewStatistics();

    await loadRecentDetections();

    await loadLatestDetectionSnapshot();

    await updateOverviewHealth();

    updateMonitoringStatus();

    initializeOverviewNavigation();

    await initializeOverviewMap();


    console.log(
        "RoadWatch Overview initialized."
    );
}


// ============================================================
// LOAD OVERVIEW STATISTICS
// ============================================================

async function loadOverviewStatistics() {

    try {

        // RoadWatchAPI.getDetections()
        // already returns production Pothole records only.

        const detections =
            await RoadWatchAPI.getDetections();


        const safeDetections =
            Array.isArray(
                detections
            )
                ? detections
                : [];


        const total =
            safeDetections.length;


        const averageConfidence =
            calculateOverviewAverageConfidence(
                safeDetections
            );


        updateElement(
            "total-detections",
            total
        );


        updateElement(
            "total-potholes",
            total
        );


        updateElement(
            "average-confidence",
            formatConfidence(
                averageConfidence
            )
        );


        updateElement(
            "latest-detection",
            formatLatestDate(
                safeDetections[0]
            )
        );


        updatePotholeBreakdown(
            total
        );


        animateOverviewStatistics();


    } catch (error) {

        console.error(
            "Failed to load overview statistics:",
            error
        );


        updateElement(
            "total-detections",
            "—"
        );


        updateElement(
            "total-potholes",
            "—"
        );


        updateElement(
            "average-confidence",
            "—"
        );


        updateElement(
            "latest-detection",
            "—"
        );


        updatePotholeBreakdown(
            0
        );
    }
}


// ============================================================
// CALCULATE AVERAGE POTHOLE CONFIDENCE
// ============================================================

function calculateOverviewAverageConfidence(
    detections
) {

    if (
        !Array.isArray(
            detections
        ) ||
        detections.length === 0
    ) {

        return 0;
    }


    const confidenceValues =
        detections
            .map(
                detection =>
                    Number(
                        detection.confidence
                    )
            )
            .filter(
                value =>
                    Number.isFinite(
                        value
                    )
            );


    if (
        confidenceValues.length === 0
    ) {

        return 0;
    }


    const totalConfidence =
        confidenceValues.reduce(
            (
                sum,
                value
            ) =>
                sum + value,
            0
        );


    return (
        totalConfidence /
        confidenceValues.length
    );
}


// ============================================================
// POTHOLE DETECTION BREAKDOWN
// ============================================================

function updatePotholeBreakdown(
    potholeCount
) {

    const safeCount =
        Math.max(
            0,
            Number(
                potholeCount
            ) || 0
        );


    updateElement(
        "pothole-count",
        safeCount
    );


    updateElement(
        "classified-detection-count",
        `${safeCount} detected`
    );


    updateProgress(
        "pothole-progress",
        safeCount > 0
            ? 100
            : 0
    );
}


// ============================================================
// RECENT DETECTIONS
// ============================================================

async function loadRecentDetections() {

    const container =
        document.getElementById(
            "recent-detections"
        );


    if (!container) {

        return;
    }


    try {

        const detections =
            await RoadWatchAPI.getDetections();


        if (
            !Array.isArray(
                detections
            ) ||
            detections.length === 0
        ) {

            container.innerHTML = `
                <div class="recent-empty">
                    No pothole detections recorded yet.
                </div>
            `;


            return;
        }


        const recent =
            detections.slice(
                0,
                5
            );


        container.innerHTML =
            recent
                .map(
                    createRecentDetectionHTML
                )
                .join("");


    } catch (error) {

        console.error(
            "Failed to load recent detections:",
            error
        );


        container.innerHTML = `
            <div class="recent-empty">
                Unable to load recent pothole detections.
            </div>
        `;
    }
}


// ============================================================
// RECENT DETECTION HTML
// ============================================================

function createRecentDetectionHTML(
    detection
) {

    const confidence =
        formatConfidence(
            detection.confidence
        );


    const location =
        formatCoordinates(
            detection.latitude,
            detection.longitude
        );


    const time =
        formatDateTime(
            detection.detected_at
        );


    return `
        <div class="recent-detection-item">

            <div class="recent-detection-marker">
                <span></span>
            </div>


            <div class="recent-detection-content">

                <strong>
                    Pothole
                </strong>

                <span>
                    ${confidence}
                    confidence
                </span>

                <small>
                    ${escapeHTML(location)}
                </small>

            </div>


            <div class="recent-detection-time">
                ${escapeHTML(time)}
            </div>

        </div>
    `;
}


// ============================================================
// LATEST DETECTION SNAPSHOT
// ============================================================

async function loadLatestDetectionSnapshot() {

    const container =
        document.getElementById(
            "latest-detection-snapshot"
        );


    if (!container) {

        return;
    }


    try {

        const detections =
            await RoadWatchAPI.getDetections();


        if (
            !Array.isArray(
                detections
            ) ||
            detections.length === 0
        ) {

            container.innerHTML = `
                <div class="snapshot-empty">
                    No pothole detection data available.
                </div>
            `;


            return;
        }


        const latest =
            detections[0];


        container.innerHTML =
            createLatestDetectionHTML(
                latest
            );


    } catch (error) {

        console.error(
            "Failed to load latest detection:",
            error
        );


        container.innerHTML = `
            <div class="snapshot-empty">
                Unable to load latest pothole detection.
            </div>
        `;
    }
}


// ============================================================
// LATEST DETECTION HTML
// ============================================================

function createLatestDetectionHTML(
    detection
) {

    const confidence =
        formatConfidence(
            detection.confidence
        );


    const coordinates =
        formatCoordinates(
            detection.latitude,
            detection.longitude
        );


    const detectedAt =
        formatFullDateTime(
            detection.detected_at
        );


    return `
        <div class="snapshot-main">

            <div class="snapshot-icon">
                ⚠
            </div>


            <div class="snapshot-main-content">

                <span class="snapshot-label">
                    Detection #${escapeHTML(
                        detection.id
                    )}
                </span>

                <strong>
                    Pothole
                </strong>

                <span>
                    Confidence:
                    ${confidence}
                </span>

            </div>

        </div>


        <div class="snapshot-details">

            <div class="snapshot-detail">

                <span>
                    Coordinates
                </span>

                <strong>
                    ${escapeHTML(
                        coordinates
                    )}
                </strong>

            </div>


            <div class="snapshot-detail">

                <span>
                    Detected
                </span>

                <strong>
                    ${escapeHTML(
                        detectedAt
                    )}
                </strong>

            </div>

        </div>
    `;
}


// ============================================================
// OVERVIEW MAP PREVIEW
// ============================================================

async function initializeOverviewMap() {

    const mapElement =
        document.getElementById(
            "overview-map"
        );


    if (!mapElement) {

        console.warn(
            "Overview map element #overview-map was not found."
        );


        return;
    }


    const loading =
        document.getElementById(
            "overview-map-loading"
        );


    const empty =
        document.getElementById(
            "overview-map-empty"
        );


    try {

        if (
            typeof L ===
            "undefined"
        ) {

            throw new Error(
                "Leaflet is not available."
            );
        }


        if (loading) {

            loading.classList.remove(
                "hidden"
            );
        }


        if (empty) {

            empty.classList.add(
                "hidden"
            );
        }


        const detections =
            await RoadWatchAPI.getDetections();


        const mappedDetections =
            getMappedDetections(
                detections
            );


        updateOverviewMapCount(
            mappedDetections.length
        );


        destroyOverviewMap();


        if (
            mappedDetections.length === 0
        ) {

            if (loading) {

                loading.classList.add(
                    "hidden"
                );
            }


            if (empty) {

                empty.classList.remove(
                    "hidden"
                );


                empty.innerHTML = `
                    <div class="overview-map-empty-icon">
                        !
                    </div>

                    <strong>
                        No mapped pothole detections
                    </strong>

                    <span>
                        No GPS-linked pothole detections
                        are currently available.
                    </span>
                `;
            }


            return;
        }


        roadWatchOverviewMap =
            L.map(
                mapElement,
                {
                    zoomControl:
                        true,

                    attributionControl:
                        true
                }
            );


        L.tileLayer(
            "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
            {
                maxZoom:
                    19,

                attribution:
                    "&copy; OpenStreetMap contributors"
            }
        ).addTo(
            roadWatchOverviewMap
        );


        roadWatchOverviewMarkers = [];


        mappedDetections.forEach(
            detection => {

                const marker =
                    createOverviewMapMarker(
                        detection
                    );


                marker.addTo(
                    roadWatchOverviewMap
                );


                roadWatchOverviewMarkers.push(
                    marker
                );
            }
        );


        fitOverviewMapToMarkers(
            mappedDetections
        );


        if (loading) {

            loading.classList.add(
                "hidden"
            );
        }


        console.log(
            `Overview map loaded with ${mappedDetections.length} pothole detections.`
        );


    } catch (error) {

        console.error(
            "Failed to initialize overview map:",
            error
        );


        if (loading) {

            loading.classList.add(
                "hidden"
            );
        }


        if (empty) {

            empty.classList.remove(
                "hidden"
            );


            empty.innerHTML = `
                <div class="overview-map-empty-icon">
                    !
                </div>

                <strong>
                    Map unavailable
                </strong>

                <span>
                    Unable to load mapped pothole detections.
                </span>
            `;
        }
    }
}


// ============================================================
// GET VALID MAP DETECTIONS
// ============================================================

function getMappedDetections(
    detections
) {

    if (
        !Array.isArray(
            detections
        )
    ) {

        return [];
    }


    return detections.filter(
        detection => {

            const latitude =
                Number(
                    detection.latitude
                );


            const longitude =
                Number(
                    detection.longitude
                );


            return (
                Number.isFinite(
                    latitude
                ) &&
                Number.isFinite(
                    longitude
                ) &&
                latitude >= -90 &&
                latitude <= 90 &&
                longitude >= -180 &&
                longitude <= 180 &&
                !(
                    latitude === 0 &&
                    longitude === 0
                )
            );
        }
    );
}


// ============================================================
// CREATE MAP MARKER
// ============================================================

function createOverviewMapMarker(
    detection
) {

    const latitude =
        Number(
            detection.latitude
        );


    const longitude =
        Number(
            detection.longitude
        );


    const confidence =
        formatConfidence(
            detection.confidence
        );


    const icon =
        L.divIcon(
            {

                className:
                    "overview-map-marker-wrapper",

                html: `
                    <div class="overview-map-marker">
                        <span></span>
                    </div>
                `,

                iconSize: [
                    18,
                    18
                ],

                iconAnchor: [
                    9,
                    9
                ],

                popupAnchor: [
                    0,
                    -10
                ]
            }
        );


    const marker =
        L.marker(
            [
                latitude,
                longitude
            ],
            {
                icon:
                    icon
            }
        );


    marker.bindPopup(`
        <div class="overview-map-popup">

            <strong>
                Detection #${escapeHTML(
                    detection.id
                )}
            </strong>

            <span>
                Pothole
            </span>

            <small>
                Confidence:
                ${confidence}
            </small>

            <small>
                ${latitude.toFixed(5)},
                ${longitude.toFixed(5)}
            </small>

        </div>
    `);


    return marker;
}


// ============================================================
// FIT MAP TO MARKERS
// ============================================================

function fitOverviewMapToMarkers(
    detections
) {

    if (
        !roadWatchOverviewMap ||
        detections.length === 0
    ) {

        return;
    }


    const bounds =
        L.latLngBounds(
            detections.map(
                detection => [

                    Number(
                        detection.latitude
                    ),

                    Number(
                        detection.longitude
                    )
                ]
            )
        );


    if (
        detections.length === 1
    ) {

        roadWatchOverviewMap.setView(
            bounds.getCenter(),
            15
        );


    } else {

        roadWatchOverviewMap.fitBounds(
            bounds,
            {
                padding: [
                    30,
                    30
                ],

                maxZoom:
                    16
            }
        );
    }


    setTimeout(
        () => {

            if (
                roadWatchOverviewMap
            ) {

                roadWatchOverviewMap
                    .invalidateSize();


                if (
                    detections.length === 1
                ) {

                    roadWatchOverviewMap
                        .setView(
                            bounds.getCenter(),
                            15
                        );


                } else {

                    roadWatchOverviewMap
                        .fitBounds(
                            bounds,
                            {
                                padding: [
                                    30,
                                    30
                                ],

                                maxZoom:
                                    16
                            }
                        );
                }
            }

        },
        250
    );
}


// ============================================================
// DESTROY OLD OVERVIEW MAP
// ============================================================

function destroyOverviewMap() {

    if (
        roadWatchOverviewMap
    ) {

        roadWatchOverviewMap.remove();

        roadWatchOverviewMap = null;
    }


    roadWatchOverviewMarkers = [];
}


// ============================================================
// MAP COUNTER
// ============================================================

function updateOverviewMapCount(
    count
) {

    updateElement(
        "overview-map-count",
        `${count} MAPPED`
    );


    updateElement(
        "overview-map-footer-count",
        `${count} ${
            count === 1
                ? "location"
                : "locations"
        }`
    );


    // Retained only for compatibility with an older
    // Overview component if it is ever loaded.

    updateElement(
        "overview-map-location-count",
        `${count} ${
            count === 1
                ? "location"
                : "locations"
        }`
    );
}


// ============================================================
// OVERVIEW NAVIGATION
// ============================================================

function initializeOverviewNavigation() {

    const latestMapButton =
        document.getElementById(
            "view-latest-map"
        );


    if (latestMapButton) {

        latestMapButton.onclick =
            () => {

                navigateOverviewPage(
                    "map"
                );
            };
    }


    const allDetectionsButton =
        document.getElementById(
            "view-all-detections"
        );


    if (allDetectionsButton) {

        allDetectionsButton.onclick =
            () => {

                navigateOverviewPage(
                    "detections"
                );
            };
    }


    const mapAction =
        document.getElementById(
            "overview-map-action"
        );


    if (mapAction) {

        mapAction.onclick =
            () => {

                navigateOverviewPage(
                    "map"
                );
            };
    }


    const mapButton =
        document.getElementById(
            "overview-map-button"
        );


    if (mapButton) {

        mapButton.onclick =
            () => {

                navigateOverviewPage(
                    "map"
                );
            };
    }


    const openMapButton =
        document.getElementById(
            "overview-open-map"
        );


    if (openMapButton) {

        openMapButton.onclick =
            () => {

                navigateOverviewPage(
                    "map"
                );
            };
    }


    const recordsAction =
        document.getElementById(
            "overview-records-action"
        );


    if (recordsAction) {

        recordsAction.onclick =
            () => {

                navigateOverviewPage(
                    "detections"
                );
            };
    }


    const analyticsAction =
        document.getElementById(
            "overview-analytics-action"
        );


    if (analyticsAction) {

        analyticsAction.onclick =
            () => {

                navigateOverviewPage(
                    "analytics"
                );
            };
    }
}


// ============================================================
// NAVIGATE FROM OVERVIEW
// ============================================================

async function navigateOverviewPage(
    page
) {

    if (
        typeof setActiveNavigation ===
        "function"
    ) {

        setActiveNavigation(
            page
        );
    }


    if (
        typeof loadPage ===
        "function"
    ) {

        await loadPage(
            page
        );
    }


    history.pushState(
        null,
        "",
        `#${page}`
    );
}


// ============================================================
// SYSTEM HEALTH
// ============================================================

async function updateOverviewHealth() {

    const result =
        await RoadWatchAPI.checkConnection();


    const icon =
        document.getElementById(
            "health-fastapi-icon"
        );


    const status =
        document.getElementById(
            "health-fastapi-status"
        );


    const overall =
        document.getElementById(
            "health-overall-status"
        );


    if (
        result.connected
    ) {

        if (icon) {

            icon.textContent =
                "✓";


            icon.classList.remove(
                "health-offline"
            );


            icon.classList.add(
                "health-online"
            );
        }


        if (status) {

            status.textContent =
                "Online";
        }


        if (overall) {

            overall.textContent =
                "OPERATIONAL";


            overall.classList.remove(
                "health-offline"
            );


            overall.classList.add(
                "health-online"
            );
        }


    } else {

        if (icon) {

            icon.textContent =
                "!";


            icon.classList.remove(
                "health-online"
            );


            icon.classList.add(
                "health-offline"
            );
        }


        if (status) {

            status.textContent =
                "Offline";
        }


        if (overall) {

            overall.textContent =
                "DEGRADED";


            overall.classList.remove(
                "health-online"
            );


            overall.classList.add(
                "health-offline"
            );
        }
    }
}


// ============================================================
// MONITORING STATUS
// ============================================================

async function updateMonitoringStatus() {

    const element =
        document.getElementById(
            "overview-monitoring-status"
        );


    if (!element) {

        return;
    }


    const result =
        await RoadWatchAPI.checkConnection();


    if (
        result.connected
    ) {

        element.classList.remove(
            "monitoring-offline"
        );


        element.classList.add(
            "monitoring-online"
        );


        element.innerHTML = `
            <span class="status-dot"></span>

            <div>

                <strong>
                    Monitoring Active
                </strong>

                <small>
                    RoadWatch system operational
                </small>

            </div>
        `;


    } else {

        element.classList.remove(
            "monitoring-online"
        );


        element.classList.add(
            "monitoring-offline"
        );


        element.innerHTML = `
            <span class="status-dot"></span>

            <div>

                <strong>
                    Monitoring Offline
                </strong>

                <small>
                    FastAPI connection unavailable
                </small>

            </div>
        `;
    }
}


// ============================================================
// ANIMATION
// ============================================================

function animateOverviewStatistics() {

    const values =
        document.querySelectorAll(
            ".stat-value"
        );


    values.forEach(
        element => {

            element.classList.add(
                "stat-value-animated"
            );
        }
    );
}


// ============================================================
// UPDATE ELEMENT
// ============================================================

function updateElement(
    id,
    value
) {

    const element =
        document.getElementById(
            id
        );


    if (element) {

        element.textContent =
            value;
    }
}


// ============================================================
// UPDATE PROGRESS BAR
// ============================================================

function updateProgress(
    id,
    percentage
) {

    const element =
        document.getElementById(
            id
        );


    if (!element) {

        return;
    }


    const safePercentage =
        Math.min(
            100,
            Math.max(
                0,
                Number(
                    percentage
                ) || 0
            )
        );


    element.style.width =
        `${safePercentage}%`;


    element.style.minWidth =
        safePercentage > 0
            ? "2px"
            : "0";


    element.setAttribute(
        "aria-valuenow",
        safePercentage.toFixed(1)
    );
}


// ============================================================
// FORMAT CONFIDENCE
// ============================================================

function formatConfidence(
    value
) {

    const number =
        Number(
            value
        );


    if (
        !Number.isFinite(
            number
        )
    ) {

        return "0.00%";
    }


    return (
        number * 100
    ).toFixed(2) + "%";
}


// ============================================================
// FORMAT LATEST DATE
// ============================================================

function formatLatestDate(
    detection
) {

    if (
        !detection ||
        !detection.detected_at
    ) {

        return "—";
    }


    const date =
        new Date(
            detection.detected_at
        );


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {

        return "—";
    }


    return (
        date.toLocaleDateString(
            "en-US",
            {
                month:
                    "short",

                day:
                    "numeric"
            }
        )
        +
        ", "
        +
        date.toLocaleTimeString(
            "en-US",
            {
                hour:
                    "2-digit",

                minute:
                    "2-digit"
            }
        )
    );
}


// ============================================================
// FORMAT TIME
// ============================================================

function formatDateTime(
    value
) {

    const date =
        new Date(
            value
        );


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {

        return "Unknown time";
    }


    return date.toLocaleTimeString(
        "en-US",
        {
            hour:
                "2-digit",

            minute:
                "2-digit"
        }
    );
}


// ============================================================
// FORMAT FULL DATE/TIME
// ============================================================

function formatFullDateTime(
    value
) {

    const date =
        new Date(
            value
        );


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {

        return "Unknown";
    }


    return (
        date.toLocaleDateString(
            "en-US",
            {
                month:
                    "short",

                day:
                    "numeric",

                year:
                    "numeric"
            }
        )
        +
        ", "
        +
        date.toLocaleTimeString(
            "en-US",
            {
                hour:
                    "2-digit",

                minute:
                    "2-digit"
            }
        )
    );
}


// ============================================================
// FORMAT COORDINATES
// ============================================================

function formatCoordinates(
    latitude,
    longitude
) {

    const lat =
        Number(
            latitude
        );


    const lon =
        Number(
            longitude
        );


    if (
        !Number.isFinite(
            lat
        ) ||
        !Number.isFinite(
            lon
        )
    ) {

        return "No GPS coordinates";
    }


    return (
        `${lat.toFixed(5)}, ` +
        `${lon.toFixed(5)}`
    );
}


// ============================================================
// ESCAPE HTML
// ============================================================

function escapeHTML(
    value
) {

    return String(
        value ?? ""
    )
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );
}

