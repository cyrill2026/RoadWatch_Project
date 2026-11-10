// ============================================================
// ROADWATCH — POTHOLE DETECTION MAP
// File: js/map.js
// Production Scope: Pothole Detection
// ============================================================

let roadWatchMap = null;

let detectionMarkers = [];
let roadWatchMarkerCluster = null;

let allMapDetections = [];

let currentFilteredDetections = [];

let mapInitializationPromise = null;

let selectedMapDetection = null;
let isDeletingMapDetection = false;
let isSavingMapStatus = false;
let mapLoadSequence = 0;
let mapUserHasMoved = false;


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
        if (roadWatchMarkerCluster?.dispose) roadWatchMarkerCluster.dispose();
        else if (roadWatchMarkerCluster?.clearLayers) {
            roadWatchMarkerCluster.clearLayers();
            roadWatchMap.removeLayer(roadWatchMarkerCluster);
        }
        roadWatchMarkerCluster = null;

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

    mapUserHasMoved = false;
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

                // v26.4: restore wheel-to-zoom while the pointer is over the map.
                // Debounced wheel zoom reduces sudden tile redraws.
                // Scroll outside the map to continue down the dashboard.
                scrollWheelZoom: true,
                // Gentle wheel increments; preserve native drag and zoom buttons.
                wheelDebounceTime: 120,
                wheelPxPerZoomLevel: 165,

                attributionControl:
                    true
            }
        );


    // ========================================================
    // OPENSTREETMAP
    // ========================================================

    if (window.RoadWatchOffline) {
        window.RoadWatchOffline.addMapBase(roadWatchMap);
    } else {
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19, attribution: "&copy; OpenStreetMap contributors"
        }).addTo(roadWatchMap);
    }


    roadWatchMap.on("dragstart zoomstart", () => { mapUserHasMoved = true; });

    // Group nearby detections without changing their location or source data.
    // Preferred: maintained Leaflet.markercluster. Offline: local grid fallback.
    roadWatchMarkerCluster = typeof L.markerClusterGroup === 'function'
        ? L.markerClusterGroup({
            chunkedLoading:true, chunkInterval:100, chunkDelay:15,
            showCoverageOnHover:false, maxClusterRadius:52,
            spiderfyOnMaxZoom:true, animate:!matchMedia('(prefers-reduced-motion: reduce)').matches,
            iconCreateFunction: cluster => L.divIcon({
                className:'rw-aurora-cluster-wrap',
                html:`<span class="rw-aurora-cluster" aria-label="${cluster.getChildCount()} nearby potholes">${cluster.getChildCount()}</span>`,
                iconSize:[46,46],iconAnchor:[23,23]
            })
          }).addTo(roadWatchMap)
        : (window.RoadWatchClusterFallback ? window.RoadWatchClusterFallback(roadWatchMap) : L.layerGroup().addTo(roadWatchMap));

    window.RW21Map?.attach?.(roadWatchMap);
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

    const thisSequence = ++mapLoadSequence;
    const mapAtStart = roadWatchMap;
    const pageAtStart = document.getElementById("roadwatch-map");
    showMapLoading();

    hideMapEmpty();


    try {

        const detections =
            await RoadWatchAPI.getDetections();


        if(thisSequence !== mapLoadSequence || !pageAtStart?.isConnected || mapAtStart !== roadWatchMap) return;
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
        const invalidGpsCount=allMapDetections.filter(d=>!validRoadWatchCoordinates(d)).length;
        const mapNote=document.getElementById('rw22-map-data-note');
        if(mapNote){mapNote.textContent=invalidGpsCount
           ? `${invalidGpsCount} detection record${invalidGpsCount===1?'':'s'} excluded from the map because GPS coordinates are missing or invalid. The record remains available in Detection Records.`
           : 'All displayed map markers use validated GPS coordinates. Choose a marker for confidence, timestamp, and record details.';}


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

        if(thisSequence !== mapLoadSequence || !pageAtStart?.isConnected) return;
        console.error(
            "Failed to load pothole map detections:",
            error
        );
        const mapNote=document.getElementById('rw22-map-data-note');
        if(mapNote)mapNote.textContent='Could not load pothole locations from FastAPI. Check the connection and choose Refresh records. Existing detections are not deleted.';


        allMapDetections = [];

        currentFilteredDetections = [];


        updateMapDetectionCount(
            0
        );


        clearDetectionMarkers();


        showMapEmpty();


    } finally {

        if(thisSequence === mapLoadSequence && pageAtStart?.isConnected) hideMapLoading();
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


// A missing coordinate must NEVER become 0 through Number(null).
// Latitude/longitude 0 are valid when explicitly present in the record.
function validRoadWatchCoordinates(detection) {
    if (!detection || detection.latitude === null || detection.longitude === null ||
        detection.latitude === undefined || detection.longitude === undefined ||
        String(detection.latitude).trim() === '' || String(detection.longitude).trim() === '') return null;
    const latitude = Number(detection.latitude), longitude = Number(detection.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
        latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
    return [latitude,longitude];
}

// ============================================================
// RENDER DETECTION MARKERS
// ============================================================

function renderDetectionMarkers(detections) {
    clearDetectionMarkers();
    if (!roadWatchMap || !Array.isArray(detections)) return;
    const batch=[];
    for (const detection of detections) {
        if (!isPotholeMapDetection(detection)) continue;
        if (!validRoadWatchCoordinates(detection)) continue;
        const marker=createDetectionMarker(detection);
        marker.options.rwDetectionId=String(detection.id);
        batch.push(marker);
    }
    detectionMarkers=batch;
    if(roadWatchMarkerCluster){roadWatchMarkerCluster.addLayers(batch);}
    else batch.forEach(marker=>marker.addTo(roadWatchMap));
    window.RW21Map?.sync?.(detections);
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
        ), {autoPanPadding: [34,34], maxWidth: 310, className:"rw22-popup"}
    );
    marker.bindTooltip(`Pothole · ${Number.isFinite(Number(detection.confidence)) ? (Number(detection.confidence)*100).toFixed(1)+"%" : "confidence unavailable"}`, {direction:"top",offset:[0,-17],opacity:.98,sticky:false,className:"rw22-map-tooltip"});


    marker.on(
        "click",
        () => {
            showSelectedDetection(detection);
            roadWatchMap?.panTo(marker.getLatLng(),{animate:!matchMedia("(prefers-reduced-motion: reduce)").matches,duration:.4});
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
    if(roadWatchMarkerCluster?.clearLayers) roadWatchMarkerCluster.clearLayers();
    else if(roadWatchMap) detectionMarkers.forEach(marker=>roadWatchMap.removeLayer(marker));
    detectionMarkers=[];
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


    const validPoints = detections.map(validRoadWatchCoordinates).filter(Boolean);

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
    window.RW21Map?.bind?.();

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


    const reloadButton=document.getElementById('rw22-map-reload');
    reloadButton?.addEventListener('click',async()=>{
      if(reloadButton.disabled)return;
      reloadButton.disabled=true;reloadButton.textContent='Refreshing…';
      try{await loadMapDetections();}
      finally{if(reloadButton.isConnected){reloadButton.disabled=false;reloadButton.textContent='↻ Refresh records';}}
    });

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


    const recordsButton=document.getElementById('rw-open-selected-record');
    recordsButton?.addEventListener('click',async()=>{
      if(!selectedMapDetection)return;
      window.RoadWatchFocus=window.RoadWatchFocus||{};
      window.RoadWatchFocus.recordPending=String(selectedMapDetection.id);
      history.pushState(null,'','#detections');
      setActiveNavigation('detections');
      await loadPage('detections');
    });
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
    const source=allMapDetections.filter(detection =>
        isPotholeMapDetection(detection) &&
        (selectedStatus === "All" ||
         (detection.verification_status || "Unverified") === selectedStatus)
    );
    // Records with missing or invalid coordinates are still available in
    // Detection Records but cannot create a geolocated map marker.
    const located = source.filter(d => validRoadWatchCoordinates(d) !== null);
    return window.RW21Map?.filter?.(located) || located;
}

function applyDamageFilter(damageType) {
    const previouslySelected = selectedMapDetection && String(selectedMapDetection.id);
    currentFilteredDetections = String(damageType || "").trim().toLowerCase() === "pothole"
        ? getStatusFilteredDetections() : [];
    updateMapDetectionCount(currentFilteredDetections.length);
    renderDetectionMarkers(currentFilteredDetections);
    // A filter may remove the selected record. Keep it only if it remains visible.
    if (!previouslySelected || !currentFilteredDetections.some(d => String(d.id) === previouslySelected)) hideSelectedDetection();
    if (currentFilteredDetections.length === 0) {
        showMapEmpty();
    } else {
        hideMapEmpty();
        // Filters must never unexpectedly reset the user's map location/zoom.
        roadWatchMap?.invalidateSize({pan:false});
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


    // Do not force-scroll the page away from the map when a marker is clicked.
    // The popup remains visible and the detail panel can be read below the map.
    // Changing scroll position during marker selection made pins appear to vanish.
    container.setAttribute("data-selected-record", String(detection.id ?? ""));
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
        window.RWUX?.toast(`Verification status updated to ${status}.`,'success');
        currentFilteredDetections = getStatusFilteredDetections();
        updateMapDetectionCount(currentFilteredDetections.length);
        renderDetectionMarkers(currentFilteredDetections);
        if (currentFilteredDetections.length === 0) showMapEmpty();
        else hideMapEmpty();
    } catch (error) {
        console.error("RoadWatch status update failed:", error);
        if (message) message.textContent = `Could not save: ${error.message}`;
        window.RWUX?.toast(`Could not save verification status: ${error.message}`,'error');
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

    const confirmed = window.RWUX?.confirm
       ? await window.RWUX.confirm(`Delete pothole detection #${id}? The backend will hide this record.`,{title:'Remove detection?',confirmText:'Delete detection'})
       : window.confirm(`Delete pothole detection #${id}?`);
    if (!confirmed) return;

    const button = document.getElementById("delete-detection");
    isDeletingMapDetection = true;
    if (button) { button.disabled = true; button.textContent = "Deleting..."; }

    try {
        await RoadWatchAPI.deleteDetection(id);
        // Reload from the source of truth instead of hiding only the icon.
        hideSelectedDetection();
        if (roadWatchMap) roadWatchMap.closePopup();
        await loadMapDetections();
        window.RWUX?.toast('Detection removed from the map.','success');
        // Other views fetch current database values on next navigation/refresh.
    } catch (error) {
        console.error("Pothole deletion failed:", error);
        window.RWUX?.toast(`Could not delete: ${error.message}`,'error');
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


// A record ID is passed across the Records -> Map navigation without putting
// coordinates or sensitive details in the URL. The map data remains source of truth.
window.focusDetectionOnMap=function(recordId){
    if(!roadWatchMap || !Array.isArray(detectionMarkers))return false;
    const id=String(typeof recordId==='object'?recordId?.id:recordId);
    const marker=detectionMarkers.find(m=>m.options.rwDetectionId===id);
    if(!marker){window.RWUX?.toast('The record is not available in the current map filter.','info');return false;}
    const record=allMapDetections.find(d=>String(d.id)===id);
    function show(){roadWatchMap.panTo(marker.getLatLng(),{animate:true});marker.openPopup();if(record)showSelectedDetection(record);}
    if(roadWatchMarkerCluster?.zoomToShowLayer)roadWatchMarkerCluster.zoomToShowLayer(marker,show);
    else{roadWatchMap.setView(marker.getLatLng(),17,{animate:true});setTimeout(show,250);}
    return true;
};
