/* RoadWatch Aurora — browser-only UI enhancement layer.
   Coordinates transitions and controls; never invents backend data.
   It respects reduced-motion and leaves Leaflet/Chart canvases untouched.
*/
(function(){
'use strict';
if(window.RWUX)return;
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
let toastRegion=null;
function toasts(){
 if(toastRegion)return toastRegion;
 toastRegion=document.createElement('div');toastRegion.id='rw-aurora-toast-region';toastRegion.setAttribute('role','status');toastRegion.setAttribute('aria-live','polite');document.body.appendChild(toastRegion);
 return toastRegion;
}
function toast(message,kind='info'){
 const region=toasts(), el=document.createElement('div');
 el.className=`rw-aurora-toast rw-toast-${kind}`;
 const icon=kind==='success'?'✓':kind==='error'?'!':'◈';
 el.innerHTML='<span class="rw-toast-icon" aria-hidden="true"></span><span class="rw-toast-message"></span>';
 el.querySelector('.rw-toast-icon').textContent=icon;
 el.querySelector('.rw-toast-message').textContent=String(message);
 region.appendChild(el);
 const dispose=()=>{el.classList.add('rw-toast-leaving');setTimeout(()=>el.remove(),reduce()?0:220)};
 setTimeout(dispose,4800);
 return el;
}
function confirmAction(message,{title='Confirm action',confirmText='Continue',danger=true}={}){
 return new Promise(resolve=>{
   const curtain=document.createElement('div');curtain.className='rw-aurora-confirm-layer';
   curtain.innerHTML=`<div class="rw-aurora-confirm" role="alertdialog" aria-modal="true" aria-labelledby="rw-confirm-title" aria-describedby="rw-confirm-desc">
     <span class="rw-confirm-mark" aria-hidden="true">!</span><h2 id="rw-confirm-title"></h2><p id="rw-confirm-desc"></p>
     <div class="rw-confirm-buttons"><button type="button" data-answer="no">Cancel</button><button type="button" class="rw-confirm-primary" data-answer="yes"></button></div></div>`;
   curtain.querySelector('h2').textContent=title;
   curtain.querySelector('p').textContent=message;
   curtain.querySelector('[data-answer="yes"]').textContent=confirmText;
   if(!danger)curtain.classList.add('rw-not-danger');
   document.body.appendChild(curtain);
   const previous=document.activeElement;
   const buttons=[...curtain.querySelectorAll('button')]; buttons[0].focus();
   let completed=false;
   function close(value){if(completed)return;completed=true;curtain.remove();document.removeEventListener('keydown',key,true);previous?.focus?.();resolve(value);}
   function key(e){if(e.key==='Escape'){e.preventDefault();close(false)}if(e.key==='Tab'){
      const first=buttons[0],last=buttons[1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
   }}
   document.addEventListener('keydown',key,true);
   curtain.addEventListener('click',e=>{const b=e.target.closest('[data-answer]');if(b)close(b.dataset.answer==='yes');else if(e.target===curtain)close(false)});
 });
}
function animateMetric(node,previous,next,onFinish=()=>{}){
 const parse=(value)=>{
   const valueString=String(value).trim();
   const m=valueString.match(/^([\d,]+(?:\.\d+)?)(.*)$/);
   return m?{value:Number(m[1].replace(/,/g,'')),digits:(m[1].split('.')[1]||'').length,suffix:m[2]}:null;
 };
 const from=parse(previous),to=parse(next);
 if(reduce()||!from||!to||!Number.isFinite(from.value)||!Number.isFinite(to.value)||from.value===to.value){onFinish();return;}
 const duration=600,start=performance.now();
 cancelAnimationFrame(node._rwMetricFrame);
 const render=now=>{
   if(!node.isConnected){onFinish();return;}
   const t=Math.min(1,(now-start)/duration),e=1-Math.pow(1-t,3);
   node.textContent=(from.value+(to.value-from.value)*e).toLocaleString(undefined,{minimumFractionDigits:to.digits,maximumFractionDigits:to.digits})+to.suffix;
   if(t<1)node._rwMetricFrame=requestAnimationFrame(render);
   else{node.textContent=next;onFinish();}
 };
 node._rwMetricFrame=requestAnimationFrame(render);
}
function enableMetricAnimation(){
 const ids=new Set(['records-total-count','records-visible-count','map-detection-count','total-detections','pothole-count','total-potholes','average-confidence']);
 const last=new WeakMap(),busy=new WeakSet();
 const observer=new MutationObserver(mutations=>{
   for(const mutation of mutations){
     const el=mutation.target.nodeType===3?mutation.target.parentElement:mutation.target;
     if(!el?.id||!ids.has(el.id)||busy.has(el))continue;
     const next=(el.textContent||'').trim(),old=last.get(el)??'--';
     if(next===old)continue;
     last.set(el,next);
     if(next==='--')continue;
     if(old!=='--' && !reduce()){
       busy.add(el);
       animateMetric(el,old,next,()=>busy.delete(el));
     }else{
       el.animate?.([{opacity:.6,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});
     }
   }
 });
 const page=document.getElementById('page-content');
 if(page)observer.observe(page,{subtree:true,childList:true,characterData:true});
}
function enhanceInteractions(){
 document.addEventListener('click',event=>{
   const el=event.target.closest('button');if(!el||el.disabled)return;
   if(document.body.dataset.rwRole==='guest' && !el.closest('.rw-guest-entry'))return;
   if(reduce())return;
   const box=el.getBoundingClientRect();if(box.width<1)return;
   const wave=document.createElement('span');wave.className='rw-aurora-ripple';
   wave.style.left=(event.clientX-box.left)+'px';wave.style.top=(event.clientY-box.top)+'px';
   el.appendChild(wave);wave.addEventListener('animationend',()=>wave.remove(),{once:true});
 },true);
}
function scaffoldLoadingStates(){
 // Only style native disabled / loading buttons. Operational event handlers own
 // actual submit, delete and refresh outcomes; avoid duplicate API requests.
 const root=document.getElementById('page-content');if(!root)return;
 const observer=new MutationObserver(()=>{
    const active=root.querySelectorAll('button');
    active.forEach(button=>{
      const busy=button.disabled&&/loading|deleting|saving|refreshing/i.test(button.textContent||'');
      button.classList.toggle('rw-ux-is-busy',busy);
      if(busy)button.setAttribute('aria-busy','true');else button.removeAttribute('aria-busy');
    });
 });
 observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['disabled']});
}
window.RWUX={toast,confirm:confirmAction,animateMetric};
function setup(){enhanceInteractions();enableMetricAnimation();scaffoldLoadingStates();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})();
