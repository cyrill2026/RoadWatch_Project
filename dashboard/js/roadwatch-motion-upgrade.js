/* RoadWatch / motion enhancement layer.
 * Deliberately restrained: card lighting and content emphasis, never moving
 * operational controls, map layers, charts, dialogs, form fields, or records.
 */
(()=>{
  'use strict';
  if (window.__RW_CINEMATIC_MOTION) return;
  window.__RW_CINEMATIC_MOTION=true;
  const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const targets=[
    '#page-content .rw10-workspace',
    '#page-content .rw-sub-plan',
    '#page-content .rw-sub-summary-card',
    '#page-content .stat-card',
    '#page-content .settings-card',
    '#page-content .analytics-metric-card',
    '#page-content .activity-summary-card',
    '#page-content .quick-action-card',
    '#login-gate .rv-about-cards article',
    '.rws-home-about-card',
    '.vh-process-panel',
    '.vh-platform-layout'
  ].join(',');
  let queued=false;
  let active=null;
  let raf=0;
  function reset(node){
    if(!node)return;
    node.style.removeProperty('--rwx-gx');
    node.style.removeProperty('--rwx-gy');
  }
  function annotate(){
    document.querySelectorAll(targets).forEach(node=>node.classList.add('rwx-hover-card'));
  }
  function handleMove(e){
    if(reduce()||e.pointerType==='touch')return;
    const card=e.target.closest('.rwx-hover-card');
    if(card===active && !card)return;
    if(card!==active){reset(active);active=card;}
    if(!card)return;
    if(raf)cancelAnimationFrame(raf);
    raf=requestAnimationFrame(()=>{
      if(!card.isConnected)return;
      const rect=card.getBoundingClientRect();
      if(!rect.width||!rect.height)return;
      const x=Math.min(100,Math.max(0,(e.clientX-rect.left)/rect.width*100));
      const y=Math.min(100,Math.max(0,(e.clientY-rect.top)/rect.height*100));
      card.style.setProperty('--rwx-gx',`${x.toFixed(2)}%`);
      card.style.setProperty('--rwx-gy',`${y.toFixed(2)}%`);
    });
  }
  function init(){
    annotate();
    const shell=document.getElementById('page-content');
    if(shell){new MutationObserver(()=>{
      if(queued)return;
      queued=true;
      requestAnimationFrame(()=>{queued=false;annotate();});
    }).observe(shell,{childList:true});}
    document.addEventListener('pointermove',handleMove,{passive:true});
    document.addEventListener('pointerout',e=>{if(active&&!active.contains(e.relatedTarget)){reset(active);active=null;}},{passive:true});
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',()=>reset(active));
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
