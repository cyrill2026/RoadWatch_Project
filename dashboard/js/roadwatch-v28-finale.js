/* RoadWatch v28: carefully scoped visual enhancement, no geographic map or data-root transforms. */
(()=>{'use strict';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const login=document.getElementById('login-gate');
  const page=document.getElementById('page-content');
  if(!login||!page)return;
  // Login information is an independent scroll area: observe inside it, not the document viewport.
  const seen=new WeakSet();
  const loginObserver=!reduced&&'IntersectionObserver'in window?new IntersectionObserver(entries=>{
    for(const e of entries){if(!e.isIntersecting)continue;e.target.classList.add('rw28-entered');loginObserver.unobserve(e.target);}
  },{root:login,rootMargin:'0px 0px -10% 0px',threshold:.1}):null;
  function addSurface(el,observe=false){
    if(!el||seen.has(el))return;seen.add(el);el.classList.add('rw28-spotlight-in');
    if(observe&&loginObserver)loginObserver.observe(el);else el.classList.add('rw28-entered');
    if(reduced||!window.matchMedia('(hover:hover) and (pointer:fine)').matches)return;
    let frame=0;el.addEventListener('pointermove',event=>{
      if(frame)return;
      frame=requestAnimationFrame(()=>{frame=0;const r=el.getBoundingClientRect();el.style.setProperty('--rw28-x',`${(event.clientX-r.left)/r.width*100}%`);el.style.setProperty('--rw28-y',`${(event.clientY-r.top)/r.height*100}%`);});
    },{passive:true});
  }
  function setupLogin(){
    login.querySelectorAll('.rv-about-cards article,.rw-login-yolo-spotlight,.rwf-login-brand-strip__inner,.rws-about-feature').forEach(e=>addSurface(e,true));
    login.querySelectorAll('.rv-about-head,.rw15-chapters__intro,.rws-about-heading').forEach(e=>addSurface(e,true));
  }
  const SKIP='.leaflet-container,.leaflet-pane,.map-container-card,.overview-map-card,.rw-map-panel,canvas,[role="dialog"]';
  function setupDashboard(){
    page.querySelectorAll('.quick-action-card,.rw-yolo-side-card,.rw-yolo-main,.settings-card,.rw21-panel').forEach(el=>{
      if(el.closest(SKIP)||el.querySelector('.leaflet-container'))return;addSurface(el,false);
    });
  }
  const observer=new MutationObserver(()=>{
    if(!page.isConnected)return;
    if(observer._queued)return;observer._queued=true;
    requestAnimationFrame(()=>{observer._queued=false;setupDashboard();});
  });
  observer.observe(page,{childList:true,subtree:false});
  const init=()=>{setupLogin();setupDashboard();};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
  window.RoadWatchFinale={version:'v28-image-only-finale',refresh:init};
})();
