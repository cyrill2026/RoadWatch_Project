// ============================================================
// ROADWATCH — DETECTION RECORDS
// File: js/detections.js
// Production Scope: Pothole Detection
// ============================================================


// ============================================================
// PAGE STATE
// ============================================================

let detectionRecords = [];

let filteredDetectionRecords = [];

let selectedDetectionRecord = null;


// ============================================================
// INITIALIZE DETECTION RECORDS PAGE
// ============================================================

async function initializeDetections() {

    console.log(
        "Initializing pothole detection records..."
    );


    const searchInput =
        document.getElementById(
            "records-search"
        );


    const damageFilter =
        document.getElementById(
            "records-damage-filter"
        );


    const sortSelect =
        document.getElementById(
            "records-sort"
        );


    const refreshButton =
        document.getElementById(
            "records-refresh"
        );


    const closeDetailsButton =
        document.getElementById(
            "close-record-details"
        );


    const detailsBackdrop =
        document.getElementById(
            "record-details-backdrop"
        );


    const viewMapButton =
        document.getElementById(
            "detail-view-map"
        );


    if (searchInput) {

        searchInput.addEventListener(
            "input",
            applyDetectionFilters
        );
    }


    if (damageFilter) {

        damageFilter.addEventListener(
            "change",
            applyDetectionFilters
        );
    }


    if (sortSelect) {

        sortSelect.addEventListener(
            "change",
            applyDetectionFilters
        );
    }


    if (refreshButton) {

        refreshButton.addEventListener(
            "click",
            loadDetectionRecords
        );
    }


    if (closeDetailsButton) {

        closeDetailsButton.addEventListener(
            "click",
            closeDetectionDetails
        );
    }


    if (detailsBackdrop) {

        detailsBackdrop.addEventListener(
            "click",
            closeDetectionDetails
        );
    }


    if (viewMapButton) {

        viewMapButton.addEventListener(
            "click",
            viewSelectedDetectionOnMap
        );
    }


    document.addEventListener(
        "keydown",
        handleDetectionDetailsKeyboard
    );


    await loadDetectionRecords();
}


// ============================================================
// LOAD POTHOLE DETECTIONS FROM FASTAPI
// ============================================================

async function loadDetectionRecords() {

    showRecordsState(
        "loading"
    );


    try {

        const detections =
            await RoadWatchAPI.getDetections();


        if (
            !Array.isArray(
                detections
            )
        ) {

            throw new Error(
                "Invalid detection data received."
            );
        }


        // ====================================================
        // PRODUCTION SAFETY FILTER
        // ====================================================
        //
        // RoadWatchAPI.getDetections() already returns Pothole
        // records only. This additional page-level check keeps
        // the Detection Records page pothole-focused even if
        // the API client changes in a future revision.
        // ====================================================

        detectionRecords =
            detections.filter(
                detection =>
                    isPotholeRecord(
                        detection
                    )
            );


        updateRecordsTotal();


        applyDetectionFilters();


        console.log(
            `Loaded ${detectionRecords.length} pothole detection records.`
        );


    } catch (error) {

        console.error(
            "Failed to load pothole detection records:",
            error
        );


        detectionRecords = [];

        filteredDetectionRecords = [];


        updateRecordsTotal();


        showRecordsState(
            "error",
            error.message
        );
    }
}


// ============================================================
// POTHOLE RECORD CHECK
// ============================================================

