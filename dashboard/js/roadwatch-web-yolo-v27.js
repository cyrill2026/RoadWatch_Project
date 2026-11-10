/* RoadWatch v28 — image-only pothole inference. Authenticated FastAPI; no camera/video/DB writes. */
(()=>{'use strict';
  const TYPES=new Set(['image/jpeg','image/png','image/webp']);
  const MAX_UPLOAD=50*1024*1024, MAX_API=8*1024*1024, TIMEOUT=90000;
  function init(){
    const root=document.getElementById('rw-yolo-page');
    if(!root || root.dataset.initialized==='yes')return;
    root.dataset.initialized='yes';
    const by=id=>root.querySelector('#'+id);
    const ui={
      status:by('rw-yolo-api-state'),modelTitle:by('rw-yolo-model-title'),modelDesc:by('rw-yolo-model-description'),
      stage:by('rw-yolo-stage'),placeholder:by('rw-yolo-placeholder'),image:by('rw-yolo-image'),overlay:by('rw-yolo-overlay'),
      busy:by('rw-yolo-busy'),tag:by('rw-yolo-frame-tag'),meta:by('rw-yolo-frame-meta'),label:by('rw-yolo-source-label'),
      message:by('rw-yolo-message'),issue:by('rw-yolo-troubleshooting'),issueTitle:by('rw-yolo-issue-title'),
      issueBody:by('rw-yolo-issue-body'),retry:by('rw-yolo-retry'),threshold:by('rw-yolo-threshold'),
      thresholdText:by('rw-yolo-threshold-value'),count:by('rw-yolo-count'),latency:by('rw-yolo-latency'),
      highest:by('rw-yolo-highest'),results:by('rw-yolo-results-list'),input:by('rw-yolo-image-input'),
      upload:by('rw-yolo-upload-hero'),analyze:by('rw-yolo-analyze'),clear:by('rw-yolo-clear'),download:by('rw-yolo-download')
    };
    if(Object.values(ui).some(x=>!x)){console.error('RoadWatch image detector: a required element is missing.');return;}
    const ctx=ui.overlay.getContext('2d');
    const temp=document.createElement('canvas');const tempCtx=temp.getContext('2d');
    const apiBase=typeof RoadWatchAPI!=='undefined'?RoadWatchAPI.baseURL:'http://127.0.0.1:8000';
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let file=null,photoURL=null,ready=false,busy=false,request=null,seq=0,results=null;
    const current=()=>root.isConnected&&document.getElementById('rw-yolo-page')===root;
    const pct=x=>`${Math.round(Number(x)*100)}%`;
    const issue=(title,desc)=>{ui.issue.hidden=false;ui.issueTitle.textContent=title;ui.issueBody.textContent=desc};
    const clearIssue=()=>{ui.issue.hidden=true};
    const tell=(message,kind='')=>{ui.message.textContent=message;ui.message.className=`rw-yolo-message ${kind}`};
    function state(text,kind=''){
      ui.status.className=`rw-yolo-api-state ${kind}`;
      const dot=document.createElement('i');dot.setAttribute('aria-hidden','true');ui.status.replaceChildren(dot,document.createTextNode(text));
    }
    function controls(){ui.busy.hidden=!busy;ui.analyze.disabled=busy||!ready||!file;ui.download.disabled=busy||!results;}
    function resetResults(msg='Choose a road photograph to start.'){
      results=null;ui.count.textContent='NOT RUN';ui.latency.textContent='—';ui.highest.textContent='—';
      ui.results.replaceChildren();const p=document.createElement('p');p.className='rw-yolo-empty';p.textContent=msg;ui.results.append(p);
      ctx.clearRect(0,0,ui.overlay.width,ui.overlay.height);ui.meta.textContent='READY';controls();
    }
    function stopPending(){seq++;request?.abort();request=null;busy=false;controls()}
    function clearMedia(){
      stopPending();clearIssue();file=null;results=null;if(photoURL)URL.revokeObjectURL(photoURL);photoURL=null;
      ui.input.value='';ui.image.removeAttribute('src');ui.image.hidden=true;
      ui.overlay.hidden=true;ui.tag.hidden=true;ui.meta.hidden=true;ui.placeholder.hidden=false;
      ui.stage.style.aspectRatio='16/9';ui.label.textContent='IMAGE / NOT LOADED';
      resetResults('Upload an image, then click Detect Potholes.');tell('Attach a road photograph to begin.');
    }
    async function statusCheck(){
      state('Checking AI engine…');clearIssue();ui.modelTitle.textContent='Checking ONNX model…';
      const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),15000);
      try{
        const response=await fetch(`${apiBase}/web-yolo/status`,{credentials:'include',cache:'no-store',signal:controller.signal});
        const data=await response.json().catch(()=>({}));if(!current())return;
        if(response.status===401){ready=false;state('Sign in required','error');ui.modelTitle.textContent='Administrator login required';ui.modelDesc.textContent='Sign in to use image inference.';issue('Authentication required','Exit guest mode and sign in as an administrator.');return;}
        if(!response.ok)throw Error(String(data.detail||`HTTP ${response.status}`));
        ready=data.ready===true;state(ready?'ONNX READY':'MODEL UNAVAILABLE',ready?'ready':'error');
        ui.modelTitle.textContent=ready?'Pothole detector online':'Inference engine unavailable';
        ui.modelDesc.textContent=ready?`Trained ${data.engine||'ONNX'} model loaded. Attach a photo and press Detect Potholes.`:(data.error||'Check model location, Python dependencies, and your FastAPI terminal.');
        if(!ready)issue('Model unavailable',ui.modelDesc.textContent);
        else if(file)tell('Model is ready. Press Detect Potholes.','success');
      }catch(e){if(!current())return;ready=false;state('API CONNECTION FAILED','error');ui.modelTitle.textContent='FastAPI connection unavailable';ui.modelDesc.textContent=e.name==='AbortError'?'Model readiness check timed out.':e.message;issue('Could not connect to YOLO',`Check the FastAPI backend at ${apiBase}. ${ui.modelDesc.textContent}`)}
      finally{clearTimeout(timeout);if(current())controls();}
    }
    async function loadPhoto(next){
      if(!next)return;
      if(!TYPES.has(next.type)){tell('Choose a JPG, PNG, or WebP image.','error');return;}
      if(next.size>MAX_UPLOAD){tell('Image exceeds 50 MB. Choose a smaller file.','error');return;}
      stopPending();clearIssue();file=next;results=null;
      if(photoURL)URL.revokeObjectURL(photoURL);photoURL=URL.createObjectURL(next);
      ui.image.src=photoURL;ui.image.hidden=false;ui.placeholder.hidden=true;
      const local=seq;
      try{
        await ui.image.decode();if(!current()||local!==seq)return;
        const w=ui.image.naturalWidth,h=ui.image.naturalHeight;
        if(!(w>0&&h>0))throw Error('Invalid image dimensions');
        ui.stage.style.aspectRatio=`${w}/${h}`;ui.overlay.width=w;ui.overlay.height=h;
        ui.overlay.hidden=false;ui.tag.hidden=false;ui.meta.hidden=false;ui.label.textContent='IMAGE / READY';
        resetResults('Photo loaded. Click Detect Potholes to analyze it.');
        tell(ready?'Image loaded. Press Detect Potholes.':'Image loaded. Retry model connection when FastAPI is ready.',ready?'success':'');
      }catch(e){if(local===seq){clearMedia();tell('This image could not be opened. Try another photo.','error');}}
      controls();
    }
    async function prepareUpload(original){
      const bitmap=await createImageBitmap(original);
      try{
        if(original.size<=MAX_API&&bitmap.width*bitmap.height<=12_000_000)return original;
        const scale=Math.min(1,2560/bitmap.width,2560/bitmap.height,Math.sqrt(11_000_000/(bitmap.width*bitmap.height)));
        temp.width=Math.max(1,Math.round(bitmap.width*scale));temp.height=Math.max(1,Math.round(bitmap.height*scale));
        tempCtx.drawImage(bitmap,0,0,temp.width,temp.height);
        let quality=.88,blob;
        do{blob=await new Promise(resolve=>temp.toBlob(resolve,'image/jpeg',quality));quality-=.12;}while(blob&&blob.size>MAX_API&&quality>=.40);
        if(!blob||blob.size>MAX_API)throw Error('Image could not be reduced below 8 MB. Use a smaller photo.');
        return blob;
      }finally{bitmap.close();temp.width=0;temp.height=0;}
    }
    function drawBoxes(canvasCtx,w,h,data){
      if(!data||!Array.isArray(data.detections)||!(data.image_width>0&&data.image_height>0))return;
      const sx=w/data.image_width,sy=h/data.image_height;
      for(const item of data.detections){
        if(!Array.isArray(item.box)||item.box.length!==4)continue;
        const [x1,y1,x2,y2]=item.box.map(Number);const x=x1*sx,y=y1*sy,bw=(x2-x1)*sx,bh=(y2-y1)*sy;
        if(![x,y,bw,bh].every(Number.isFinite)||bw<=0||bh<=0)continue;
        const font=Math.max(13,Math.min(30,w/34));canvasCtx.save();
        canvasCtx.lineWidth=Math.max(3,w/300);canvasCtx.strokeStyle='#30e7e6';canvasCtx.shadowColor='#00ddff';canvasCtx.shadowBlur=Math.max(8,w/90);canvasCtx.strokeRect(x,y,bw,bh);canvasCtx.shadowBlur=0;
        const text=`POTHOLE ${pct(item.confidence)}`;canvasCtx.font=`700 ${font}px system-ui`;
        const labelW=canvasCtx.measureText(text).width+20,labelH=font+16,top=y>=labelH?y-labelH:y;
        canvasCtx.fillStyle='rgba(3,29,44,.96)';canvasCtx.fillRect(x,top,labelW,labelH);
        canvasCtx.fillStyle='#e2ffff';canvasCtx.fillText(text,x+9,top+font+3);canvasCtx.restore();
      }
    }
    function render(data){
      if(!data||!Array.isArray(data.detections)||!Number.isInteger(data.count))throw Error('Unexpected inference response. Confirm your updated FastAPI source is running.');
      results=data;ui.count.textContent=`${data.count} FOUND`;
      ui.latency.textContent=Number.isFinite(data.inference_ms)?`${Math.round(data.inference_ms)} ms`:'—';
      ui.highest.textContent=data.count?pct(Math.max(...data.detections.map(d=>d.confidence))):'—';
      ui.results.replaceChildren();
      if(!data.count){const p=document.createElement('p');p.className='rw-yolo-empty';p.textContent=`No pothole prediction passed ${ui.threshold.value}% confidence.${Number.isFinite(data.highest_raw_pothole_score)?` Highest raw pothole score: ${pct(data.highest_raw_pothole_score)} (not a confirmed detection).`:''} Try a different photo or carefully adjust the threshold.`;ui.results.append(p);}
      data.detections.forEach((d,i)=>{
        const el=document.createElement('div');el.className='rw-yolo-result';
        const dot=document.createElement('span');dot.className='rw-yolo-result-dot';dot.setAttribute('aria-hidden','true');
        const main=document.createElement('div');main.className='rw-yolo-result-main';const details=document.createElement('div');
        const name=document.createElement('strong');name.textContent=`Pothole #${i+1}`;
        const box=document.createElement('small');box.textContent=`Box ${(d.box||[]).map(n=>Math.round(n)).join(', ')}`;
        const score=document.createElement('b');score.textContent=pct(d.confidence);details.append(name,box);main.append(details,score);el.append(dot,main);ui.results.append(el);
        if(!reduced&&window.gsap?.fromTo)window.gsap.fromTo(el,{opacity:0,x:12},{opacity:1,x:0,duration:.38,delay:i*.07,ease:'power2.out'});
      });
      ctx.clearRect(0,0,ui.overlay.width,ui.overlay.height);drawBoxes(ctx,ui.overlay.width,ui.overlay.height,data);
      ui.meta.textContent=`${data.count} POTHOLE${data.count===1?'':'S'} · ${Number.isFinite(data.inference_ms)?Math.round(data.inference_ms)+' MS':'COMPLETE'}`;
      controls();
    }
    async function analyze(){
      if(!file){tell('Attach a photograph first.','error');return;}
      if(!ready){issue('Model unavailable','Start your FastAPI terminal and click Retry model connection.');return;}
      stopPending();const mySeq=seq;const controller=new AbortController();request=controller;busy=true;controls();clearIssue();tell('Analyzing this photo with your trained YOLO model…');
      let timedOut=false;const timeout=setTimeout(()=>{timedOut=true;controller.abort();},TIMEOUT);
      try{
        const body=await prepareUpload(file);if(!current()||mySeq!==seq)return;
        const r=await fetch(`${apiBase}/web-yolo/infer?confidence=${Number(ui.threshold.value)/100}`,{method:'POST',credentials:'include',headers:{'Content-Type':body.type||'image/jpeg','Accept':'application/json'},body,signal:controller.signal});
        const data=await r.json().catch(()=>({}));if(!current()||mySeq!==seq)return;
        if(r.status===401)throw Error('Session expired. Please sign in again.');
        if(r.status===403)throw Error('Cross-origin request blocked. Confirm ROADWATCH_WEB_ORIGINS matches your dashboard address.');
        if(!r.ok)throw Error(typeof data.detail==='string'?data.detail:`YOLO request returned HTTP ${r.status}.`);
        render(data);tell(data.count?`${data.count} pothole${data.count===1?'':'s'} detected. No records saved.`:'Analysis finished. No potholes met this threshold.','success');
      }catch(err){
        if(!current()||mySeq!==seq)return;
        const message=err.name==='AbortError'?(timedOut?'Analysis timed out. Check FastAPI logs.':'Analysis was interrupted.'):err.message;
        if(err.name!=='AbortError'||timedOut){resetResults('No result returned. Check the error and retry.');ui.count.textContent='FAILED';tell('Detection failed: '+message,'error');issue('Inference did not finish',message);}
      }finally{clearTimeout(timeout);if(current()&&mySeq===seq){request=null;busy=false;controls();}}
    }
    function download(){
      if(!results||!ui.image.complete)return;
      const canvas=document.createElement('canvas');canvas.width=ui.image.naturalWidth;canvas.height=ui.image.naturalHeight;
      const dc=canvas.getContext('2d');dc.drawImage(ui.image,0,0,canvas.width,canvas.height);drawBoxes(dc,canvas.width,canvas.height,results);
      canvas.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='RoadWatch_Pothole_Result.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);},'image/png');
    }
    ui.upload.addEventListener('click',()=>ui.input.click());
    ui.input.addEventListener('change',()=>loadPhoto(ui.input.files?.[0]));
    ui.analyze.addEventListener('click',analyze);ui.clear.addEventListener('click',clearMedia);ui.retry.addEventListener('click',statusCheck);ui.download.addEventListener('click',download);
    ui.threshold.addEventListener('input',()=>{ui.thresholdText.textContent=`${ui.threshold.value}%`;if(results)tell('Threshold changed. Select Detect Potholes to reanalyze this photograph.');});
    ui.stage.addEventListener('dragover',e=>{e.preventDefault();ui.stage.classList.add('rw-yolo-dragover');});
    ui.stage.addEventListener('dragleave',()=>ui.stage.classList.remove('rw-yolo-dragover'));
    ui.stage.addEventListener('drop',e=>{e.preventDefault();ui.stage.classList.remove('rw-yolo-dragover');loadPhoto(e.dataTransfer?.files?.[0]);});
    function paste(e){if(!current()||/^(INPUT|TEXTAREA)$/i.test(document.activeElement?.tagName)||document.activeElement?.isContentEditable)return;
      const image=[...(e.clipboardData?.files||[])].find(f=>TYPES.has(f.type));if(image){e.preventDefault();loadPhoto(image);}}
    document.addEventListener('paste',paste);
    const observer=new MutationObserver(()=>{if(!current())cleanup();});observer.observe(document.getElementById('page-content')||document.body,{childList:true});
    let cleaned=false;function cleanup(){if(cleaned)return;cleaned=true;stopPending();if(photoURL)URL.revokeObjectURL(photoURL);document.removeEventListener('paste',paste);observer.disconnect();}
    window.RoadWatchWebYOLO={version:'v28-image-only',status:statusCheck,stop:cleanup};
    controls();statusCheck();
  }
  window.initializeRoadWatchWebYOLO=init;
})();
