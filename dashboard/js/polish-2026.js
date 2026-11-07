/* RoadWatch v7 visual enhancement layer.
   Presentation only; preserves routing, data, auth, maps, and charts.
*/
(function(){
  'use strict';
  if(window.__rwPolish2027) return;
  const content=document.getElementById('page-content');
  if(!content) return;
  window.__rwPolish2027=true;

  const progress=document.createElement('div');
  progress.id='rw-route-progress';
  progress.setAttribute('aria-hidden','true');
  document.body.appendChild(progress);

  let routeTimer;
  const revealSelectors=[
    '.dashboard-card','.stat-card','.map-toolbar','.records-toolbar','.records-table-card','.map-container-card',
    '.analytics-chart-card','.analytics-metric-card','.activity-summary-card','.activity-timeline-card',
    '.settings-panel','.settings-card','.quick-action-card','.records-summary-card'
  ].join(',');

  function routeStart(){
    progress.classList.remove('is-done');
    progress.classList.add('is-loading');
    clearTimeout(routeTimer);
    routeTimer=setTimeout(routeEnd,12000);
  }
  function routeEnd(){
    clearTimeout(routeTimer);
    progress.classList.remove('is-loading');
    progress.classList.add('is-done');
  }
  function stageReveals(){
    const cards=[...content.querySelectorAll(revealSelectors)];
    cards.forEach((card,index)=>{
      card.classList.remove('rw-polish-reveal');
      void card.offsetWidth;
      card.style.setProperty('--rw-delay',`${Math.min(index*35,280)}ms`);
      card.classList.add('rw-polish-reveal');
    });
  }
  function mounted(){
    const view=content.querySelector(':scope > .content-container');
    if(view){
      routeEnd();
      view.classList.add('rw-polish-mounted');
      stageReveals();
    }else if(content.querySelector('.page-loader')) routeStart();
    else routeEnd();
  }
  function addRipple(event){
    const button=event.target.closest('button,.map-control-button,.records-delete-selected,.activity-refresh-button');
    if(!button || button.disabled) return;
    const rect=button.getBoundingClientRect();
    const ripple=document.createElement('span');
    ripple.className='rw-click-ripple';
    ripple.style.left=`${event.clientX-rect.left}px`;
    ripple.style.top=`${event.clientY-rect.top}px`;
    button.appendChild(ripple);
    ripple.addEventListener('animationend',()=>ripple.remove(),{once:true});
  }

  const observer=new MutationObserver(mounted);
  observer.observe(content,{childList:true});
  document.addEventListener('click',addRipple,true);
  mounted();

  window.addEventListener('pagehide',()=>{
    observer.disconnect();
    clearTimeout(routeTimer);
    document.removeEventListener('click',addRipple,true);
  },{once:true});
})();