function isPotholeRecord(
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
// APPLY SEARCH / FILTER / SORT
// ============================================================

function applyDetectionFilters() {

    const searchInput =
        document.getElementById(
            "records-search"
        );


    const damageFilter =
        document.getElementById(
            "records-damage-filter"
        );


    const sortSelect =
        document.getElementById(
            "records-sort"
        );


    const searchTerm =
        searchInput
            ? searchInput.value
                .trim()
                .toLowerCase()
            : "";


    const damageType =
        damageFilter
            ? damageFilter.value
            : "Pothole";


    const sortMode =
        sortSelect
            ? sortSelect.value
            : "newest";


    filteredDetectionRecords =
        detectionRecords.filter(
            detection => {

                if (
                    !isPotholeRecord(
                        detection
                    )
                ) {

                    return false;
                }


                const type =
                    "Pothole";


                const latitude =
                    String(
                        detection.latitude ??
                        ""
                    );


                const longitude =
                    String(
                        detection.longitude ??
                        ""
                    );


                const id =
                    String(
                        detection.id ??
                        ""
                    );


                const matchesSearch =
                    !searchTerm ||
                    type
                        .toLowerCase()
                        .includes(
                            searchTerm
                        ) ||
                    latitude
                        .toLowerCase()
                        .includes(
                            searchTerm
                        ) ||
                    longitude
                        .toLowerCase()
                        .includes(
                            searchTerm
                        ) ||
                    id
                        .toLowerCase()
                        .includes(
                            searchTerm
                        );


                const matchesDamage =
                    String(
                        damageType ||
                        ""
                    )
                        .trim()
                        .toLowerCase() ===
                    "pothole";


                return (
                    matchesSearch &&
                    matchesDamage
                );
            }
        );


    sortDetectionRecords(
        sortMode
    );


    renderDetectionRecords();
}


// ============================================================
// SORT RECORDS
// ============================================================

function sortDetectionRecords(
    sortMode
) {

    filteredDetectionRecords.sort(
        (a, b) => {

            switch (
                sortMode
            ) {

                case "oldest":

                    return (
                        new Date(
                            a.detected_at
                        ) -
                        new Date(
                            b.detected_at
                        )
                    );


                case "confidence-high":

                    return (
                        Number(
                            b.confidence
                        ) -
                        Number(
                            a.confidence
                        )
                    );


                case "confidence-low":

                    return (
                        Number(
                            a.confidence
                        ) -
                        Number(
                            b.confidence
                        )
                    );


                case "newest":

                default:

                    return (
                        new Date(
                            b.detected_at
                        ) -
                        new Date(
                            a.detected_at
                        )
                    );
            }
        }
    );
}


// ============================================================
// RENDER TABLE
// ============================================================

function renderDetectionRecords() {

    const tableContainer =
        document.getElementById(
            "records-table-container"
        );


    const tableBody =
        document.getElementById(
            "records-table-body"
        );


    const emptyState =
        document.getElementById(
            "records-empty"
        );


    if (!tableBody) {

        return;
    }


    tableBody.innerHTML =
        "";


    updateVisibleRecordCount();


    if (
        filteredDetectionRecords.length ===
        0
    ) {

        if (tableContainer) {

            tableContainer.classList.add(
                "hidden"
            );
        }


        if (emptyState) {

            emptyState.classList.remove(
                "hidden"
            );
        }


        return;
    }


    if (emptyState) {

        emptyState.classList.add(
            "hidden"
        );
    }


    if (tableContainer) {

        tableContainer.classList.remove(
            "hidden"
        );
    }


    filteredDetectionRecords.forEach(
        detection => {

            const row =
                document.createElement(
                    "tr"
                );


            row.innerHTML = `
                <td>

                    <span class="record-id">
                        #${escapeRecordValue(
                            detection.id
                        )}
                    </span>

                </td>


                <td>

                    ${createPotholeBadge()}

                </td>


                <td>

                    ${createConfidenceDisplay(
                        detection.confidence
                    )}

                </td>


                <td>

                    <div class="record-location">

                        <span>
                            ${formatCoordinate(
                                detection.latitude
                            )}
                        </span>

                        <span>
                            ${formatCoordinate(
                                detection.longitude
                            )}
                        </span>

                    </div>

                </td>


                <td>

                    <div class="record-time">

                        <strong>
                            ${formatDetectionDate(
                                detection.detected_at
                            )}
                        </strong>

                        <span>
                            ${formatDetectionTime(
                                detection.detected_at
                            )}
                        </span>

                    </div>

                </td>


                <td>

                    <button
                        type="button"
                        class="record-view-button"
                        data-detection-id="${escapeRecordValue(
                            detection.id
                        )}"
                    >
                        View
                    </button>

                </td>
            `;


            const viewButton =
                row.querySelector(
                    ".record-view-button"
                );


            if (viewButton) {

                viewButton.addEventListener(
                    "click",
                    () => {

                        openDetectionDetails(
                            detection
                        );
                    }
                );
            }


            tableBody.appendChild(
                row
            );
        }
    );


    showRecordsState(
        "table"
    );
}


// ============================================================
// POTHOLE BADGE
// ============================================================

function createPotholeBadge() {

    return `
        <span class="damage-badge damage-pothole">

            <span class="damage-badge-dot"></span>

            Pothole

        </span>
    `;
}


// ============================================================
// CONFIDENCE DISPLAY
// ============================================================

function createConfidenceDisplay(
    confidence
) {

    const value =
        Number(
            confidence
        );


    const safeValue =
        Number.isFinite(
            value
        )
            ? value
            : 0;


    const percentage =
        Math.max(
            0,
            Math.min(
                100,
                safeValue * 100
            )
        );


    let level =
        "low";


    if (
        percentage >= 80
    ) {

        level =
            "high";


    } else if (
        percentage >= 60
    ) {

        level =
            "medium";
    }


    return `
        <div class="record-confidence">

            <div class="confidence-value ${level}">
                ${percentage.toFixed(1)}%
            </div>

            <div class="confidence-bar">

                <span
                    class="${level}"
                    style="width: ${percentage}%"
                ></span>

            </div>

        </div>
    `;
}


// ============================================================
// FORMAT COORDINATE
// ============================================================

function formatCoordinate(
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

        return "--";
    }


    return number.toFixed(
        5
    );
}


