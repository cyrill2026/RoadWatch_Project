/* RoadWatch v19 / Precision Experience
 * Accessible presentational overlays on top of the existing synthetic road
 * renderer. No live camera, database, GPS, or model requests are made here.
 */
(()=>{'use strict';
if(window.__RoadWatchV19) return;
window.__RoadWatchV19=true;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const MODE={
 scan:{title:'Surface scanning',desc:'A mobile camera observes the road ahead. The illustrative vision layer highlights the sample pothole and frames its position.',list:['Locate surface defects','Highlight detection evidence','Preview the road-camera workflow'],badge:'POTHOLE DETECTED',coords:'GPS AVAILABLE · DEMO'},
 locate:{title:'GPS-linked evidence',desc:'Each recorded observation can carry location coordinates and a timestamp so road conditions can be inspected on a map.',list:['Attach location context','Link the marker to its observation','Explore the spatial record'],badge:'LOCATION LINKED',coords:'GPS / EXAMPLE LOCATION'},
 network:{title:'Connected monitoring',desc:'A connected workflow turns individual road observations into reviewable records, geographic context, and monitoring insights.',list:['Synchronize available observations','Review evidence in one workspace','Visualize connected locations'],badge:'CONNECTED NETWORK',coords:'PLATFORM / DEMONSTRATION'}
};
function emblem(){return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="10" r="2.2"/></svg>'}
function detectIcon(){return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 22 21H2L12 3Z"/><path d="M12 10v5"/><circle cx="12" cy="18" r=".7" fill="currentColor"/></svg>'}
function monitorIcon(){return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6v10m14-8v8M4 18h16M5 10l6 3 8-5"/><circle cx="5" cy="6" r="2"/><circle cx="11" cy="13" r="2"/><circle cx="19" cy="8" r="2"/></svg>'}
const hudHTML=`<div class="rw19-stage-ui" data-rw19-hud aria-hidden="true">
 <div class="rw19-stage-ui__glow" aria-hidden="true"></div>
 <div class="rw19-detection-label"><span class="rw19-icon">${detectIcon()}</span><div><small>ROAD SURFACE / DEMO</small><strong data-rw19-label>Pothole identified</strong><span data-rw19-label-meta>AI-assisted visual simulation</span></div><span class="rw19-detection-label__live">●</span></div>
 <div class="rw19-gps-label"><span class="rw19-icon">${emblem()}</span><div><small>LOCATION EVIDENCE</small><strong data-rw19-gps>GPS example linked</strong></div></div>
 <div class="rw19-target" data-rw19-target><i></i><i></i><i></i><i></i><span class="rw19-target__pulse"></span></div>
 <div class="rw19-stage-ui__bottom"><span><b>01</b> VISION CAPTURE</span><span><b>02</b> DETECTION</span><span><b>03</b> GEOLOCATION</span></div>
 </div>`;
function mount(root){
 if(root.dataset.rw19Mounted)return;
 root.dataset.rw19Mounted='true';root.dataset.rw19Mode='scan';
 const stage=root.querySelector('[data-rw18-stage]');if(!stage)return;
 const holder=document.createElement('div');holder.innerHTML=hudHTML;const hud=holder.firstElementChild;
 stage.appendChild(hud);
 const scenario=root.querySelector('.rw18-scenario');
 if(scenario){
  scenario.classList.add('rw19-scenario');
  const thumb=document.createElement('div');thumb.className='rw19-scenario__thumbnail';thumb.setAttribute('aria-hidden','true');thumb.innerHTML='<span class="rw19-scenario__road"><i></i><i></i></span><span class="rw19-scenario__hole"></span><span class="rw19-scenario__radar"></span>';
  scenario.prepend(thumb);
  const list=document.createElement('div');list.className='rw19-scenario__features';list.setAttribute('data-rw19-features','');scenario.append(list);
 }
 const displayMode=(mode)=>{
  const data=MODE[mode]||MODE.scan;root.dataset.rw19Mode=mode;
  const name=hud.querySelector('[data-rw19-label]'), meta=hud.querySelector('[data-rw19-label-meta]'),gps=hud.querySelector('[data-rw19-gps]');
  if(name)name.textContent=data.badge;
  if(meta)meta.textContent=mode==='network'?'Connected sample observations':mode==='locate'?'Coordinates illustrated only':'Mobile vision simulation';
  if(gps)gps.textContent=data.coords;
  const list=root.querySelector('[data-rw19-features]');
  if(list)list.replaceChildren(...data.list.map(label=>{
   const el=document.createElement('span');el.textContent=label;return el;
  }));
 };
 displayMode('scan');
 root.querySelectorAll('[data-rw18-mode]').forEach(button=>button.addEventListener('click',()=>displayMode(button.dataset.rw18Mode)));
 let raf=0;
 const updateHud=()=>{
  if(!stage.isConnected)return;
  const canvas=stage.querySelector('[data-rw18-canvas]');const sc=canvas&&window.RoadWatchOrbit?.scenes?.get(canvas);
  const point=sc?.overlayPoints?.hole;
  if(point && Number.isFinite(point.x) && Number.isFinite(point.y)){
   // The HTML reticle and the physical crater share one projected world point.
   // Sizing is derived from the same 3D outline so it cannot drift on hover.
   const width=stage.clientWidth||700,height=stage.clientHeight||530;
   const outline=sc.overlayPoints.box||{width:12,height:10};
   const boxW=Math.max(69,Math.min(152,width*outline.width/100+22));
   const boxH=Math.max(53,Math.min(120,height*outline.height/100+20));
   const x=Math.max((boxW/2+10)/width*100,Math.min((1-(boxW/2+10)/width)*100,point.x));
   const y=Math.max((boxH/2+20)/height*100,Math.min((1-(boxH/2+62)/height)*100,point.y));
   // Set these on the HUD itself: it originally declared its own CSS
   // defaults and unintentionally overrode values inherited from the stage.
   const anchor=stage.querySelector('[data-rw19-hud]')||stage;
   anchor.style.setProperty('--rw19-hole-x',`${x.toFixed(3)}%`);
   anchor.style.setProperty('--rw19-hole-y',`${y.toFixed(3)}%`);
   anchor.style.setProperty('--rw20-target-w',`${boxW.toFixed(1)}px`);
   anchor.style.setProperty('--rw20-target-h',`${boxH.toFixed(1)}px`);
  }
 };
 const canvas=stage.querySelector('[data-rw18-canvas]');
 // Existing 3D scene is mounted by the original renderer after DOMContentLoaded.
 const attach=()=>{
  const sc=canvas&&window.RoadWatchOrbit?.scenes?.get(canvas);
  if(sc){sc.updateHud=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;updateHud()})};updateHud();return true;}
  return false;
 };
 if(!attach()){
  let attempts=0;
  const timer=setInterval(()=>{attempts++;if(attach()||attempts>=30)clearInterval(timer)},150);
 }
}
function readScrollTarget(target){
 const el=document.getElementById(target);
 if(!el)return;
 const gate=document.querySelector('#login-gate:not([hidden])');
 if(gate&&gate.contains(el)){
  const to=el.getBoundingClientRect().top-gate.getBoundingClientRect().top+gate.scrollTop;
  gate.scrollTo({top:to,behavior:reduced.matches?'instant':'smooth'});
 }else el.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});
}
function enhanceLogin(){
 const group=document.querySelector('#login-gate .rw17-explore-shortcuts');
 if(!group||group.dataset.rw19Enhanced)return;
 group.dataset.rw19Enhanced='true';group.classList.add('rw19-discover');
 group.innerHTML=`<div class="rw19-discover__title"><span class="rw19-discover__icon" aria-hidden="true">${monitorIcon()}</span><div><strong>Discover RoadWatch</strong><small>Explore the technology and see how the mobile experience works.</small></div></div>
 <div class="rw19-discover__grid">
 <button type="button" class="rw19-discover__card" data-rw19-scroll="rw15-login-chapters"><span class="rw19-discover__card-icon" aria-hidden="true">▶</span><span><strong>How RoadWatch works</strong><small>Explore the four-stage workflow</small></span><b aria-hidden="true">↗</b></button>
 <button type="button" class="rw19-discover__card" data-rw19-scroll="rw16-login-phone-lab"><span class="rw19-discover__card-icon" aria-hidden="true">▣</span><span><strong>Interactive mobile demo</strong><small>Try scanning and saving a sample</small></span><b aria-hidden="true">↗</b></button>
 </div>`;
 group.addEventListener('click',e=>{const b=e.target.closest('[data-rw19-scroll]');if(b)readScrollTarget(b.dataset.rw19Scroll)});
}
function enhanceAll(){enhanceLogin();document.querySelectorAll('[data-rw18-scene]').forEach(mount)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',enhanceAll,{once:true});else enhanceAll();
// Dynamically rendered app workspaces need unobtrusive progressive decoration.
const content=document.querySelector('#page-content');if(content)new MutationObserver(()=>{
 document.querySelectorAll('[data-rw18-scene]:not([data-rw19-mounted])').forEach(mount);
}).observe(content,{childList:true});
})();
