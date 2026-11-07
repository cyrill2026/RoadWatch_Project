/* RoadWatch / Atlas Studio V9
 * User-interface behavior only. Route convenience, subscription concept selector,
 * and stagger presentation. Never changes authentication, datasets, or API calls.
 */
(function(){'use strict';
  if(window.__RW_ATLAS_V9)return;
  window.__RW_ATLAS_V9=true;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const descriptions={
    research:{name:'Research Access',summary:'Best suited to a research-driven pilot exploring mobile pothole detection, geolocation, and web review.',intent:'Research-scale evaluation of RoadWatch’s existing mobile and web capabilities.'},
    institution:{name:'Institutional Workspace',summary:'A proposed multi-team workspace for campus or local infrastructure monitoring, subject to access-control and reporting requirements.',intent:'Team-oriented monitoring and coordinated review, requiring additional scoping.'},
    enterprise:{name:'Program Deployment',summary:'A possible future road-monitoring program across multiple areas, with governance, rollout and integration needs to be defined.',intent:'Extended deployment planning, subject to feasibility and requirements assessment.'}
  };
  let selected='research';let toastTimer=0;let previousRoot=null;
  function toast(message){
    let box=document.getElementById('rw9-notice');
    if(!box){box=document.createElement('div');box.id='rw9-notice';box.setAttribute('role','status');box.setAttribute('aria-live','polite');document.body.appendChild(box);}
    box.textContent=message;box.classList.add('is-visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.classList.remove('is-visible'),3300);
  }
  function choose(plan){
    if(!descriptions[plan])return;
    selected=plan;const root=document.querySelector('.rw-subscriptions-page');if(!root)return;
    root.querySelectorAll('[data-sub-plan]').forEach(card=>card.dataset.selected=String(card.dataset.subPlan===plan));
    root.querySelectorAll('[data-sub-action="choose"]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.plan===plan)));
    const label=document.getElementById('rw-sub-selected-name'),copy=document.getElementById('rw-sub-selected-copy');
    if(label)label.textContent=descriptions[plan].name;
    if(copy)copy.textContent=descriptions[plan].summary;
  }
  async function copyPlan(){
    const d=descriptions[selected];const brief=`RoadWatch concept for discussion: ${d.name}\n${d.summary}\nIntended direction: ${d.intent}\nNot a live subscription, purchase, price, entitlement or payment offer.`;
    try{
      if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(brief);
      else{
        const t=document.createElement('textarea');t.value=brief;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();if(!document.execCommand('copy'))throw new Error('Copy unavailable');t.remove();
      }
      toast('Concept summary copied. No subscription was created.');
    }catch(e){toast('Copy unavailable in this browser. Select the concept text to copy it manually.');}
  }
  function navigate(page){
    if(typeof RoadWatchAuth==='undefined' || !RoadWatchAuth.authenticated || typeof window.loadPage!=='function')return;
    history.pushState(null,'',`#${page}`);
    if(typeof window.setActiveNavigation==='function')window.setActiveNavigation(page);
    window.loadPage(page);
    window.scrollTo({top:0,behavior:motion.matches?'instant':'smooth'});
  }
  function clickHandler(event){
    const target=event.target.closest('[data-sub-action]');
    if(target){
      const action=target.dataset.subAction;
      if(action==='choose'){event.preventDefault();choose(target.dataset.plan);}
      else if(action==='copy'){event.preventDefault();void copyPlan();}
      else if(action==='scroll'){event.preventDefault();document.getElementById(target.dataset.target)?.scrollIntoView({behavior:motion.matches?'instant':'smooth',block:'start'});}
      else if(action==='overview'){event.preventDefault();navigate('overview');}
      return;
    }
    const brand=event.target.closest('.rw-topbar-brand[data-page="home"]');
    if(brand && typeof RoadWatchAuth!=='undefined' && RoadWatchAuth.authenticated){event.preventDefault();navigate('home');}
  }
  document.addEventListener('click',clickHandler);
  function enhancedPage(){
    const content=document.getElementById('page-content');
    if(!content)return;
    const root=content.querySelector(':scope > .content-container');
    if(!root||root===previousRoot)return;
    previousRoot=root;
    if(root.classList.contains('rw-subscriptions-page'))choose(selected);
    if(motion.matches)return;
    const cards=root.querySelectorAll('.stat-card,.analytics-metric-card,.activity-summary-card,.dashboard-card:not(.map-container-card):not(.overview-map-card),.settings-panel,.settings-card,.quick-action-card');
    cards.forEach((el,index)=>{if(el.closest('.leaflet-container, .roadwatch-map'))return;el.style.setProperty('--rw9-delay',`${Math.min(index*38,266)}ms`);el.classList.add('rw9-stagger')});
  }
  function init(){
    const content=document.getElementById('page-content');if(!content)return;
    const observer=new MutationObserver(()=>enhancedPage());observer.observe(content,{childList:true});enhancedPage();
    window.addEventListener('pagehide',()=>{observer.disconnect();clearTimeout(toastTimer);document.removeEventListener('click',clickHandler)},{once:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
