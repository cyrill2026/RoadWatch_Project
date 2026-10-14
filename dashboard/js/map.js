// ============================================================
// ROADWATCH — POTHOLE DETECTION MAP
// File: js/map.js
// Production Scope: Pothole Detection
// ============================================================

let roadWatchMap = null;

let detectionMarkers = [];

let allMapDetections = [];

let currentFilteredDetections = [];

let mapInitializationPromise = null;

let selectedMapDetection = null;
let isDeletingMapDetection = false;
let isSavingMapStatus = false;


// ============================================================
// DEFAULT MAP SETTINGS
// ============================================================

const DEFAULT_MAP_CENTER = [
    8.0000,
    125.0000
];

const DEFAULT_MAP_ZOOM = 6;


// ============================================================
// INITIALIZE DETECTION MAP
// ============================================================

async function initializeDetectionMap() {

    if (mapInitializationPromise) {

        console.log(
            "RoadWatch Pothole Map initialization already running."
        );

        return mapInitializationPromise;
    }


    mapInitializationPromise =
        initializeDetectionMapInternal();


    try {

        await mapInitializationPromise;

    } finally {

        mapInitializationPromise = null;
    }
}


// ============================================================
// INTERNAL MAP INITIALIZATION
// ============================================================

async function initializeDetectionMapInternal() {

    console.log(
        "Initializing RoadWatch Pothole Detection Map..."
    );


    const mapElement =
        document.getElementById(
            "roadwatch-map"
        );


    if (!mapElement) {

        console.warn(
            "Pothole detection map element not found."
        );

        return;
    }


    // ========================================================
    // NEW PAGE CONTAINER CHECK
    // ========================================================

    if (
        roadWatchMap &&
        roadWatchMap.getContainer() !==
        mapElement
    ) {

        detectionMarkers.forEach(
            marker => {

                try {

                    marker.remove();

                } catch (error) {

                    console.warn(
                        "Unable to remove old marker:",
                        error
                    );
                }
            }
        );


        detectionMarkers = [];


        try {

            roadWatchMap.remove();

        } catch (error) {

            console.warn(
                "Unable to remove old Leaflet map:",
                error
            );
        }


        roadWatchMap = null;
    }


    // ========================================================
    // EXISTING MAP
    // ========================================================

    if (roadWatchMap) {

        roadWatchMap.invalidateSize();


        updateMapDetectionCount(
            currentFilteredDetections.length
        );


        return;
    }


    // ========================================================
    // LEAFLET CHECK
    // ========================================================

    if (
        typeof L ===
        "undefined"
    ) {

        console.error(
            "Leaflet library is not available."
        );


        showMapEmpty();

        hideMapLoading();


        return;
    }


    // ========================================================
    // CREATE MAP
    // ========================================================

    roadWatchMap =
        L.map(
            mapElement,
            {
                center:
                    DEFAULT_MAP_CENTER,

                zoom:
                    DEFAULT_MAP_ZOOM,

                zoomControl:
                    true,

                attributionControl:
                    true
            }
        );


    // ========================================================
    // OPENSTREETMAP
    // ========================================================

    L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            maxZoom:
                19,

            attribution:
                "&copy; OpenStreetMap contributors"
        }
    ).addTo(
        roadWatchMap
    );


    // ========================================================
    // LOAD POTHOLE DETECTIONS
    // ========================================================

    await loadMapDetections();


    // ========================================================
    // CONTROLS
    // ========================================================

    initializeMapControls();


    // ========================================================
    // LEAFLET PAGE TRANSITION FIX
    // ========================================================

    setTimeout(
        () => {

            if (roadWatchMap) {

                roadWatchMap.invalidateSize();
            }

        },
        250
    );
}


// ============================================================
// LOAD POTHOLE DETECTIONS
// ============================================================

