/* RoadWatch Aurora 20 | Cinematic motion director
   Purposeful, replayable and accessible presentation motion. No backend calls.
   DOM-only progressive enhancement: works with v12 reveal, route updates,
   Login's scroll panel, and the same-origin Home iframe's outer scroll.
*/
(()=>{'use strict';
 if(window.__RW20CINEMATIC__)return;window.__RW20CINEMATIC__=true;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const coarse=matchMedia('(pointer:coarse)');
 const tracked=new Set(),textTracked=new WeakSet(),panelTracked=new WeakSet();
 let io=null,iframe=false,outer=null,frame=null,scrollHolder=null,scrollRaf=0,lastScroll=0,direction='down',pointerRaf=0;
 let px=innerWidth*.48,py=innerHeight*.4,tx=px,ty=py;
 const skip='canvas,svg,.leaflet-container,.leaflet-pane,.leaflet-marker-pane,.leaflet-control,.records-table tbody,.records-table tr,[role="dialog"],[hidden],.hidden';
 const titles=[
  '#login-gate .rv-story-copy h1','#login-gate .rv-login-form-panel h1',
  '#login-gate .rv-about-head h2','#login-gate .rws-about-heading h2',
  '.rw18-experience h2','.rw18-experience .rw18-scenario strong',
  '.vh-hero-copy h1','.vh-section-head h2','.vh-intel-copy h2',
  '.vh-process-panel h3','.vh-platform-text h3','.rwf-brand-story__bottom h2',
  // v24: App headings keep native, selectable text for stable text fill,
  // wrapping, accessibility and route transitions. Landing headings above
  // remain animated, and dashboard section cards retain motion effects.
  '#page-content .rws-module__headline h2'
 ].join(',');
 const revealables=[
  '.rw18-experience__stage','.rw18-experience__mini',
  '#login-gate .rw19-discover','#login-gate .rw19-discover__card',
  '.vh-pillar','.vh-platform-picture','.vh-final-mark',
  '#page-content .rw-sub-selection','#page-content .rw-sub-compare-wrap',
  '#page-content .rw-sub-faqs','#page-content .records-pagination',
  '#page-content .records-visible-count','#page-content .activity-timeline',
  '#page-content .rw10-workspace__nav','#page-content .rw10-workspace__jump',
  '#page-content .rw-guest-feature','#page-content .rw-sub-summary-card'
 ].join(',');
 const surfaces=[
  '.rw18-experience__stage','.rw19-discover__card','.rw18-scenario',
  '.vh-pillar','.vh-process-panel','.vh-platform-layout',
  '#page-content .stat-card','#page-content .dashboard-card:not(.map-container-card):not(.overview-map-card)',
  '#page-content .rw-sub-plan','#page-content .analytics-metric-card',
  '#page-content .activity-summary-card','#page-content .settings-card',
  '#page-content .rw10-workspace__jump'
 ].join(',');
 function realRect(el){
  const r=el.getBoundingClientRect();
  if(iframe&&frame){const fr=frame.getBoundingClientRect();return {top:r.top+fr.top,bottom:r.bottom+fr.top};}
  return r;
 }
 function viewportH(){return iframe&&outer?outer.innerHeight:innerHeight;}
 function isInView(el,margin=.09){const r=realRect(el),h=viewportH();return r.bottom>h*margin&&r.top<h*(1-margin);}
 function setActive(el,active){
  if(!el.isConnected)return;
  const was=el.dataset.rw20Visible==='true';
  // v26: never turn previously shown content invisible again during scroll.
  if(was || !active)return;
  el.dataset.rw20Visible="true";
  io?.unobserve(el);
  el.dataset.rw20Direction=direction;
 }
 function observe(el){
  if(tracked.has(el)||el.closest(skip))return;
  tracked.add(el);
  if(reduce.matches){setActive(el,true);return;}
  if(iframe)queueSync();
  else io?.observe(el);
 }
 function splitWords(el){
  if(textTracked.has(el)||el.closest(skip))return;
  textTracked.add(el);
  el.classList.add('rw20-words');
  const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
  const nodes=[];let node;while(node=walker.nextNode()){
   if(!node.nodeValue.trim()||node.parentElement?.closest('button,a,code,pre,svg,em'))continue;
   nodes.push(node);
  }
  let idx=0;
  for(const textNode of nodes){
   const words=textNode.nodeValue.split(/(\s+)/);
   const frag=document.createDocumentFragment();
   for(const word of words){
    if(!word)continue;
    if(!word.trim()){frag.appendChild(document.createTextNode(word));continue;}
    const span=document.createElement('span');span.className='rw20-word';span.style.setProperty('--rw20-i',String(Math.min(idx++,12)));
    span.textContent=word;frag.appendChild(span);
   }
   textNode.replaceWith(frag);
  }
  observe(el);
 }
 function registerContent(root){
  if(!root?.querySelectorAll)return;
  // Heading typography reanimates in both directions as chapters return.
  root.querySelectorAll(titles).forEach(splitWords);
  root.querySelectorAll(revealables).forEach((el,i)=>{
    if(el.closest(skip)||el.classList.contains('rwfx-item'))return;
    if(!el.dataset.rw20Registered){
      el.dataset.rw20Registered='true';
      el.classList.add('rw20-reveal');
      el.style.setProperty('--rw20-delay',`${Math.min(i%5*68,272)}ms`);
      observe(el);
    }
  });
  root.querySelectorAll(surfaces).forEach(el=>{
    if(panelTracked.has(el)||el.closest(skip))return;
    panelTracked.add(el);
    el.classList.add('rw20-panel');
  });
 }
 function syncAll(){
  for(const el of tracked){
   if(!el.isConnected){tracked.delete(el);io?.unobserve(el);continue;}
   if(iframe || !io)setActive(el,isInView(el));
  }
 }
 function scrollValue(){
  if(iframe&&outer)return outer.scrollY||0;
  const login=document.querySelector('#login-gate:not([hidden])');
  if(login)return login.scrollTop||0;
  return window.scrollY||document.documentElement.scrollTop||0;
 }
 function updateBackdrop(){
  scrollRaf=0;
  const current=scrollValue();
  if(Math.abs(current-lastScroll)>3)direction=current<lastScroll?'up':'down';
  lastScroll=current;
  const viewport=iframe&&frame?Math.max(1,frame.offsetHeight):document.querySelector('#login-gate:not([hidden])')||document.scrollingElement;
  const max=typeof viewport==='number'?Math.max(1,viewport-viewportH()):Math.max(1,(viewport?.scrollHeight||document.documentElement.scrollHeight)-(viewport?.clientHeight||innerHeight));
  const progress=Math.max(0,Math.min(1,current/max));
  document.documentElement.style.setProperty('--rw20-progress',progress.toFixed(4));
  document.documentElement.style.setProperty('--rw20-parallax',`${(progress*-52).toFixed(2)}px`);
  syncAll();
 }
 function queueSync(){if(scrollRaf)return;scrollRaf=requestAnimationFrame(updateBackdrop);}
 function pointerMove(e){
  if(reduce.matches||coarse.matches||e.pointerType==='touch')return;
  tx=e.clientX;ty=e.clientY;
  if(!pointerRaf)pointerRaf=requestAnimationFrame(pointerTick);
  const card=e.target.closest?.('.rw20-panel');
  if(card){const r=card.getBoundingClientRect();if(r.width>0&&r.height>0){
   card.style.setProperty('--rw20-spot-x',`${((e.clientX-r.left)/r.width*100).toFixed(2)}%`);
   card.style.setProperty('--rw20-spot-y',`${((e.clientY-r.top)/r.height*100).toFixed(2)}%`);
  }}
 }
 function pointerTick(){
  pointerRaf=0;
  px+=(tx-px)*.12;py+=(ty-py)*.12;
  document.documentElement.style.setProperty('--rw20-pointer-x',`${px.toFixed(1)}px`);
  document.documentElement.style.setProperty('--rw20-pointer-y',`${py.toFixed(1)}px`);
  if(Math.hypot(px-tx,py-ty)>1)pointerRaf=requestAnimationFrame(pointerTick);
 }
 function bridge(){
  if(window===window.parent)return;
  try{const candidate=window.frameElement;
   if(candidate?.id==='rw-home-frame'){
    frame=candidate;outer=window.parent;iframe=true;
    outer.addEventListener('scroll',queueSync,{passive:true});
    outer.addEventListener('resize',queueSync,{passive:true});
   }
  }catch(_){}
 }
 function init(){
  // A passive background is shared across Login, Home and monitoring pages.
  const atmosphere=document.createElement('div');
  atmosphere.className='rw20-ambient-field';
  atmosphere.setAttribute('aria-hidden','true');
  document.body.prepend(atmosphere);
  bridge();
  if(!iframe&&'IntersectionObserver'in window){
   io=new IntersectionObserver(entries=>{
    for(const e of entries)setActive(e.target,e.isIntersecting);
   },{threshold:0,rootMargin:'-7% 0px -10% 0px'});
  }
  registerContent(document);
  document.documentElement.classList.add('rw20-ready');
  // Dynamic dashboard routes, guest mode and new subscription content.
  const mo=new MutationObserver(records=>{
   let needs=false;
   for(const rec of records){if(rec.addedNodes.length){needs=true;break;}}
   if(!needs)return;
   if(window.__rw20DecoratePending)return;
   window.__rw20DecoratePending=true;
   requestAnimationFrame(()=>{window.__rw20DecoratePending=false;registerContent(document);queueSync();});
  });
  mo.observe(document.body,{childList:true,subtree:true});
  window.addEventListener('scroll',queueSync,{passive:true});
  window.addEventListener('resize',queueSync,{passive:true});
  document.querySelector('#login-gate')?.addEventListener('scroll',queueSync,{passive:true});
  document.addEventListener('pointermove',pointerMove,{passive:true});
  reduce.addEventListener?.('change',()=>{
   document.documentElement.classList.toggle('rw20-reduced',reduce.matches);
   for(const el of tracked)setActive(el,true);
   if(!reduce.matches)queueSync();
  });
  queueSync();
 }
 window.RoadWatchCinematic20={refresh:()=>{registerContent(document);queueSync()},stats:()=>({tracked:tracked.size,visible:[...tracked].filter(e=>e.dataset.rw20Visible==='true').length,direction,iframe})};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
