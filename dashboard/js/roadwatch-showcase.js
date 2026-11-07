/* RoadWatch Mobile Studio — interactive, front-end-only product demo.
 * Grounded in the user-provided Flutter screenshots. No access to GPS, camera,
 * detection model, user account, local persistence, or backend endpoints.
 */
(()=>{
 'use strict';
 const stages={
   ready:{heading:'Ready for a road scan',detail:'Choose Start Live or Scan Once on the phone. This demonstration uses a drawn road, not your camera.',label:'READY',progress:0},
   scanning:{heading:'Mobile vision is scanning',detail:'The illustrated camera view highlights the roadway while an on-device scan runs.',label:'SCANNING',progress:40},
   detected:{heading:'Pothole candidate identified',detail:'The detection frame settles over the illustrated pothole as the simulated classifier reports a candidate.',label:'POTHOLE DETECTED',progress:73},
   located:{heading:'Location evidence attached',detail:'A demonstration GPS marker is linked to the pothole. No actual GPS reading is collected.',label:'GPS LINKED · DEMO',progress:92},
   complete:{heading:'Observation ready to save',detail:'Tap Save sample to add this observation to the demonstration History and Map views.',label:'READY TO SAVE',progress:100},
   saved:{heading:'Sample saved in this demo',detail:'Your illustrative record appears in the demo History, Map, and Insights tabs. It was not sent to RoadWatch.',label:'DEMO SAVED',progress:100}
 };
 const images=[
   {file:'roadwatch-drive.jpg',title:'Drive mode',text:'Mobile camera controls and readiness indicators'},
   {file:'roadwatch-saved.jpg',title:'Saved insights',text:'Offline records and pending synchronization'},
   {file:'roadwatch-map.jpg',title:'RoadWatch Map',text:'GPS markers and cached observations'},
   {file:'roadwatch-insights.jpg',title:'Pothole insights',text:'Summary and model-confidence presentation'}
 ];
 const render=(root)=>{
   if(root.dataset.rwStudioMounted)return;
   root.dataset.rwStudioMounted='true';
   const prefix=root.dataset.assetsPrefix||'assets/mobile-ui/';
   const isLogin=root.dataset.rwShowcase==='login';
   root.classList.add('rw-showcase');
   root.innerHTML=`
    <div class="rw-showcase-inner">
      <header class="rw-showcase-header">
        <div><span class="rw-showcase-kicker"><i></i> THE ROADWATCH MOBILE EXPERIENCE / INTERACTIVE PREVIEW</span>
        <h2>${isLogin?'Take a closer look<br>before you sign in.':'From the moving road<br>to a meaningful record.'}</h2></div>
        <p>Explore a guided, <strong>illustrative</strong> walkthrough based on the RoadWatch Flutter interface. Scan the road, identify a pothole, attach a sample location, and review the demo observation.</p>
      </header>
      <div class="rw-showcase-layout">
       <div class="rw-demo-device-side">
        <div class="rw-demo-halo" aria-hidden="true"></div>
        <div class="rw-demo-phone" aria-label="Interactive RoadWatch mobile demonstration">
         <div class="rw-demo-phone-inner">
          <div class="rw-demo-os"><span>9:41</span><span>● ▴ ▰ 5G ▮</span></div>
          <div class="rw-demo-display" data-demo-view-container>
           <div class="rw-demo-screen" data-view="drive">
            <div class="rw-demo-headcard">
             <div class="rw-demo-brand"><span class="rw-demo-mark" aria-hidden="true">⌁</span><div><strong>ROADWATCH</strong><small>AI ROAD MONITORING</small></div><span class="rw-demo-ready"><i></i> READY</span></div>
             <div class="rw-demo-pills"><span class="rw-demo-chip"><b>▣</b> YOLO READY</span><span class="rw-demo-chip rw-demo-gps"><b>⌖</b> <span data-demo-gps>GPS WAITING</span></span></div>
             <div class="rw-demo-note">ⓘ <span data-demo-notice>RoadWatch ready</span></div>
            </div>
            <div class="rw-demo-camera">
             <div class="rw-demo-camera-top"><span><i></i> MOBILE CAMERA / SIMULATION</span><span>YOLO · ONNX</span></div>
             <div class="rw-demo-road-shot">
              <div class="rw-demo-road-surface"></div><div class="rw-demo-road-mark"></div>
              <div class="rw-demo-road-pothole" aria-hidden="true"></div>
              <div class="rw-demo-detection-box"><span>POTHOLE · DEMO</span></div>
              <div class="rw-demo-scan-line"></div>
              <div class="rw-demo-gps-pin">⌖ <span>GPS LINKED</span></div>
             </div>
             <div class="rw-demo-camera-bottom"><span data-demo-camera-status>Road surface in view</span><span class="rw-demo-live-dot" aria-hidden="true"></span></div>
            </div>
            <div class="rw-demo-drive-controls">
             <div class="rw-demo-drive-heading"><b>● &nbsp; DRIVE MODE</b><span>POTHOLE ONLY</span></div>
             <div class="rw-demo-main-actions"><button type="button" data-demo-action="scan" data-scan="live" class="rw-demo-action-primary">▣ <span>START LIVE</span></button><button type="button" data-demo-action="scan" data-scan="once" class="rw-demo-action-secondary">◎ SCAN ONCE</button></div>
             <div class="rw-demo-save-wrap"><button type="button" class="rw-demo-save" data-demo-action="save" hidden>✓ Save sample observation</button></div>
            </div>
           </div>
           <div class="rw-demo-screen" data-view="history" hidden>
            <h3 class="rw-demo-view-title">Saved pothole insights</h3><div class="rw-demo-history-lead"><span>ROADWATCH · LOCAL MEMORY</span><strong>Available even offline</strong><p>Demo observations stored only for this preview.</p><div><b data-demo-saved-count>0</b><small>Saved in demo</small></div></div>
            <div class="rw-demo-search">⌕ &nbsp; Search detections</div><div data-demo-history-list class="rw-demo-list"><div class="rw-demo-empty">No demo records yet.<br>Scan a pothole, then tap Save sample.</div></div>
           </div>
           <div class="rw-demo-screen" data-view="map" hidden>
            <h3 class="rw-demo-view-title">RoadWatch Map</h3><div class="rw-demo-map-summary"><strong><span data-demo-map-count>0</span> sample detections</strong><small>ILLUSTRATIVE MAP · NO LIVE LOCATION</small></div><div class="rw-demo-map-canvas"><div class="rw-demo-map-river"></div><div class="rw-demo-map-road a"></div><div class="rw-demo-map-road b"></div><div class="rw-demo-map-road c"></div><span class="rw-demo-map-label">ROADWATCH / SAMPLE AREA</span><span class="rw-demo-map-marker" hidden>⌖</span></div>
           </div>
           <div class="rw-demo-screen" data-view="insights" hidden><h3 class="rw-demo-view-title">Pothole Statistics</h3><span class="rw-demo-insight-kicker">DETECTION INTELLIGENCE</span><h4>Road monitoring insights</h4><div class="rw-demo-insight-grid"><div><span>⌁</span><b data-demo-insight-total>0</b><small>DEMO RECORDS</small></div><div><span>△</span><b data-demo-insight-pothole>0</b><small>POTHOLES</small></div><div class="rw-demo-insight-wide"><span>⌁</span><b data-demo-insight-confidence>—</b><small>SAMPLE CONFIDENCE</small></div></div><div class="rw-demo-insight-tail">These values are from this interactive demo only.</div></div>
          </div>
          <nav class="rw-demo-tabs" role="tablist" aria-label="Mobile demonstration screens"><button type="button" data-demo-view="drive" role="tab" aria-selected="true">◉<small>Drive</small></button><button type="button" data-demo-view="history" role="tab" aria-selected="false">▣<small>History</small></button><button type="button" data-demo-view="map" role="tab" aria-selected="false">⌖<small>Map</small></button><button type="button" data-demo-view="insights" role="tab" aria-selected="false">⌁<small>Insights</small></button></nav>
          <div class="rw-demo-system-bar" aria-hidden="true"></div>
         </div>
        </div>
        <div class="rw-demo-under-device"><i></i> INTERACTIVE VISUALIZATION <span>NOT CONNECTED TO YOUR RECORDS</span></div>
       </div>
       <div class="rw-demo-guide">
        <span class="rw-demo-overline">SEE THE PROCESS IN ACTION</span><h3>Try a pothole scan.</h3><p>Press <strong>Scan Once</strong> on the phone to walk through the entire RoadWatch capture process. The simulated detection can then be saved and explored.</p>
        <div class="rw-demo-stage-list" aria-label="Simulation progress">
          <div data-demo-step="0"><span>01</span><div><b>Mobile capture</b><small>Point the virtual phone camera at the road</small></div><i></i></div>
          <div data-demo-step="1"><span>02</span><div><b>AI scanning</b><small>Observe the roadway and locate potential damage</small></div><i></i></div>
          <div data-demo-step="2"><span>03</span><div><b>Pothole detection</b><small>Show the bounding box around a candidate</small></div><i></i></div>
          <div data-demo-step="3"><span>04</span><div><b>Location and review</b><small>Attach a demo location and prepare a record</small></div><i></i></div>
        </div>
        <div class="rw-demo-dynamic" role="status" aria-live="polite"><div><span data-demo-status>READY</span><span data-demo-percent>0%</span></div><div class="rw-demo-meter"><span data-demo-meter></span></div><strong data-demo-heading>Ready for a road scan</strong><p data-demo-detail>Choose Start Live or Scan Once on the phone. This demonstration uses a drawn road, not your camera.</p></div>
        <div class="rw-demo-guide-actions"><button type="button" data-demo-action="scan" class="rw-demo-guide-start">▶ Run scan demo</button><button type="button" data-demo-action="reset" class="rw-demo-guide-reset">↻ Reset</button></div>
       </div>
      </div>
      <div class="rw-demo-screenshot-section">
       <div class="rw-demo-gallery-heading"><div><span>ACTUAL FLUTTER APP SCREENSHOTS</span><h3>Designed for the road, not just the desktop.</h3></div><p>The following images come from the RoadWatch mobile interface you provided. Tap one to inspect it.</p></div>
       <div class="rw-demo-gallery">${images.map((im,i)=>`<button type="button" class="rw-demo-gallery-item" data-demo-shot="${i}" aria-label="View mobile screenshot: ${im.title}"><div class="rw-demo-gallery-image"><img loading="lazy" src="${prefix+im.file}" alt="Actual RoadWatch Flutter screenshot: ${im.title}"></div><strong>${im.title}</strong><small>${im.text}</small></button>`).join('')}</div>
      </div>
      <div class="rw-demo-footnote">The interactive phone is a visual demonstration. Its detection, timing, location, and saved records are illustrative and never affect the actual RoadWatch backend.</div>
    </div>
    <dialog class="rw-demo-lightbox" aria-label="RoadWatch mobile screenshot preview"><button type="button" class="rw-demo-close" data-demo-close aria-label="Close screenshot preview">×</button><img alt="Expanded RoadWatch mobile app screenshot"><p></p></dialog>`;
   let stage='ready', view='drive', saved=0, inProgress=false, timers=[], sequenceToken=0;
   const q=(selector)=>root.querySelector(selector);
   const qa=(selector)=>[...root.querySelectorAll(selector)];
   const camera=q('.rw-demo-road-shot');
   function cancelTimers(){sequenceToken++;timers.forEach(clearTimeout);timers=[];inProgress=false;}
   function stageIndex(key){return key==='ready'?0:key==='scanning'?1:key==='detected'?2:3;}
   function setStage(key){
      stage=key;root.dataset.demoStage=key;
      const data=stages[key];
      q('[data-demo-heading]').textContent=data.heading;
      q('[data-demo-detail]').textContent=data.detail;
      q('[data-demo-status]').textContent=data.label;
      q('[data-demo-percent]').textContent=data.progress+'%';
      q('[data-demo-meter]').style.width=data.progress+'%';
      q('[data-demo-camera-status]').textContent=data.label;
      q('[data-demo-notice]').textContent=key==='ready'?'RoadWatch ready':key==='scanning'?'Analyzing illustrated camera frames':key==='detected'?'Pothole candidate · Demo':key==='located'?'GPS linked · Demo':key==='complete'?'Ready to save sample':'Sample saved locally (demo)';
      q('[data-demo-gps]').textContent=['located','complete','saved'].includes(key)?'GPS LINKED':'GPS WAITING';
      q('[data-demo-action="save"]').hidden=!['complete','saved'].includes(key)||key==='saved';
      const index=stageIndex(key);qa('[data-demo-step]').forEach(el=>{const n=Number(el.dataset.demoStep);el.classList.toggle('is-active',n===index);el.classList.toggle('is-complete',n<index||key==='saved');});
      q('.rw-demo-live-dot').classList.toggle('is-live',key==='scanning');
   }
   function setView(next){
     view=next;qa('[data-view]').forEach(el=>el.hidden=el.dataset.view!==next);
     qa('[data-demo-view]').forEach(el=>{const active=el.dataset.demoView===next;el.setAttribute('aria-selected',String(active));el.classList.toggle('is-active',active)});
   }
   function syncSaved(){
      qa('[data-demo-saved-count],[data-demo-map-count],[data-demo-insight-total],[data-demo-insight-pothole]').forEach(el=>el.textContent=String(saved));
      q('[data-demo-insight-confidence]').textContent=saved?'87% demo':'—';
      q('.rw-demo-map-marker').hidden=saved===0;
      q('[data-demo-history-list]').innerHTML=saved?`<div class="rw-demo-history-record"><strong>⌁ &nbsp; Pothole candidate <em>DEMO</em></strong><small>Sample observation · GPS linked (illustrative)</small><span></span><small>Saved to this in-page simulation only</small></div>`:'<div class="rw-demo-empty">No demo records yet.<br>Scan a pothole, then tap Save sample.</div>';
   }
   function scan(){
      cancelTimers();setView('drive');inProgress=true;setStage('scanning');
      const token=sequenceToken;
      const schedule=(delay,fn)=>timers.push(setTimeout(()=>{if(token===sequenceToken)fn();},delay));
      schedule(1250,()=>setStage('detected'));
      schedule(2470,()=>setStage('located'));
      schedule(3550,()=>{inProgress=false;setStage('complete');});
   }
   function save(){if(!['complete','saved'].includes(stage)||stage==='saved')return;saved=1;syncSaved();setStage('saved');setView('history');}
   function reset(){cancelTimers();saved=0;syncSaved();setStage('ready');setView('drive');}
   root.addEventListener('click',e=>{
      const action=e.target.closest('[data-demo-action]');if(action){const key=action.dataset.demoAction;if(key==='scan')scan();else if(key==='save')save();else if(key==='reset')reset();return;}
      const nav=e.target.closest('[data-demo-view]');if(nav){setView(nav.dataset.demoView);return;}
      const shot=e.target.closest('[data-demo-shot]');if(shot){const idx=Number(shot.dataset.demoShot),img=images[idx];if(!img)return;const dialog=q('.rw-demo-lightbox');dialog.querySelector('img').src=prefix+img.file;dialog.querySelector('img').alt='Expanded RoadWatch Flutter screenshot: '+img.title;dialog.querySelector('p').textContent=img.title+' · Actual mobile UI screenshot';if(typeof dialog.showModal==='function')dialog.showModal();return;}
      if(e.target.closest('[data-demo-close]'))q('.rw-demo-lightbox').close();
   });
   const dialog=q('.rw-demo-lightbox');dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
   window.addEventListener('pagehide',cancelTimers,{once:true});
   setStage('ready');syncSaved();setView('drive');
 };
 window.RoadWatchMobileStudioMountAll=(scope=document)=>scope.querySelectorAll('[data-rw-showcase]').forEach(render);
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>window.RoadWatchMobileStudioMountAll());else window.RoadWatchMobileStudioMountAll();
})();