async function loadMapDetections() {

    showMapLoading();

    hideMapEmpty();


    try {

        const detections =
            await RoadWatchAPI.getDetections();


        allMapDetections =
            Array.isArray(
                detections
            )
                ? detections.filter(
                    detection =>
                        isPotholeMapDetection(
                            detection
                        )
                )
                : [];


        console.log(
            "Pothole map detections loaded:",
            allMapDetections.length
        );


        currentFilteredDetections = getStatusFilteredDetections();


        updateMapDetectionCount(
            currentFilteredDetections.length
        );


        renderDetectionMarkers(
            currentFilteredDetections
        );


        if (
            currentFilteredDetections.length ===
            0
        ) {

            showMapEmpty();


        } else {

            hideMapEmpty();


            fitMapToDetections(
                currentFilteredDetections
            );
        }


    } catch (error) {

        console.error(
            "Failed to load pothole map detections:",
            error
        );


        allMapDetections = [];

        currentFilteredDetections = [];


        updateMapDetectionCount(
            0
        );


        clearDetectionMarkers();


        showMapEmpty();


    } finally {

        hideMapLoading();
    }
}


// ============================================================
// POTHOLE DETECTION CHECK
// ============================================================

function isPotholeMapDetection(
    detection
) {

    if (!detection) {

        return false;
    }


    const damageType =
        String(
            detection.damage_type ||
            ""
        )
            .trim()
            .toLowerCase();


    return (
        damageType ===
        "pothole"
    );
}


// ============================================================
// RENDER DETECTION MARKERS
// ============================================================

function renderDetectionMarkers(
    detections
) {

    clearDetectionMarkers();


    if (
        !roadWatchMap ||
        !Array.isArray(
            detections
        )
    ) {

        return;
    }


    detections.forEach(
        detection => {

            if (
                !isPotholeMapDetection(
                    detection
                )
            ) {

                return;
            }


            const latitude =
                Number(
                    detection.latitude
                );


            const longitude =
                Number(
                    detection.longitude
                );


            if (
                !Number.isFinite(
                    latitude
                ) ||
                !Number.isFinite(
                    longitude
                )
            ) {

                return;
            }


            if (
                latitude < -90 ||
                latitude > 90 ||
                longitude < -180 ||
                longitude > 180
            ) {

                return;
            }


            const marker =
                createDetectionMarker(
                    detection
                );


            marker.addTo(
                roadWatchMap
            );


            detectionMarkers.push(
                marker
            );
        }
    );
}


// ============================================================
// CREATE POTHOLE MARKER
// ============================================================

function createDetectionMarker(
    detection
) {

    const verificationStatus = detection.verification_status || "Unverified";
    const markerStatusClass = verificationStatus === "Verified" ? "roadwatch-marker-verified" :
        verificationStatus === "Resolved" ? "roadwatch-marker-resolved" : "roadwatch-marker-unverified";
    const icon =
        L.divIcon(
            {
                className:
                    "roadwatch-marker-wrapper",

                html: `
                    <div
                        class="
                            roadwatch-marker
                            roadwatch-marker-pothole ${markerStatusClass}
                        "
                    >
                        ⚠
                    </div>
                `,

                iconSize:
                    [28, 28],

                iconAnchor:
                    [14, 14],

                popupAnchor:
                    [0, -16]
            }
        );


    const marker =
        L.marker(
            [
                Number(
                    detection.latitude
                ),

                Number(
                    detection.longitude
                )
            ],
            {
                icon:
                    icon,

                title:
                    "Pothole"
            }
        );


    marker.bindPopup(
        createPopupHTML(
            detection
        )
    );


    marker.on(
        "click",
        () => {

            showSelectedDetection(
                detection
            );
        }
    );


    return marker;
}


// ============================================================
// POPUP
// ============================================================

