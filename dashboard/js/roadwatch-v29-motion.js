/* RoadWatch v29 | Bidirectional Motion Studio
 * Visual-only enhancement. Does not modify API, Leaflet, datasets, auth,
 * canvas, geospatial containers, route roots, or detection components.
 * The scroll animation REVERSES on leaving the viewport and REPLAYS on return.
 * Uses GSAP when available for tactile interaction; CSS/WAAPI otherwise.
 */
(()=>{'use strict';
 if(window.RoadWatchMotion29)return;
 const doc=document,html=doc.documentElement;
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const pointer=matchMedia('(hover: hover) and (pointer: fine)');
 const root=doc.getElementById('page-content');
 const gate=doc.getElementById('login-gate');
 const inHome=!!doc.querySelector('.vh-hero') && !gate;
 const frame=(()=>{try{return window.frameElement?.id==='rw-home-frame'?window.frameElement:null;}catch(_){return null;}})();
 const outer=frame?window.parent:window;
 const blocked='.leaflet-container,.leaflet-pane,.leaflet-control,.leaflet-marker-pane,.leaflet-tile-pane,.leaflet-overlay-pane,.roadwatch-map,.overview-leaflet-map,#overview-map,#detection-map,#roadwatch-map,.map-container-card,.overview-map-card,.rw-map-panel,.rw-map-surface,.map-toolbar,.record-details-overlay,[role="dialog"],canvas,svg,[hidden],.hidden';
 const LOGIN_REVEALS=[
  '.rv-story-copy .rv-kicker','.rv-story-copy h2','.rv-story-copy p',
  '.rw-login-card .rw-login-brand','.rw-login-card > h1','.rw-login-yolo-spotlight',
  '.rw15-chapters__intro > h2','.rw15-chapters__intro > p',
  '.rw15-chapters__experience','.rw16-lab__intro','.rw16-lab__visual-head',
  '.rws-about-heading > *','.rws-about-feature',
  '.rv-about-head > *','.rv-about-cards > article',
  '.rws-architecture-head','.rws-architecture-flow > div',
  '.rws-questions-grid > div','.rws-accordions > details',
  '.rv-workflow-inner > div','.rv-workflow-steps > div',
  '.rwf-login-brand-strip__inner',
  '[data-rw-showcase="login"] .rw-showcase-heading'
 ].join(',');
 const HOME_REVEALS=[
  '.vh-hero-copy h1','.vh-hero-copy > p','.vh-hero-copy .vh-kicker',
  '.rw-web-yolo-home h2','.rw-web-yolo-home p',
  '.vh-section-head > *','.vh-pillar','.vh-intel-copy > *',
  '.vh-process-steps','.vh-process-panel .vh-process-description',
  '.vh-platform-tabs','.vh-platform-text > *',
  '.vh-final-grid h2','.vh-final-grid p',
  '.rws-home-about-heading > *','.rws-home-about-card',
  '.rw-web-yolo-home-step','.rwf-brand-story__bottom > *',
  '.rw28-feature-light','.rw28-live-caption'
 ].join(',');
 const DASH_REVEALS=[
  '.overview-header h1','.analytics-page-header h1','.activity-page-header h1',
  '.map-page-header h1','.records-page-header h1','.settings-page-header h1',
  '.dashboard-card-header h2','.dashboard-card-header h3',
  '.analytics-card-heading','.settings-section-heading','.activity-timeline-header',
  '.rw10-workspace__copy h1','.rw10-workspace__copy h2','.rw10-workspace__copy p',
  '.rw28-yolo-head h1','.rw28-yolo-head p',
  '.rw-yolo-side-card h2','.rw-yolo-side-card h3',
  '.stat-card .stat-card-top','.stat-card .stat-value-row',
  '.analytics-metric-card .analytics-metric-top',
  '.quick-action-card .quick-action-text',
  '.rw21-page .rw21-hero h1','.rw21-page .rw21-panel h2',
  '.rw21-report-table-wrap h2','.rw21-sync__architecture h2',
  '.activity-summary-card .activity-summary-top',
  '.rw-yolo-results-list .rw-yolo-result'
 ].join(',');
 const LOGIN_CARDS=[
  '.rv-about-cards article','.rw-login-card','.rw-login-yolo-spotlight','.rw-guest-entry',
  '.rw15-chapters__experience','.rw15-chapters__steps button',
  '.rw16-lab__features span','.rw16-lab__timeline button',
  '.rws-about-feature','.rws-accordions details','.rws-architecture-flow > div',
  '.rv-workflow-steps > div','.rw19-discover__card',
  '.rwf-login-brand-strip__inner'
 ].join(',');
 const HOME_CARDS=[
  '.vh-pillar','.rw-web-yolo-home-step','.rw-web-yolo-home-steps',
  '.rws-home-about-card','.vh-process-step','.vh-platform-tabs button',
  '.vh-web-cards > div','.rws-mini-road','.rw15-chapters__steps button',
  '.rw28-feature-light','.rw-web-yolo-home-tags span'
 ].join(',');
 const DASH_CARDS=[
  '.stat-card','.analytics-metric-card','.activity-summary-card','.quick-action-card',
  '.settings-card','.activity-info-card','.analytics-chart-card','.analytics-breakdown-card',
  '.rw-yolo-main','.rw-yolo-side-card','.rw-yolo-model-spec',
  '.rw21-panel','.rw21-metric','.rw-sub-plan',
  '.dashboard-card:not(.overview-map-card):not(.map-container-card)',
  '.rw-guest-feature','.rw10-workspace__jump'
 ].join(',');
 const BUTTONS=[
  '#login-gate .rw-login-submit','#login-gate .rw-guest-entry-button',
  '#login-gate .rw17-explore-shortcuts button',
  '#login-gate .rw15-chapters__links button',
  '.vh-primary','.rw-web-yolo-home-cta','.vh-platform-tabs button',
  '.vh-process-step','#page-content .rw-yolo-detect-button',
  '#page-content .rw-yolo-primary','#page-content .rw-yolo-secondary',
  '#page-content .quick-action-card','.rw-topbar-links .nav-item'
 ].join(',');
 const targets=new Set(),cards=new Set(),buttonSet=new WeakSet();
 const seenTarget=new WeakSet(),seenCard=new WeakSet();
 const state={scans:0,active:0,reentries:0,hovered:0,mode:'full',frame:0,scrollFrame:0,observer:null};
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 let scheduled=false, last=0, direction='down';
 const allowed=(el)=>el instanceof HTMLElement&&el.isConnected&&!el.closest(blocked)&&!el.querySelector('.leaflet-container,#overview-map,#detection-map,#roadwatch-map')&&
   !el.matches('input,textarea,select,canvas,svg,iframe,[role="dialog"]');
 const motion=()=>!media.matches&&state.mode!=='off'&&!(doc.visibilityState==='hidden');
 function sampleDirection(){const current=frame?outer.scrollY:(gate&&!gate.hidden?gate.scrollTop:window.scrollY);if(Math.abs(current-last)>1)direction=current<last?'up':'down';last=current;}
 function viewRect(el){let r=el.getBoundingClientRect();if(frame){const fr=frame.getBoundingClientRect();return {top:r.top+fr.top,bottom:r.bottom+fr.top, height:r.height, high:outer.innerHeight,low:0};}if(gate&&gate.contains(el)){const gr=gate.getBoundingClientRect();return {top:r.top-gr.top,bottom:r.bottom-gr.top,height:r.height,high:gate.clientHeight,low:0};}return {top:r.top,bottom:r.bottom,height:r.height,high:innerHeight,low:0};}
 // Reversal is direction-aware: elements leaving from top or bottom un-arm;
 // returning from either direction plays the same smooth return transition.
 function syncOne(el){if(!el.isConnected){targets.delete(el);return;}const r=viewRect(el);const margin=Math.min(86,r.high*.10);
   const inView=r.bottom>margin&&r.top<r.high-margin;
   const was=el.classList.contains('rw29-in');
   if(inView===was)return;
   if(inView){el.dataset.rw29From=direction;el.classList.add('rw29-in');state.reentries++;}
   else{el.classList.remove('rw29-in');el.dataset.rw29From=direction;}
 }
 function updateProgress(){const el=doc.getElementById('rw29-progress');if(!el)return;
  let s=0,max=0;
  if(frame){const main=outer.document.documentElement;s=outer.scrollY;max=main.scrollHeight-outer.innerHeight;}
  else if(gate&&!gate.hidden){s=gate.scrollTop;max=gate.scrollHeight-gate.clientHeight;}
  else{s=window.scrollY;max=html.scrollHeight-innerHeight;}
  el.style.transform=`scaleX(${clamp(max>0?s/max:0,0,1).toFixed(4)})`;
 }
 function sync(){scheduled=false;sampleDirection();if(!motion()){for(const el of targets)el.classList.add('rw29-in');updateProgress();return;}
  let count=0;for(const el of targets){syncOne(el);if(el.classList.contains('rw29-in'))count++;}state.active=count;updateProgress();}
 function requestSync(){if(scheduled)return;scheduled=true;requestAnimationFrame(sync);}
 function addTarget(el,i){if(!allowed(el)||seenTarget.has(el))return;
  seenTarget.add(el);targets.add(el);el.classList.add('rw29-reveal');
  el.style.setProperty('--rw29-delay',`${Math.min(3,i%4)*65}ms`);
 }
 function addCard(el){if(!allowed(el)||seenCard.has(el))return;
  seenCard.add(el);cards.add(el);el.classList.add('rw29-card');
  if(getComputedStyle(el).position==='static')el.style.position='relative';
  const overlay=doc.createElement('span');overlay.className='rw29-card-light';overlay.setAttribute('aria-hidden','true');el.appendChild(overlay);
  const rail=doc.createElement('span');rail.className='rw29-edge';rail.setAttribute('aria-hidden','true');el.appendChild(rail);
  if(!pointer.matches||media.matches)return;
  // ONE animation frame per hovered element, no timer or continuous GSAP ticker.
  let x=50,y=50,frameId=0;
  el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect();x=clamp((e.clientX-r.left)/Math.max(1,r.width)*100,0,100);y=clamp((e.clientY-r.top)/Math.max(1,r.height)*100,0,100);
    if(frameId)return;frameId=requestAnimationFrame(()=>{frameId=0;el.style.setProperty('--rw29-x',x+'%');el.style.setProperty('--rw29-y',y+'%');});},{passive:true});
  el.addEventListener('pointerenter',()=>{if(!motion())return;state.hovered++;el.classList.add('rw29-hover');
    const art=el.querySelector('.stat-icon,.quick-action-icon,.analytics-metric-icon,.activity-summary-icon,.quick-action-arrow,.rw-login-yolo-icon');
    if(art&&!art.closest('.leaflet-container')){if(window.gsap?.to)window.gsap.to(art,{x:4,y:-3,rotation:4,duration:.34,ease:'power3.out',overwrite:'auto'});else art.classList.add('rw29-icon-pop');}
  },{passive:true});
  el.addEventListener('pointerleave',()=>{el.classList.remove('rw29-hover');
    const art=el.querySelector('.stat-icon,.quick-action-icon,.analytics-metric-icon,.activity-summary-icon,.quick-action-arrow,.rw-login-yolo-icon');
    if(art){if(window.gsap?.to)window.gsap.to(art,{x:0,y:0,rotation:0,duration:.42,ease:'elastic.out(1,.7)',overwrite:'auto'});else art.classList.remove('rw29-icon-pop');}
  },{passive:true});
 }
 function addButton(el){if(!(el instanceof HTMLElement)||buttonSet.has(el)||el.closest(blocked)||el.disabled)return;
  buttonSet.add(el);el.classList.add('rw29-button');
  // Press feedback without changing click/navigation/form behaviors.
  el.addEventListener('pointerdown',()=>{if(!motion()||!pointer.matches)return;
    if(window.gsap?.fromTo)window.gsap.fromTo(el,{scale:.975},{scale:1,duration:.36,ease:'back.out(2.0)',overwrite:'auto',clearProps:'scale'});
    else if(el.animate)el.animate([{scale:.97},{scale:1}],{duration:330,easing:'cubic-bezier(.16,1,.3,1)'});
  },{passive:true});
 }
 function scan(){state.scans++;for(const el of [...targets])if(!el.isConnected)targets.delete(el);for(const el of [...cards])if(!el.isConnected)cards.delete(el);
  const scope=inHome?doc:(gate?doc:root);if(!scope)return;
  const reveals=inHome?HOME_REVEALS:LOGIN_REVEALS+','+DASH_REVEALS;
  scope.querySelectorAll(reveals).forEach((e,i)=>{if((inHome||gate&&gate.contains(e)||root&&root.contains(e)))addTarget(e,i);});
  const cardSel=inHome?HOME_CARDS:LOGIN_CARDS+','+DASH_CARDS;
  scope.querySelectorAll(cardSel).forEach(el=>{if(inHome||gate&&gate.contains(el)||root&&root.contains(el))addCard(el);});
  scope.querySelectorAll(BUTTONS).forEach(addButton);
  doc.querySelectorAll('.rw-topbar-links .nav-item').forEach(addButton);
  // Standby animation: accented heading stays gently illuminated when idle.
  const accents=inHome?'.vh-hero h1 span,.vh-intel-copy h2 em,.rw-web-yolo-home h2 em,.vh-final h2 em':
    '#login-gate .rv-story-copy h2 em,#login-gate .rv-about-head h2 em,#page-content .rw28-yolo-head h1';
  doc.querySelectorAll(accents).forEach(el=>el.classList.add('rw29-idle-type'));
  requestSync();
 }
 function queueScan(){if(state.frame)return;state.frame=requestAnimationFrame(()=>{state.frame=0;scan();});}
 function init(){html.classList.add('rw29-motion-ready');
  let p=doc.getElementById('rw29-progress');if(!p){p=doc.createElement('div');p.id='rw29-progress';p.setAttribute('aria-hidden','true');doc.body.appendChild(p);}
  scan();
  // Same-origin iframe: the parent page scrolls, not the tall Home iframe.
  const scrollTarget=frame?outer:window;
  scrollTarget.addEventListener('scroll',requestSync,{passive:true});
  scrollTarget.addEventListener('resize',requestSync,{passive:true});
  if(gate)gate.addEventListener('scroll',requestSync,{passive:true});
  window.addEventListener('resize',requestSync,{passive:true});
  window.addEventListener('pageshow',requestSync,{passive:true});
  media.addEventListener?.('change',()=>{if(media.matches){html.classList.add('rw29-reduced');targets.forEach(el=>el.classList.add('rw29-in'));}else{html.classList.remove('rw29-reduced');}requestSync();});
  const obsRoot=inHome?doc.body:(root||doc.body);
  const mo=new MutationObserver(records=>{if(records.some(rec=>!rec.target.closest?.(blocked)&&[...rec.addedNodes,...rec.removedNodes].some(n=>n.nodeType===1&&!n.classList?.contains('rw29-card-light')&&!n.classList?.contains('rw29-edge')&&!n.classList?.contains('leaflet-tile')&&!n.classList?.contains('leaflet-marker-icon'))))queueScan();});
  mo.observe(obsRoot,{childList:true,subtree:true});
  if(gate&&root!==gate)mo.observe(gate,{childList:true,subtree:true});
  window.addEventListener('load',queueScan,{once:true});
 }
 window.RoadWatchMotion29={version:'v29-reversible-interactive',get engine(){return window.gsap?.version?'GSAP '+window.gsap.version:'CSS / WAAPI';},
  stats(){return {version:this.version,engine:this.engine,scrollMode:'bidirectional',active:state.active,targets:targets.size,cards:cards.size,reentries:state.reentries,hovered:state.hovered,scrollDirection:direction,iframeBridge:!!frame};},
  refresh:queueScan,setIntensity(level){if(!['full','calm','off'].includes(level))return false;state.mode=level;html.dataset.rw29Intensity=level;requestSync();return true;}};
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
