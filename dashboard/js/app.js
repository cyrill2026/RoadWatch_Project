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
    const initialPage = "home";
    history.replaceState(null, "", `${location.pathname}${location.search}#home`);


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

        const cacheBuster =
            Date.now();


        const response =
            await fetch(
                `${componentPath}?v=${cacheBuster}`,
                {
                    cache: "no-store"
                }
            );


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


    navigationItems.forEach(
        item => {

            item.classList.toggle(
                "active",
                item.dataset.page === page
            );
        }
    );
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

    pageContent.innerHTML = `

        <div class="page-loader">

            <div class="loader-spinner"></div>

            <p>
                Loading...
            </p>

        </div>

    `;


    const pagePath =
        `components/${getPageFileName(page)}`;


    try {

        // ====================================================
        // CACHE BUSTER
        // ====================================================

        const cacheBuster =
            Date.now();


        const response =
            await fetch(
                `${pagePath}?v=${cacheBuster}`,
                {
                    cache: "no-store"
                }
            );


        if (!response.ok) {

            throw new Error(
                `HTTP ${response.status}`
            );
        }


        const html =
            await response.text();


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

        pageContent.innerHTML =
            html;


        // ====================================================
        // UPDATE NAVBAR
        // ====================================================

        updateNavbar(
            page
        );


        // ====================================================
        // PAGE TRANSITION
        // ====================================================

        // ============================================================
// PAGE ANIMATION — SELF-CONTAINED
// ============================================================

try {
    pageContent.classList.remove("rw-page-enter");

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    if (!reducedMotion) {
        const panelSelector = [
            ".overview-header",
            ".stat-card",
            ".dashboard-card",
            ".quick-action-card"
        ].join(", ");

        const panels = Array.from(
            pageContent.querySelectorAll(panelSelector)
        ).filter(function (panel) {
            const parent = panel.parentElement;

            return !parent || !parent.closest(panelSelector);
        });

        panels.forEach(function (panel, index) {
            panel.style.setProperty(
                "--rw-enter-delay",
                Math.min(index * 45, 225) + "ms"
            );

            const containsMap =
                panel.matches(".overview-map-card") ||
                Boolean(
                    panel.querySelector(
                        "#overview-map, #detection-map, " +
                        ".leaflet-container, .overview-leaflet-map"
                    )
                );

            panel.classList.toggle(
                "rw-map-panel",
                containsMap
            );

            panel.classList.add("rw-panel-enter");

            function finishEntrance(event) {
                if (event.target !== panel) {
                    return;
                }

                panel.classList.remove("rw-panel-enter");

                panel.removeEventListener(
                    "animationend",
                    finishEntrance
                );
            }

            panel.addEventListener(
                "animationend",
                finishEntrance
            );
        });

        // Restart the entrance animation.
        void pageContent.offsetWidth;

        pageContent.classList.add("rw-page-enter");
    }
} catch (animationError) {
    // An animation problem must not stop the page from loading.
    console.warn(
        "RoadWatch animation skipped:",
        animationError
    );
}


        // ====================================================
        // INITIALIZE PAGE JAVASCRIPT
        // ====================================================

        await initializePageModule(
            page
        );


    } catch (error) {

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

        settings:
            "settings.html",

        subscriptions:
            "subscriptions.html"
    };


    return (
        pages[page]
        ||
        "overview.html"
    );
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


        subscriptions: { breadcrumb: "Explore", title: "Subscriptions" },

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

