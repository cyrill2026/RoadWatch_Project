/* Home identity spotlight; deliberately separate from the main RoadWatch app. */
(()=>{
  'use strict';
  const shell=document.querySelector('.rwf-brand-story__shell');
  if(!shell||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  let pending=false;
  shell.addEventListener('pointermove',event=>{
    if(event.pointerType==='touch'||pending)return;
    pending=true;
    const x=event.clientX,y=event.clientY;
    requestAnimationFrame(()=>{
      pending=false;const r=shell.getBoundingClientRect();
      shell.style.setProperty('--rwf-x',`${Math.min(100,Math.max(0,(x-r.left)/r.width*100)).toFixed(2)}%`);
      shell.style.setProperty('--rwf-y',`${Math.min(100,Math.max(0,(y-r.top)/r.height*100)).toFixed(2)}%`);
    });
  },{passive:true});
  shell.addEventListener('pointerleave',()=>{
    shell.style.removeProperty('--rwf-x');shell.style.removeProperty('--rwf-y');
  });
})();
