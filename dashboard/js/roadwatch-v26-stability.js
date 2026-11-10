/* RoadWatch v26 — predictable, one-shot operational transitions.
 * Keep UI readable; never animate a Leaflet or chart ancestor.
 */
(()=>{'use strict';
 if(window.RoadWatchStable26)return;
 const scope=document.getElementById('page-content');
 const once=new WeakSet();let queued=false;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const titles=':is(.overview-header,.map-page-header,.records-page-header,.analytics-page-header,.activity-page-header,.settings-page-header) h1, .rw10-workspace__copy h2, .rw21-hero h1, .rw-sub-hero h1';
 function decorate(){
   if(!scope)return;
   for(const title of scope.querySelectorAll(titles)){
     if(once.has(title))continue;
     once.add(title);
     // Keep the native text and preserve dynamically computed headings.
     if(!reduced.matches && !title.closest('.leaflet-container')){
       title.classList.add('rw26-once-heading');
       title.addEventListener('animationend',e=>{
         if(e.target===title)title.classList.remove('rw26-once-heading');
       },{once:true});
     }
   }
 }
 function queue(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;decorate();});}
 if(scope)new MutationObserver(records=>{
   if(records.some(r=>r.addedNodes.length))queue();
 }).observe(scope,{childList:true});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',decorate,{once:true});else decorate();
 window.RoadWatchStable26={refresh:decorate,version:'26'};
})();
