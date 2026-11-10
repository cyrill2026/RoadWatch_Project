/* RoadWatch Aurora v17 / premium interface gestures.
   Excludes the original v12 3D vehicle scenes, GPS, Leaflet, charts, and forms.
   Never reads or sends records, credentials, or private application state.
*/
(()=>{
 'use strict';
 if(window.__rw17Premium)return;window.__rw17Premium=true;
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 const root=document.getElementById('page-content');
 const decorSelectors=[
   '.rw10-workspace', '.stat-card', '.analytics-metric-card', '.activity-summary-card',
   '.settings-card', '.quick-action-card', '.rw-sub-plan', '.rw-sub-summary-card',
   '.rw15-chapters__experience', '.rw16-lab__visual'
 ].join(',');
 let lastRoot=null, currentObserver=null, pending=false;
 function enhance(scope){
   if(!scope?.querySelectorAll)return;
   scope.querySelectorAll(decorSelectors).forEach(el=>{
     if(el.closest('[data-vision-scene], .leaflet-container, .map-container-card'))return;
     el.classList.add('rw17-sheen');
   });
   scope.querySelectorAll('.overview-header h1,.map-page-header h1,.records-page-header h1,.analytics-page-header h1,.activity-page-header h1,.settings-page-header h1,.rw10-workspace h2,.rw-sub-section-head h2')
    .forEach(el=>el.classList.add('rw17-editorial-title'));
 }
 function observeVisible(view){
   if(currentObserver){currentObserver.disconnect();currentObserver=null;}
   if(!view || motion.matches)return;
   // Existing v12 scroll animation owns its marked targets. Only reveal
   // newly added editorial children to avoid double transforms or hidden data.
   const editorial=[...view.querySelectorAll('.rw-sub-billing,.rw-sub-selection,.rw-sub-compare-wrap,.rw-sub-summary-card')];
   editorial.forEach((node,i)=>{
     node.classList.add('rw17-reveal');
     node.style.setProperty('--rw17-stagger',Math.min(i%3*90,180)+'ms');
   });
   if(!('IntersectionObserver' in window)){
     editorial.forEach(n=>n.classList.add('rw17-visible'));
     return;
   }
   currentObserver=new IntersectionObserver(entries=>{
     entries.forEach(entry=>{
       // Reveal once, preserving access to controls when scrolled away.
       if(entry.isIntersecting){entry.target.classList.add('rw17-visible');currentObserver.unobserve(entry.target);}
     });
   },{threshold:.05,rootMargin:'0px 0px -3% 0px'});
   editorial.forEach(node=>currentObserver.observe(node));
 }
 function schedule(){
   if(pending)return;pending=true;
   requestAnimationFrame(()=>{
     pending=false;
     if(root){
       const view=root.querySelector(':scope > .content-container');
       if(view!==lastRoot){lastRoot=view;if(view){enhance(view);observeVisible(view);}}
     }
     enhance(document);
     document.body.classList.toggle('rw17-app-visible',Boolean(root&&(!document.getElementById('login-gate')||document.getElementById('login-gate').hidden)));
   });
 }
 function ambient(){
   if(motion.matches)return;
   const el=document.createElement('div');el.id='rw17-ambient';el.setAttribute('aria-hidden','true');document.body.prepend(el);
   let x=window.innerWidth*.5,y=window.innerHeight*.5,tx=x,ty=y,frame=0;
   function animate(){
     frame=0;x+=(tx-x)*.13;y+=(ty-y)*.13;
     el.style.setProperty('--rw17-pointer-x',x.toFixed(1)+'px');
     el.style.setProperty('--rw17-pointer-y',y.toFixed(1)+'px');
     if(Math.abs(x-tx)+Math.abs(y-ty)>1)frame=requestAnimationFrame(animate);
   }
   document.addEventListener('pointermove',e=>{
     if(e.pointerType==='touch')return;
     tx=e.clientX;ty=e.clientY;
     if(!frame)frame=requestAnimationFrame(animate);
   },{passive:true});
 }
 function init(){
   ambient();schedule();
   if(root)new MutationObserver(schedule).observe(root,{childList:true});
   const login=document.getElementById('login-gate');
   if(login)new MutationObserver(schedule).observe(login,{attributes:true,attributeFilter:['hidden','style','class']});
   if(motion.addEventListener)motion.addEventListener('change',schedule);
   window.addEventListener('hashchange',schedule,{passive:true});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