function createPopupHTML(
    detection
) {

    const confidenceValue =
        Number(
            detection.confidence
        );


    const confidence =
        Number.isFinite(
            confidenceValue
        )
            ? (
                confidenceValue * 100
            ).toFixed(1)
            : "--";


    const latitudeValue =
        Number(
            detection.latitude
        );


    const longitudeValue =
        Number(
            detection.longitude
        );


    const latitude =
        Number.isFinite(
            latitudeValue
        )
            ? latitudeValue.toFixed(
                6
            )
            : "--";


    const longitude =
        Number.isFinite(
            longitudeValue
        )
            ? longitudeValue.toFixed(
                6
            )
            : "--";


    const verificationStatus = escapeMapHTML(detection.verification_status || "Unverified");
    const detectedAt =
        formatMapDateTime(
            detection.detected_at
        );


    return `
        <div class="map-popup">

            <div class="map-popup-title">

                <div class="map-popup-icon">
                    ⚠
                </div>

                <span>
                    Pothole
                </span>

            </div>


            <div class="map-popup-row">

                <span>
                    Confidence
                </span>

                <strong>
                    ${confidence}%
                </strong>

            </div>


            <div class="map-popup-row">

                <span>
                    Latitude
                </span>

                <strong>
                    ${latitude}
                </strong>

            </div>


            <div class="map-popup-row">

                <span>
                    Longitude
                </span>

                <strong>
                    ${longitude}
                </strong>

            </div>


            <div class="map-popup-row">
                <span>Status</span><strong>${verificationStatus}</strong>
            </div>
            <div class="map-popup-row">

                <span>
                    Detected
                </span>

                <strong>
                    ${escapeMapHTML(
                        detectedAt
                    )}
                </strong>

            </div>

        </div>
    `;
}


// ============================================================
// CLEAR MARKERS
// ============================================================

function clearDetectionMarkers() {

    detectionMarkers.forEach(
        marker => {

            if (
                roadWatchMap
            ) {

                try {

                    roadWatchMap.removeLayer(
                        marker
                    );

                } catch (error) {

                    console.warn(
                        "Unable to remove marker:",
                        error
                    );
                }
            }
        }
    );


    detectionMarkers = [];
}


// ============================================================
// FIT MAP TO DETECTIONS
// ============================================================

function fitMapToDetections(
    detections
) {

    if (
        !roadWatchMap ||
        !Array.isArray(
            detections
        ) ||
        detections.length === 0
    ) {

        return;
    }


    const validPoints =
        detections
            .filter(
                detection => {

                    const lat =
                        Number(
                            detection.latitude
                        );


                    const lng =
                        Number(
                            detection.longitude
                        );


                    return (
                        Number.isFinite(
                            lat
                        ) &&
                        Number.isFinite(
                            lng
                        ) &&
                        lat >= -90 &&
                        lat <= 90 &&
                        lng >= -180 &&
                        lng <= 180
                    );
                }
            )
            .map(
                detection => [

                    Number(
                        detection.latitude
                    ),

                    Number(
                        detection.longitude
                    )
                ]
            );


    if (
        validPoints.length === 0
    ) {

        return;
    }


    if (
        validPoints.length === 1
    ) {

        roadWatchMap.setView(
            validPoints[0],
            16
        );


        return;
    }


    const bounds =
        L.latLngBounds(
            validPoints
        );


    roadWatchMap.fitBounds(
        bounds,
        {
            padding:
                [50, 50],

            maxZoom:
                17
        }
    );
}


// ============================================================
// MAP CONTROLS
// ============================================================

function initializeMapControls() {

    const filter =
        document.getElementById(
            "damage-type-filter"
        );


    if (filter) {

        filter.addEventListener(
            "change",
            () => {

                applyDamageFilter(
                    filter.value
                );
            }
        );
    }


    const fitButton =
        document.getElementById(
            "fit-all-markers"
        );


    if (fitButton) {

        fitButton.addEventListener(
            "click",
            () => {

                fitMapToDetections(
                    currentFilteredDetections
                );
            }
        );
    }


    const statusFilter = document.getElementById("verification-status-filter");
    if (statusFilter) {
        statusFilter.addEventListener("change", () => applyDamageFilter(
            document.getElementById("damage-type-filter")?.value ?? "Pothole"
        ));
    }
    const saveStatusButton = document.getElementById("save-verification-status");
    if (saveStatusButton) {
        saveStatusButton.addEventListener("click", saveSelectedVerificationStatus);
    }

    const deleteButton = document.getElementById("delete-detection");
    if (deleteButton) {
        deleteButton.addEventListener("click", deleteSelectedMapDetection);
    }

    const closeButton =
        document.getElementById(
            "close-detection-details"
        );


    if (closeButton) {

        closeButton.addEventListener(
            "click",
            () => {

                hideSelectedDetection();
            }
        );
    }
}


