/* ROADWATCH SIGNATURE — enhancement behaviors, 2026.
   Only presentation, navigation and existing form-focus. No changes to
   authentication, FastAPI requests, Leaflet, Chart.js, or database actions.
*/
(()=>{
'use strict';
if(window.__roadwatchSignature)return;window.__roadwatchSignature=true;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const pageContent=document.getElementById('page-content');
const contentDefs={
 'overview-page':{
  track:['OBSERVE','MONITOR','INSPECT','REPORT'],eyebrow:'01 / MONITORING OVERVIEW',headline:'From observation to action.',
  copy:'The Overview brings together detection summaries, system health and recent RoadWatch events. Values and statuses are loaded from the live monitoring system.',
  steps:[['Observe','Review the current detection totals and latest observation.'],['Monitor','Check service availability and connected monitoring components.'],['Explore','Move into the map, records or analytics for more context.']],
  buttons:[['View live summary','.statistics-grid'],['Review system health','.system-health-card']],
  note:'The statistics shown on this page come from RoadWatch services, not from this presentation.'
 },
 'detection-map-page':{
  track:['LOCATE','EXPLORE','SELECT','REVIEW'],eyebrow:'02 / GEOGRAPHIC EVIDENCE',headline:'Every marker has a location.',
  copy:'The map places GPS-linked pothole observations in geographic context. Markers depend on recorded coordinates, and the map stays fully interactive.',
  steps:[['Explore','Pan or zoom the map to examine the observation area.'],['Inspect','Select an available marker to review its detail panel.'],['Validate','Compare the location with the associated record before making decisions.']],
  buttons:[['Explore map','.map-container-card'],['Map tools','.map-toolbar']],
  note:'Map tiles can depend on connectivity; the presentation does not add fake locations.'
 },
 'detection-records-page':{
  track:['CAPTURE','IDENTIFY','LOCATE','REVIEW'],eyebrow:'03 / POTHOLE RECORDS',headline:'Evidence, organized for review.',
  copy:'Each available record comes from the RoadWatch service. Search and sort your detections, inspect their details and review the corresponding location information.',
  steps:[['Find','Use search to locate a record by identifier or available location.'],['Compare','Change sort order to review recent or higher-confidence observations.'],['Inspect','Open a real record to examine its details; delete only when intended.']],
  buttons:[['Focus search','#records-search'],['Reset filters','reset-records'],['Jump to records','.records-table-card']],
  note:'No example or fabricated detections have been added to your records table.'
 },
 'analytics-page':{
  track:['COUNT','COMPARE','INTERPRET','VERIFY'],eyebrow:'04 / INTERPRET THE DATA',headline:'Numbers become insight.',
  copy:'Explore confidence summaries and detection patterns generated from the connected dataset. Charts help identify trends but should be interpreted with the available evidence.',
  steps:[['Summary','Read the displayed metrics before examining the charts.'],['Pattern','Use chart groupings to identify meaningful relationships.'],['Context','Compare visual patterns with the source detections and review conditions.']],
  buttons:[['Review metrics','.analytics-metrics-grid'],['Inspect visuals','.analytics-visual-grid']],
  note:'A model confidence score indicates model certainty, not independently verified road severity.'
 },
 'activity-page':{
  track:['LOG','TRACE','REVIEW','FOLLOW UP'],eyebrow:'05 / EVENT VISIBILITY',headline:'Follow the signal.',
  copy:'The activity view makes it easier to follow monitoring events in their recorded sequence, supporting context during reviews and troubleshooting.',
  steps:[['Summarize','Read recent activity totals and their displayed status.'],['Trace','Follow the available event timeline.'],['Investigate','Use the related monitoring pages to examine an event in context.']],
  buttons:[['Event summary','.activity-summary-grid'],['Event timeline','.activity-timeline-card']],
  note:'Displayed events depend on the connected RoadWatch activity source.'
 },
 'settings-page':{
  track:['IDENTIFY','CHECK','REVIEW','DOCUMENT'],eyebrow:'06 / SYSTEM CONFIGURATION',headline:'Know what is connected.',
  copy:'RoadWatch brings a mobile AI capture workflow together with an authenticated web monitoring interface. Review configuration information and system services here.',
  steps:[['Application','Identify the RoadWatch application and its purpose.'],['Services','Review configured API and database information.'],['Administration','Use only the controls already implemented in Settings.']],
  buttons:[['Review configuration','.settings-grid'],['System details','.settings-section']],
  note:'This guide describes existing concepts; it does not change security or service configuration.'
 }
};
const escape=(s)=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
let currentRoot=null,observer=null,shownTable=null;
function animateEntrance(root){
 if(reduce.matches)return;
 const selectors=['.rws-evidence-deck','.records-toolbar','.records-table-card','.statistics-grid','.analytics-metrics-grid','.analytics-visual-grid','.activity-summary-grid','.settings-grid','.map-toolbar','.rw-sub-plans'];
 const all=[...new Set(selectors.flatMap(s=>[...root.querySelectorAll(s)]))].filter(el=>!el.closest('.leaflet-container'));
 all.forEach((el,i)=>{
   el.style.setProperty('--rws-stagger',`${Math.min(i*65,270)}ms`);
   el.classList.add('rws-entrance');
   el.addEventListener('animationend',()=>el.classList.remove('rws-entrance'),{once:true});
 });
}
function changeStep(deck,n){
 const d=JSON.parse(deck.dataset.signatureSteps||'[]');if(!d[n])return;
 deck.querySelectorAll('[data-rws-step]').forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.rwsStep)===n)));
 const title=deck.querySelector('[data-rws-title]'),copy=deck.querySelector('[data-rws-copy]'),idx=deck.querySelector('[data-rws-index]');
 if(title)title.textContent=d[n][0];if(copy)copy.textContent=d[n][1];if(idx)idx.textContent=`0${n+1} / 03`;
 if(!reduce.matches && title?.animate){title.animate([{opacity:.45,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'});}
}
function runAction(root,code){
 if(code==='reset-records'){
   const search=root.querySelector('#records-search');
   const order=root.querySelector('#records-sort');
   if(search && search.value!==''){search.value='';search.dispatchEvent(new Event('input',{bubbles:true}));search.dispatchEvent(new Event('change',{bubbles:true}));}
   if(order && order.value!=='newest'){order.value='newest';order.dispatchEvent(new Event('change',{bubbles:true}));}
   search?.focus();return;
 }
 const target=root.querySelector(code);
 if(!target){return;}
 if(target.matches('input,select,textarea')){target.focus();return;}
 const top=target.getBoundingClientRect().top+scrollY-150;
 window.scrollTo({top:Math.max(0,top),behavior:reduce.matches?'instant':'smooth'});
}
function buildDeck(root,def){
 if(root.querySelector('.rws-evidence-deck'))return;
 const deck=document.createElement('section');
 deck.className='rws-evidence-deck rws-module--'+(root.classList.contains('overview-page')?'overview':root.classList.contains('detection-map-page')?'map':root.classList.contains('detection-records-page')?'records':root.classList.contains('analytics-page')?'analytics':root.classList.contains('activity-page')?'activity':'settings');deck.setAttribute('aria-label','RoadWatch module guide');
 deck.dataset.signatureSteps=JSON.stringify(def.steps);
 deck.innerHTML=`<article class="rws-evidence-deck__visual"><span class="rws-evidence-ambient" aria-hidden="true"></span><span class="rws-eyebrow">${escape(def.eyebrow)}</span><h3>${escape(def.headline)}</h3><p>${escape(def.copy)}</p>
  <div class="rws-evidence-track" aria-label="Module workflow">${def.track.map((v,i)=>`<span>${escape(v)}</span>${i<3?'<i></i>':''}`).join('')}</div>
  <div class="rws-tools">${def.buttons.filter(([,code])=>code==='reset-records'||root.querySelector(code)).map(([label,code])=>`<button type="button" data-rws-action="${escape(code)}">${escape(label)}</button>`).join('')}</div>
  <small class="rws-evidence-note">${escape(def.note)}</small></article>
  <article class="rws-evidence-deck__detail"><div class="rws-evidence-detail-head"><span class="rws-eyebrow">THE REVIEW PROCESS</span><span class="rws-evidence-index" data-rws-index>01 / 03</span></div><h3 data-rws-title>${escape(def.steps[0][0])}</h3><p data-rws-copy>${escape(def.steps[0][1])}</p><div class="rws-subline"></div><div class="rws-evidence-deck__steps" role="group" aria-label="Learn about the three stages">${def.steps.map(([title],i)=>`<button type="button" data-rws-step="${i}" aria-pressed="${i===0}">${String(i+1).padStart(2,'0')} · ${escape(title)}</button>`).join('')}</div></article>`;
 const header=[...root.children].find(el=>el.classList?.contains('records-page-header')||el.classList?.contains('map-page-header')||el.classList?.contains('overview-header')||el.classList?.contains('analytics-page-header')||el.classList?.contains('activity-page-header')||el.classList?.contains('settings-page-header'));
 if(header)header.insertAdjacentElement('afterend',deck);
 else {const workspace=root.querySelector('.rw10-workspace');if(workspace)workspace.insertAdjacentElement('afterend',deck);else root.prepend(deck)}
 deck.addEventListener('click',event=>{
   const step=event.target.closest('button[data-rws-step]');
   if(step){changeStep(deck,Number(step.dataset.rwsStep));return;}
   const action=event.target.closest('button[data-rws-action]');
   if(action)runAction(root,action.dataset.rwsAction);
 });
}
function decorateRows(root){
 const body=root.querySelector('#records-table-body');if(!body||body===shownTable)return;shownTable=body;
 if(reduce.matches)return;
 function decorate(){
   [...body.children].slice(0,9).forEach((row,i)=>{
     if(row.dataset.signatureShown)return;
     row.dataset.signatureShown='1';row.style.setProperty('--rws-stagger',`${i*38}ms`);
     row.classList.add('rws-row-entrance');
     row.addEventListener('animationend',()=>row.classList.remove('rws-row-entrance'),{once:true});
   });
 }
 new MutationObserver(decorate).observe(body,{childList:true});decorate();
}
function mountWorkspace(){
 if(!pageContent)return;
 const root=pageContent.querySelector(':scope > .content-container');
 if(!root || currentRoot===root)return;
 currentRoot=root;shownTable=null;
 const def=Object.entries(contentDefs).find(([name])=>root.classList.contains(name))?.[1];
 if(def)buildDeck(root,def);
 animateEntrance(root);
 if(root.classList.contains('detection-records-page'))decorateRows(root);
}
function handleKeys(event){
 if(event.key!=='/' || event.ctrlKey||event.altKey||event.metaKey||event.target.closest('input,textarea,select,[contenteditable="true"]'))return;
 if(!pageContent?.querySelector('.detection-records-page'))return;
 const input=pageContent.querySelector('#records-search');if(input){event.preventDefault();input.focus();}
}
function enhancePointers(event){
 if(event.pointerType!=='mouse'||reduce.matches)return;
 const target=event.target.closest('#page-content button,.rw-topbar button,.rws-tools button');
 if(!target)return;
 const rect=target.getBoundingClientRect();if(!rect.width||!rect.height)return;
 target.style.setProperty('--rws-touch-x',`${(event.clientX-rect.left).toFixed(1)}px`);
 target.style.setProperty('--rws-touch-y',`${(event.clientY-rect.top).toFixed(1)}px`);
}
function marketingMotion(){
 if(reduce.matches || !('IntersectionObserver' in window))return;
 const items=[...document.querySelectorAll('.rws-about-feature,.rws-architecture-flow>div,.rws-accordions details')];
 const io=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting)continue;
   entry.target.classList.add('rws-in-view');io.unobserve(entry.target);
  }
 },{threshold:.06});
 items.forEach((item,i)=>{item.style.setProperty('--rws-stagger',`${Math.min((i%4)*70,210)}ms`);io.observe(item)});
}
function setup(){
 marketingMotion();
 if(pageContent){observer=new MutationObserver(mountWorkspace);observer.observe(pageContent,{childList:true});mountWorkspace();}
 document.addEventListener('keydown',handleKeys);
 document.addEventListener('pointermove',enhancePointers,{passive:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})();
