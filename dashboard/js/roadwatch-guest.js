/* RoadWatch Aurora — deliberately public, READ-ONLY guest presentation.
   Guest mode never calls a RoadWatch API endpoint, cannot access live data,
   and is not an authorization mechanism for the backend. Server security
   must independently enforce all real access controls.
*/
(function(){
  'use strict';
  const defs={
    overview:{icon:'◫',name:'Monitoring overview',title:'A clear view of road observations.',intro:'RoadWatch consolidates detection counts, monitoring status, and review shortcuts into one workspace.',modules:[['Summary metrics','Counts and confidence indicators become available after staff sign-in.'],['System health','Service status is visible to authorized staff.'],['Map preview','GPS observations are accessed from the authenticated monitoring center.']]},
    map:{icon:'⌖',name:'Pothole map',title:'Every observation has geographic context.',intro:'The map visualizes road damage using GPS coordinates collected during mobile scanning.',modules:[['Location evidence','View recorded positions within an authenticated session.'],['Clustering','Nearby markers group together at broader map zoom levels.'],['Record connection','Open a detection from its marker and follow it to the record view.']]},
    detections:{icon:'▤',name:'Detection records',title:'Built for evidence review.',intro:'Authorized users can search, sort, and inspect recorded pothole detections.',modules:[['Search and sort','Narrow records by identifiers, locations, or confidence.'],['Details drawer','Review an observation without losing the table context.'],['Review actions','Changes and removals are restricted to authenticated staff.']]},
    reports:{icon:'▥',name:'Reports',title:'Turn recorded observations into reports.',intro:'Administrators can filter actual pothole records and download analysis-ready summaries.',modules:[['Time-based reports','Summaries derive from received detection timestamps.'],['CSV / printable PDF','Exports are available only to authenticated staff.'],['Transparent statistics','No made-up detections or inferred severity.']]},
    sync:{icon:'⇄',name:'Sync Center',title:'Monitor the server side of mobile reception.',intro:'The web dashboard can inspect received records, but device queues are not exposed by the current API.',modules:[['Received observations','Shows records that successfully reached the server.'],['Pending uploads','Queue data stays private to the phone unless future telemetry is implemented.'],['Read-only monitoring','The page never requests new camera captures.']]},
    analytics:{icon:'◴',name:'Analytics',title:'From observations to useful insight.',intro:'RoadWatch summarizes trends and model-confidence distributions as detections accumulate.',modules:[['Detection patterns','Explore event distributions over time.'],['Confidence analysis','Understand model-reported confidence, not road severity.'],['Data provenance','Displayed metrics reflect received records rather than illustrated values.']]},
    activity:{icon:'◷',name:'Activity',title:'Understand the monitoring timeline.',intro:'The Activity workspace helps operators examine recent system events.',modules:[['Recent events','Review event order and relevant monitoring context.'],['Diagnostics','Identify gaps or unusual reporting changes.'],['Follow-up','Use related modules to explore the source records.']]},
    settings:{icon:'⚙',name:'Settings',title:'Reliable operations start with clarity.',intro:'RoadWatch identifies its connected components and configuration information.',modules:[['Platform information','The web experience is connected to FastAPI and PostgreSQL.'],['Mobile workflow','Flutter provides on-device YOLO/ONNX inference and offline queuing.'],['Administration','Configuration controls remain available only to authorized staff.']]},
    'web-yolo':{icon:'◎',name:'YOLO Detection',title:'Web-based pothole inference.',intro:'Administrators can submit road photographs for real ONNX inference with the trained model.',modules:[['Upload photo','Analyze images after administrator sign-in.'],['Confidence feedback','Display real class-3 confidence scores with image bounding boxes.'],['Photo only','No camera, video, or automatic database writes.']]}
  };
  function escape(str){return String(str).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
  const isGuest=()=>window.RoadWatchAuth?.mode==='guest';
  function safePresentation(page){
    const d=defs[page];if(!d)return null;
    const area=document.createElement('section');area.className='rw-guest-preview';area.setAttribute('aria-label','Guest preview of '+d.name);
    area.innerHTML=`<div class="rw-guest-hero"><span class="rw-guest-eyebrow"><span class="rw-guest-glyph" aria-hidden="true">${d.icon}</span> GUEST PREVIEW / ${escape(d.name.toUpperCase())}</span><h1>${escape(d.title)}</h1><p>${escape(d.intro)}</p><span class="rw-guest-restriction" role="status">◈ Public presentation only · Live data and actions are restricted</span></div><div class="rw-guest-feature-grid">${d.modules.map(([head,copy],index)=>`<article class="rw-guest-feature"><span>0${index+1} / CAPABILITY</span><h2>${escape(head)}</h2><p>${escape(copy)}</p></article>`).join('')}</div><section class="rw-guest-end"><strong>RoadWatch Guest Mode</strong><p>You're exploring the product without signing in. Detection records, GPS points, administrator controls, and live system information are not requested or displayed.</p><span>Use the navigation above to browse other sections. Exit Guest to return to the login page.</span></section>`;
    return area;
  }
  function lockInteractive(root){
    root.querySelectorAll('button,input,select,textarea,[role="button"],[role="tab"],a[href^="javascript:"]').forEach(el=>{
      el.setAttribute('aria-disabled','true');el.setAttribute('tabindex','-1');
      if('disabled' in el)el.disabled=true;
      if(el.tagName==='A')el.addEventListener('click',e=>e.preventDefault());
    });
  }
  function constrainIframe(iframe){
    if(!iframe || iframe.dataset.rwGuestPrepared)return;
    iframe.dataset.rwGuestPrepared='1';
    const apply=()=>{
      if(!isGuest())return;
      try{
        const doc=iframe.contentDocument;if(!doc)return;
        doc.documentElement.classList.add('rw-public-view');
        lockInteractive(doc);
        const style=doc.createElement('style');style.textContent='.rw-public-view button,.rw-public-view input,.rw-public-view select,.rw-public-view [role="tab"]{opacity:.57!important;cursor:not-allowed!important;pointer-events:none!important}.rw-public-view [data-vision-scene] canvas{pointer-events:none!important}.rw-public-view .vh-primary{pointer-events:auto!important}' ;doc.head.appendChild(style);
      }catch(_){/* Ignore third-party frame access; never grant more access. */}
    };
    iframe.addEventListener('load',apply);apply();
  }
  function render(page){
    if(!isGuest())return false;
    document.body.classList.add('rw-guest-mode');
    document.body.dataset.rwRole='guest';
    const api=document.getElementById('api-status');if(api)api.innerHTML='<span class="status-dot"></span><span>Guest preview</span>';
    document.getElementById('refresh-dashboard')?.setAttribute('hidden','');
    const account=document.getElementById('rw-account-menu');
    if(account){account.title='Exit guest mode';account.setAttribute('aria-label','Exit guest mode');account.innerHTML='<span class="rw-topbar-avatar">G</span><span>Exit guest</span>';}
    const content=document.getElementById('page-content');if(!content)return true;
    if(page==='home'){
      const frame=content.querySelector('#rw-home-frame');
      constrainIframe(frame);
      content.querySelectorAll('button:not(.nav-item),select,input').forEach(el=>{el.disabled=true});
    }else if(page==='subscriptions'){
      // Only local pricing/contact actions are public; no live data or mutations.
      const safeActions=new Set(['billing','choose','copy','scroll']);
      content.querySelectorAll('button,input,select,textarea,[role="button"],[role="tab"],a[href^="javascript:"]').forEach(el=>{
        if(el.closest('.rw-subscriptions-page') && el.tagName==='BUTTON' && safeActions.has(el.dataset.subAction))return;
        el.setAttribute('aria-disabled','true');el.setAttribute('tabindex','-1');if('disabled' in el)el.disabled=true;
        if(el.tagName==='A')el.addEventListener('click',e=>e.preventDefault());
      });
    }else if(page==='web-yolo'){
      // Keep the actual Upload Image workspace visible instead of replacing
      // it with the generic Overview-style guest presentation.
      lockInteractive(content);
      const panel=content.querySelector('#rw-yolo-page');
      if(panel){
        const note=document.createElement('div');
        note.className='rw-guest-yolo-lock';
        note.setAttribute('role','status');
        note.innerHTML='<strong>Sign in to use YOLO Detection</strong><p>The image upload and inference controls are available to RoadWatch administrators. You are currently viewing as a guest.</p>';
        const button=document.createElement('button');button.type='button';button.textContent='Return to sign-in';
        button.addEventListener('click',()=>window.RoadWatchGuest?.exit());
        note.append(button);panel.prepend(note);
      }
    }else{
      const preview=safePresentation(page);
      if(preview){content.replaceChildren(preview);}
    }
    return true;
  }
  function open(){
    if(window.RoadWatchAuth?.authenticated)return;
    window.RoadWatchAuth.authenticated=true;
    window.RoadWatchAuth.mode='guest';
    document.getElementById('login-gate').hidden=true;
    document.body.dataset.rwRole='guest';
    if(typeof startAuthenticatedDashboard==='function')startAuthenticatedDashboard();
  }
  function exit(){
    window.RoadWatchAuth.authenticated=false;
    window.RoadWatchAuth.mode=null;
    document.body.classList.remove('rw-guest-mode');
    delete document.body.dataset.rwRole;
    location.assign(location.pathname);
  }
  window.RoadWatchGuest={open,exit,render,isGuest};
  function bind(){
    const btn=document.getElementById('rw-enter-guest');if(!btn)return;
    btn.addEventListener('click',open);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();
})();
