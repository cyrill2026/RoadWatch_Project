/* RoadWatch / Precision in Motion — reliable geographic density layer.
 * Density is a NON-INTERACTIVE UNDERLAY; real GPS marker layers are never
 * removed when changing display modes, so tooltips/tags and click handlers
 * remain available. Coordinates derive exclusively from existing records.
 */
(()=>{'use strict';
  const number=v=>v===null||v===undefined||v===''?null:(Number.isFinite(Number(v))?Number(v):null);
  const coords=d=>{const lat=number(d.latitude),lng=number(d.longitude);return lat!==null&&lng!==null&&lat>=-90&&lat<=90&&lng>=-180&&lng<=180?[lat,lng]:null;};
  const confidence=d=>{const n=number(d.confidence);return n===null?0:Math.max(0,Math.min(1,n));};
  const validDate=value=>{const n=Date.parse(value||'');return Number.isFinite(n)?n:null;};
  let map=null,canvas=null,layer=null,mode='markers',points=[],renderFrame=0,resizeObserver=null;
  function filtered(data){
    const from=document.getElementById('rw21-map-from')?.value||'';
    const to=document.getElementById('rw21-map-to')?.value||'';
    const min=number(document.getElementById('rw21-map-confidence')?.value)||0;
    const fromTime=from?Date.parse(from+'T00:00:00'):null,toTime=to?Date.parse(to+'T23:59:59.999'):null;
    return (Array.isArray(data)?data:[]).filter(d=>{
      const stamp=validDate(d.detected_at);
      return confidence(d)>=min/100&&(!from||stamp!==null&&stamp>=fromTime)&&(!to||stamp!==null&&stamp<=toTime);
    });
  }
  function draw(){
    renderFrame=0;
    if(!map||!canvas||mode!=='density')return;
    const size=map.getSize();
    if(!size.x||!size.y)return;
    const origin=map.containerPointToLayerPoint([0,0]);
    L.DomUtil.setPosition(canvas,origin);
    const ratio=Math.min(window.devicePixelRatio||1,1.5);
    const w=Math.ceil(size.x*ratio),h=Math.ceil(size.y*ratio);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;canvas.style.width=`${size.x}px`;canvas.style.height=`${size.y}px`;}
    const ctx=canvas.getContext('2d');if(!ctx)return;
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,size.x,size.y);
    const radius=Math.max(20,Math.min(46,size.x*.038));
    const buckets=new Map();
    for(const p of points){
      const xy=map.latLngToContainerPoint(p);
      if(xy.x< -radius||xy.x>size.x+radius||xy.y< -radius||xy.y>size.y+radius)continue;
      const key=Math.floor(xy.x/18)+':'+Math.floor(xy.y/18);
      let cell=buckets.get(key);if(!cell){cell={x:0,y:0,n:0};buckets.set(key,cell);}
      cell.x+=xy.x;cell.y+=xy.y;cell.n++;
    }
    for(const cell of buckets.values()){
      const x=cell.x/cell.n,y=cell.y/cell.n;
      const intensity=Math.min(1,.58+Math.log2(cell.n+1)*.14);
      const g=ctx.createRadialGradient(x,y,0,x,y,radius);
      g.addColorStop(0,`rgba(0,217,255,${(.35*intensity).toFixed(3)})`);
      g.addColorStop(.30,`rgba(34,191,230,${(.22*intensity).toFixed(3)})`);
      g.addColorStop(.70,`rgba(25,129,255,${(.085*intensity).toFixed(3)})`);
      g.addColorStop(1,'rgba(25,129,255,0)');
      ctx.fillStyle=g;ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
    }
  }
  function schedule(){if(renderFrame)cancelAnimationFrame(renderFrame);renderFrame=requestAnimationFrame(draw);}
  function detach(){
    if(renderFrame)cancelAnimationFrame(renderFrame);
    renderFrame=0;
    if(map)map.off('move zoom zoomend viewreset resize',schedule);
    resizeObserver?.disconnect();resizeObserver=null;
    if(layer&&map?.hasLayer(layer))map.removeLayer(layer);
    else canvas?.remove();
    map=null;layer=null;canvas=null;
  }
  function attach(next){
    if(map===next&&canvas){schedule();return;}
    detach();
    if(!next||!window.L)return;
    map=next;
    layer=L.layerGroup();
    // A Leaflet-native layer lets the map own position/lifecycle, avoiding
    // orphan canvases after navigation and preserving marker keyboard access.
    canvas=L.DomUtil.create('canvas','rw22-density-canvas',map.getPanes().overlayPane);
    canvas.setAttribute('aria-hidden','true');
    canvas.style.position='absolute';canvas.style.pointerEvents='none';
    map.on('move zoom zoomend viewreset resize',schedule);
    if(window.ResizeObserver){resizeObserver=new ResizeObserver(()=>{map?.invalidateSize({pan:false});schedule();});resizeObserver.observe(map.getContainer());}
    setMode(document.querySelector('[data-rw21-layer][aria-pressed="true"]')?.dataset.rw21Layer||mode);
  }
  function setMode(next){
    if(!['markers','density'].includes(next))return;
    mode=next;
    document.querySelectorAll('[data-rw21-layer]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.rw21Layer===mode)));
    if(canvas){canvas.style.display=mode==='density'?'block':'none';if(mode==='density')schedule();}
    // CRITICAL: NEVER remove the marker cluster from the map in density mode.
    // Each marker retains its popup, tooltip, keyboard access and click target.
    const note=document.getElementById('rw21-map-layer-note');
    if(note)note.textContent=mode==='density'?'Density indicates concentrations of real GPS observations. Markers remain clickable. No severity is inferred.':'Markers show individual pothole observations. Select a marker for details.';
  }
  function sync(data){
    const records=Array.isArray(data)?data:[];
    points=records.map(coords).filter(Boolean);
    const count=document.getElementById('rw21-map-filter-count');
    if(count)count.textContent=`${points.length.toLocaleString()} mapped${records.length>points.length?` · ${records.length-points.length} without valid GPS`:''}`;
    schedule();
  }
  function bind(){
    const root=document.querySelector('.detection-map-page');if(!root||root.dataset.rw22MapBound)return;
    root.dataset.rw22MapBound='true';
    root.querySelectorAll('[data-rw21-layer]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.rw21Layer)));
    const update=()=>{
      const v=document.getElementById('rw21-map-confidence')?.value||'0';
      const label=document.getElementById('rw21-map-confidence-label');if(label)label.textContent=`${v}%`;
      if(typeof applyDamageFilter==='function')applyDamageFilter('Pothole');
    };
    ['rw21-map-from','rw21-map-to','rw21-map-confidence'].forEach(id=>document.getElementById(id)?.addEventListener('change',update));
    document.getElementById('rw21-map-confidence')?.addEventListener('input',()=>{const v=document.getElementById('rw21-map-confidence');const l=document.getElementById('rw21-map-confidence-label');if(v&&l)l.textContent=`${v.value}%`;});
    document.getElementById('rw21-map-reset')?.addEventListener('click',()=>{
      ['rw21-map-from','rw21-map-to'].forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
      const v=document.getElementById('rw21-map-confidence');if(v)v.value='0';
      const status=document.getElementById('verification-status-filter');if(status)status.value='All';update();
    });
    setMode(mode);
  }
  window.RW21Map={attach,detach,filter:filtered,sync,bind,setMode,getState:()=>({mode,count:points.length,hasMap:!!map,hasCanvas:!!canvas})};
})();
