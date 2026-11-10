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

// Selection belongs to the records page; reset when the page is reopened.
let selectedRecordIds = new Set();
let isDeletingRecords = false;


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


    selectedRecordIds.clear();
    const selectAll = document.getElementById("records-select-all");
    if (selectAll) selectAll.addEventListener("change", event => {
        if (event.target.checked) {
            filteredDetectionRecords.forEach(record => {
                const id = Number(record.id);
                if (Number.isSafeInteger(id) && id > 0) selectedRecordIds.add(id);
            });
        } else {
            filteredDetectionRecords.forEach(record => selectedRecordIds.delete(Number(record.id)));
        }
        renderDetectionRecords();
    });
    const deleteSelected = document.getElementById("records-delete-selected");
    if (deleteSelected) deleteSelected.addEventListener("click", deleteSelectedDetectionRecords);

    await loadDetectionRecords();
    if(window.RoadWatchFocus?.recordPending){
      const id=window.RoadWatchFocus.recordPending;
      window.RoadWatchFocus.recordPending=null;
      const record=detectionRecords.find(d=>String(d.id)===String(id));
      if(record)openDetectionDetails(record);
    }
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


        // Discard selections for records that no longer exist.
        const activeIds = new Set(detectionRecords.map(record => Number(record.id)));
        selectedRecordIds.forEach(id => { if (!activeIds.has(id)) selectedRecordIds.delete(id); });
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
        selectedRecordIds.clear();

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
    updateRecordSelectionControls();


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


            const recordId = Number(detection.id);
            const validRecordId = Number.isSafeInteger(recordId) && recordId > 0;
            row.innerHTML = `
                <td>
                    <input type="checkbox" class="record-select-checkbox" aria-label="Select detection ${escapeRecordValue(detection.id)}" ${selectedRecordIds.has(recordId) ? "checked" : ""} ${!validRecordId || isDeletingRecords ? "disabled" : ""}>
                </td>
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
                    <button type="button" class="record-delete-button"
                        ${!validRecordId || isDeletingRecords ? "disabled" : ""}>
                        Delete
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


            const checkbox = row.querySelector(".record-select-checkbox");
            if (checkbox) checkbox.addEventListener("change", event => {
                if (event.target.checked) selectedRecordIds.add(recordId);
                else selectedRecordIds.delete(recordId);
                updateRecordSelectionControls();
            });
            const deleteButton = row.querySelector(".record-delete-button");
            if (deleteButton) deleteButton.addEventListener("click", () => deleteDetectionRecords([recordId]));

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
// SINGLE / BULK SOFT DELETE (EXISTING API)
// ============================================================
function updateRecordSelectionControls() {
    const visibleIds = filteredDetectionRecords.map(r => Number(r.id))
        .filter(id => Number.isSafeInteger(id) && id > 0);
    const selectedVisible = visibleIds.filter(id => selectedRecordIds.has(id)).length;
    const selectAll = document.getElementById("records-select-all");
    if (selectAll) {
        selectAll.checked = visibleIds.length > 0 && selectedVisible === visibleIds.length;
        selectAll.indeterminate = selectedVisible > 0 && selectedVisible < visibleIds.length;
        selectAll.disabled = isDeletingRecords || visibleIds.length === 0;
    }
    const selectedCount = document.getElementById("records-selected-count");
    if (selectedCount) selectedCount.textContent = `${selectedRecordIds.size} selected`;
    const bulkButton = document.getElementById("records-delete-selected");
    if (bulkButton) {
        bulkButton.disabled = isDeletingRecords || selectedRecordIds.size === 0;
        bulkButton.textContent = isDeletingRecords ? "Deleting..." : `Delete Selected (${selectedRecordIds.size})`;
    }
}

async function deleteSelectedDetectionRecords() {
    await deleteDetectionRecords([...selectedRecordIds]);
}

async function deleteDetectionRecords(ids) {
    if (isDeletingRecords) return;
    const validIds = [...new Set(ids.map(Number))]
        .filter(id => Number.isSafeInteger(id) && id > 0);
    if (!validIds.length) return;
    const message = validIds.length === 1
        ? `Delete pothole detection #${validIds[0]}?`
        : `Delete ${validIds.length} selected pothole detections?`;
    const confirmed=window.RWUX?.confirm
        ? await window.RWUX.confirm(`${message} Deleted records will be hidden from the dashboard.`,{title:'Remove detection evidence?',confirmText:validIds.length===1?'Delete record':'Delete selected'})
        : window.confirm(`${message} Deleted records will be hidden from the dashboard.`);
    if(!confirmed)return;

    isDeletingRecords = true;
    updateRecordSelectionControls();
    // Use the same backend endpoint as the pothole map. One failure does not
    // prevent other requested deletions from being attempted.
    const results = await Promise.allSettled(validIds.map(id => RoadWatchAPI.deleteDetection(id)));
    const successful = validIds.filter((id, index) => results[index].status === "fulfilled");
    const failed = validIds.filter((id, index) => results[index].status === "rejected");
    successful.forEach(id => selectedRecordIds.delete(id));
    isDeletingRecords = false;

    // Update in place: filters, search, scroll position and page remain untouched.
    const successfulSet = new Set(successful);
    detectionRecords = detectionRecords.filter(record => !successfulSet.has(Number(record.id)));
    updateRecordsTotal();
    applyDetectionFilters();
    if(successful.length)window.RWUX?.toast(`${successful.length} detection${successful.length===1?'':'s'} removed.`,'success');
    if (failed.length) {
        const firstError = results.find(result => result.status === "rejected");
        window.RWUX?.toast(`${failed.length} removals failed. ${firstError.reason?.message || "Check the backend connection."}`,'error');
    }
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

async function viewSelectedDetectionOnMap(){
    if (!selectedDetectionRecord) return;
    const id=String(selectedDetectionRecord.id);
    closeDetectionDetails();
    window.RoadWatchFocus=window.RoadWatchFocus||{};
    window.RoadWatchFocus.pending=id;
    history.pushState(null,'','#map');
    setActiveNavigation('map');
    await loadPage('map');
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

