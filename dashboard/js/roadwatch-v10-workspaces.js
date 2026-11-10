/* ROADWATCH / PRISM STUDIO — visual workspace navigation.
 * Existing API, map, records, charts and authentication logic are untouched.
 * This module augments each loaded HTML page with presentational navigation
 * and a small interactive decorative vector object, never synthetic metrics.
 */
(()=>{
'use strict';
const templates={
  'overview-page':{code:'01',overline:'OPERATIONS / REAL-TIME WORKSPACE',name:'Monitoring, at a glance.',subtitle:'Follow your RoadWatch observations from intake to review.',motif:'pulse',links:[['Snapshot','.statistics-grid'],['System health','.system-health-card'],['Recent activity','.recent-detections-card'],['Quick actions','.overview-quick-actions']]},
  'detection-map-page':{code:'02',overline:'GEOSPATIAL / EVIDENCE LAYER',name:'Understand the road.',subtitle:'Explore GPS-linked pothole observations in geographic context.',motif:'map',links:[['Map','.map-container-card'],['Filters','.map-toolbar'],['Selected detection','.selected-detection-card']]},
  'detection-records-page':{code:'03',overline:'DETECTION / EVIDENCE LIBRARY',name:'Every observation counts.',subtitle:'Search, inspect and verify recorded pothole evidence.',motif:'records',links:[['Search & filters','.records-toolbar'],['Records','.records-table-card'],['Record details','.record-details-panel']]},
  'analytics-page':{code:'04',overline:'INTELLIGENCE / MODEL INSIGHTS',name:'Find the patterns.',subtitle:'Read confidence and detection trends from the connected RoadWatch data.',motif:'analytics',links:[['Metrics','.analytics-metrics-grid'],['Visual analysis','.analytics-visual-grid'],['Breakdown','.analytics-breakdown-card']]},
  'activity-page':{code:'05',overline:'OBSERVABILITY / ACTIVITY STREAM',name:'Track the moments.',subtitle:'Follow the sequence of RoadWatch events and monitoring activity.',motif:'activity',links:[['Summary','.activity-summary-grid'],['Timeline','.activity-timeline-card'],['Information','.activity-info-card']]},
  'settings-page':{code:'06',overline:'WORKSPACE / SYSTEM PROFILE',name:'Clarity in every setting.',subtitle:'Review the system configuration and service information.',motif:'settings',links:[['Configuration','.settings-grid'],['System sections','.settings-section'],['System notes','.settings-note']]}
};
const icons={pulse:'M11 54h24l10-19 18 36 18-45 13 28h47',map:'M16 88 48 76 80 89 119 74V24L80 37 48 24 16 36Z M48 24v52 M80 37v52',records:'M41 23h55v75H41z M54 43h28 M54 58h28 M54 73h18',analytics:'M21 87V63h16v24M52 87V43h16v44M83 87V26h16v61',activity:'M22 72h21l12-26 15 42 15-29h33',settings:'M72 25a31 31 0 1 0 0 62a31 31 0 1 0 0-62 M72 44a12 12 0 1 0 0 24a12 12 0 1 0 0-24'};
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
let activeRoot=null;
function buildScene(motif){
 const path=icons[motif]||icons.pulse;
 return `<div class="rw10-diorama" aria-hidden="true"><div class="rw10-diorama__grid"></div><div class="rw10-diorama__orbit orbit-a"></div><div class="rw10-diorama__orbit orbit-b"></div><div class="rw10-diorama__core"><svg viewBox="0 0 144 114" xmlns="http://www.w3.org/2000/svg" fill="none"><path d="${path}" stroke="url(#rw10Gradient)" stroke-width="3.3" stroke-linejoin="round" stroke-linecap="round"/><defs><linearGradient id="rw10Gradient" x1="0" x2="144" y1="0" y2="114"><stop stop-color="#bdfdf0"/><stop offset="1" stop-color="#4cadfa"/></linearGradient></defs></svg></div><span class="rw10-diorama__node node-1"></span><span class="rw10-diorama__node node-2"></span></div>`;
}
function build(root,def){
 if(root.dataset.rw10Mounted)return;
 root.dataset.rw10Mounted='true';
 const deck=document.createElement('section');deck.className='rw10-workspace';deck.setAttribute('aria-label','RoadWatch workspace navigation');
 const nav=def.links.filter(([,selector])=>root.querySelector(selector));
 deck.innerHTML=`<div class="rw10-workspace__copy"><div class="rw10-workspace__eyebrow"><span class="rw10-workspace__dot"></span>${def.overline}</div><h2>${def.name}</h2><p>${def.subtitle}</p><div class="rw10-workspace__nav" role="group" aria-label="Jump to a section">${nav.map(([label,selector],i)=>`<button type="button" data-rw10-jump="${selector}" class="rw10-workspace__jump" aria-label="Jump to ${label}">${String(i+1).padStart(2,'0')} <span>${label}</span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="m2 6 8 0m-3-3 3 3-3 3" stroke="currentColor" fill="none" stroke-width="1.2"/></svg></button>`).join('')}</div></div><div class="rw10-workspace__visual"><span class="rw10-workspace__index">${def.code} / 06</span>${buildScene(def.motif)}<div class="rwf-workspace-lockup" aria-hidden="true"><span class="rwf-workspace-lockup__mark"><img src="assets/branding/emblem-128.webp" width="58" height="58" loading="lazy" alt=""></span><span class="rwf-workspace-lockup__text"><strong>RoadWatch</strong><small>INTELLIGENT ROAD OBSERVATION</small></span></div><span class="rw10-workspace__caption">INTELLIGENT ROAD OBSERVATION</span></div>`;
 root.prepend(deck);
 deck.addEventListener('click',e=>{
   const button=e.target.closest('[data-rw10-jump]');if(!button)return;
   const selector=button.dataset.rw10Jump,target=root.querySelector(selector);
   if(!target)return;
   if(target.classList.contains('hidden')){ // No pretending a hidden details panel is open.
     button.animate?.([{opacity:1},{opacity:.5},{opacity:1}],{duration:320});return;
   }
   target.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});
   deck.querySelectorAll('[data-rw10-jump]').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
 });
 const scene=deck.querySelector('.rw10-diorama');
 if(scene && !reduced.matches){
   deck.addEventListener('pointermove',e=>{
     if(e.pointerType==='touch')return;
     const r=deck.getBoundingClientRect(),x=((e.clientX-r.left)/r.width-.5),y=((e.clientY-r.top)/r.height-.5);
     scene.style.setProperty('--rw10-tilt-x',`${(-y*12).toFixed(2)}deg`);
     scene.style.setProperty('--rw10-tilt-y',`${(x*16).toFixed(2)}deg`);
   });
   deck.addEventListener('pointerleave',()=>{scene.style.setProperty('--rw10-tilt-x','0deg');scene.style.setProperty('--rw10-tilt-y','0deg')});
 }
}
function mount(){
 const content=document.getElementById('page-content');if(!content)return;
 const root=content.querySelector(':scope > .content-container');
 if(!root || root===activeRoot)return;
 activeRoot=root;
 const name=Object.keys(templates).find(c=>root.classList.contains(c));
 if(name)build(root,templates[name]);
}
function init(){const content=document.getElementById('page-content');if(!content)return;new MutationObserver(mount).observe(content,{childList:true});mount();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
