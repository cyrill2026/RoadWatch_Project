/* v21 Digital Road Twin 2.0: optional, reversible virtual camera viewpoints.
   All content is synthetic. No phone sensor, live GPS, or backend interactions. */
(()=>{'use strict';const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const MODE_TEXT={wide:{title:'Overview camera',desc:'Explore the full simulated roadway, moving vehicle, and observation markers.'},vehicle:{title:'Follow vehicle',desc:'The virtual viewpoint tracks the moving scan vehicle as it travels toward the road anomaly.'},pothole:{title:'Inspect sample pothole',desc:'Move closer to the illustrated pothole. The detection frame stays tied to the 3D target.'}};
function enhance(root){if(root.dataset.rw21Twin)return;root.dataset.rw21Twin='1';
 const stage=root.querySelector('[data-rw18-stage]');const canvas=stage?.querySelector('[data-rw18-canvas]');if(!stage||!canvas)return;
 const holder=document.createElement('div');holder.className='rw21-camera-dock';holder.innerHTML=`<div class="rw21-camera-dock__head"><span>VIRTUAL CAMERA</span><small>Demo / no live feed</small></div><div class="rw21-camera-dock__controls" role="group" aria-label="Digital Road Lab camera view"><button type="button" data-rw21-camera="wide" aria-pressed="true">◫ Overview</button><button type="button" data-rw21-camera="vehicle" aria-pressed="false">↗ Follow vehicle</button><button type="button" data-rw21-camera="pothole" aria-pressed="false">⌖ Inspect pothole</button></div><p class="rw21-camera-dock__description" aria-live="polite">Explore the full simulated roadway, moving vehicle, and observation markers.</p>`;
 (root.querySelector('.rw18-experience__inner')||stage).insertAdjacentElement('afterend',holder);
 const buttons=[...holder.querySelectorAll('[data-rw21-camera]')];
 holder.addEventListener('click',event=>{const button=event.target.closest('[data-rw21-camera]');if(!button)return;const mode=button.dataset.rw21Camera;
  const scene=window.RoadWatchOrbit?.scenes?.get(canvas);if(scene){scene.cameraMode=mode;if(typeof scene.draw==='function')scene.draw(performance.now()/1000)}
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.rw21Camera===mode)));
  holder.querySelector('.rw21-camera-dock__description').textContent=MODE_TEXT[mode].desc;
  const scan=root.querySelector('[data-rw18-mode="scan"]');if(mode==='pothole' && scan && scan.getAttribute('aria-pressed')!=='true')scan.click();
 });
}
function scan(){document.querySelectorAll('[data-rw18-scene]:not([data-rw21-twin])').forEach(enhance)}
function init(){scan();const view=document.getElementById('page-content');if(view)new MutationObserver(scan).observe(view,{childList:true,subtree:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
