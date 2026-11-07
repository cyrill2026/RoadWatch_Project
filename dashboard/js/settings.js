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


// Functional local dashboard preferences and server-side account settings.
const RoadWatchPreferences = {
  timer: null,
  accents: {cyan:'#27cfe0',violet:'#9a86fb',mint:'#40d9ad',amber:'#f5bd6a'},
  apply() {
    const selected = localStorage.getItem('rw_theme') || 'cyan';
    document.documentElement.style.setProperty('--rw-user-accent',this.accents[selected] || this.accents.cyan);
    const picker = document.getElementById('rw-theme-select');
    if (picker) picker.value = this.accents[selected] ? selected : 'cyan';
    const refresh = localStorage.getItem('rw_refresh') || '0';
    const select = document.getElementById('rw-refresh-select');
    if (select) select.value = refresh;
    clearInterval(this.timer);
    const ms = Number(refresh);
    if ([30000,60000,300000].includes(ms)) {
      this.timer = setInterval(() => {
        if (!RoadWatchAuth.authenticated || document.hidden ||
            ['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)) return;
        const page = location.hash.slice(1) || 'overview';
        if (page !== 'settings') loadPage(page);
      },ms);
    }
  },
  bind() {
    this.apply();
    document.getElementById('rw-theme-select')?.addEventListener('change', e => {
      localStorage.setItem('rw_theme',e.target.value); this.apply();
    });
    document.getElementById('rw-refresh-select')?.addEventListener('change', e => {
      localStorage.setItem('rw_refresh',e.target.value); this.apply();
    });
    document.getElementById('rw-change-password')?.addEventListener('submit', async e => {
      e.preventDefault();
      const form = e.currentTarget, button = form.querySelector('button');
      const feedback = document.getElementById('rw-password-feedback');
      button.disabled = true; feedback.textContent = 'Updating…';
      try {
        const response = await fetch(`${RoadWatchAPI.baseURL}/auth/change-password`, {
          method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({current_password:form.elements.current_password.value,new_password:form.elements.new_password.value})
        });
        if (!response.ok) {const d = await response.json().catch(()=>({}));throw new Error(d.detail || 'Password update failed');}
        feedback.textContent = 'Password updated successfully.'; form.reset();
      } catch(err) {feedback.textContent = err.message;}
      finally {button.disabled = false;}
    });
  }
};
RoadWatchPreferences.apply();
