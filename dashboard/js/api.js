// ============================================================
// ROADWATCH — API SERVICE
// File: js/api.js
// ============================================================

const RoadWatchAPI = {

    // ========================================================
// CONFIGURATION
// ========================================================

// The web dashboard runs on the same laptop as FastAPI.
// Use localhost so the dashboard does not depend on the
// laptop's changing Wi-Fi or hotspot IP address.

baseURL: "http://127.0.0.1:8000",


    // ========================================================
    // PRODUCTION DETECTION TARGET
    // ========================================================

    productionDamageType:
        "Pothole",


    // ========================================================
    // GENERIC REQUEST
    // ========================================================

    async request(
        endpoint,
        options = {}
    ) {
        if (window.RoadWatchGuest?.isGuest?.()) {
            throw new Error('Guest access is presentation-only. Sign in to view live RoadWatch data.');
        }

        const response = await fetch(
            `${this.baseURL}${endpoint}`,
            {
                ...options,
                credentials: "include",

                headers: {

                    "Accept":
                        "application/json",

                    ...(options.body
                        ? {
                            "Content-Type":
                                "application/json"
                        }
                        : {}),

                    ...(options.headers || {})
                }
            }
        );


        if (response.status === 401 && typeof RoadWatchAuth !== "undefined") { RoadWatchAuth.expire(); }
        if (!response.ok) {

            throw new Error(
                `API request failed: `
                + `${response.status} `
                + `${response.statusText}`
            );
        }


        return await response.json();
    },


    // ========================================================
    // API HEALTH CHECK
    // ========================================================

    async checkConnection() {

        try {

            const data =
                await this.request(
                    "/"
                );


            return {

                connected:
                    true,

                data:
                    data
            };


        } catch (error) {

            console.error(
                "RoadWatch API connection failed:",
                error
            );


            return {

                connected:
                    false,

                error:
                    error
            };
        }
    },


    // ========================================================
    // CHECK PRODUCTION POTHOLE DETECTION
    // ========================================================

    isProductionDetection(
        detection
    ) {

        if (
            !detection
        ) {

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
            this.productionDamageType
                .toLowerCase()
        );
    },


    // ========================================================
    // GET ALL PRODUCTION DETECTIONS
    // ========================================================
    //
    // FastAPI may still contain historical records belonging
    // to the original four-class development model.
    //
    // The finalized RoadWatch production scope is Pothole only,
    // so the dashboard intentionally exposes only Pothole
    // detection records.
    // ========================================================

    async getDetections() {

        const detections =
            await this.request(
                "/detections"
            );


        if (
            !Array.isArray(
                detections
            )
        ) {

            return [];
        }


        return detections.filter(
            detection =>
                this.isProductionDetection(
                    detection
                )
        );
    },


    // ========================================================
    // GET BACKEND STATISTICS
    // ========================================================
    //
    // Kept for compatibility with existing dashboard modules.
    // We will migrate user-facing statistics to pothole-only
    // calculations during the page cleanup.
    // ========================================================

    async getStatistics() {

        return await this.request(
            "/detections/statistics"
        );
    },


    // ========================================================
    // DELETE A SINGLE DETECTION BY DATABASE ID
    // Requires FastAPI DELETE /detections/{id}.
    // Never silently treat an unsupported endpoint as success.
    // ========================================================

    async deleteDetection(id) {
        if (window.RoadWatchGuest?.isGuest?.()) throw new Error('Sign in as an administrator to perform this action.');
        const numericId = Number(id);
        if (!Number.isSafeInteger(numericId) || numericId <= 0) {
            throw new Error("Invalid detection ID; deletion cancelled.");
        }

        const response = await fetch(
            `${this.baseURL}/detections/${numericId}`,
            { method: "DELETE", credentials: "include", headers: { Accept: "application/json" } }
        );

        if (!response.ok) {
            throw new Error(`Delete failed (HTTP ${response.status}). Check the FastAPI delete endpoint and authorization.`);
        }

        // DELETE endpoints commonly respond 204 No Content.
        if (response.status === 204) return true;
        const body = await response.text();
        if (!body) return true;
        const result = JSON.parse(body);
        if (result && (result.success === false || result.deleted === false)) {
            throw new Error("Backend did not confirm deletion.");
        }
        return true;
    },

    // Change a pothole's verification status in PostgreSQL.
    async updateDetectionStatus(id, verificationStatus) {
        if (window.RoadWatchGuest?.isGuest?.()) throw new Error('Sign in as an administrator to perform this action.');
        const numericId = Number(id);
        const valid = ["Unverified", "Verified", "Resolved"];
        if (!Number.isSafeInteger(numericId) || numericId <= 0 ||
            !valid.includes(verificationStatus)) {
            throw new Error("Invalid pothole ID or verification status.");
        }
        return await this.request(
            `/detections/${numericId}/status`,
            {
                method: "PATCH",
                body: JSON.stringify({ verification_status: verificationStatus })
            }
        );
    },

    // Download the PDF response directly; it is NOT a JSON endpoint.
    async downloadPotholeReport() {
        if (window.RoadWatchGuest?.isGuest?.()) throw new Error('Sign in as an administrator to perform this action.');
        const response = await fetch(`${this.baseURL}/reports/potholes.pdf`, {
            headers: { Accept: "application/pdf" }, credentials: "include"
        });
        if (!response.ok) {
            throw new Error(`PDF export failed (HTTP ${response.status}).`);
        }
        const blob = await response.blob();
        if (blob.size === 0) throw new Error("The PDF report is empty.");
        const objectURL = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = objectURL;
        link.download = `RoadWatch_Pothole_Report_${new Date().toISOString().slice(0,10)}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(objectURL), 60000);
    },

    // ========================================================
    // CREATE DETECTION
    // ========================================================

    async createDetection({
        damageType,
        confidence,
        latitude,
        longitude
    }) {
        if (window.RoadWatchGuest?.isGuest?.()) throw new Error('Guest mode cannot create records.');

        return await this.request(
            "/detections",
            {
                method:
                    "POST",

                body:
                    JSON.stringify(
                        {
                            damage_type:
                                damageType,

                            confidence:
                                confidence,

                            latitude:
                                latitude,

                            longitude:
                                longitude
                        }
                    )
            }
        );
    }
};


// ============================================================
// API STATUS HELPER
// ============================================================

async function updateAPIStatus() {
    if(window.RoadWatchGuest?.isGuest?.())return;

    const statusElement =
        document.getElementById(
            "api-status"
        );


    if (!statusElement) {

        return;
    }


    const result =
        await RoadWatchAPI
            .checkConnection();


    if (
        result.connected
    ) {

        statusElement.innerHTML = `
            <span class="status-dot"></span>

            <span>
                API Connected
            </span>
        `;


        statusElement.classList.remove(
            "api-offline"
        );


        statusElement.classList.add(
            "api-online"
        );


    } else {

        statusElement.innerHTML = `
            <span class="status-dot"></span>

            <span>
                API Offline
            </span>
        `;


        statusElement.classList.remove(
            "api-online"
        );


        statusElement.classList.add(
            "api-offline"
        );
    }
}