// ============================================================
// FORMAT DATE
// ============================================================

function formatDetectionDate(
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

        return "--";
    }


    return date.toLocaleDateString(
        undefined,
        {
            month:
                "short",

            day:
                "numeric",

            year:
                "numeric"
        }
    );
}


// ============================================================
// FORMAT TIME
// ============================================================

function formatDetectionTime(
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

        return "--";
    }


    return date.toLocaleTimeString(
        undefined,
        {
            hour:
                "numeric",

            minute:
                "2-digit"
        }
    );
}


// ============================================================
// OPEN DETECTION DETAILS
// ============================================================

function openDetectionDetails(
    detection
) {

    if (
        !isPotholeRecord(
            detection
        )
    ) {

        return;
    }


    const overlay =
        document.getElementById(
            "record-details-overlay"
        );


    if (!overlay) {

        return;
    }


    selectedDetectionRecord =
        detection;


    setDetailText(
        "detail-id",
        `#${detection.id}`
    );


    setDetailText(
        "detail-damage-type",
        "Pothole"
    );


    const confidence =
        Number(
            detection.confidence
        );


    setDetailText(
        "detail-confidence",

        Number.isFinite(
            confidence
        )
            ? `${(
                confidence *
                100
            ).toFixed(2)}%`
            : "--"
    );


    setDetailText(
        "detail-latitude",
        formatCoordinate(
            detection.latitude
        )
    );


    setDetailText(
        "detail-longitude",
        formatCoordinate(
            detection.longitude
        )
    );


    setDetailText(
        "detail-time",
        `${formatDetectionDate(
            detection.detected_at
        )} at ${formatDetectionTime(
            detection.detected_at
        )}`
    );


    overlay.classList.remove(
        "hidden"
    );


    document.body.classList.add(
        "record-details-open"
    );


    const closeButton =
        document.getElementById(
            "close-record-details"
        );


    if (closeButton) {

        window.setTimeout(
            () => {

                closeButton.focus();

            },
            50
        );
    }
}


