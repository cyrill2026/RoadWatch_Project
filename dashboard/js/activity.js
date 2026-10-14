// ============================================================
// ROADWATCH — ACTIVITY
// File: js/activity.js
// Production Scope: Pothole Detection
// ============================================================


// ============================================================
// INITIALIZE ACTIVITY
// ============================================================

async function initializeActivity() {

    console.log(
        "Initializing RoadWatch pothole activity..."
    );


    const refreshButton =
        document.getElementById(
            "activity-refresh"
        );


    if (refreshButton) {

        refreshButton.onclick =
            async function () {

                refreshButton.classList.add(
                    "is-refreshing"
                );


                try {

                    await loadActivityData();

                } finally {

                    refreshButton.classList.remove(
                        "is-refreshing"
                    );
                }
            };
    }


    await loadActivityData();
}


// ============================================================
// LOAD ACTIVITY DATA
// ============================================================

async function loadActivityData() {

    const timeline =
        document.getElementById(
            "activity-timeline"
        );


    if (!timeline) {

        return;
    }


    timeline.innerHTML = `

        <div class="activity-loading">

            <div class="loader-spinner"></div>

            <span>
                Loading pothole activity...
            </span>

        </div>

    `;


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
        // POTHOLE-ONLY SAFETY FILTER
        // ====================================================

        const potholeDetections =
            detections.filter(
                detection =>
                    isPotholeActivityDetection(
                        detection
                    )
            );


        updateActivitySummary(
            potholeDetections
        );


        renderActivityTimeline(
            potholeDetections
        );


        console.log(
            `Loaded ${potholeDetections.length} pothole activity events.`
        );


    } catch (error) {

        console.error(
            "Failed to load pothole activity:",
            error
        );


        showActivityError(
            error.message
        );
    }
}


// ============================================================
// POTHOLE DETECTION CHECK
// ============================================================

function isPotholeActivityDetection(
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
// UPDATE ACTIVITY SUMMARY
// ============================================================

function updateActivitySummary(
    detections
) {

    const total =
        detections.length;


    const today =
        new Date();


    const todayCount =
        detections.filter(
            detection => {

                if (
                    !detection.detected_at
                ) {

                    return false;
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

                    return false;
                }


                return (

                    date.getFullYear() ===
                        today.getFullYear()

                    &&

                    date.getMonth() ===
                        today.getMonth()

                    &&

                    date.getDate() ===
                        today.getDate()
                );
            }
        ).length;


    const latest =
        detections.length > 0
            ? detections[0]
            : null;


    setActivityText(
        "activity-total",
        total
    );


    setActivityText(
        "activity-today",
        todayCount
    );


    setActivityText(
        "activity-latest",
        latest
            ? formatActivityTime(
                latest.detected_at
            )
            : "None"
    );
}


// ============================================================
// RENDER ACTIVITY TIMELINE
// ============================================================

function renderActivityTimeline(
    detections
) {

    const timeline =
        document.getElementById(
            "activity-timeline"
        );


    if (!timeline) {

        return;
    }


    if (
        detections.length === 0
    ) {

        timeline.innerHTML = `

            <div class="activity-empty">

                <div class="activity-empty-icon">
                    ◉
                </div>

                <strong>
                    No pothole activity yet
                </strong>

                <span>
                    Pothole detection events will appear here
                    when RoadWatch records them.
                </span>

            </div>

        `;


        return;
    }


    timeline.innerHTML =
        detections
            .map(
                (
                    detection,
                    index
                ) =>
                    createActivityItem(
                        detection,
                        index ===
                            detections.length - 1
                    )
            )
            .join("");
}


// ============================================================
// CREATE POTHOLE ACTIVITY ITEM
// ============================================================

function createActivityItem(
    detection,
    isLast
) {

    const confidence =
        Number(
            detection.confidence
        );


    const latitude =
        Number(
            detection.latitude
        );


    const longitude =
        Number(
            detection.longitude
        );


    const confidenceText =
        Number.isFinite(
            confidence
        )

            ? `${(
                confidence * 100
            ).toFixed(1)}%`

            : "--";


    const locationText =
        Number.isFinite(
            latitude
        )
        &&
        Number.isFinite(
            longitude
        )

            ? `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`

            : "Location unavailable";


    return `

        <div
            class="activity-item ${isLast ? "activity-item-last" : ""}"
        >

            <div class="activity-timeline-line">

                <span
                    class="activity-marker activity-pothole"
                ></span>

            </div>


            <div class="activity-content">

                <div class="activity-item-header">

                    <div>

                        <strong>
                            Pothole
                        </strong>


                        <span>
                            Pothole detected
                        </span>

                    </div>


                    <span class="activity-time">

                        ${formatActivityTime(
                            detection.detected_at
                        )}

                    </span>

                </div>


                <div class="activity-details">

                    <div class="activity-detail">

                        <span>
                            CONFIDENCE
                        </span>

                        <strong>
                            ${confidenceText}
                        </strong>

                    </div>


                    <div class="activity-detail">

                        <span>
                            LOCATION
                        </span>

                        <strong>
                            ${escapeActivityValue(
                                locationText
                            )}
                        </strong>

                    </div>


                    <div class="activity-detail">

                        <span>
                            DETECTION ID
                        </span>

                        <strong>
                            #${escapeActivityValue(
                                detection.id
                            )}
                        </strong>

                    </div>

                </div>

            </div>

        </div>

    `;
}


// ============================================================
// FORMAT ACTIVITY TIME
// ============================================================

function formatActivityTime(
    timestamp
) {

    if (!timestamp) {

        return "Unknown time";
    }


    const date =
        new Date(
            timestamp
        );


    if (
        Number.isNaN(
            date.getTime()
        )
    ) {

        return "Unknown time";
    }


    const datePart =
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
        );


    const timePart =
        date.toLocaleTimeString(
            "en-US",
            {
                hour:
                    "numeric",

                minute:
                    "2-digit",

                hour12:
                    true
            }
        );


    return `${datePart} · ${timePart}`;
}


// ============================================================
// SET TEXT
// ============================================================

function setActivityText(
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
        value;
}


// ============================================================
// SHOW ERROR
// ============================================================

function showActivityError(
    message
) {

    const timeline =
        document.getElementById(
            "activity-timeline"
        );


    if (!timeline) {

        return;
    }


    timeline.innerHTML = `

        <div class="activity-error">

            <strong>
                Unable to load pothole activity
            </strong>

            <span>
                ${escapeActivityValue(
                    message
                    ||
                    "Please check the API connection."
                )}
            </span>

        </div>

    `;


    setActivityText(
        "activity-total",
        "--"
    );


    setActivityText(
        "activity-today",
        "--"
    );


    setActivityText(
        "activity-latest",
        "--"
    );
}


// ============================================================
// HTML ESCAPING
// ============================================================

function escapeActivityValue(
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

