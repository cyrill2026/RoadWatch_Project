// ============================================================
// ROADWATCH — ANALYTICS
// File: js/analytics.js
// Production Scope: Pothole Detection
// ============================================================


// ============================================================
// PAGE STATE
// ============================================================

let damageDistributionChart = null;

let confidenceDistributionChart = null;


// ============================================================
// DOUGHNUT CENTER TEXT PLUGIN
// ============================================================

const roadWatchCenterTextPlugin = {

    id: "roadWatchCenterText",


    afterDatasetsDraw(
        chart,
        args,
        pluginOptions
    ) {

        if (
            chart.config.type !==
            "doughnut"
        ) {

            return;
        }


        const value =
            pluginOptions?.value ?? 0;


        const label =
            pluginOptions?.label ??
            "POTHOLES";


        const metadata =
            chart.getDatasetMeta(
                0
            );


        let centerX =
            (
                chart.chartArea.left +
                chart.chartArea.right
            ) / 2;


        let centerY =
            (
                chart.chartArea.top +
                chart.chartArea.bottom
            ) / 2;


        if (
            metadata &&
            metadata.data &&
            metadata.data.length > 0
        ) {

            const firstArc =
                metadata.data[0];


            if (
                Number.isFinite(
                    firstArc.x
                ) &&
                Number.isFinite(
                    firstArc.y
                )
            ) {

                centerX =
                    firstArc.x;

                centerY =
                    firstArc.y;
            }
        }


        const ctx =
            chart.ctx;


        ctx.save();


        // ====================================================
        // MAIN NUMBER
        // ====================================================

        ctx.textAlign =
            "center";

        ctx.textBaseline =
            "middle";

        ctx.fillStyle =
            getChartPrimaryTextColor();

        ctx.font =
            "700 26px Inter, Arial, sans-serif";


        ctx.fillText(
            String(
                value
            ),
            centerX,
            centerY - 7
        );


        // ====================================================
        // LABEL
        // ====================================================

        ctx.fillStyle =
            getChartTextColor();

        ctx.font =
            "600 9px Inter, Arial, sans-serif";


        ctx.fillText(
            String(
                label
            ).toUpperCase(),
            centerX,
            centerY + 15
        );


        ctx.restore();
    }
};


// ============================================================
// INITIALIZE ANALYTICS
// ============================================================

async function initializeAnalytics() {
    initializeRoadWatchReportExport();

    console.log(
        "Initializing RoadWatch pothole analytics..."
    );


    try {

        const detections =
            await RoadWatchAPI
                .getDetections();


        if (
            !Array.isArray(
                detections
            )
        ) {

            throw new Error(
                "Invalid detection data received."
            );
        }


        const potholeDetections =
            detections.filter(
                detection =>
                    isPotholeAnalyticsDetection(
                        detection
                    )
            );


        updateAnalyticsMetrics(
            potholeDetections
        );


        renderDamageDistributionChart(
            potholeDetections
        );


        renderConfidenceDistributionChart(
            potholeDetections
        );


        renderDamageBreakdown(
            potholeDetections
        );


        console.log(
            `Analytics loaded from ${potholeDetections.length} pothole detections.`
        );


    } catch (error) {

        console.error(
            "Failed to load pothole analytics:",
            error
        );


        showAnalyticsError(
            error.message
        );
    }
}


// ============================================================
// POTHOLE DETECTION CHECK
// ============================================================

