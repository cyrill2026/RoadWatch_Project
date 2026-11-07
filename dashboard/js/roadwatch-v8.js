/* RoadWatch v8 — unobtrusive presentation enhancements only.
 * Does not alter authenticated dashboard state, app routing or data flows.
 */
(()=>{
 'use strict';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function init(){
   const nodes=[...document.querySelectorAll('.rw-showcase-header,.rw-showcase-layout,.rw-demo-gallery-item,.rv-about-cards article,.rv-about-workflow .rv-workflow-steps>div')];
   if(reduced || !('IntersectionObserver' in window))return;
   const observer=new IntersectionObserver(entries=>{
      for(const item of entries){if(item.isIntersecting){item.target.classList.add('rw-v8-revealed');observer.unobserve(item.target);}}
   },{threshold:.07,rootMargin:'0px 0px 35px 0px'});
   nodes.forEach((node,index)=>{
      // Only gate content below the viewport; no visible flash for hero content.
      if(node.getBoundingClientRect().top>window.innerHeight-40){
         node.classList.add('rw-v8-reveal');
         node.style.setProperty('--rw-v8-delay',`${(index%4)*65}ms`);
         observer.observe(node);
      }
   });
   window.addEventListener('pagehide',()=>observer.disconnect(),{once:true});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
