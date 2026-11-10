/* RoadWatch v16 / visual simulation coordination and interactive 3D-style mobile lab.
 * Original demonstration code; no live data, camera permissions, network requests,
 * device geolocation, payment actions, or backend mutations.
 */
(()=>{
 'use strict';
 if(window.__rw16Vision)return;window.__rw16Vision=true;
 const reduce=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const stages={
  capture:{title:'RoadWatch camera ready',desc:'Point the mobile device toward the road to begin an illustrative capture sequence.',label:'CAMERA READY',detail:'Awaiting scan',meta:'Phone demo · No live sensors',gps:'⌖ GPS WAITING',action:'SCAN ONCE'},
  scan:{title:'On-device visual scanning',desc:'The phone camera visualizes the road surface while an illustrative scan passes over the roadway.',label:'SCANNING ROAD',detail:'Analyzing road surface',meta:'YOLO / ONNX · Simulated',gps:'⌖ GPS WAITING',action:'SCANNING…'},
  detect:{title:'Pothole candidate identified',desc:'The detection frame highlights the same simulated pothole on the road image. No real inference is performed.',label:'POTHOLE DETECTED',detail:'Pothole candidate',meta:'Detection preview · Demo',gps:'⌖ GPS WAITING',action:'DETECTED'},
  locate:{title:'Location evidence linked',desc:'A demonstration GPS marker is attached to the illustrative observation; no location from your device is collected.',label:'GPS LINKED · DEMO',detail:'Location context ready',meta:'Demo location only',gps:'⌖ GPS LINKED',action:'GPS READY'},
  save:{title:'Observation ready for review',desc:'The simulated observation is ready for the RoadWatch review workflow. This preview does not save or upload records.',label:'OBSERVATION READY',detail:'Ready for monitoring',meta:'No backend record created',gps:'⌖ GPS LINKED',action:'READY TO REVIEW'}
 };
 const order=Object.keys(stages);
 const vehicles={
  car:{name:'CAR / IN-CABIN CAMERA',copy:'Phone-based road monitoring from inside the vehicle cabin. The sequence illustrates pothole scanning and location evidence.'},
  bike:{name:'MOTORCYCLE / HANDLEBAR CAMERA',copy:'A phone near the handlebars observes the road ahead while the motorcycle moves through the same detection sequence.'}
 };
 function initVehicleBrief(){
  for(const scene of document.querySelectorAll('[data-vision-scene]')){
    const zone=scene.closest('#login-gate') || scene.closest('.vh-hero');
    if(!zone)continue;
    const name=zone.querySelector('[data-rw16-vehicle-name]');
    const copy=zone.querySelector('[data-rw16-vehicle-copy]');
    if(!name||!copy)continue;
    const write=mode=>{const v=vehicles[mode]||vehicles.car;name.textContent=v.name;copy.textContent=v.copy;};
    scene.addEventListener('click',event=>{const b=event.target.closest('[data-vehicle]');if(b)write(b.dataset.vehicle)});
    write(scene.querySelector('[data-vehicle][aria-pressed="true"]')?.dataset.vehicle||'car');
  }
 }
 function initLab(root){
  if(root.dataset.rw16Ready)return;
  root.dataset.rw16Ready='true';
  const q=s=>root.querySelector(s), qa=s=>[...root.querySelectorAll(s)];
  const phone=q('[data-rw16-phone]'), field=q('[data-rw16-rotate-field]');
  let current='capture',yaw=-16,pitch=8,runToken=0,timers=[],pointer=false;
  const setAngle=(x,y)=>{
    yaw=Math.max(-40,Math.min(40,x));pitch=Math.max(-20,Math.min(24,y));
    phone.style.setProperty('--rw16-rotate-x',pitch.toFixed(2)+'deg');
    phone.style.setProperty('--rw16-rotate-y',yaw.toFixed(2)+'deg');
  };
  function setStage(key){
    if(!stages[key])return;
    current=key;const s=stages[key], index=order.indexOf(key);
    root.dataset.rw16State=key;
    qa('[data-rw16-stage]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.rw16Stage===key)));
    const map={
      '[data-rw16-stage-title]':s.title,
      '[data-rw16-stage-desc]':s.desc,
      '[data-rw16-screen-label]':s.label,
      '[data-rw16-screen-info]':s.detail,
      '[data-rw16-screen-meta]':s.meta,
      '[data-rw16-gps]':s.gps,
      '[data-rw16-screen-button]':s.action
    };
    for(const [selector,value] of Object.entries(map)){const node=q(selector);if(node)node.textContent=value;}
    const progress=q('[data-rw16-progress]');if(progress)progress.style.width=((index+1)/order.length*100)+'%';
    if(!reduce()){
      const heading=q('[data-rw16-stage-title]');
      heading?.animate?.([{opacity:.6,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.22,1,.36,1)'});
    }
  }
  function clear(){++runToken;timers.forEach(clearTimeout);timers=[];qa('[data-rw16-action="start"]').forEach(b=>{b.disabled=false;b.removeAttribute('aria-busy');});}
  function start(){
    clear();setStage('capture');const token=runToken;
    const button=q('[data-rw16-action="start"]');if(button){button.disabled=true;button.setAttribute('aria-busy','true');}
    const delays=reduce()?[150,350,550,750]:[550,1800,3300,4700];
    ['scan','detect','locate','save'].forEach((key,index)=>{
      timers.push(setTimeout(()=>{
        if(token!==runToken || !root.isConnected)return;
        setStage(key);
        if(key==='save'){button.disabled=false;button.removeAttribute('aria-busy');}
      },delays[index]));
    });
  }
  root.addEventListener('click',event=>{
    const stageButton=event.target.closest('[data-rw16-stage]');
    if(stageButton){clear();setStage(stageButton.dataset.rw16Stage);return;}
    const action=event.target.closest('[data-rw16-action]');if(!action)return;
    switch(action.dataset.rw16Action){
      case 'start':start();break;
      case 'reset':clear();setStage('capture');setAngle(-16,8);break;
      case 'angle-left':setAngle(yaw-14,pitch);break;
      case 'angle-right':setAngle(yaw+14,pitch);break;
      case 'front':setAngle(0,0);break;
    }
  });
  if(field){
    field.addEventListener('pointermove',event=>{
      if(reduce()||event.pointerType==='touch')return;
      const r=field.getBoundingClientRect();
      const x=(event.clientX-r.left)/r.width-.5;
      const y=(event.clientY-r.top)/r.height-.5;
      setAngle(x*54,-y*21);
      pointer=true;
    },{passive:true});
    field.addEventListener('pointerleave',()=>{if(pointer && !reduce()){setAngle(-16,8);pointer=false;}},{passive:true});
  }
  setStage('capture');setAngle(-16,8);
  window.addEventListener('pagehide',clear,{once:true});
 }
 function init(){initVehicleBrief();document.querySelectorAll('[data-rw16-lab]').forEach(initLab);}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
