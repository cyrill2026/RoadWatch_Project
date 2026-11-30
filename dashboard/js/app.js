// ============================================================
// ROADWATCH DASHBOARD APPLICATION
// File: js/app.js
// Production Scope: Pothole Detection
// ============================================================


// ============================================================
// PREVENT DUPLICATE APPLICATION INITIALIZATION
// ============================================================

if (!window.__roadWatchDashboardInitialized) {

    window.__roadWatchDashboardInitialized = true;

    document.addEventListener(
        "DOMContentLoaded",
        initializeApplication
    );
}


// ============================================================
// APPLICATION STATE
// ============================================================

let currentPageRequest = 0;
// v27.1: distinguish the actual YOLO workspace from the Overview route.
window.RoadWatchDashboardBuild = "v27.2-image-video-fixed";


// ============================================================
// INITIALIZE APPLICATION
// ============================================================

async function initializeApplication() {

    console.log("RoadWatch Dashboard starting...");
    const authenticated = await RoadWatchAuth.initialize();
    if (!authenticated) return;


    // ========================================================
    // LOAD GLOBAL COMPONENTS
    // ========================================================

    // Top navigation is rendered in navbar.html; the sidebar is intentionally retired.


    await loadComponent(
        "navbar-container",
        "components/navbar.html"
    );


    // ========================================================
    // INITIALIZE GLOBAL CONTROLS
    // ========================================================

    initializeNavigation();

    // Mobile uses a swipeable horizontal top navigation instead of a sidebar.

    initializeRefreshButton();
    RoadWatchAuth.attachAccountMenu();


    // ========================================================
    // DETERMINE INITIAL PAGE
    // ========================================================

    // Begin at Home after authentication. Other pages remain reachable through nav.
    const requestedPage = location.hash.slice(1).trim();
    const initialPage = getPageFileName(requestedPage) ? requestedPage : "home";
    if (location.hash !== `#${initialPage}`) {
        history.replaceState(null, "", `${location.pathname}${location.search}#${initialPage}`);
    }


    setActiveNavigation(
        initialPage
    );


    await loadPage(
        initialPage
    );


    console.log(
        "RoadWatch Dashboard initialized."
    );
}


// ============================================================
// LOAD HTML COMPONENT
// ============================================================
//
// Cache is disabled during development so updated component
// files are immediately reflected in the browser.
// ============================================================

async function loadComponent(
    containerId,
    componentPath
) {

    const container =
        document.getElementById(
            containerId
        );


    if (!container) {

        console.error(
            `Container not found: ${containerId}`
        );

        return;
    }


    try {

        const response = await fetch(componentPath, { cache: "no-store" });


        if (!response.ok) {

            throw new Error(
                `HTTP ${response.status}`
            );
        }


        const html =
            await response.text();


        container.innerHTML =
            html;


    } catch (error) {

        console.error(
            `Failed to load ${componentPath}:`,
            error
        );


        container.innerHTML = `

            <div class="component-error">

                Unable to load dashboard component.

            </div>

        `;
    }
}


// ============================================================
// INITIALIZE SIDEBAR NAVIGATION
// ============================================================

function initializeNavigation() {

    const navigationItems =
        document.querySelectorAll(
            ".nav-item"
        );


    navigationItems.forEach(
        item => {

            item.addEventListener(
                "click",
                async event => {

                    event.preventDefault();


                    const page =
                        item.dataset.page;


                    if (!page) {

                        return;
                    }


                    // ============================================
                    // UPDATE NAVIGATION STATE
                    // ============================================

                    setActiveNavigation(
                        page
                    );


                    // ============================================
                    // UPDATE URL
                    // ============================================

                    history.pushState(
                        null,
                        "",
                        `#${page}`
                    );


                    // ============================================
                    // LOAD PAGE
                    // ============================================

                    await loadPage(
                        page
                    );


                    // ============================================
                    // CLOSE MOBILE SIDEBAR
                    // ============================================

                    const sidebar =
                        document.getElementById(
                            "sidebar-container"
                        );


                    if (
                        sidebar
                        &&
                        window.innerWidth <= 760
                    ) {

                        sidebar.classList.remove(
                            "open"
                        );
                    }
                }
            );
        }
    );
}


