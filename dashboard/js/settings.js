// ============================================================
// ROADWATCH — SETTINGS
// File: js/settings.js
// ============================================================


// ============================================================
// INITIALIZE SETTINGS
// ============================================================

async function initializeSettings() {

    console.log(
        "Initializing RoadWatch Settings..."
    );


    const apiUrlElement =
        document.getElementById(
            "settings-api-url"
        );


    const apiStatusElement =
        document.getElementById(
            "settings-api-status"
        );


    const apiIndicator =
        document.getElementById(
            "settings-api-indicator"
        );


    // ========================================================
    // DISPLAY API URL
    // ========================================================

    if (apiUrlElement) {

        apiUrlElement.textContent =
            RoadWatchAPI.baseURL;
    }


    // ========================================================
    // INITIAL API STATE
    // ========================================================

    if (apiStatusElement) {

        apiStatusElement.textContent =
            "Checking connection...";
    }


    if (apiIndicator) {

        apiIndicator.classList.remove(
            "api-online",
            "api-offline"
        );

        apiIndicator.innerHTML = `
            <span
                class="settings-indicator-dot"
            ></span>

            <span>
                Checking
            </span>
        `;
    }


    // ========================================================
    // CHECK API CONNECTION
    // ========================================================

    try {

        const result =
            await RoadWatchAPI.checkConnection();


        if (result.connected) {

            // ==================================================
            // API CONNECTED
            // ==================================================

            if (apiStatusElement) {

                apiStatusElement.textContent =
                    "Connection established";
            }


            if (apiIndicator) {

                apiIndicator.classList.remove(
                    "api-offline"
                );

                apiIndicator.classList.add(
                    "api-online"
                );

                apiIndicator.innerHTML = `
                    <span
                        class="settings-indicator-dot"
                    ></span>

                    <span>
                        Connected
                    </span>
                `;
            }


        } else {

            // ==================================================
            // API OFFLINE
            // ==================================================

            if (apiStatusElement) {

                apiStatusElement.textContent =
                    "Unable to reach API service";
            }


            if (apiIndicator) {

                apiIndicator.classList.remove(
                    "api-online"
                );

                apiIndicator.classList.add(
                    "api-offline"
                );

                apiIndicator.innerHTML = `
                    <span
                        class="settings-indicator-dot"
                    ></span>

                    <span>
                        Offline
                    </span>
                `;
            }
        }


    } catch (error) {

        console.error(
            "Settings API check failed:",
            error
        );


        if (apiStatusElement) {

            apiStatusElement.textContent =
                "Connection check failed";
        }


        if (apiIndicator) {

            apiIndicator.classList.remove(
                "api-online"
            );

            apiIndicator.classList.add(
                "api-offline"
            );

            apiIndicator.innerHTML = `
                <span
                    class="settings-indicator-dot"
                ></span>

                <span>
                    Offline
                </span>
            `;
        }
    }


    console.log(
        "RoadWatch Settings initialized."
    );
}

