/* ROADWATCH FINAL / PRESENTATION INTERACTIONS
   This file never touches auth endpoints, data requests, Leaflet markers,
   Chart.js datasets or RoadWatch's internal record logic.
   Adds a keyboard-accessible route palette, a scroll aid, and subtle pointer
   spotlights. Route selection delegates to the EXISTING .nav-item handlers.
*/
(() => {
  'use strict';
  if (window.__roadWatchFinalUI) return;
  window.__roadWatchFinalUI=true;
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  const canNavigate=()=>Boolean(window.RoadWatchAuth?.authenticated ||
     (typeof RoadWatchAuth!=='undefined' && RoadWatchAuth.authenticated)) &&
     Boolean(document.querySelector('.rw-topbar-links'));

  const shortcuts=[
    {page:'home',title:'Home',desc:'Product overview and interactive mobile showcase',icon:'⌂',search:'intro brand welcome'},
    {page:'overview',title:'Overview',desc:'Live monitoring summary and system health',icon:'◫',search:'statistics status metrics'},
    {page:'map',title:'Pothole Map',desc:'Review GPS-linked detection locations',icon:'⌖',search:'geospatial geography locations'},
    {page:'detections',title:'Detection Records',desc:'Browse observations and detection evidence',icon:'▤',search:'records logs list evidence'},
    {page:'analytics',title:'Analytics',desc:'Explore detection statistics and patterns',icon:'◴',search:'chart graph trends'},
    {page:'reports',title:'Reports',desc:'Filter and export verified records and trends',icon:'▥',search:'csv pdf print trends reporting'},
    {page:'sync',title:'Sync Center',desc:'Monitor records received from mobile devices',icon:'⇄',search:'sync mobile offline queue received status'},
    {page:'activity',title:'Activity',desc:'View monitoring events and recent activity',icon:'◷',search:'timeline events'},
    {page:'subscriptions',title:'Subscriptions',desc:'Explore proposed deployment concepts',icon:'◇',search:'concept proposal plan'},
    {page:'settings',title:'Settings',desc:'Review system options and configuration',icon:'⚙',search:'preferences controls'},
    {page:'web-yolo',title:'YOLO Detection',desc:'Run pothole detection in your browser',icon:'◎',search:'model vision image upload inference pothole'}
  ];

  let dialog=null,search=null,list=null,lastFocus=null,shown=[];
  const escapeHtml=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  function buildDialog(){
    if(dialog)return;
    dialog=document.createElement('div');
    dialog.id='rwf-command-dialog';dialog.className='rwf-command-dialog';dialog.hidden=true;
    dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');dialog.setAttribute('aria-label','Quick navigation');
    dialog.innerHTML=`<div class="rwf-command-sheet">
      <div class="rwf-command-head"><img src="assets/branding/mark-128.webp" alt="" width="32" height="32">
        <input type="search" autocomplete="off" spellcheck="false" aria-label="Search RoadWatch pages" placeholder="Where would you like to go?" />
        <button class="rwf-command-close" type="button" aria-label="Close quick navigation">ESC</button>
      </div>
      <ul class="rwf-command-list" id="rwf-command-results" aria-label="RoadWatch pages"></ul>
      <div class="rwf-command-tip"><span>↑ ↓ move &nbsp;·&nbsp; Enter open</span><span>ESC close</span></div>
    </div>`;
    document.body.appendChild(dialog);
    search=dialog.querySelector('input');list=dialog.querySelector('.rwf-command-list');
    search.addEventListener('input',()=>renderRoutes(search.value));
    dialog.addEventListener('mousedown',event=>{if(event.target===dialog)closeDialog()});
    dialog.querySelector('.rwf-command-close').addEventListener('click',closeDialog);
    list.addEventListener('click',event=>{
      const a=event.target.closest('a[data-rwf-route]');if(!a)return;
      event.preventDefault();navigateTo(a.dataset.rwfRoute);
    });
  }
  function renderRoutes(q=''){
    const query=q.trim().toLowerCase();
    shown=shortcuts.filter(x=>`${x.title} ${x.desc} ${x.search}`.toLowerCase().includes(query));
    list.innerHTML=shown.length?shown.map((x,i)=>`<li><a href="#${escapeHtml(x.page)}" data-rwf-route="${escapeHtml(x.page)}" aria-selected="${String(i===0)}" tabindex="${i===0?'0':'-1'}"><span class="rwf-command-symbol">${escapeHtml(x.icon)}</span><span><strong>${escapeHtml(x.title)}</strong><small>${escapeHtml(x.desc)}</small></span></a></li>`).join(''):'<li class="rwf-command-empty">No matching RoadWatch page.</li>';
  }
  function openDialog(){
    if(!canNavigate())return;
    buildDialog();lastFocus=document.activeElement;
    dialog.hidden=false;document.body.classList.add('rwf-palette-open');
    search.value='';renderRoutes();requestAnimationFrame(()=>search.focus());
  }
  function closeDialog(){
    if(!dialog||dialog.hidden)return;
    dialog.hidden=true;document.body.classList.remove('rwf-palette-open');
    if(lastFocus?.isConnected)lastFocus.focus();
  }
  function navigateTo(route){
    closeDialog();
    const nav=document.querySelector(`.rw-topbar-links .nav-item[data-page="${route}"]`);
    if(nav){nav.click();requestAnimationFrame(()=>nav.focus({preventScroll:true}));}
  }
  function moveSelection(offset){
    if(!dialog||dialog.hidden||!shown.length)return;
    const links=[...list.querySelectorAll('a[data-rwf-route]')];
    const current=links.findIndex(link=>link.getAttribute('aria-selected')==='true');
    const next=(current+offset+links.length)%links.length;
    links.forEach((a,i)=>{a.setAttribute('aria-selected',String(i===next));a.tabIndex=i===next?0:-1});
    links[next].scrollIntoView({block:'nearest'});
  }
  document.addEventListener('keydown',event=>{
    const key=event.key.toLowerCase();
    if((event.ctrlKey||event.metaKey)&&key==='k'){
      if(canNavigate()){event.preventDefault();dialog?.hidden===false?closeDialog():openDialog();}
      return;
    }
    if(!dialog||dialog.hidden)return;
    if(key==='escape'){event.preventDefault();closeDialog();return;}
    if(key==='arrowdown' || key==='arrowup'){event.preventDefault();moveSelection(key==='arrowdown'?1:-1);return;}
    if(key==='enter'){
      if(!shown.length)return;
      event.preventDefault();const active=list.querySelector('a[aria-selected="true"]');
      if(active)navigateTo(active.dataset.rwfRoute);
      return;
    }
    if(key==='tab'){
      // Keep focus within this modal, without a dependency or inaccessible trap.
      const focusable=[...dialog.querySelectorAll('button,input,a[href]')].filter(el=>el.offsetParent!==null);
      const first=focusable[0],last=focusable[focusable.length-1];
      if(event.shiftKey && document.activeElement===first){event.preventDefault();last?.focus();}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
    }
  });

  // Navbar component is fetched by app.js only after FastAPI authentication.
  const navbar=document.getElementById('navbar-container');
  const bindNavbar=()=>{
    const opener=document.getElementById('rwf-open-command');
    if(opener&&!opener.dataset.rwfBound){opener.dataset.rwfBound='true';opener.addEventListener('click',openDialog);}
  };
  if(navbar)new MutationObserver(bindNavbar).observe(navbar,{childList:true,subtree:true});
  bindNavbar();

  // The thin scroll line and to-top button intentionally do not touch the
  // iframe's inner scrolling or routing; they observe the host document only.
  const progress=document.createElement('div');progress.className='rwf-scroll-progress';progress.setAttribute('aria-hidden','true');document.body.appendChild(progress);
  const toTop=document.createElement('button');toTop.className='rwf-to-top';toTop.type='button';
  toTop.setAttribute('aria-label','Return to top of current page');toTop.setAttribute('aria-hidden','true');
  toTop.innerHTML='<span aria-hidden="true">↑</span> Top';
  toTop.addEventListener('click',()=>window.scrollTo({top:0,behavior:reduce.matches?'instant':'smooth'}));
  document.body.appendChild(toTop);
  let pending=false;
  function updateScroll(){
    pending=false;const root=document.documentElement;
    const scrollMax=Math.max(1,root.scrollHeight-innerHeight);
    const amount=Math.min(1,Math.max(0,scrollY/scrollMax));
    progress.style.transform=`scaleX(${amount.toFixed(4)})`;
    const active=scrollY>520&&canNavigate();
    toTop.setAttribute('aria-hidden',String(!active));
    toTop.tabIndex=active?0:-1;
  }
  addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(updateScroll)}},{passive:true});
  addEventListener('resize',updateScroll,{passive:true});updateScroll();

  // Premium pointer light on the existing dashboard hero; visual only.
  const pendingSpots=new WeakMap();
  document.addEventListener('pointermove',event=>{
    if(reduce.matches || event.pointerType==='touch')return;
    const surface=event.target.closest?.('.rw10-workspace,.rwf-brand-story__shell');
    if(!surface)return;
    if(pendingSpots.get(surface))return;
    pendingSpots.set(surface,true);
    const x=event.clientX,y=event.clientY;
    requestAnimationFrame(()=>{
      if(!surface.isConnected){pendingSpots.delete(surface);return;}
      const r=surface.getBoundingClientRect();
      surface.style.setProperty('--rwf-x',`${Math.max(0,Math.min(100,((x-r.left)/r.width)*100)).toFixed(2)}%`);
      surface.style.setProperty('--rwf-y',`${Math.max(0,Math.min(100,((y-r.top)/r.height)*100)).toFixed(2)}%`);
      pendingSpots.delete(surface);
    });
  },{passive:true});
  document.addEventListener('pointerout',event=>{
    const surface=event.target.closest?.('.rw10-workspace,.rwf-brand-story__shell');
    if(surface && !surface.contains(event.relatedTarget)){
      surface.style.removeProperty('--rwf-x');surface.style.removeProperty('--rwf-y');
    }
  },{passive:true});
})();
