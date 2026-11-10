/* ROADWATCH — PRECISION IN MOTION / v22
   Deliberate, clearly visible scroll reveals and responsive ambience.
   Does not mutate records, backend state, map geometry, or user input values.
   All content remains accessible without JavaScript/reduced-motion support.
 */
(()=>{'use strict';
 if(window.RoadWatchPrecisionMotion)return;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 const finePointer=window.matchMedia('(hover:hover) and (pointer:fine)');
 const tracked=new Set(),built=new WeakSet(),seenTitles=new WeakSet();
 let io=null,outer=null,frame=null,iframe=false,frameId=0,mutation=null,lastScroll=0,scrollDir='down';
 let pointerX=80,pointerY=24,pointerRAF=0,targetX=80,targetY=24;
 const selectors=[
   '#login-gate .rw19-discover',
   '#login-gate .rw19-discover__card',
   '#login-gate .rv-about-cards article',
   '#login-gate .rws-about-feature',
   '#login-gate .rw18-experience__mini',
   '.vh-pillar','.vh-section-head','.vh-intel-copy','.vh-intel-graphic',
   '.vh-process-panel','.vh-platform-tabs','.vh-platform-text','.vh-platform-picture',
   '.rw18-experience__mini','.rw18-scenario',
   '#page-content .rw10-workspace__nav',
   '#page-content .rws-module__steps',
   '#page-content .overview-header',
   '#page-content .records-page-header',
   '#page-content .map-page-header',
   '#page-content .analytics-page-header',
   '#page-content .activity-page-header',
   '#page-content .settings-page-header',
   '#page-content .rw21-section-head',
   '#page-content .rw21-map-intelligence__header',
   '#page-content .rw21-map-intelligence__foot',
   '#page-content .rw21-map-controls',
   '#page-content .rw21-flow > div',
   '#page-content .rw-sub-section-head',
   '#page-content .rw-sub-selection',
   '#page-content .rw-sub-summary-card',
   '#page-content .rw21-report-metrics > *',
   '#page-content .rw21-sync__metrics > *',
   '#page-content .rw21-sync-recent__item'
 ].join(',');
 const titles=[
  '#login-gate .rv-story-copy h2','#login-gate .rv-login-form-panel h1',
  '.vh-section-head h2','.vh-intel-copy h2','.rw18-experience h2',
  '#page-content .rw10-workspace h2','#page-content .map-page-header h1',
  '#page-content .records-page-header h1','#page-content .analytics-page-header h1',
  '#page-content .activity-page-header h1','#page-content .rw21-hero h1',
  '#page-content .rw21-section-head h2',
  '#page-content .rw-sub-section-head h2'
 ].join(',');
 const lifts=[
  '#page-content .stat-card',
  '#page-content .dashboard-card:not(.map-container-card):not(.overview-map-card)',
  '#page-content .rw21-metric','#page-content .rw21-panel',
  '#page-content .analytics-chart-card','#page-content .activity-summary-card',
  '#page-content .settings-card','#page-content .rw-sub-plan',
  '#page-content .rw-sub-summary-card',
  '.vh-pillar','.rw19-discover__card'
 ].join(',');
 const disallow='.leaflet-container,.leaflet-pane,.leaflet-control,.map-container-card,.overview-map-card,.rw-map-panel,.records-table tbody,.records-table tr,canvas,svg,input,select,textarea,[role="dialog"]';
 function excluded(el){return !el.isConnected||el.matches(disallow)||!!el.closest(disallow)||!!el.querySelector?.('.leaflet-container,.roadwatch-map,#overview-map');}
 function elementRect(el){const r=el.getBoundingClientRect();if(!iframe||!frame)return r;const fr=frame.getBoundingClientRect();return {top:r.top+fr.top,bottom:r.bottom+fr.top};}
 function visibility(el){const b=elementRect(el),h=iframe&&outer?outer.innerHeight:innerHeight;return b.bottom>h*.08&&b.top<h*.93;}
 function reveal(el,visible){
  if(!el.isConnected)return;
  const previous=el.dataset.rw22Visible;
  // v26: no scroll-out re-arm or repeated fading of the same content.
  if(previous==='true'||!visible)return;
  el.dataset.rw22Visible='true';
  io?.unobserve(el);
  el.dataset.rw22Direction=scrollDir;
 }
 function register(root=document){
  if(!root?.querySelectorAll)return;
  let index=0;
  for(const el of root.querySelectorAll(selectors)){
   if(excluded(el)||built.has(el))continue;
   built.add(el);tracked.add(el);el.classList.add('rw22-reveal');
   el.style.setProperty('--r22-delay',`${Math.min((index++%4)*90,270)}ms`);
   if(reduced.matches){reveal(el,true);continue;}
   if(iframe){reveal(el,visibility(el));}else io?.observe(el);
  }
  for(const el of root.querySelectorAll(titles)){
   if(excluded(el)||seenTitles.has(el))continue;
   seenTitles.add(el);
   el.classList.add('rw22-title-accent');
   if(reduced.matches||visibility(el))el.classList.add('rw22-title-visible');
   else if(io)io.observe(el);
  }
  for(const el of root.querySelectorAll(lifts)){
   if(excluded(el))continue;
   el.classList.add('rw22-lift');
  }
 }
 function scan(){
  for(const el of tracked){
   if(!el.isConnected){tracked.delete(el);io?.unobserve(el);continue;}
   if(iframe||!io)reveal(el,visibility(el));
  }
  for(const title of document.querySelectorAll('.rw22-title-accent')){
   if(visibility(title))title.classList.add('rw22-title-visible');
   // Titles remain visible once seen: no repeated shimmer/fade.
  }
 }
 function scrollAmount(){
  if(iframe&&outer)return outer.scrollY||0;
  if(document.querySelector('#login-gate:not([hidden])'))return document.getElementById('login-gate').scrollTop;
  return window.scrollY||0;
 }
 function frameTick(){
  frameId=0;
  const n=scrollAmount();if(Math.abs(n-lastScroll)>3)scrollDir=n<lastScroll?'up':'down';lastScroll=n;
  const scrollRoot=iframe&&outer?outer.document.documentElement:document.querySelector('#login-gate:not([hidden])')||document.documentElement;
  const max=Math.max(1,scrollRoot.scrollHeight-(iframe&&outer?outer.innerHeight:scrollRoot.clientHeight));
  document.documentElement.style.setProperty('--r22-scroll-ratio',String(Math.min(1,Math.max(0,n/max))));
  scan();
 }
 function schedule(){if(!frameId)frameId=requestAnimationFrame(frameTick);}
 function move(e){
  if(reduced.matches||!finePointer.matches||e.pointerType==='touch')return;
  targetX=e.clientX/Math.max(innerWidth,1)*100;targetY=e.clientY/Math.max(innerHeight,1)*100;
  if(!pointerRAF)pointerRAF=requestAnimationFrame(pointerTick);
 }
 function pointerTick(){
  pointerRAF=0;pointerX+=(targetX-pointerX)*.16;pointerY+=(targetY-pointerY)*.16;
  const root=document.documentElement;
  root.style.setProperty('--r22-pointer-x',`${pointerX.toFixed(2)}%`);
  root.style.setProperty('--r22-pointer-y',`${pointerY.toFixed(2)}%`);
  if(Math.abs(pointerX-targetX)+Math.abs(pointerY-targetY)>1)pointerRAF=requestAnimationFrame(pointerTick);
 }
 function bridge(){
  if(window===window.parent)return;
  try{const f=window.frameElement;if(f?.id==='rw-home-frame'){frame=f;outer=window.parent;iframe=true;outer.addEventListener('scroll',schedule,{passive:true});outer.addEventListener('resize',schedule,{passive:true});}}
  catch(_){/* independent iframe still supports native reveal */}
 }
 function init(){
  bridge();
  const atmosphere=document.createElement('div');atmosphere.className='rw22-atmosphere';atmosphere.setAttribute('aria-hidden','true');document.body.prepend(atmosphere);
  if('IntersectionObserver'in window&&!iframe){
   io=new IntersectionObserver(entries=>{
    for(const e of entries){
     if(e.target.classList.contains('rw22-title-accent')&&e.isIntersecting){e.target.classList.add('rw22-title-visible');io?.unobserve(e.target);}
     if(tracked.has(e.target))reveal(e.target,e.isIntersecting);
    }
   },{threshold:0.08,rootMargin:'-4% 0px -6% 0px'});
  }
  register(document);
  document.documentElement.classList.add('rw22-ready');
  const root=document.querySelector('#page-content')||document.body;
  mutation=new MutationObserver(records=>{
   if(!records.some(r=>r.addedNodes.length))return;
   if(window.__rw22Queued)return;
   window.__rw22Queued=true;
   requestAnimationFrame(()=>{window.__rw22Queued=false;register(document);schedule();});
  });
  mutation.observe(root,{childList:true,subtree:true});
  const gate=document.getElementById('login-gate');gate?.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule,{passive:true});
  document.addEventListener('pointermove',move,{passive:true});
  reduced.addEventListener?.('change',()=>{for(const el of tracked)reveal(el,true);scan();});
  schedule();
 }
 window.RoadWatchPrecisionMotion={refresh:()=>{register(document);schedule()},stats:()=>({tracked:tracked.size,visible:[...tracked].filter(el=>el.dataset.rw22Visible==='true').length,scrollDirection:scrollDir,iframe})};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
