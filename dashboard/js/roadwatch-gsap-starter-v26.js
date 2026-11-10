/* RoadWatch v26 — GSAP beginner-friendly, non-breaking motion layer.
 * Works with GSAP when the library is available; falls back to Web Animations API.
 * Do not animate #page-content, maps, Leaflet panes, chart canvases, or their ancestors.
 * No changes to FastAPI, records, GPS, API calls, or existing component markup.
 */
(()=>{
  'use strict';
  if(window.RoadWatchGSAPStarter)return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer=window.matchMedia('(hover: hover) and (pointer: fine)');
  const cardSelector='#page-content :is(.stat-card,.analytics-metric-card,.activity-summary-card,.quick-action-card,.rw21-metric)';
  const buttonSelector='#page-content button, .rw-topbar-tools button';
  const countersSelector='#total-detections, #total-potholes, #average-confidence';
  const watched=new WeakSet();
  let destroyed=false, pending=false;
  const counterObservers=[];
  const activeAnimations=new WeakMap();
  document.documentElement.classList.add('rw26-gsap-starter');

  function animate(element, motion, duration=.35){
    if(!element||reduced.matches||!element.isConnected)return;
    const previous=activeAnimations.get(element);
    if(previous&&typeof previous.kill==='function')previous.kill();
    if(previous&&typeof previous.cancel==='function')previous.cancel();
    if(window.gsap){
      const tween=window.gsap.to(element,{...motion,duration,ease:'power3.out',overwrite:'auto'});
      activeAnimations.set(element,tween);
      return;
    }
    // Native fallback keeps the site functional with no network connection.
    let frames;
    if(motion.kind==='nav')frames=motion.out
      ? [{transform:'translateY(-3px) scale(1.11)'},{transform:'translateY(0) scale(1)'}]
      : [{transform:'translateY(0) scale(1)'},{transform:'translateY(-3px) scale(1.11)'}];
    else if(motion.kind==='icon')frames=motion.out
      ? [{transform:'translateY(-3px) rotate(4deg)'},{transform:'translateY(0) rotate(0deg)'}]
      : [{transform:'translateY(0) rotate(0deg)'},{transform:'translateY(-3px) rotate(4deg)'}];
    else if(motion.kind==='value')frames=[{transform:'scale(1.12)',filter:'brightness(1.5)'},{transform:'scale(1)',filter:'brightness(1)'}];
    else if(motion.kind==='press')frames=[{transform:'scale(1)'},{transform:'scale(.965)'},{transform:'scale(1)'}];
    else return;
    const animation=element.animate(frames,{duration:Math.round(duration*1000),easing:'cubic-bezier(.25,1,.5,1)'});
    activeAnimations.set(element,animation);
  }
  function hoverIcon(element,out){
    if(!element||!pointer.matches||reduced.matches)return;
    if(window.gsap){
      const previous=activeAnimations.get(element);
      if(previous&&typeof previous.kill==='function')previous.kill();
      const tween=window.gsap.to(element,{
        y:out?0:-3, rotation:out?0:4, scale:out?1:1.08,
        duration:out?.36:.26,ease:'power3.out',overwrite:'auto'
      });
      activeAnimations.set(element,tween);
    }else animate(element,{kind:element.matches('.rw-nav-glyph')?'nav':'icon',out},out?.36:.26);
  }
  function inScope(element){return element&&element.isConnected&&!(element.closest('.leaflet-container,.leaflet-pane,.leaflet-control'))}
  function cardFrom(event){const target=event.target;return target instanceof Element?target.closest(cardSelector):null;}

  document.addEventListener('pointerover',event=>{
    if(!pointer.matches||reduced.matches)return;
    const card=cardFrom(event);
    if(card&&inScope(card)&&!card.contains(event.relatedTarget)){
      card.dataset.rw26Spot='on';
      hoverIcon(card.querySelector('.stat-icon'),false);
    }
    const nav=event.target instanceof Element?event.target.closest('.rw-topbar-links .nav-item'):null;
    if(nav&&!nav.contains(event.relatedTarget))hoverIcon(nav.querySelector('.rw-nav-glyph'),false);
  },{passive:true});
  document.addEventListener('pointerout',event=>{
    if(!pointer.matches)return;
    const card=cardFrom(event);
    if(card&&!card.contains(event.relatedTarget)){
      delete card.dataset.rw26Spot;
      hoverIcon(card.querySelector('.stat-icon'),true);
    }
    const nav=event.target instanceof Element?event.target.closest('.rw-topbar-links .nav-item'):null;
    if(nav&&!nav.contains(event.relatedTarget))hoverIcon(nav.querySelector('.rw-nav-glyph'),true);
  },{passive:true});
  document.addEventListener('pointermove',event=>{
    if(!pointer.matches||reduced.matches)return;
    const card=cardFrom(event);
    if(!card||!inScope(card))return;
    const rect=card.getBoundingClientRect();
    if(rect.width===0||rect.height===0)return;
    card.style.setProperty('--rw26-spot-x',`${Math.round(event.clientX-rect.left)}px`);
    card.style.setProperty('--rw26-spot-y',`${Math.round(event.clientY-rect.top)}px`);
  },{passive:true});
  document.addEventListener('pointerdown',event=>{
    if(reduced.matches||event.button!==0)return;
    const target=event.target instanceof Element?event.target.closest(buttonSelector):null;
    if(!target||target.disabled||!inScope(target))return;
    if(window.gsap){
      const tween=window.gsap.fromTo(target,{scale:1},{scale:.97,duration:.09,ease:'power2.out',overwrite:'auto',
        onComplete:()=>window.gsap.to(target,{scale:1,duration:.23,ease:'back.out(2.0)',overwrite:'auto'})});
      activeAnimations.set(target,tween);
    }else animate(target,{kind:'press'},.28);
  },{passive:true});

  function attachCounters(){
    const container=document.getElementById('page-content');
    if(!container)return;
    for(const element of container.querySelectorAll(countersSelector)){
      if(watched.has(element))continue;
      watched.add(element);
      let last=element.textContent.trim();
      const observer=new MutationObserver(()=>{
        const next=element.textContent.trim();
        if(next===last)return;
        last=next;
        // Animate the label only; never change the server-provided text/data.
        if(!/^\d/.test(next)||!element.isConnected)return;
        if(window.gsap){
          const previous=activeAnimations.get(element);
          if(previous&&typeof previous.kill==='function')previous.kill();
          const tween=window.gsap.fromTo(element,{scale:1.12,filter:'brightness(1.5)'},{scale:1,filter:'brightness(1)',duration:.64,ease:'power3.out',overwrite:'auto'});
          activeAnimations.set(element,tween);
        }else animate(element,{kind:'value'},.64);
      });
      observer.observe(element,{childList:true,characterData:true,subtree:true});
      counterObservers.push(observer);
    }
  }
  function queueAttach(){
    if(pending||destroyed)return;
    pending=true;
    requestAnimationFrame(()=>{pending=false;attachCounters()});
  }
  function init(){
    attachCounters();
    const root=document.getElementById('page-content');
    if(root)new MutationObserver(records=>{
      if(records.some(record=>record.addedNodes.length))queueAttach();
    }).observe(root,{childList:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();

  // Load the official local GSAP build when available. The Windows launcher
  // automatically downloads it on first use. If missing, try the CDN while
  // online, then keep the native Web Animations fallback without blocking UI.
  function addGSAPScript(source, onFail){
    const script=document.createElement('script');
    script.async=true;
    script.src=source;
    script.dataset.roadwatchOptionalGsap='true';
    script.onerror=()=>{ script.remove(); if(typeof onFail==='function')onFail(); };
    document.head.appendChild(script);
  }
  function loadGSAP(){
    if(window.gsap||window.RoadWatchGSAPDisableDownload)return;
    const loadRemote=()=>{
      if(window.gsap||window.RoadWatchGSAPDisableDownload||!navigator.onLine)return;
      addGSAPScript('https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js');
    };
    addGSAPScript('vendor/gsap/gsap.min.js', loadRemote);
  }
  if(document.readyState==='complete')setTimeout(loadGSAP,350);
  else window.addEventListener('load',()=>setTimeout(loadGSAP,350),{once:true});
  window.RoadWatchGSAPStarter={version:'v26-local-gsap-auto-2',
    get engine(){return window.gsap?'GSAP':'Web Animations fallback';},
    refresh:attachCounters,
    disableDownload:()=>{window.RoadWatchGSAPDisableDownload=true;},
    notes:'Motion stays on card lighting, icons, buttons and data labels; map and page roots untouched.'};
})();
