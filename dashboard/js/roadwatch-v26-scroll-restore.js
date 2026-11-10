/* RoadWatch v26.4 — SCROLL EXPERIENCE REWORK
 * Replaces the earlier text-bounce-only script. No layout, Leaflet panes,
 * markers, charts, tables, page roots or data values are transformed.
 * Cosmetic effects are one-shot and stay visible; scroll progress is live.
 * Works with GSAP core OR native Web Animations when offline.
 */
(()=>{'use strict';
  if(window.RoadWatchScrollEnhance)return;
  const root=document.getElementById('page-content');if(!root)return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const KEY='rw26s-motion';
  const SURFACES=[
    '.statistics-grid > .stat-card',
    '.analytics-metrics-grid > .analytics-metric-card',
    '.activity-summary-grid > .activity-summary-card',
    '.settings-grid > .settings-card',
    '.quick-actions-grid > .quick-action-card',
    '.dashboard-card:not(.map-container-card):not(.overview-map-card)',
    '.analytics-chart-card',
    '.activity-timeline-card',
    '.records-table-card',
    '.rw21-report-metrics > .rw21-metric',
    '.rw21-sync__metrics > .rw21-metric',
    '.rw21-reports__grid > .rw21-panel',
    '.rw21-sync__grid > .rw21-panel',
    '.rw21-sync__architecture',
    '.rw21-report-table-wrap',
    '.rw10-workspace__nav',
    '.rws-module__steps',
    '.rw-sub-plan',
    '.rw-guest-feature'
  ].join(',');
  const HEADINGS=[
    '.overview-header h1', '.analytics-page-header h1',
    '.activity-page-header h1','.map-page-header h1',
    '.records-page-header h1','.settings-page-header h1',
    '.rw21-page > .rw21-hero h1',
    '.rw10-workspace__copy > h2',
    '.rw-sub-hero__content h1',
    '.rw-guest-hero h1',
    '.rw21-section-head h2',
    '.dashboard-card-header h2',
    '.analytics-card-heading h2',
    '.activity-timeline-header h2',
    '.settings-section-heading h2'
  ].join(',');
  // NOTE: any map wrapper or ancestor with live geographic tiles is excluded.
  const BLOCKED='.leaflet-container,.leaflet-pane,.leaflet-control,.map-container-card,.overview-map-card,.rw-map-panel,#roadwatch-map,#overview-map,[role="dialog"],.record-details-overlay,canvas,svg';
  const live=new Set(),seen=new WeakSet(),headSeen=new WeakSet(),anim=new WeakMap();
  const surfaceObserver='IntersectionObserver' in window?new IntersectionObserver(entries=>{
    for(const entry of entries){if(entry.isIntersecting)enter(entry.target);}
  },{rootMargin:'0px 0px -10% 0px',threshold:.08}):null;
  let intensity='full',frame=0,scanPending=false,entered=0;
  const progress=document.createElement('div');
  progress.className='rw26s-page-progress';progress.setAttribute('aria-hidden','true');
  // Keep the progress bar above page chrome but below dialogs.
  document.body.appendChild(progress);
  document.documentElement.classList.add(KEY);
  const enabled=()=>!reduced.matches&&intensity!=='off';
  const eligible=e=>e instanceof HTMLElement&&e.isConnected&&root.contains(e)&&
    !e.closest(BLOCKED)&&!e.closest('[hidden],.hidden,#login-gate')&&
    !e.querySelector('.leaflet-container,#roadwatch-map,#overview-map')&&
    !e.matches('form,button,a,select,input,textarea');
  const duration=n=>n*(intensity==='calm'?.7:1);
  function removeAnim(el){let a=anim.get(el);if(a)try{a.kill?.();a.cancel?.();}catch(_){}anim.delete(el);}
  function fadeTrail(el){const beam=el.querySelector(':scope > .rw26s-beam');
    const wash=el.querySelector(':scope > .rw26s-wash');if(!beam)return;
    if(!enabled()){beam.style.opacity='0';beam.style.transform='scaleX(1)';if(wash)wash.style.opacity='0';return;}
    removeAnim(beam);
    if(window.gsap?.timeline){
      const t=window.gsap.timeline({defaults:{overwrite:'auto'}});
      t.fromTo(beam,{scaleX:0,opacity:0},{scaleX:1,opacity:1,duration:duration(.78),ease:'power2.out'})
       .to(beam,{opacity:.12,duration:duration(.60),ease:'sine.out'});
      anim.set(beam,t);
      if(wash){removeAnim(wash);
        const w=window.gsap.timeline();
        w.fromTo(wash,{opacity:0,backgroundPosition:'100% 50%'},{opacity:.80,backgroundPosition:'20% 50%',duration:duration(.80),ease:'power2.out'})
         .to(wash,{opacity:0,backgroundPosition:'0% 50%',duration:duration(.48),ease:'sine.out'});
        anim.set(wash,w);
      }
    }else if(beam.animate){
      const a=beam.animate([
        {transform:'scaleX(0)',opacity:0},
        {transform:'scaleX(1)',opacity:1,offset:.6},
        {transform:'scaleX(1)',opacity:.12}
      ],{duration:Math.round(duration(1380)),easing:'cubic-bezier(.16,1,.3,1)',fill:'forwards'});
      anim.set(beam,a);
      if(wash){removeAnim(wash);
        const w=wash.animate([
          {opacity:0,backgroundPosition:'100% 50%'},
          {opacity:.8,backgroundPosition:'20% 50%',offset:.60},
          {opacity:0,backgroundPosition:'0% 50%'}
        ],{duration:Math.round(duration(1280)),easing:'ease-out'});
        anim.set(wash,w);
      }
    }
  }
  function enter(el){
    surfaceObserver?.unobserve(el);
    if(seen.has(el)||!el.isConnected)return;
    seen.add(el);entered++;
    if(el.dataset.rw26sType==='surface'){
      el.classList.add('rw26s-entered');
      fadeTrail(el);
    }else if(el.dataset.rw26sType==='heading'){
      el.classList.add('rw26s-heading-seen');
      // Clip/mask reveal. No vertical displacement, bouncing or re-hiding.
      if(!enabled())return;
      if(window.gsap?.fromTo){
        let t=window.gsap.fromTo(el,{clipPath:'inset(0 100% 0 0)'},{
          clipPath:'inset(0 0% 0 0)',duration:duration(.85),ease:'power3.out',
          overwrite:'auto',onComplete:()=>window.gsap.set(el,{clearProps:'clipPath'}),
          onInterrupt:()=>window.gsap.set(el,{clearProps:'clipPath'})});
        anim.set(el,t);
      }else if(el.animate){
        const a=el.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)'}],
          {duration:Math.round(duration(850)),easing:'cubic-bezier(.16,1,.3,1)'});
        anim.set(el,a);
      }
    }
  }
  function makeSurface(el){
    if(!eligible(el)||seen.has(el)||live.has(el))return;
    // Older CSS safety rules keep these surfaces in place: only child lighting moves.
    const beam=document.createElement('span');beam.className='rw26s-beam';beam.setAttribute('aria-hidden','true');
    el.appendChild(beam);
    const wash=document.createElement('span');wash.className='rw26s-wash';wash.setAttribute('aria-hidden','true');
    el.appendChild(wash);
    el.classList.add('rw26s-surface');el.dataset.rw26sType='surface';
    live.add(el);
    if(surfaceObserver)surfaceObserver.observe(el);else enter(el);
  }
  function makeHeading(el){
    if(!eligible(el)||headSeen.has(el)||live.has(el))return;
    headSeen.add(el);live.add(el);
    el.dataset.rw26sType='heading';el.classList.add('rw26s-heading');
    if(surfaceObserver)surfaceObserver.observe(el);else enter(el);
  }
  function scan(){
    scanPending=false;
    for(const el of [...live])if(!el.isConnected){live.delete(el);surfaceObserver?.unobserve(el);}
    root.querySelectorAll(SURFACES).forEach(makeSurface);
    root.querySelectorAll(HEADINGS).forEach(makeHeading);
    updateProgress();
  }
  function queueScan(){if(scanPending)return;scanPending=true;requestAnimationFrame(scan);}
  function updateProgress(){
    const gate=document.getElementById('login-gate');
    if(!enabled()||(gate&&!gate.hidden)){progress.style.transform='scaleX(0)';return;}
    const doc=document.documentElement;
    const range=Math.max(0,doc.scrollHeight-innerHeight);
    const progressValue=range>0?Math.max(0,Math.min(1,(scrollY||doc.scrollTop)/range)):0;
    progress.style.transform=`scaleX(${progressValue.toFixed(4)})`;
  }
  function onScroll(){if(frame)return;frame=requestAnimationFrame(()=>{frame=0;updateProgress();});}
  new MutationObserver(records=>{
    if(records.some(r=>[...r.addedNodes,...r.removedNodes].some(n=>
      n.nodeType===1 && !(n.classList?.contains('rw26s-beam')||n.classList?.contains('rw26s-wash')))))queueScan();
  }).observe(root,{subtree:true,childList:true});
  function setMode(next){
    if(!['full','calm','off'].includes(next))return intensity;
    intensity=next;
    if(!enabled()){
      for(const el of live){removeAnim(el);if(el.dataset.rw26sType==='heading'){
        el.style.removeProperty('clip-path');
      }else{
        const beam=el.querySelector(':scope > .rw26s-beam');if(beam){removeAnim(beam);beam.style.opacity='0';}
        const wash=el.querySelector(':scope > .rw26s-wash');if(wash){removeAnim(wash);wash.style.opacity='0';}
      }}
    }
    updateProgress();return intensity;
  }
  reduced.addEventListener?.('change',()=>setMode(intensity));
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',onScroll,{passive:true});
  window.addEventListener('pageshow',queueScan,{passive:true});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',queueScan,{once:true});else queueScan();
  window.RoadWatchScrollEnhance={version:'v26-cinematic-scroll-2',
    get engine(){return window.gsap?.version?'GSAP '+window.gsap.version:'Web Animations fallback';},
    stats:()=>({engine:window.gsap?.version?'GSAP '+window.gsap.version:'Web Animations fallback',
      mode:intensity,entered,tracked:live.size,
      wheelZoom:'Enabled for Overview and Detection maps'}),
    setMode,refresh:queueScan,
    notes:'No bounce: once-only mask reveals + card light sweeps + live scroll progress. Leaflet remains untransformed.'};
})();
