/* ROADWATCH / interaction polish: no data/API mutation, no new dependencies. */
(function(){
 'use strict';
 if(window.__roadwatchExperience2026)return;
 window.__roadwatchExperience2026=true;
 const root=document.getElementById('page-content');
 if(!root)return;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 let mounted=null;
 const cardSelector='.stat-card,.analytics-metric-card,.activity-summary-card,.settings-card,.analytics-chart-card,.analytics-breakdown-card,.damage-breakdown-card,.system-health-card,.activity-timeline-card,.activity-info-card,.settings-panel,.records-toolbar,.records-table-card,.map-toolbar,.map-legend,.selected-detection-card';
 function enhancePage(){
   const page=root.querySelector(':scope > .content-container');
   if(!page||page===mounted)return;
   mounted=page;
   page.classList.add('xp-enter');
   const cards=page.querySelectorAll(cardSelector);
   cards.forEach((node,i)=>{
     node.classList.add('xp-reveal');
     node.style.setProperty('--xp-delay',Math.min(i,9)*48+'ms');
     if(!reduced.matches && window.matchMedia('(hover:hover)').matches){
       node.addEventListener('pointermove',e=>{
         const r=node.getBoundingClientRect();
         node.style.setProperty('--spot-x',((e.clientX-r.left)/r.width*100).toFixed(1)+'%');
         node.style.setProperty('--spot-y',((e.clientY-r.top)/r.height*100).toFixed(1)+'%');
       },{passive:true});
     }
   });
   page.querySelectorAll('button').forEach(btn=>{
     if(!btn.hasAttribute('type') && !btn.closest('form'))btn.type='button';
   });
 }
 const observer=new MutationObserver(enhancePage);
 observer.observe(root,{childList:true});
 enhancePage();
 // Buttons get one-time ripple feedback; event delegation also covers dynamically populated rows.
 document.addEventListener('pointerdown',e=>{
   if(reduced.matches)return;
   const button=e.target.closest('#page-content button,#page-content .map-control-button,.rw-topbar button');
   if(!button||button.disabled)return;
   const rect=button.getBoundingClientRect();
   const ripple=document.createElement('span');
   ripple.className='rw-click-ripple';
   ripple.style.left=(e.clientX-rect.left)+'px';
   ripple.style.top=(e.clientY-rect.top)+'px';
   button.appendChild(ripple);
   ripple.addEventListener('animationend',()=>ripple.remove(),{once:true});
 },{passive:true});
 // Familiar productivity shortcut: '/' focuses record search only when the records page is open.
 document.addEventListener('keydown',e=>{
   const target=e.target;
   if(e.key!=='/'||e.ctrlKey||e.altKey||e.metaKey||target.closest('input,textarea,select,[contenteditable="true"]'))return;
   const search=document.getElementById('records-search');
   if(search && !search.closest('.hidden')){e.preventDefault();search.focus();}
 });
 // No code here alters chart instances, Leaflet nodes, table rows, or endpoint requests.
 window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
})();
