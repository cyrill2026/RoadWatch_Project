/* ROADWATCH v28 / Home showcase micro-motions, no synthetic detection stats. */
(()=>{'use strict';
  function init(){
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hero=document.querySelector('.vh-hero-remark');
    if(hero&&!document.querySelector('.rw28-live-caption')){
      const line=document.createElement('div');line.className='rw28-live-caption';line.setAttribute('aria-label','RoadWatch technology showcase');
      const dot=document.createElement('i');dot.setAttribute('aria-hidden','true');
      const word=document.createElement('strong');word.textContent='IMAGE AI · ROAD INTELLIGENCE';
      line.append(dot,word);hero.insertAdjacentElement('afterend',line);
      if(!reduced){
        const phrases=['IMAGE AI · ROAD INTELLIGENCE','POTHOLE RECOGNITION · ONNX','LOCATION EVIDENCE · ROADWATCH','CONNECTED MONITORING · FASTAPI'];
        let pos=0;
        window.setInterval(()=>{if(document.hidden||!line.isConnected)return;
          word.style.opacity='.25';setTimeout(()=>{if(!line.isConnected)return;pos=(pos+1)%phrases.length;word.textContent=phrases[pos];word.style.opacity='1';},250);
        },6200);
      }
    }
    const nodes=document.querySelectorAll('.vh-pillar,.rw-web-yolo-home-steps,.rw-web-yolo-home-step,.rws-home-about-card,.rw15-chapters__experience,.vh-platform-layout');
    const once=new WeakSet();
    const observer=!reduced&&'IntersectionObserver'in window?new IntersectionObserver(entries=>{
      for(const e of entries){if(!e.isIntersecting)continue;e.target.classList.add('rw28-entered');observer.unobserve(e.target);}
    },{rootMargin:'0px 0px -12% 0px',threshold:.07}):null;
    for(const el of nodes){if(once.has(el))continue;once.add(el);el.classList.add('rw28-feature-light');if(observer)observer.observe(el);else el.classList.add('rw28-entered');}
    if(!reduced&&matchMedia('(hover:hover) and (pointer:fine)').matches){
      for(const el of [...nodes,document.querySelector('.vh-hero-visual')].filter(Boolean)){
        let frame=0;el.addEventListener('pointermove',e=>{if(frame)return;frame=requestAnimationFrame(()=>{
          frame=0;const r=el.getBoundingClientRect();el.style.setProperty('--rw28-x',`${(e.clientX-r.left)/r.width*100}%`);el.style.setProperty('--rw28-y',`${(e.clientY-r.top)/r.height*100}%`);
        });},{passive:true});
      }
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
