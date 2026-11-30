/* RoadWatch mobile app showcase enhancements. Does not change app routes or API data. */
(() => {
  'use strict';
  if (window.__rwAppExperienceStarted) return;
  window.__rwAppExperienceStarted = true;
  const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const apk = 'https://drive.google.com/file/d/1Uqab3jTI6KGehH_ncYnGiZqx8QHTP0Xm/view?usp=sharing';

  // In the dashboard, #rw-app-install is NOT a route. Never let the URL hash
  // be changed to an installation section: that triggers the 'not recognized' page.
  document.addEventListener('click', async (event) => {
    const guide = event.target.closest('a[data-rw-app-install-link]');
    if (guide) {
      const target = document.getElementById('rw-app-install');
      if (target) {
        event.preventDefault();
        target.scrollIntoView({behavior: prefersReduced() ? 'instant' : 'smooth', block:'start'});
        // The hash intentionally remains #mobile-app on dashboard pages.
        return;
      }
      // Progressive enhancement: if the dynamic component has not loaded,
      // the normal href opens mobile-app.html#rw-app-install safely.
    }
    const copy = event.target.closest('button[data-rw-app-copy]');
    if (copy) {
      const text = copy.getAttribute('data-rw-app-copy') || apk;
      try {
        if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text);
        else {
          const field = document.createElement('textarea');
          field.value = text;field.style.cssText='position:fixed;left:-9999px';
          document.body.appendChild(field); field.select();
          const ok = document.execCommand('copy'); field.remove();
          if (!ok) throw new Error('Clipboard unavailable');
        }
        const oldText = copy.innerHTML;
        copy.textContent = 'Copied ✓';
        window.setTimeout(() => { if (copy.isConnected) copy.innerHTML = oldText; }, 1900);
      } catch(e) {
        copy.textContent = 'Copy failed — open the link above';
        window.setTimeout(() => {if(copy.isConnected) copy.textContent = 'Copy APK link ⧉';}, 2600);
      }
      return;
    }
    const preview = event.target.closest('button[data-rw-app-preview]');
    if (preview) openPreview(preview);
  });
  let dialog;
  function openPreview(button) {
    const src=button.getAttribute('data-rw-app-preview');
    if (!src || !/^assets\/mobile-ui\/roadwatch-(?:drive|saved|map|insights)\.jpg$/.test(src)) return;
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.className='rw-app-lightbox';
      dialog.setAttribute('aria-label','RoadWatch mobile screen preview');
      dialog.innerHTML='<div class="rw-app-lightbox-head"><span></span><button type="button" class="rw-app-lightbox-close" aria-label="Close preview">×</button></div><img alt="Enlarged RoadWatch mobile screenshot"><p class="rw-app-lightbox-hint">Press Esc or close to return to the mobile page</p>';
      dialog.querySelector('button').addEventListener('click',()=>dialog.close());
      dialog.addEventListener('click',(e)=>{if(e.target===dialog)dialog.close();});
      document.body.appendChild(dialog);
    }
    dialog.querySelector('.rw-app-lightbox-head>span').textContent=button.getAttribute('data-rw-app-preview-title')||'RoadWatch app screen';
    dialog.querySelector('img').src=src;
    dialog.querySelector('img').alt=dialog.querySelector('.rw-app-lightbox-head>span').textContent;
    if(!dialog.open) dialog.showModal();
  }
  // The authenticated dashboard injects components after the script runs.
  // Pointer motion is therefore delegated and works for each newly loaded page.
  let activeStage=null,frame=0, px=0,py=0;
  document.addEventListener('pointermove',(e)=>{
    if (prefersReduced() || e.pointerType==='touch') return;
    const stage=e.target.closest('[data-rw-app-tilt]');
    if (!stage) { if(activeStage) {activeStage.style.setProperty('--rw-app-rotate-x','0deg');activeStage.style.setProperty('--rw-app-rotate-y','0deg');activeStage=null;}return; }
    activeStage=stage;
    const rect=stage.getBoundingClientRect();
    px=((e.clientX-rect.left)/rect.width-.5)*5;
    py=((e.clientY-rect.top)/rect.height-.5)*-4;
    if(frame)return;
    frame=requestAnimationFrame(()=>{frame=0;if(activeStage){activeStage.style.setProperty('--rw-app-rotate-x',`${py.toFixed(2)}deg`);activeStage.style.setProperty('--rw-app-rotate-y',`${px.toFixed(2)}deg`);}});
  },{passive:true});
  // A direct standalone link with #rw-app-install should open at the guide.
  function handleInitialGuideHash(){
    if (location.pathname.endsWith('/mobile-app.html') && location.hash==='#rw-app-install') {
      document.getElementById('rw-app-install')?.scrollIntoView({block:'start',behavior:'instant'});
    }
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',handleInitialGuideHash,{once:true}); else handleInitialGuideHash();
})();