// ============================================================
// CLOSE DETECTION DETAILS
// ============================================================

function closeDetectionDetails() {

    const overlay =
        document.getElementById(
            "record-details-overlay"
        );


    if (!overlay) {

        return;
    }


    overlay.classList.add(
        "hidden"
    );


    document.body.classList.remove(
        "record-details-open"
    );


    selectedDetectionRecord =
        null;
}


// ============================================================
// KEYBOARD CONTROLS
// ============================================================

function handleDetectionDetailsKeyboard(
    event
) {

    if (
        event.key !==
        "Escape"
    ) {

        return;
    }


    const overlay =
        document.getElementById(
            "record-details-overlay"
        );


    if (
        overlay &&
        !overlay.classList.contains(
            "hidden"
        )
    ) {

        closeDetectionDetails();
    }
}


// ============================================================
// VIEW SELECTED POTHOLE ON MAP
// ============================================================

function viewSelectedDetectionOnMap() {

    if (
        !selectedDetectionRecord
    ) {

        return;
    }


    const detection =
        selectedDetectionRecord;


    closeDetectionDetails();


    if (
        typeof loadPage ===
        "function"
    ) {

        loadPage(
            "map"
        );


    } else {

        console.warn(
            "loadPage() is not available."
        );


        return;
    }


    // Retained for compatibility if direct map focusing
    // is available in a future RoadWatch map revision.

    window.setTimeout(
        () => {

            if (
                typeof window.focusDetectionOnMap ===
                "function"
            ) {

                window.focusDetectionOnMap(
                    detection
                );
            }

        },
        500
    );
}


// ============================================================
// SET DETAIL TEXT
// ============================================================

function setDetailText(
    elementId,
    value
) {

    const element =
        document.getElementById(
            elementId
        );


    if (!element) {

        return;
    }


    element.textContent =
        value ?? "--";
}


// ============================================================
// UPDATE TOTAL COUNT
// ============================================================

function updateRecordsTotal() {

    const element =
        document.getElementById(
            "records-total-count"
        );


    if (!element) {

        return;
    }


    element.textContent =
        detectionRecords.length;
}


// ============================================================
// UPDATE VISIBLE COUNT
// ============================================================

function updateVisibleRecordCount() {

    const element =
        document.getElementById(
            "records-visible-count"
        );


    if (!element) {

        return;
    }


    const count =
        filteredDetectionRecords.length;


    element.textContent =
        `${count} ${
            count === 1
                ? "record"
                : "records"
        }`;
}


// ============================================================
// PAGE STATES
// ============================================================

function showRecordsState(
    state,
    message = ""
) {

    const loading =
        document.getElementById(
            "records-loading"
        );


    const empty =
        document.getElementById(
            "records-empty"
        );


    const error =
        document.getElementById(
            "records-error"
        );


    const table =
        document.getElementById(
            "records-table-container"
        );


    [
        loading,
        empty,
        error,
        table
    ].forEach(
        element => {

            if (element) {

                element.classList.add(
                    "hidden"
                );
            }
        }
    );


    switch (
        state
    ) {

        case "loading":

            if (loading) {

                loading.classList.remove(
                    "hidden"
                );
            }

            break;


        case "error":

            if (error) {

                error.classList.remove(
                    "hidden"
                );
            }


            const errorMessage =
                document.getElementById(
                    "records-error-message"
                );


            if (errorMessage) {

                errorMessage.textContent =
                    message ||
                    "Please check the RoadWatch API connection.";
            }

            break;


        case "table":

            if (table) {

                table.classList.remove(
                    "hidden"
                );
            }

            break;


        case "empty":

            if (empty) {

                empty.classList.remove(
                    "hidden"
                );
            }

            break;
    }
}


// ============================================================
// HTML ESCAPING
// ============================================================

function escapeRecordValue(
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

