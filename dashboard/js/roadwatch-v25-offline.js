/* RoadWatch v25 — offline-first frontend support.
 * No private API response, credentials, or authentication tokens are cached here.
 * OpenStreetMap's standard tile service is NOT used as a bulk/offline tile source.
 */
(()=>{'use strict';
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const status=()=>navigator.onLine ? 'Internet detected · local records require FastAPI' : 'Offline · local FastAPI can still supply records';
 const visibleBanner=()=>{
   let el=document.getElementById('rw25-offline-bar');
   if(!el){el=document.createElement('div');el.id='rw25-offline-bar';el.className='rw25-offline-bar';el.setAttribute('role','status');el.setAttribute('aria-live','polite');document.body.appendChild(el);}
   el.textContent=status();el.classList.toggle('is-offline',!navigator.onLine);
   el.hidden=navigator.onLine; // Do not claim the API is connected when only internet is connected.
 };
 let illustration=null;
 function startIllustration(){
   if(illustration||!document.querySelector('canvas[data-vision-drive]'))return;
   const canvas=document.querySelector('canvas[data-vision-drive]');
   const ctx=canvas.getContext('2d');if(!ctx)return;
   const stage=canvas.closest('[data-vision-scene]');
   const fallback=stage?.querySelector('.rw-3d-fallback');
   if(fallback){fallback.hidden=false;fallback.textContent='Offline roadway visualization · stylized local preview (3D vehicle assets require internet).';}
   canvas.dataset.rw25Offline='true';
   let frame=0,active=true;
   function paint(time){
     if(!active||!canvas.isConnected){active=false;return;}
     if(!navigator.onLine && !reduced() || frame===0){
       const ratio=Math.min(devicePixelRatio||1,2);const rect=canvas.getBoundingClientRect();
       const w=Math.max(300,Math.round(rect.width)),h=Math.max(210,Math.round(rect.height));
       if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);}
       ctx.setTransform(ratio,0,0,ratio,0,0);
       ctx.clearRect(0,0,w,h);const grd=ctx.createLinearGradient(0,0,w,h);grd.addColorStop(0,'#081c2c');grd.addColorStop(1,'#104c5a');ctx.fillStyle=grd;ctx.fillRect(0,0,w,h);
       const top=h*.18,mid=w*.5,base=w*.47;
       ctx.beginPath();ctx.moveTo(mid-30,top);ctx.lineTo(mid+30,top);ctx.lineTo(mid+base*.65,h);ctx.lineTo(mid-base*.65,h);ctx.closePath();ctx.fillStyle='#152d39';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='rgba(86,227,230,.65)';ctx.stroke();
       for(let i=0;i<7;i++){const p=((i/7+(time||0)*.00012)%1),y=top+(h-top)*p*p;ctx.beginPath();ctx.moveTo(mid,y);ctx.lineTo(mid,y+5+p*22);ctx.strokeStyle='rgba(237,255,255,.60)';ctx.lineWidth=1+p*3;ctx.stroke();}
       const carY=h*.69;const x=mid-18;
       ctx.save();ctx.translate(x,carY);ctx.fillStyle='#b9e7e6';ctx.strokeStyle='#325660';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-18,-34,36,66,8);ctx.fill();ctx.stroke();ctx.fillStyle='#183e53';ctx.fillRect(-13,-19,26,16);ctx.fillRect(-13,8,26,12);ctx.fillStyle='#ff5263';ctx.fillRect(-15,28,9,4);ctx.fillRect(6,28,9,4);ctx.restore();
       ctx.beginPath();ctx.ellipse(mid+17,h*.48,Math.max(16,w*.028),9,0,0,Math.PI*2);ctx.fillStyle='#041019';ctx.fill();ctx.strokeStyle='#f9ad42';ctx.stroke();
       ctx.strokeStyle='#49dfed';ctx.setLineDash([4,6]);ctx.strokeRect(mid-14,h*.48-24,60,48);ctx.setLineDash([]);
       ctx.font='600 12px system-ui,sans-serif';ctx.fillStyle='#b6fcfd';ctx.fillText('POTHOLE · ILLUSTRATION',Math.max(10,mid-48),h*.48-30);
     }
     frame++;if(!reduced()&&!document.hidden)illustration=requestAnimationFrame(paint);else illustration=null;
   }
   illustration=requestAnimationFrame(paint);
 }
 function addMapBase(map){
   if(!map||!window.L)return;
   const host=map.getContainer();host.classList.add('rw25-offline-map');
   const note=document.createElement('div');note.className='rw25-map-note';note.setAttribute('role','status');
   note.textContent='Road tiles unavailable · GPS markers and dragging remain available.';
   host.appendChild(note);
   const tile=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
      maxZoom:19,attribution:'&copy; OpenStreetMap contributors',crossOrigin:false,
      // Browser default caching handles normal interactive tile requests.
      // We do not prefetch or independently cache OSM tiles for offline use.
   });
   let errors=0;
   const markOffline=()=>{host.classList.add('rw25-map-basemap-unavailable');};
   const markOnline=()=>{if(navigator.onLine){host.classList.remove('rw25-map-basemap-unavailable');errors=0;}};
   tile.on('tileerror',()=>{if(++errors>=2)markOffline();});
   tile.on('tileload',markOnline);
   const down=()=>{if(!map._loaded)return;map.removeLayer(tile);markOffline();};
   const up=()=>{if(!map._loaded)return;if(!map.hasLayer(tile))tile.addTo(map);tile.redraw();};
   window.addEventListener('offline',down);
   window.addEventListener('online',up);
   map.on('unload',()=>{window.removeEventListener('offline',down);window.removeEventListener('online',up);});
   if(!navigator.onLine){markOffline();} else tile.addTo(map);
   return tile;
 }
 function registerServiceWorker(){
   if(!('serviceWorker'in navigator)||!isSecureContext)return;
   // Guest Home also loads from a subdirectory; the SW always scopes the site root.
   const isNested=location.pathname.includes('/home-experience/');
   navigator.serviceWorker.register(isNested?'../service-worker.js':'./service-worker.js',{scope:isNested?'../':'./'})
    .catch(e=>console.warn('[RoadWatch Offline] App-cache registration skipped:',e));
 }
 const onReady=()=>{visibleBanner();registerServiceWorker();if(!navigator.onLine)startIllustration();};
 window.addEventListener('online',()=>{visibleBanner();document.querySelectorAll('.rw25-map-basemap-unavailable').forEach(el=>el.classList.remove('rw25-map-basemap-unavailable'));});
 window.addEventListener('offline',()=>{visibleBanner();startIllustration();});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',onReady);else onReady();
 window.RoadWatchOffline={addMapBase,startIllustration,getState:()=>({online:navigator.onLine,sw:!!navigator.serviceWorker?.controller})};
})();
