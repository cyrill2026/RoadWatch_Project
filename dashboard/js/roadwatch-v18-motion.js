/* ROADWATCH ORBIT / motion conductor
 * Ambient pointer light, functional scroll progress, editorial micro-motion,
 * and smooth 3D stage movement. Does not alter auth or records.
 */
(()=>{'use strict';
if(window.__rw18Motion)return;window.__rw18Motion=true;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const coarse=matchMedia('(pointer:coarse)');
const getPref=(key,fallback)=>{try{return localStorage.getItem('rw18.'+key)||fallback}catch(_){return fallback}};
const setPref=(key,value)=>{try{localStorage.setItem('rw18.'+key,value)}catch(_){}};
let motionPref=getPref('motion','cinematic'),visualPref=getPref('3d','on');
function applyPreferences(){document.documentElement.classList.toggle('rw18-calm',motionPref==='calm');document.documentElement.classList.toggle('rw18-3d-off',visualPref==='off');document.querySelectorAll('[data-rw18-motion]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.rw18Motion===motionPref)));document.querySelectorAll('[data-rw18-3d]').forEach(b=>b.setAttribute('aria-pressed',String(b.getAttribute('data-rw18-3d')===visualPref)));window.dispatchEvent(new CustomEvent('rw18-preference-change'));}
applyPreferences();
let raf=0,px=innerWidth/2,py=innerHeight/2,tx=px,ty=py;
function updatePointer(){raf=0;px+=(tx-px)*.14;py+=(ty-py)*.14;document.documentElement.style.setProperty('--rw18-pointer-x',`${px.toFixed(1)}px`);document.documentElement.style.setProperty('--rw18-pointer-y',`${py.toFixed(1)}px`);if(Math.abs(px-tx)+Math.abs(py-ty)>1)raf=requestAnimationFrame(updatePointer)}
function onPointer(e){if(reduced.matches||coarse.matches||e.pointerType==='touch')return;tx=e.clientX;ty=e.clientY;if(!raf)raf=requestAnimationFrame(updatePointer);const stage=e.target.closest?.('[data-rw18-stage]');if(stage){const r=stage.getBoundingClientRect(),x=((e.clientX-r.left)/r.width-.5),y=((e.clientY-r.top)/r.height-.5);stage.style.setProperty('--rw18-stage-y',`${(x*3.4).toFixed(2)}deg`);stage.style.setProperty('--rw18-stage-x',`${(-y*2.4).toFixed(2)}deg`);}}
let lastStage=null;
function resetStage(e){const stage=e.target.closest?.('[data-rw18-stage]');if(stage){stage.style.setProperty('--rw18-stage-x','0deg');stage.style.setProperty('--rw18-stage-y','0deg')}}
function addWords(node){if(node.dataset.rw18Words)return;node.dataset.rw18Words='true';if(node.childNodes.length!==1 || node.firstChild.nodeType!==3)return;const text=node.textContent;const words=text.match(/\S+|\s+/g)||[];const fragment=document.createDocumentFragment();for(const word of words){if(!word.trim()){fragment.appendChild(document.createTextNode(word));continue;}const span=document.createElement('span');span.className='rw18-reveal-word';span.textContent=word;fragment.appendChild(span)}node.replaceChildren(fragment)}
function applyDecorations(root){if(!root?.querySelectorAll)return;
 // v24 stability: preserve operational headings as native text nodes.
 // The v18/v20 nested word wrappers caused gradient-clipped text to disappear.
 // Cinematic splitting remains available for independent landing-page headings.
 // No word wrappers are applied to the authenticated application.

 root.querySelectorAll('.rw10-workspace,.rw-sub-plan,.rw-sub-selection,.stat-card,.records-toolbar,.map-toolbar,.analytics-metric-card,.activity-summary-card,.settings-card').forEach(el=>el.classList.add('rw18-hover-spot'));
}
let decorated=false;
function updateDecorations(){const content=document.getElementById('page-content');const main=content?.querySelector(':scope > .content-container');if(main&&!main.dataset.rw18Decorated){main.dataset.rw18Decorated='true';applyDecorations(main)}}
function moveSpot(e){const card=e.target.closest?.('.rw18-hover-spot');if(!card||coarse.matches||reduced.matches)return;const r=card.getBoundingClientRect();if(r.width<=0||r.height<=0)return;card.style.setProperty('--rw18-local-x',`${((e.clientX-r.left)/r.width*100).toFixed(2)}%`);card.style.setProperty('--rw18-local-y',`${((e.clientY-r.top)/r.height*100).toFixed(2)}%`)}
function progress(){const gate=document.querySelector('#login-gate:not([hidden])');const scrollNode=gate||document.scrollingElement||document.documentElement;const max=Math.max(1,scrollNode.scrollHeight-scrollNode.clientHeight);const s=Math.max(0,Math.min(1,(scrollNode.scrollTop||0)/max));document.documentElement.style.setProperty('--rw18-progress',s.toFixed(4))}
let ticking=false;
function onScroll(){if(ticking)return;ticking=true;requestAnimationFrame(()=>{progress();ticking=false;})}
function init(){const rail=document.createElement('div');rail.id='rw18-scroll-rail';rail.setAttribute('aria-hidden','true');rail.innerHTML='<span></span>';document.body.appendChild(rail);
 document.addEventListener('pointermove',onPointer,{passive:true});document.addEventListener('pointermove',moveSpot,{passive:true});document.addEventListener('pointerout',resetStage,{passive:true});
 window.addEventListener('scroll',onScroll,{passive:true});document.getElementById('login-gate')?.addEventListener('scroll',onScroll,{passive:true});
 const content=document.getElementById('page-content');if(content){new MutationObserver(()=>{updateDecorations();if(document.querySelector('[data-rw18-motion]'))applyPreferences()}).observe(content,{childList:true});updateDecorations();}
 document.addEventListener('click',e=>{const b=e.target.closest?.('[data-rw18-motion],[data-rw18-3d]');if(b){if(b.dataset.rw18Motion){motionPref=b.dataset.rw18Motion;setPref('motion',motionPref)}else{visualPref=b.getAttribute('data-rw18-3d');setPref('3d',visualPref)}applyPreferences();const status=document.querySelector('[data-rw18-pref-status]');if(status)status.textContent='Updated: '+(motionPref==='calm'?'Calm':'Cinematic')+' motion · 3D '+visualPref+'. Saved in this browser.';return;}const target=e.target.closest?.('[data-rw18-highlight]');if(!target)return;const selector=target.dataset.rw18Highlight;const el=document.querySelector(selector);if(!el)return;el.classList.add('rw18-section-highlight');setTimeout(()=>el.classList.remove('rw18-section-highlight'),950)});
 progress();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