function isPotholeAnalyticsDetection(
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
// UPDATE KEY METRICS
// ============================================================

function updateAnalyticsMetrics(
    detections
) {

    const total =
        detections.length;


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


    const averageConfidence =
        confidenceValues.length > 0

            ? confidenceValues.reduce(
                (
                    sum,
                    value
                ) =>
                    sum + value,
                0
            ) /
            confidenceValues.length

            : 0;


    const highConfidence =
        confidenceValues
            .filter(
                value =>
                    value >=
                    0.80
            )
            .length;


    setAnalyticsText(
        "analytics-total",
        total
    );


    setAnalyticsText(
        "analytics-confidence",
        `${(
            averageConfidence *
            100
        ).toFixed(2)}%`
    );


    // Existing HTML ID is retained for compatibility.
    // The Analytics HTML will be relabeled in the next step.

    setAnalyticsText(
        "analytics-most-common",
        "Pothole"
    );


    setAnalyticsText(
        "analytics-high-confidence",
        highConfidence
    );


    setAnalyticsText(
        "analytics-classified-total",
        total
    );
}


// ============================================================
// HIDE LEGACY HTML DOUGHNUT CENTER
// ============================================================

function hideLegacyClassifiedOverlay() {

    const totalElement =
        document.getElementById(
            "analytics-classified-total"
        );


    if (!totalElement) {

        return;
    }


    const parent =
        totalElement.parentElement;


    if (parent) {

        parent.style.display =
            "none";
    }
}


// ============================================================
// POTHOLE DISTRIBUTION CHART
// ============================================================

function renderDamageDistributionChart(
    detections
) {

    const canvas =
        document.getElementById(
            "damage-distribution-chart"
        );


    if (!canvas) {

        return;
    }


    const total =
        detections.length;


    setAnalyticsText(
        "analytics-classified-total",
        total
    );


    hideLegacyClassifiedOverlay();


    if (
        damageDistributionChart
    ) {

        damageDistributionChart
            .destroy();


        damageDistributionChart =
            null;
    }


    damageDistributionChart =
        new Chart(
            canvas,
            {

                type:
                    "doughnut",


                plugins: [

                    roadWatchCenterTextPlugin
                ],


                data: {

                    labels: [

                        "Potholes"
                    ],


                    datasets: [

                        {

                            data: [

                                total
                            ],


                            borderWidth:
                                0,


                            spacing:
                                4
                        }
                    ]
                },


                options: {

                    responsive:
                        true,


                    maintainAspectRatio:
                        false,


                    cutout:
                        "70%",


                    layout: {

                        padding: {

                            top:
                                8,

                            left:
                                8,

                            right:
                                8,

                            bottom:
                                2
                        }
                    },


                    plugins: {

                        roadWatchCenterText: {

                            value:
                                total,

                            label:
                                "POTHOLES"
                        },


                        legend: {

                            position:
                                "bottom",


                            align:
                                "center",


                            labels: {

                                padding:
                                    12,


                                usePointStyle:
                                    true,


                                pointStyle:
                                    "circle",


                                pointStyleWidth:
                                    8,


                                boxWidth:
                                    8,


                                boxHeight:
                                    8,


                                color:
                                    getChartTextColor(),


                                font: {

                                    size:
                                        10
                                }
                            }
                        },


                        tooltip: {

                            callbacks: {

                                label:
                                    function (
                                        context
                                    ) {

                                        const value =
                                            Number(
                                                context.raw
                                            ) || 0;


                                        return (
                                            ` ${value} pothole detection`
                                            +
                                            (
                                                value === 1
                                                    ? ""
                                                    : "s"
                                            )
                                        );
                                    }
                            }
                        }
                    }
                }
            }
        );
}


// ============================================================
// CONFIDENCE DISTRIBUTION CHART
// ============================================================

function renderConfidenceDistributionChart(
    detections
) {

    const canvas =
        document.getElementById(
            "confidence-distribution-chart"
        );


    if (!canvas) {

        return;
    }


    const confidenceRanges = {

        "0–49%":
            0,

        "50–69%":
            0,

        "70–79%":
            0,

        "80–89%":
            0,

        "90–100%":
            0
    };


    detections.forEach(
        detection => {

            const confidence =
                Number(
                    detection.confidence
                ) *
                100;


            if (
                !Number.isFinite(
                    confidence
                )
            ) {

                return;
            }


            if (
                confidence <
                50
            ) {

                confidenceRanges[
                    "0–49%"
                ]++;


            } else if (
                confidence <
                70
            ) {

                confidenceRanges[
                    "50–69%"
                ]++;


            } else if (
                confidence <
                80
            ) {

                confidenceRanges[
                    "70–79%"
                ]++;


            } else if (
                confidence <
                90
            ) {

                confidenceRanges[
                    "80–89%"
                ]++;


            } else {

                confidenceRanges[
                    "90–100%"
                ]++;
            }
        }
    );


    if (
        confidenceDistributionChart
    ) {

        confidenceDistributionChart
            .destroy();


        confidenceDistributionChart =
            null;
    }


    confidenceDistributionChart =
        new Chart(
            canvas,
            {

                type:
                    "bar",


                data: {

                    labels:
                        Object.keys(
                            confidenceRanges
                        ),


                    datasets: [

                        {

                            label:
                                "Pothole Detections",


                            data:
                                Object.values(
                                    confidenceRanges
                                ),


                            borderRadius:
                                7,


                            borderSkipped:
                                false,


                            maxBarThickness:
                                42
                        }
                    ]
                },


                options: {

                    responsive:
                        true,


                    maintainAspectRatio:
                        false,


                    scales: {

                        x: {

                            grid: {

                                display:
                                    false
                            },


                            ticks: {

                                color:
                                    getChartTextColor(),


                                font: {

                                    size:
                                        10
                                }
                            }
                        },


                        y: {

                            beginAtZero:
                                true,


                            ticks: {

                                precision:
                                    0,


                                color:
                                    getChartTextColor(),


                                font: {

                                    size:
                                        10
                                }
                            },


                            grid: {

                                color:
                                    getChartGridColor()
                            }
                        }
                    },


                    plugins: {

                        legend: {

                            display:
                                false
                        },


                        tooltip: {

                            callbacks: {

                                label:
                                    function (
                                        context
                                    ) {

                                        const value =
                                            Number(
                                                context.raw
                                            ) || 0;


                                        return (
                                            ` ${value} pothole detection`
                                            +
                                            (
                                                value === 1
                                                    ? ""
                                                    : "s"
                                            )
                                        );
                                    }
                            }
                        }
                    }
                }
            }
        );
}


// ============================================================
// POTHOLE DETECTION BREAKDOWN
// ============================================================

function renderDamageBreakdown(
    detections
) {

    const container =
        document.getElementById(
            "analytics-breakdown"
        );


    if (!container) {

        return;
    }


    const total =
        detections.length;


    const percentage =
        total > 0
            ? 100
            : 0;


    container.innerHTML = `

        <div
            class="analytics-breakdown-item"
        >

            <div
                class="analytics-breakdown-top"
            >

                <div
                    class="analytics-breakdown-name"
                >

                    <span
                        class="
                            analytics-breakdown-dot
                            analytics-pothole
                        "
                    ></span>

                    <strong>
                        Pothole
                    </strong>

                </div>


                <div
                    class="analytics-breakdown-value"
                >

                    <strong>
                        ${total}
                    </strong>

                    <span>
                        ${percentage.toFixed(1)}%
                    </span>

                </div>

            </div>


            <div
                class="analytics-breakdown-bar"
            >

                <span
                    class="analytics-pothole"
                    style="width: ${percentage}%"
                ></span>

            </div>

        </div>
    `;
}


// ============================================================
// ANALYTICS ERROR
// ============================================================

function showAnalyticsError(
    message
) {

    const breakdown =
        document.getElementById(
            "analytics-breakdown"
        );


    if (breakdown) {

        breakdown.innerHTML = `
            <div
                class="analytics-error"
            >

                Unable to load pothole analytics data.

                <br>

                <span>
                    ${escapeAnalyticsValue(
                        message ||
                        "Please check the API connection."
                    )}
                </span>

            </div>
        `;
    }


    setAnalyticsText(
        "analytics-total",
        "--"
    );


    setAnalyticsText(
        "analytics-confidence",
        "--"
    );


    setAnalyticsText(
        "analytics-most-common",
        "--"
    );


    setAnalyticsText(
        "analytics-high-confidence",
        "--"
    );


    setAnalyticsText(
        "analytics-classified-total",
        "--"
    );
}


// ============================================================
// SET ANALYTICS TEXT
// ============================================================

function setAnalyticsText(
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
// CHART PRIMARY TEXT COLOR
// ============================================================

function getChartPrimaryTextColor() {

    const value =
        getComputedStyle(
            document.documentElement
        )
            .getPropertyValue(
                "--text-primary"
            )
            .trim();


    return value ||
        "#f8fafc";
}


// ============================================================
// CHART TEXT COLOR
// ============================================================

function getChartTextColor() {

    const value =
        getComputedStyle(
            document.documentElement
        )
            .getPropertyValue(
                "--text-secondary"
            )
            .trim();


    return value ||
        "#94a3b8";
}


// ============================================================
// CHART GRID COLOR
// ============================================================

function getChartGridColor() {

    const value =
        getComputedStyle(
            document.documentElement
        )
            .getPropertyValue(
                "--border-color"
            )
            .trim();


    return value ||
        "rgba(255,255,255,0.08)";
}


// ============================================================
// HTML ESCAPING
// ============================================================

function escapeAnalyticsValue(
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


// PDF reporting uses the backend's PDF endpoint and its actual database data.
function initializeRoadWatchReportExport() {
    const button = document.getElementById("export-pothole-pdf");
    if (!button || button.dataset.bound === "true") return;
    button.dataset.bound = "true";
    button.addEventListener("click", async () => {
        if (button.disabled) return;
        const message = document.getElementById("analytics-export-message");
        button.disabled = true;
        button.textContent = "Preparing PDF...";
        if (message) message.textContent = "Generating monitoring report...";
        try {
            await RoadWatchAPI.downloadPotholeReport();
            if (message) message.textContent = "PDF download started.";
        } catch (error) {
            console.error("RoadWatch PDF export failed:", error);
            if (message) message.textContent = error.message;
        } finally {
            button.disabled = false;
            button.textContent = "Export PDF";
        }
    });
}