// ============================================================
// BROWSER BACK / FORWARD NAVIGATION
// ============================================================

window.addEventListener(
    "popstate",
    async () => {

        const page =
            location.hash
                .replace("#", "")
                .trim()
            ||
            "home";


        setActiveNavigation(
            page
        );


        await loadPage(
            page
        );
    }
);


// ============================================================
// ACTIVE SIDEBAR ITEM
// ============================================================

function setActiveNavigation(
    page
) {

    const navigationItems =
        document.querySelectorAll(
            ".nav-item"
        );


    navigationItems.forEach(item => {
        const active=item.dataset.page===page;
        item.classList.toggle('active',active);
        if(active && (window.innerWidth <= 760 || (item.closest('.rw-topbar-links')?.scrollWidth > item.closest('.rw-topbar-links')?.clientWidth))) {
            requestAnimationFrame(()=>item.scrollIntoView({block:'nearest',inline:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
        }
    });
}


// ============================================================
// LOAD DASHBOARD PAGE
// ============================================================

async function loadPage(
    page
) {
    if (!RoadWatchAuth.authenticated) return;

    const pageContent =
        document.getElementById(
            "page-content"
        );


    if (!pageContent) {

        console.error(
            "Dashboard page-content container not found."
        );

        return;
    }


    // ========================================================
    // REQUEST TRACKING
    // ========================================================

    const requestId =
        ++currentPageRequest;


    // ========================================================
    // PAGE LOADING STATE
    // ========================================================

    // Keep the previous view visible while a fast fetch resolves. If loading
    // takes longer, show skeletons without allowing interaction with stale data.
    const loadingTimer = setTimeout(() => {
        if (requestId === currentPageRequest) {
            pageContent.innerHTML = `<div class="rw-aurora-skeleton" role="status" aria-label="Loading RoadWatch page">
              <div class="rw-sk-title rw-sk"></div><div class="rw-sk-sub rw-sk"></div>
              <div class="rw-sk-grid"><div class="rw-sk-card rw-sk"></div><div class="rw-sk-card rw-sk"></div><div class="rw-sk-card rw-sk"></div></div>
              <div class="rw-sk-large rw-sk"></div></div>`;
        }
    }, 260);

    const pageFilename = getPageFileName(page);
    if (!pageFilename) {
        clearTimeout(loadingTimer);
        if (requestId === currentPageRequest) {
            pageContent.innerHTML = '<div class="component-error" role="alert">This RoadWatch page is not recognized. Please update the dashboard files.</div>';
        }
        return;
    }
    const pagePath = `components/${pageFilename}`;


    try {

        // ====================================================
        // CACHE BUSTER
        // ====================================================

        const response = await fetch(pagePath, { cache: "no-store" });


        if (!response.ok) {

            throw new Error(
                `HTTP ${response.status}`
            );
        }


        const html =
            await response.text();
        clearTimeout(loadingTimer);

        // The YOLO route must never silently render the Overview component.
        if (page === "web-yolo" && !html.includes('id="rw-yolo-page"')) {
            throw new Error("YOLO component missing or stale. Verify components/web-yolo.html in the dashboard folder.");
        }

        // ====================================================
        // IGNORE OUTDATED REQUEST
        // ====================================================

        if (
            requestId !==
            currentPageRequest
        ) {

            return;
        }


        // ====================================================
        // DISPLAY PAGE
        // ====================================================

        const applyNewPage = () => {
            pageContent.innerHTML = html;
            pageContent.dataset.rwPage = page;
            updateNavbar(page);
        };
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const guest = window.RoadWatchGuest?.isGuest?.() || false;
        // v26: Never snapshot/animate the operational workspace.
        // Document View Transitions captured live Leaflet tiles while moving
        // and combined with nested entrance animations to cause flashing.
        // A direct DOM swap also keeps the Map's interaction plane stable.
        applyNewPage();

        if (guest) {
            window.RoadWatchGuest.render(page);
            return;
        }


        // ====================================================
        // PAGE TRANSITION
        // ====================================================

        // ============================================================
// PAGE ANIMATION — v26 STABLE OPERATIONAL ROUTES
// Do not re-animate the entire page or dashboard cards. The one-shot heading
// animation is applied by js/roadwatch-v26-stability.js, outside map containers.

        // ====================================================
        // INITIALIZE PAGE JAVASCRIPT
        // ====================================================

        await initializePageModule(page);
        if (page === 'map' && window.RoadWatchFocus?.pending) {
            const id = window.RoadWatchFocus.pending;
            window.RoadWatchFocus.pending = null;
            if (typeof window.focusDetectionOnMap === 'function') window.focusDetectionOnMap(id);
        }


    } catch (error) {
        clearTimeout(loadingTimer);
        console.error(
            `Failed to load page ${page}:`,
            error
        );


        if (
            requestId !==
            currentPageRequest
        ) {

            return;
        }


        pageContent.innerHTML = `

            <div class="page-loader">

                <p>
                    Unable to load this page.
                </p>

                <small>
                    ${escapeApplicationValue(
                        error.message
                    )}
                </small>

            </div>

        `;
    }
}


// ============================================================
// DASHBOARD PAGE FILE MAPPING
// ============================================================

function getPageFileName(
    page
) {

    const pages = {

        home:
            "home.html",

        overview:
            "overview.html",

        map:
            "detection-map.html",

        detections:
            "detection-records.html",

        analytics:
            "analytics.html",

        activity:
            "activity.html",

        reports: "reports.html",

        sync: "sync-center.html",

        settings:
            "settings.html",

        subscriptions:
            "subscriptions.html",

        "web-yolo": "web-yolo.html",

        "mobile-app": "mobile-app.html"
    };


    // Never fall back to Overview: that hid broken/unrecognized page links.
    return pages[page] || null;
}


// ============================================================
// UPDATE NAVBAR TITLE
// ============================================================

function updateNavbar(
    page
) {

    const titles = {

        home: { breadcrumb: "Explore", title: "Home" },

        overview: {

            breadcrumb:
                "Monitoring",

            title:
                "Overview"
        },


        map: {

            breadcrumb:
                "Monitoring",

            title:
                "Pothole Detection Map"
        },


        detections: {

            breadcrumb:
                "Monitoring",

            title:
                "Detection Records"
        },


        analytics: {

            breadcrumb:
                "Analysis",

            title:
                "Analytics"
        },


        activity: {

            breadcrumb:
                "Analysis",

            title:
                "Activity"
        },


        reports: { breadcrumb: "Analysis", title: "Reports" },
        sync: { breadcrumb: "Monitoring", title: "Sync Center" },
        subscriptions: { breadcrumb: "Explore", title: "Subscriptions" },

        "web-yolo": { breadcrumb: "AI Vision", title: "YOLO Detection" },

        "mobile-app": { breadcrumb: "Explore", title: "Mobile App" },

        settings: {

            breadcrumb:
                "System",

            title:
                "Settings"
        }
    };


    const data =
        titles[page]
        ||
        titles.overview;


    const breadcrumb =
        document.getElementById(
            "navbar-breadcrumb"
        );


    const title =
        document.getElementById(
            "navbar-title"
        );


    if (breadcrumb) {

        breadcrumb.textContent =
            data.breadcrumb;
    }


    if (title) {

        title.textContent =
            data.title;
    }
}


// ============================================================
// INITIALIZE PAGE MODULE
// ============================================================

async function initializePageModule(
    page
) {

    switch (page) {


        // ====================================================
        // OVERVIEW
        // ====================================================

        case "overview":

            if (
                typeof initializeDashboard ===
                "function"
            ) {

                await initializeDashboard();
            }

            break;


        // ====================================================
        // POTHOLE DETECTION MAP
        // ====================================================

        case "map":

            if (
                typeof initializeDetectionMap ===
                "function"
            ) {

                await initializeDetectionMap();
            }

            break;


        // ====================================================
        // DETECTION RECORDS
        // ====================================================

        case "detections":

            if (
                typeof initializeDetections ===
                "function"
            ) {

                await initializeDetections();
            }

            break;


        // ====================================================
        // ANALYTICS
        // ====================================================

        case "analytics":

            if (
                typeof initializeAnalytics ===
                "function"
            ) {

                await initializeAnalytics();
            }

            break;


        // ====================================================
        // ACTIVITY
        // ====================================================

        case "reports":
            if (typeof window.initializeRoadWatchReports === "function") await window.initializeRoadWatchReports();
            break;

        case "sync":
            if (typeof window.initializeRoadWatchSync === "function") await window.initializeRoadWatchSync();
            break;

        case "activity":

            if (
                typeof initializeActivity ===
                "function"
            ) {

                await initializeActivity();
            }

            break;


        // ====================================================
        // SETTINGS
        // ====================================================

        case "web-yolo":
            if (typeof window.initializeRoadWatchWebYOLO === "function") {
                window.initializeRoadWatchWebYOLO();
            } else {
                console.error("RoadWatch YOLO UI script missing: js/roadwatch-web-yolo-v27.js");
                document.querySelector("#rw-yolo-message")?.replaceChildren(
                    document.createTextNode("YOLO interface script did not load. Refresh the dashboard and verify js/roadwatch-web-yolo-v27.js.")
                );
            }
            break;

        case "settings":

            if (
                typeof initializeSettings ===
                "function"
            ) {

                await initializeSettings();
            }

            break;
    }
}


// ============================================================
// MOBILE MENU
// ============================================================

function initializeMobileMenu() {

    const button =
        document.getElementById(
            "mobile-menu-button"
        );


    const sidebar =
        document.getElementById(
            "sidebar-container"
        );


    if (
        !button
        ||
        !sidebar
    ) {

        return;
    }


    button.addEventListener(
        "click",
        () => {

            sidebar.classList.toggle(
                "open"
            );
        }
    );
}


// ============================================================
// GLOBAL REFRESH BUTTON
// ============================================================

function initializeRefreshButton() {

    const button =
        document.getElementById(
            "refresh-dashboard"
        );


    if (!button) {

        return;
    }


    button.addEventListener(
        "click",
        async () => {

            const currentPage =
                location.hash
                    .replace("#", "")
                    .trim()
                ||
                "overview";


            await loadPage(
                currentPage
            );
        }
    );
}


// ============================================================
// HTML ESCAPING
// ============================================================

function escapeApplicationValue(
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

        // ============================================================
// ROADWATCH — VISUAL PAGE ENTRANCE
// ============================================================

function animateRoadWatchPage(container) {
    // Cancel any unfinished entrance on this reused container.
    container.classList.remove("rw-page-enter");

    if (
        window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches
    ) {
        return;
    }

    const panelSelector = [
        ".overview-header",
        ".stat-card",
        ".dashboard-card",
        ".quick-action-card"
    ].join(", ");

    const panels = Array.from(
        container.querySelectorAll(panelSelector)
    ).filter(element => {
        // Animate the outer panel only when cards are nested.
        return !element.parentElement?.closest(panelSelector);
    });

    panels.forEach((panel, index) => {
        panel.style.setProperty(
            "--rw-enter-delay",
            `${Math.min(index * 45, 225)}ms`
        );

        const containsMap =
            panel.matches(".overview-map-card") ||
            panel.querySelector(
                [
                    "#overview-map",
                    "#detection-map",
                    ".leaflet-container",
                    ".overview-leaflet-map"
                ].join(", ")
            );

        panel.classList.toggle(
            "rw-map-panel",
            Boolean(containsMap)
        );

        panel.classList.add("rw-panel-enter");

        // Remove entrance transforms after playback so hover
        // effects and positioned content behave normally.
        panel.addEventListener(
            "animationend",
            event => {
                if (event.target !== panel) {
                    return;
                }

                panel.classList.remove("rw-panel-enter");
            }
        );
    });

    // Restart the page fade when switching pages or refreshing.
    void container.offsetWidth;

    container.classList.add("rw-page-enter");
}

}

