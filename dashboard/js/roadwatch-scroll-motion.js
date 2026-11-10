/* RoadWatch Motion Studio v12 — reusable, repeatable scroll reveals.
 * Licensed independently as part of this RoadWatch codebase.
 * Works while scrolling DOWN and UP, in main pages, login, guest previews,
 * and in the tall same-origin Home iframe (where native IO alone sees all
 * of the iframe at once). No API, login, map, or chart logic is modified.
 */
(function(){
  'use strict';
  if (window.RoadWatchScrollMotion) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const rootElement = document.documentElement;
  const MAIN = document.getElementById('page-content');
  const MAX_BATCH = 260;
  const all = new Set();
  const queued = new Set();
  const registration = new WeakSet();
  let observer = null;
  let mutation = null;
  let scanFrame = 0;
  let scrollFrame = 0;
  let lastScroll = window.scrollY || 0;
  let scrollDirection = 'down';
  let iframeMode = false;
  let outerWindow = null;
  let frameNode = null;
  let lastLoginScroll = 0;

  /* Each effect is chosen for content type. Avoid moving elements used for
     geographic coordinates, chart drawing, scrolling table rows, dialogs,
     and edit inputs. Grid parents stay still when child cards animate. */
  const RULES = [
    ['#login-gate .rv-story-copy', 'rise'],
    ['#login-gate .rv-login-vision', 'fade'],
    ['#login-gate .rw-login-card', 'right'],
    ['#login-gate .rwf-login-brand-strip__mark', 'scale'],
    ['#login-gate .rwf-login-brand-strip__copy', 'rise'],
    ['#login-gate .rwf-login-brand-strip__wide', 'fade'],
    ['#login-gate .rv-about-head > *', 'rise'],
    ['#login-gate .rv-about-cards > article', 'rise'],
    ['#login-gate .rws-about-heading > *', 'rise'],
    ['#login-gate .rws-about-feature', 'rise'],
    ['#login-gate .rws-architecture-head', 'rise'],
    ['#login-gate .rws-architecture-flow > div', 'rise'],
    ['#login-gate .rws-questions-grid > div', 'rise'],
    ['#login-gate .rws-accordions details', 'rise'],
    ['#login-gate .rv-workflow-inner > div', 'rise'],
    ['#login-gate .rv-workflow-steps > div', 'rise'],
    ['#login-gate [data-rw-showcase="login"] .rw-showcase-heading', 'rise'],
    ['#login-gate [data-rw-showcase="login"] .rw-showcase-layout', 'fade'],
    ['#login-gate .rv-about-foot', 'fade'],

    ['.rw15-chapters__intro', 'left'],
    ['.rw15-chapters__experience', 'right'],
    ['.rw15-chapters__steps button', 'rise'],
    ['.rw15-chapters__details', 'rise'],
    ['.rw16-lab__intro', 'left'],
    ['.rw16-lab__visual', 'right'],
    ['.rw16-lab__features', 'rise'],
    ['.rw16-lab__timeline', 'rise'],
    // Orbit v18 live digital-road narrative. The WebGL canvas itself is never translated.
    ['.rw18-experience__copy', 'left'],
    ['.rw18-experience__mini', 'rise'],
    ['#page-content .rw18-preference-card', 'rise'],

    // Home cinematic introduction and editorial chapters.
    ['.vh-hero-copy', 'left'],
    ['.vh-hero-visual', 'fade'],
    ['.rwf-brand-story__art', 'scale'],
    ['.rwf-brand-story__bottom > *', 'rise'],
    ['.vh-section-head', 'rise'],
    ['.vh-pillar', 'rise'],
    ['.rws-home-about-heading', 'rise'],
    ['.rws-home-about-card', 'rise'],
    ['.rws-home-clarity', 'rise'],
    ['.vh-intel-copy', 'left'],
    ['.vh-intel-graphic', 'right'],
    ['.vh-process-steps', 'left'],
    ['.vh-process-panel', 'right'],
    ['.vh-platform-tabs', 'rise'],
    ['.vh-platform-text', 'left'],
    ['.vh-platform-picture', 'right'],
    ['.vh-final-grid > *', 'rise'],
    ['.vh-footer', 'fade'],
    ['[data-rw-showcase="home"] .rw-showcase-heading', 'rise'],
    ['[data-rw-showcase="home"] .rw-showcase-layout', 'fade'],

    // Every authenticated monitoring module, with dedicated sections.
    ['#page-content .rw10-workspace__copy', 'left'],
    ['#page-content .rw10-workspace__visual', 'right'],
    ['#page-content .rws-evidence-deck__visual', 'left'],
    ['#page-content .rws-evidence-deck__detail', 'right'],
    ['#page-content .rws-evidence-deck', 'fade'],
    ['#page-content :is(.overview-header,.map-page-header,.records-page-header,.analytics-page-header,.activity-page-header,.settings-page-header)', 'rise'],
    ['#page-content :is(.statistics-grid,.analytics-metrics-grid,.activity-summary-grid,.settings-grid) > *', 'rise'],
    ['#page-content :is(.dashboard-card,.analytics-chart-card,.analytics-breakdown-card,.settings-panel,.settings-card,.activity-timeline-card,.activity-info-card,.recent-detections-card)', 'rise'],
    ['#page-content :is(.records-toolbar,.map-toolbar)', 'fade'],
    ['#page-content .records-page-header > div', 'rise'],
    ['#page-content .records-toolbar > div', 'rise'],
    ['#page-content .records-table-card > .dashboard-card-header', 'rise'],
    ['#page-content .records-visible-count', 'fade'],
    ['#page-content .analytics-card-heading', 'rise'],
    ['#page-content .settings-section-heading', 'rise'],
    ['#page-content .activity-timeline-header', 'rise'],
    ['#page-content .records-table-card', 'fade'],
    ['#page-content .map-container-card > .dashboard-card-header', 'fade'],
    ['#page-content .selected-detection-card:not(.hidden)', 'fade'],
    ['#page-content :is(.rws-module__headline,.rws-module__footer,.rws-module__steps)', 'rise'],

    // Subscriptions, read-only guest presentations.
    ['#page-content .rw-sub-hero__content', 'left'],
    ['#page-content .rw-sub-orbit', 'fade'],
    ['#page-content .rw-sub-section-head', 'rise'],
    ['#page-content .rw-sub-plan', 'rise'],
    ['#page-content .rw-sub-compare', 'fade'],
    ['#page-content .rw-sub-section', 'fade'],
    ['#page-content .rw-guest-hero', 'rise'],
    ['#page-content .rw-guest-feature', 'rise'],
    ['#page-content .rw-guest-end', 'fade']
  ];

  const blockedSelector = [
    '.leaflet-container', '.leaflet-pane', '.leaflet-map-pane', '.leaflet-tile-pane',
    '.leaflet-marker-pane', '.leaflet-control', '.leaflet-marker-icon', '.leaflet-overlay-pane',
    '.record-details-overlay', '.rw-aurora-confirm-layer', '.rw-aurora-toast',
    '.rw-topbar', '.navbar-container', '.records-table tbody', '.records-table tr',
    'canvas', 'svg', 'input', 'textarea', 'select', '[role="dialog"]'
  ].join(',');

  const shouldSkip = el => !el.isConnected || el.closest(blockedSelector) ||
    el.matches('button, a, .hidden, [hidden], .leaflet-container, .map-container-card, .overview-map-card, .rw-map-panel') ||
    Boolean(el.querySelector?.('.roadwatch-map, .leaflet-container, #overview-map, .overview-leaflet-map'));
  const isActive = el => el.classList.contains('rwfx-in');
  const direction = () => scrollDirection;

  function register(el, type, index){
    if (registration.has(el) || all.size >= MAX_BATCH || shouldSkip(el)) return;
    registration.add(el);
    all.add(el);
    el.classList.add('rwfx-item');
    el.dataset.rwfxEffect = type;
    el.style.setProperty('--rwfx-delay', `${Math.min((index % 4) * 62, 186)}ms`);
    // Keep existing hover / transform behavior after the reveal animation.
    if (reduceMotion.matches) { el.classList.add('rwfx-in'); return; }
    if (iframeMode) queued.add(el);
    else observer?.observe(el);
  }

  function discover(root){
    if (!root || reduceMotion.matches) return;
    // Detached nodes from prior routes must not consume the registration budget.
    for (const el of all){
      if (el.isConnected) continue;
      all.delete(el);
      queued.delete(el);
      observer?.unobserve(el);
    }
    const found = new Set();
    for (const [selector, effect] of RULES){
      let index=0;
      for (const el of root.querySelectorAll(selector)){
        if (!found.has(el)) {
          register(el, effect, index);
          found.add(el);
        }
        index++;
      }
    }
    if (iframeMode) syncIframeViewport();
  }

  function setVisible(el, visible){
    if (!el.isConnected || !all.has(el) || !visible) return;
    // v26: A revealed section must never be hidden again on scroll-out.
    // Re-arming the old effect caused continuous flashes at IO boundaries.
    if (!isActive(el)) {
      el.dataset.rwfxDirection = direction();
      el.classList.add('rwfx-in');
      el.classList.remove('rwfx-out');
      observer?.unobserve(el);
      queued.delete(el);
    }
  }

  function setupObserver(){
    if (!('IntersectionObserver' in window)) return;
    observer = new IntersectionObserver(entries=>{
      for(const e of entries) setVisible(e.target, e.isIntersecting);
    }, {threshold:0, rootMargin:'-5% 0px -9% 0px'});
  }

  function mainScroll(){
    const current = window.scrollY || document.documentElement.scrollTop || 0;
    if (Math.abs(current-lastScroll) > 3) scrollDirection=current < lastScroll ? 'up' : 'down';
    lastScroll=current;
    scrollFrame=0;
  }

  function syncIframeViewport(){
    if (!iframeMode || !frameNode || !outerWindow || reduceMotion.matches) return;
    try{
      const rect=frameNode.getBoundingClientRect();
      const low=-rect.top, high=outerWindow.innerHeight-rect.top;
      const margin = Math.min(80,outerWindow.innerHeight*.08);
      for(const el of queued){
        if (!el.isConnected){queued.delete(el); all.delete(el);continue;}
        const box=el.getBoundingClientRect();
        // Tall sections still reveal as they first enter the real viewport.
        const visible=(box.bottom > low + margin && box.top < high - margin);
        setVisible(el,visible);
      }
    }catch(_){ /* Same-origin access is required; see IO fallback below. */ }
  }

  function syncFromOuter(){
    if (!iframeMode || !outerWindow || !frameNode) return;
    try {
      const pos=outerWindow.scrollY || 0;
      if(Math.abs(pos-lastScroll)>3) scrollDirection=pos<lastScroll?'up':'down';
      lastScroll=pos;
      syncIframeViewport();
    } catch(_){}
  }

  function setupHomeBridge(){
    if (window===window.parent) return false;
    try {
      const candidate=window.frameElement;
      if (!candidate || candidate.id!=='rw-home-frame' || !window.parent.document) return false;
      frameNode=candidate; outerWindow=window.parent; iframeMode=true;
      const listener=()=>{
        if(scrollFrame)return;
        scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;syncFromOuter()});
      };
      outerWindow.addEventListener('scroll',listener,{passive:true});
      outerWindow.addEventListener('resize',listener,{passive:true});
      window.addEventListener('resize',listener,{passive:true});
      // Avoid the old one-shot .reveal observer interfering with replay.
      return true;
    } catch (_){return false;}
  }

  function refresh(){
    if (reduceMotion.matches) return;
    // Scan dynamic authenticated routes and any injected card layouts.
    discover(document);
    if(iframeMode) syncIframeViewport();
  }
  function requestRefresh(){
    if(scanFrame) return;
    scanFrame=requestAnimationFrame(()=>{scanFrame=0;refresh()});
  }

  function start(){
    setupHomeBridge();
    setupObserver();
    if(reduceMotion.matches){ rootElement.classList.add('rwfx-reduced'); return; }
    // Arm style only when the engine and its observers are available.
    if(!observer && !iframeMode) return;
    rootElement.classList.add('rwfx-ready');
    discover(document);
    if(MAIN){
      mutation=new MutationObserver(requestRefresh);
      mutation.observe(MAIN,{childList:true,subtree:true});
    }
    if(iframeMode){
      mutation=new MutationObserver(requestRefresh);
      mutation.observe(document.body,{childList:true,subtree:true});
      syncFromOuter();
    } else {
      window.addEventListener('scroll',()=>{
        if (scrollFrame) return;
        scrollFrame=requestAnimationFrame(mainScroll);
      },{passive:true});
      // Login is a fixed, independently scrollable container: window.scrollY
      // remains zero there. Track its direction separately for upward replay.
      const login=document.getElementById('login-gate');
      login?.addEventListener('scroll',()=>{
        const current=login.scrollTop;
        if(Math.abs(current-lastLoginScroll)>3)
          scrollDirection=current<lastLoginScroll?'up':'down';
        lastLoginScroll=current;
      },{passive:true});
    }
    window.addEventListener('load',requestRefresh,{once:true});
    reduceMotion.addEventListener?.('change',()=>{
      if (reduceMotion.matches){rootElement.classList.remove('rwfx-ready');rootElement.classList.add('rwfx-reduced');all.forEach(el=>el.classList.add('rwfx-in'));}
      else {rootElement.classList.remove('rwfx-reduced');rootElement.classList.add('rwfx-ready');refresh();}
    });
  }

  window.RoadWatchScrollMotion={refresh, stats:()=>({registered:all.size,visible:[...all].filter(isActive).length,iframeMode,scrollDirection})};
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',start);
  else start();
})();
