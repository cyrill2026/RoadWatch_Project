/* RoadWatch V9: optional, accessible vehicle-detail captions for Login and Home.
   Does not interfere with the actual car/motorcycle controls, 3D loop or mobile demo.
*/
(function(){'use strict';
 const modes={
  car:{tag:'01 / CAR • DASHCAM MODE',text:'A mobile device mounted inside the transparent cabin observes the road ahead while the vehicle moves.'},
  bike:{tag:'02 / MOTORCYCLE • MOBILE MODE',text:'A phone mounted near the handlebars captures the road ahead as the motorcycle travels.'}
 };
 function init(){
  document.addEventListener('click',event=>{
   const choice=event.target.closest('[data-rw-phone-view]');
   if(!choice)return;
   const root=choice.closest('.rw-platform-actual');
   const image=root?.querySelector('.rw-platform-screenshot img');
   const mode=choice.dataset.rwPhoneView;
   if(!image||!['drive','saved','map','insights'].includes(mode))return;
   const path=location.pathname.includes('/home-experience/')?'../assets/mobile-ui/':'assets/mobile-ui/';
   image.src=path+'roadwatch-'+mode+'.jpg';
   image.alt='Actual RoadWatch Flutter '+({drive:'Drive Mode',saved:'Saved pothole insights',map:'Map screen',insights:'Pothole Statistics'}[mode])+' screenshot';
   root.querySelectorAll('[data-rw-phone-view]').forEach(b=>b.setAttribute('aria-pressed',String(b===choice)));
  });
  document.querySelectorAll('[data-vision-scene]').forEach(scene=>{
   if(scene.dataset.rw9Details)return;scene.dataset.rw9Details='true';
   const bar=scene.querySelector('[data-vehicle]')?.parentElement; if(!bar)return;
   const info=document.createElement('div');info.className='rw-vehicle-description';info.setAttribute('role','status');info.setAttribute('aria-live','polite');info.innerHTML='<span></span><p></p>';
   const controls=scene.querySelector('.rv-vision-control,.vh-visual-bottom');
   scene.append(info);
   function update(mode){const data=modes[mode]||modes.car;info.dataset.mode=mode;info.querySelector('span').textContent=data.tag;info.querySelector('p').textContent=data.text;}
   scene.addEventListener('click',event=>{const btn=event.target.closest('[data-vehicle]');if(btn){update(btn.dataset.vehicle)}});
   scene.querySelectorAll('[data-vehicle]').forEach(button=>{button.title=button.dataset.vehicle==='car'?'View car with in-cabin mobile camera':'View motorcycle with handlebar camera';});
   update(scene.querySelector('[data-vehicle][aria-pressed="true"]')?.dataset.vehicle||'car');
  });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
