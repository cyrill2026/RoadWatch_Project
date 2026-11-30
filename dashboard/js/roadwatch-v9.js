/* RoadWatch / Atlas Studio V9
 * User-interface behavior only. Route convenience, subscription selector,
 * billing toggle, and stagger presentation. Never changes authentication,
 * datasets, or API calls.
 */
(function(){'use strict';
  if(window.__RW_ATLAS_V9)return;
  window.__RW_ATLAS_V9=true;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const descriptions={
    research:{
      name:'Research Access',
      summary:'Best suited to a research-driven pilot exploring mobile pothole detection, geolocation, and web review.',
      intent:'Research-scale evaluation of RoadWatch’s existing mobile and web capabilities.',
      monthly:'₱4,900 / month',
      yearly:'₱49,000 / year'
    },
    institution:{
      name:'Institutional Workspace',
      summary:'A professional team workspace for campus, LGU, or organizational monitoring with wider reviewer access and onboarding support.',
      intent:'Team-oriented monitoring, collaborative evidence review, and implementation planning.',
      monthly:'₱14,900 / month',
      yearly:'₱149,000 / year'
    },
    enterprise:{
      name:'Program Deployment',
      summary:'A strategic deployment option for larger road-monitoring programs requiring broader coordination, rollout planning, and governance discussions.',
      intent:'Extended deployment planning, scaling, and multi-area implementation support.',
      monthly:'₱39,000 / month',
      yearly:'₱390,000 / year'
    }
  };
  const adminEmail='rjcyrill2018@gmail.com';
  let selected='research';
  let billing='monthly';
  let toastTimer=0;
  let previousRoot=null;

  function toast(message){
    let box=document.getElementById('rw9-notice');
    if(!box){
      box=document.createElement('div');
      box.id='rw9-notice';
      box.setAttribute('role','status');
      box.setAttribute('aria-live','polite');
      document.body.appendChild(box);
    }
    box.textContent=message;
    box.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>box.classList.remove('is-visible'),3300);
  }

  function inquiry(plan){
    const d=descriptions[plan];
    const period=billing==='monthly'?'Monthly':'Annual';
    const subject=`RoadWatch subscription inquiry — ${d.name} (${period})`;
    const body=`Hello RoadWatch Administrator,\n\nI am interested in the ${d.name} plan.\nBilling preference: ${period}\nIndicative price: ${d[billing]}\n\nPlease confirm the plan, payment arrangements and account approval process.\n\nName / organization: \nThank you.`;
    return `mailto:${adminEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }
  function updateContact(root){
    const contact=root.querySelector('#rw-sub-contact-email');
    if(contact)contact.href=inquiry(selected);
    root.querySelectorAll('[data-sub-email]').forEach(a=>{if(descriptions[a.dataset.subEmail])a.href=inquiry(a.dataset.subEmail);});
    const register=root.querySelector('[data-sub-action="register"]');
    if(register)register.textContent=window.RoadWatchAuth?.mode==='guest'?'Already approved? Create Account ↗':'Already signed in — sign out to create an account ↗';
  }
  function updateBillingUI(root){
    root.querySelectorAll('[data-sub-action="billing"]').forEach(button=>{
      button.setAttribute('aria-pressed',String(button.dataset.billing===billing));
    });
    root.querySelectorAll('.rw-sub-price').forEach(price=>{
      const strong=price.querySelector('strong');
      const small=price.querySelector('small');
      const value=billing==='monthly'?price.dataset.priceMonthly:price.dataset.priceYearly;
      if(strong)strong.textContent=value||'';
      if(small)small.textContent=billing==='monthly'?'/ month':'/ year';
    });
    const meta=document.getElementById('rw-sub-selected-price');
    if(meta && descriptions[selected])meta.textContent=descriptions[selected][billing];
    updateContact(root);
  }

  function choose(plan){
    if(!descriptions[plan])return;
    selected=plan;
    const root=document.querySelector('.rw-subscriptions-page');
    if(!root)return;
    root.querySelectorAll('[data-sub-plan]').forEach(card=>card.dataset.selected=String(card.dataset.subPlan===plan));
    root.querySelectorAll('[data-sub-action="choose"]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.plan===plan)));
    const label=document.getElementById('rw-sub-selected-name');
    const copy=document.getElementById('rw-sub-selected-copy');
    const price=document.getElementById('rw-sub-selected-price');
    if(label)label.textContent=descriptions[plan].name;
    if(copy)copy.textContent=descriptions[plan].summary;
    if(price)price.textContent=descriptions[plan][billing];
    updateContact(root);
  }

  function setBilling(mode){
    if(mode!=='monthly'&&mode!=='yearly')return;
    billing=mode;
    const root=document.querySelector('.rw-subscriptions-page');
    if(!root)return;
    updateBillingUI(root);
  }

  async function copyPlan(){
    const d=descriptions[selected];
    const brief=`RoadWatch plan summary: ${d.name}\n${d.summary}\nIndicative price: ${d[billing]}\nIntended direction: ${d.intent}\nContact: ${adminEmail}\nConfirm pricing, offline payment and approval with the administrator before registering. No online payment.`;
    try{
      if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(brief);
      else{
        const t=document.createElement('textarea');
        t.value=brief;
        t.style.position='fixed';
        t.style.opacity='0';
        document.body.appendChild(t);
        t.select();
        if(!document.execCommand('copy'))throw new Error('Copy unavailable');
        t.remove();
      }
      toast('Plan summary and administrator contact copied.');
    }catch(e){
      toast('Copy unavailable in this browser. Select the summary text to copy it manually.');
    }
  }

  function navigate(page){
    if(typeof RoadWatchAuth==='undefined' || !RoadWatchAuth.authenticated || typeof window.loadPage!=='function')return;
    history.pushState(null,'',`#${page}`);
    if(typeof window.setActiveNavigation==='function')window.setActiveNavigation(page);
    window.loadPage(page);
    window.scrollTo({top:0,behavior:motion.matches?'instant':'smooth'});
  }

  async function openRegistration(){
    if(window.RoadWatchAuth?.mode!=='guest' && window.RoadWatchAuth?.authenticated){
      if(!window.confirm('Sign out of this account to open Create Account?'))return;
      try{
        const response=await fetch(`${RoadWatchAPI.baseURL}/auth/logout`,{method:'POST',credentials:'include'});
        if(!response.ok)throw new Error('Logout failed');
      }catch(_){toast('Could not sign out. Please use the account menu first.');return;}
    }
    location.assign(`${location.pathname}?register=1`);
  }
  function clickHandler(event){
    const target=event.target.closest('[data-sub-action]');
    if(target){
      const action=target.dataset.subAction;
      if(action==='choose'){event.preventDefault();choose(target.dataset.plan);const panel=document.getElementById('rw-sub-contact');if(panel){panel.focus({preventScroll:true});panel.scrollIntoView({behavior:motion.matches?'instant':'smooth',block:'center'});}}
      else if(action==='register'){event.preventDefault();void openRegistration();}
      else if(action==='copy'){event.preventDefault();void copyPlan();}
      else if(action==='billing'){event.preventDefault();setBilling(target.dataset.billing);}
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
    if(root.classList.contains('rw-subscriptions-page')){
      choose(selected);
      updateBillingUI(root);
    }
    if(motion.matches)return;
    const cards=root.querySelectorAll('.stat-card,.analytics-metric-card,.activity-summary-card,.dashboard-card:not(.map-container-card):not(.overview-map-card),.settings-panel,.settings-card,.quick-action-card,.rw-sub-plan,.rw-sub-summary-card');
    cards.forEach((el,index)=>{
      if(el.closest('.leaflet-container, .roadwatch-map'))return;
      el.style.setProperty('--rw9-delay',`${Math.min(index*38,266)}ms`);
      el.classList.add('rw9-stagger');
    });
  }

  function init(){
    const content=document.getElementById('page-content');
    if(!content)return;
    const observer=new MutationObserver(()=>enhancedPage());
    observer.observe(content,{childList:true});
    enhancedPage();
    window.addEventListener('pagehide',()=>{
      observer.disconnect();
      clearTimeout(toastTimer);
      document.removeEventListener('click',clickHandler);
    },{once:true});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
