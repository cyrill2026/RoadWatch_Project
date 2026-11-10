/* RoadWatch v15 / user-initiated capability explorer + viewport-safe scroll.
   No network requests, no credential storage, no backend or guest-role changes.
*/
(()=>{
  'use strict';
  if(window.__rw15Cinematic)return;
  window.__rw15Cinematic=true;
  const reduce=()=>window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const keys=['capture','detect','locate','monitor'];
  const data={
    capture:{label:'01 / MOBILE CAPTURE',title:'Start with the road ahead.',description:'The Flutter mobile app uses camera imagery to observe the road. Users can run an on-device scan and retain observations when connectivity is limited.',tags:['Flutter mobile','Camera capture','Offline queue'],graphic:'LIVE ROAD OBSERVATION',gTag:'01 / MOBILE VISION'},
    detect:{label:'02 / ON-DEVICE DETECTION',title:'Identify possible potholes.',description:'A YOLO model exported to ONNX examines mobile imagery for pothole candidates. The visual box is an illustrative detection overlay, not a guarantee that every road defect will be found.',tags:['YOLO / ONNX','Pothole model','Detection confidence'],graphic:'POTHOLE CANDIDATE',gTag:'02 / COMPUTER VISION'},
    locate:{label:'03 / LOCATION EVIDENCE',title:'Give every finding context.',description:'When GPS is available, saved observations can include geographic coordinates. RoadWatch can retain pending records locally and synchronize them when connectivity returns.',tags:['GPS context','Local records','Pending sync'],graphic:'GEOLOCATION READY',gTag:'03 / ROAD EVIDENCE'},
    monitor:{label:'04 / CONNECTED MONITORING',title:'See the bigger picture.',description:'The web monitoring center uses FastAPI and PostgreSQL to organize synchronized observations across a map, detection records, analytics and system activity.',tags:['FastAPI','PostgreSQL','Dashboard review'],graphic:'CONNECTED MONITORING',gTag:'04 / WEB PLATFORM'}
  };
  function update(experience,key,focus=false){
    if(!data[key])return;
    const ctx=data[key];
    const panel=experience.querySelector('[role="tabpanel"]');
    const previous=panel.querySelector('h3')?.textContent;
    for(const b of experience.querySelectorAll('[data-rw15-step]')){
      const active=b.dataset.rw15Step===key;
      b.setAttribute('aria-selected',String(active));
      b.tabIndex=active?0:-1;
      if(active){panel?.setAttribute('aria-labelledby',b.id);if(focus)b.focus({preventScroll:true});}
    }
    const write=(selector,value)=>{const el=experience.querySelector(selector);if(el)el.textContent=value;};
    write('[data-rw15-label]',ctx.label);
    write('[data-rw15-title]',ctx.title);
    write('[data-rw15-description]',ctx.description);
    write('[data-rw15-graphic-label]',ctx.graphic);
    write('[data-rw15-graphic-tag]',ctx.gTag);
    const graphic=experience.querySelector('[data-rw15-graphic]');
    if(graphic)graphic.className=`rw15-chapters__visual rw15-chapters__visual--${key}`;
    const chips=experience.querySelector('[data-rw15-tags]');
    if(chips){chips.replaceChildren(...ctx.tags.map(tag=>{const el=document.createElement('span');el.textContent=tag;return el;}));}
    const meter=experience.querySelector('[data-rw15-meter]');
    if(meter)meter.style.width=`${(keys.indexOf(key)+1)/keys.length*100}%`;
    experience.dataset.rw15Active=key;
    if(!reduce()&&previous!==ctx.title&&panel&&typeof panel.animate==='function'){
      panel.animate([{opacity:.65,filter:'blur(2px)'},{opacity:1,filter:'blur(0)'}],{duration:360,easing:'cubic-bezier(.19,1,.22,1)'});
    }
  }
  function scrollToTarget(id){
    const target=document.getElementById(id);
    if(!target)return;
    const behavior=reduce()?'instant':'smooth';
    try{
      // Authenticated Home is a tall same-origin iframe. Scroll the parent
      // application to the target's actual viewport position, not the iframe.
      if(window!==window.parent&&window.frameElement?.id==='rw-home-frame'){
        const frame=window.frameElement;
        const y=window.parent.scrollY+frame.getBoundingClientRect().top+target.getBoundingClientRect().top;
        window.parent.scrollTo({top:Math.max(0,y-12),behavior});
        return;
      }
    }catch(_){/* Cross-origin frames use their native scroll container. */}
    target.scrollIntoView({behavior,block:'start'});
  }
  document.addEventListener('click',e=>{
    const jump=e.target.closest('[data-rw15-scroll-target]');
    if(jump){e.preventDefault();scrollToTarget(jump.dataset.rw15ScrollTarget);return;}
    const step=e.target.closest('[data-rw15-step]');
    if(step){update(step.closest('[data-rw15-experience]'),step.dataset.rw15Step);return;}
    const next=e.target.closest('[data-rw15-next]');
    if(next){const scene=next.closest('[data-rw15-experience]');const n=keys.indexOf(scene.dataset.rw15Active||'capture');update(scene,keys[(n+1)%keys.length]);}
  });
  document.addEventListener('keydown',e=>{
    const tab=e.target.closest('[data-rw15-step]');
    if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();
    const scene=tab.closest('[data-rw15-experience]');
    let i=keys.indexOf(tab.dataset.rw15Step);
    if(e.key==='ArrowLeft')i=(i+keys.length-1)%keys.length;
    if(e.key==='ArrowRight')i=(i+1)%keys.length;
    if(e.key==='Home')i=0;if(e.key==='End')i=keys.length-1;
    update(scene,keys[i],true);
  });
  // Dynamic page components (including authenticated routes) get a pointer
  // highlight without moving map tiles, charts, tables, or form controls.
  let raf=0,last=null;
  document.addEventListener('pointermove',e=>{
    if(reduce()||e.pointerType==='touch')return;
    const card=e.target.closest('#page-content .rw10-workspace, #page-content .rw-sub-plan');
    if(!card)return;
    last={x:e.clientX,y:e.clientY,card};
    if(raf)return;
    raf=requestAnimationFrame(()=>{
      raf=0;if(!last||!last.card.isConnected)return;
      const r=last.card.getBoundingClientRect();
      if(!r.width||!r.height)return;
      last.card.style.setProperty('--rw15-pointer-x',`${Math.max(0,Math.min(100,(last.x-r.left)/r.width*100))}%`);
      last.card.style.setProperty('--rw15-pointer-y',`${Math.max(0,Math.min(100,(last.y-r.top)/r.height*100))}%`);
    });
  },{passive:true});
  document.querySelectorAll('[data-rw15-experience]').forEach(node=>update(node,'capture'));
})();