// ============================================================
// POTHOLE FILTER
// ============================================================
//
// The production dashboard contains one supported
// detection target only: Pothole.
//
// The function name is retained so the existing HTML and
// event wiring remain compatible.
// ============================================================

function getStatusFilteredDetections() {
    const selectedStatus = document.getElementById("verification-status-filter")?.value || "All";
    return allMapDetections.filter(detection =>
        isPotholeMapDetection(detection) &&
        (selectedStatus === "All" ||
         (detection.verification_status || "Unverified") === selectedStatus)
    );
}

function applyDamageFilter(damageType) {
    currentFilteredDetections = String(damageType || "").trim().toLowerCase() === "pothole"
        ? getStatusFilteredDetections() : [];
    updateMapDetectionCount(currentFilteredDetections.length);
    renderDetectionMarkers(currentFilteredDetections);
    hideSelectedDetection();
    if (currentFilteredDetections.length === 0) {
        showMapEmpty();
    } else {
        hideMapEmpty();
        fitMapToDetections(currentFilteredDetections);
    }
}

// ============================================================
// UPDATE MAP COUNT
// ============================================================

function updateMapDetectionCount(
    count
) {

    const element =
        document.getElementById(
            "map-detection-count"
        );


    if (!element) {

        return;
    }


    element.textContent =
        Number(
            count
        ).toLocaleString();
}


// ============================================================
// SELECTED DETECTION
// ============================================================

function showSelectedDetection(
    detection
) {

    selectedMapDetection = detection;
    const statusSelect = document.getElementById("selected-verification-status");
    if (statusSelect) statusSelect.value = detection.verification_status || "Unverified";
    const statusMessage = document.getElementById("verification-status-message");
    if (statusMessage) statusMessage.textContent = "";

    const container =
        document.getElementById(
            "selected-detection"
        );


    if (!container) {

        return;
    }


    const damageType =
        document.getElementById(
            "selected-damage-type"
        );


    const confidence =
        document.getElementById(
            "selected-confidence"
        );


    const latitude =
        document.getElementById(
            "selected-latitude"
        );


    const longitude =
        document.getElementById(
            "selected-longitude"
        );


    const time =
        document.getElementById(
            "selected-time"
        );


    if (damageType) {

        damageType.textContent =
            "Pothole";
    }


    if (confidence) {

        const confidenceValue =
            Number(
                detection.confidence
            );


        confidence.textContent =
            Number.isFinite(
                confidenceValue
            )
                ? (
                    confidenceValue *
                    100
                ).toFixed(1) +
                "%"
                : "--";
    }


    if (latitude) {

        const latitudeValue =
            Number(
                detection.latitude
            );


        latitude.textContent =
            Number.isFinite(
                latitudeValue
            )
                ? latitudeValue.toFixed(
                    6
                )
                : "--";
    }


    if (longitude) {

        const longitudeValue =
            Number(
                detection.longitude
            );


        longitude.textContent =
            Number.isFinite(
                longitudeValue
            )
                ? longitudeValue.toFixed(
                    6
                )
                : "--";
    }


    if (time) {

        time.textContent =
            formatMapDateTime(
                detection.detected_at
            );
    }


    container.classList.remove(
        "hidden"
    );


    container.scrollIntoView(
        {
            behavior:
                "smooth",

            block:
                "nearest"
        }
    );
}


