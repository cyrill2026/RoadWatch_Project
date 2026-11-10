/* RoadWatch v21 component director
 * One lightweight, delegated system for shared focus, loading affordances and
 * pointer lighting on existing operational panels. Never moves map/chart layers.
 */
(()=>{'use strict';if(window.__RW21Design)return;window.__RW21Design=true;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const eligible='.main-content #page-content .dashboard-card:not(.map-container-card):not(.overview-map-card),.main-content #page-content .stat-card,.main-content #page-content .records-toolbar,.main-content #page-content .analytics-metric-card,.main-content #page-content .settings-card,.main-content #page-content .activity-summary-card,.rw21-page .rw21-panel,.rw21-page .rw21-metric';
let pending=false;
function decorate(){pending=false;document.querySelectorAll(eligible).forEach(el=>{if(el.dataset.rw21Design)return;el.dataset.rw21Design='1';el.classList.add('rw21-polish-surface');});}
function schedule(){if(pending)return;pending=true;requestAnimationFrame(decorate)}
let raf=0,point=null;
function move(event){if(reduce.matches||!matchMedia('(hover:hover) and (pointer:fine)').matches)return;const el=event.target.closest?.('.rw21-polish-surface');if(!el)return;point={el,x:event.clientX,y:event.clientY};if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(!point?.el.isConnected)return;const r=point.el.getBoundingClientRect();if(!r.width||!r.height)return;point.el.style.setProperty('--rw21-x',`${((point.x-r.left)/r.width*100).toFixed(1)}%`);point.el.style.setProperty('--rw21-y',`${((point.y-r.top)/r.height*100).toFixed(1)}%`);});}
function init(){decorate();const root=document.getElementById('page-content');if(root)new MutationObserver(schedule).observe(root,{childList:true});document.addEventListener('pointermove',move,{passive:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
