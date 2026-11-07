// Height-fit the product home experience into the existing authenticated content scroll.
(function(){'use strict';
window.addEventListener('message', e=>{
 if(e.origin!==location.origin||!e.data||typeof e.data!=='object')return;
 const frame=document.getElementById('rw-home-frame');
 if(!frame||e.source!==frame.contentWindow)return;
 if(e.data.kind==='roadwatch-home-height'){
   const height=Math.max(700,Math.min(20000,Number(e.data.height)||700));
   frame.style.height=height+'px';
 }else if(e.data.kind==='roadwatch-home-scroll'){
   let root=frame.getBoundingClientRect();let target=root.top+window.scrollY+(Number(e.data.top)||0);
   window.scrollTo({top:target,behavior:'smooth'});
 }
});
})();