// Save verification status through FastAPI and refresh only after success.
async function saveSelectedVerificationStatus() {
    if (isSavingMapStatus || !selectedMapDetection) return;
    const id = Number(selectedMapDetection.id);
    const select = document.getElementById("selected-verification-status");
    const button = document.getElementById("save-verification-status");
    const message = document.getElementById("verification-status-message");
    const status = select?.value;
    if (!Number.isSafeInteger(id) || id <= 0 || !status) {
        if (message) message.textContent = "Invalid detection or status.";
        return;
    }
    isSavingMapStatus = true;
    if (button) { button.disabled = true; button.textContent = "Saving..."; }
    try {
        const updated = await RoadWatchAPI.updateDetectionStatus(id, status);
        const record = allMapDetections.find(item => Number(item.id) === id);
        if (record) record.verification_status = updated.verification_status || status;
        if (selectedMapDetection) selectedMapDetection.verification_status = status;
        if (message) message.textContent = `Saved: ${status}`;
        currentFilteredDetections = getStatusFilteredDetections();
        updateMapDetectionCount(currentFilteredDetections.length);
        renderDetectionMarkers(currentFilteredDetections);
        if (currentFilteredDetections.length === 0) showMapEmpty();
        else hideMapEmpty();
    } catch (error) {
        console.error("RoadWatch status update failed:", error);
        if (message) message.textContent = `Could not save: ${error.message}`;
    } finally {
        isSavingMapStatus = false;
        if (button) { button.disabled = false; button.textContent = "Save Status"; }
    }
}

// ============================================================
// DELETE SELECTED FALSE DETECTION
// ============================================================

async function deleteSelectedMapDetection() {
    if (isDeletingMapDetection || !selectedMapDetection) return;

    const detection = selectedMapDetection;
    const id = Number(detection.id);
    if (!Number.isSafeInteger(id) || id <= 0) {
        window.alert("This pothole has no valid database ID and cannot be deleted.");
        return;
    }

    if (!window.confirm(`Delete pothole detection #${id}? This action removes the record from the backend.`)) {
        return;
    }

    const button = document.getElementById("delete-detection");
    isDeletingMapDetection = true;
    if (button) { button.disabled = true; button.textContent = "Deleting..."; }

    try {
        await RoadWatchAPI.deleteDetection(id);
        // Reload from the source of truth instead of hiding only the icon.
        hideSelectedDetection();
        if (roadWatchMap) roadWatchMap.closePopup();
        await loadMapDetections();
        // Other views fetch current database values on next navigation/refresh.
    } catch (error) {
        console.error("Pothole deletion failed:", error);
        window.alert(`Could not delete this pothole. ${error.message}`);
    } finally {
        isDeletingMapDetection = false;
        if (button && button.isConnected) {
            button.disabled = false;
            button.textContent = "Delete";
        }
    }
}

// ============================================================
// HIDE SELECTED DETECTION
// ============================================================

function hideSelectedDetection() {
    selectedMapDetection = null;

    const container =
        document.getElementById(
            "selected-detection"
        );


    if (!container) {

        return;
    }


    container.classList.add(
        "hidden"
    );
}


// ============================================================
// MAP LOADING STATE
// ============================================================

function showMapLoading() {

    const element =
        document.getElementById(
            "map-loading"
        );


    if (!element) {

        return;
    }


    element.classList.remove(
        "hidden"
    );


    element.style.opacity =
        "1";
}


// ============================================================
// HIDE MAP LOADING
// ============================================================

function hideMapLoading() {

    const element =
        document.getElementById(
            "map-loading"
        );


    if (!element) {

        return;
    }


    element.style.opacity =
        "0";


    setTimeout(
        () => {

            element.classList.add(
                "hidden"
            );

        },
        250
    );
}


// ============================================================
// MAP EMPTY STATE
// ============================================================

function showMapEmpty() {

    const element =
        document.getElementById(
            "map-empty"
        );


    if (element) {

        element.classList.remove(
            "hidden"
        );
    }
}


// ============================================================
// HIDE MAP EMPTY STATE
// ============================================================

function hideMapEmpty() {

    const element =
        document.getElementById(
            "map-empty"
        );


    if (element) {

        element.classList.add(
            "hidden"
        );
    }
}


// ============================================================
// FORMAT DATE / TIME
// ============================================================

function formatMapDateTime(
    value
) {

    if (!value) {

        return "--";
    }


    const date =
        new Date(
            value
        );


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {

        return "--";
    }


    return date.toLocaleString(
        undefined,
        {
            month:
                "short",

            day:
                "numeric",

            year:
                "numeric",

            hour:
                "2-digit",

            minute:
                "2-digit"
        }
    );
}


// ============================================================
// HTML ESCAPE
// ============================================================

function escapeMapHTML(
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

