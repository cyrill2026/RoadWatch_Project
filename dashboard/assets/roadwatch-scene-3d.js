/* RoadWatch Vision / REAL 3D CINEMATIC SCENE — Deep Smooth v5
   Fixed diagonal camera • actual GLB car/motorcycle • proper 3D road
   • timed approach/scan/detect/locate • restrained transparent scanning.
   The simulation is PRESENTATIONAL only. No backend calls, no real detections.
*/
import * as THREE from 'three';
import {loadVehicle} from './roadwatch-vehicle-models.js';
import {createMobileCaptureRig,makeCameraScanBeam,updateCameraScanBeam} from './roadwatch-mobile-capture.js';
const TWO_PI=Math.PI*2;
const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const fade=(t,inA,inB,outA,outB)=>ease((t-inA)/(inB-inA))*(1-ease((t-outA)/(outB-outA)));
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
// Internal, invisible adaptive render-quality thresholds. No FPS counter or badge.
const perfLimits={maxDPR:1.0,minDPR:1.0,sampleMs:2500,hudMs:40};

const CAPTIONS=[
  ['01 / MOBILE CAPTURE','Observing the road ahead'],
  ['02 / MOBILE CAMERA SCAN','Scanning from the mounted phone'],
  ['03 / AI IDENTIFICATION','Pothole detected'],
  ['04 / GPS LOCATION (DEMO)','Location linked to pothole (demo)']
];
const COLORS={cyan:0x58eddd,blue:0x4aa8c3,road:0x182d3a,roadEdge:0x284454};

function makeAsphaltTexture(){
  // Texture is generated once, in memory. Fine, low-contrast grain rather than a grid.
  const canvas=document.createElement('canvas'); canvas.width=256;canvas.height=256;
  const ctx=canvas.getContext('2d');const img=ctx.createImageData(256,256);
  for(let i=0;i<img.data.length;i+=4){
    const n=Math.floor(20+Math.random()*16),t=Math.floor(Math.random()*6);
    img.data[i]=n;img.data[i+1]=n+9+t;img.data[i+2]=n+15+t;
    img.data[i+3]=255;
  }
  ctx.putImageData(img,0,0);
  const texture=new THREE.CanvasTexture(canvas);
  texture.wrapS=THREE.RepeatWrapping;texture.wrapT=THREE.RepeatWrapping;
  texture.repeat.set(2,18);texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}
function makeRoad(scene){
  // A continuous real 3D road, not a rotated SVG panel.
  const roadGroup=new THREE.Group();scene.add(roadGroup);
  const asphalt=new THREE.Mesh(
    new THREE.PlaneGeometry(6.8,130),
    new THREE.MeshStandardMaterial({map:makeAsphaltTexture(),color:0x67828e,metalness:.08,roughness:.96,side:THREE.DoubleSide})
  );
  asphalt.rotation.x=-Math.PI/2;asphalt.receiveShadow=true;roadGroup.add(asphalt);
  const shoulderMat=new THREE.MeshStandardMaterial({color:COLORS.roadEdge,roughness:.94});
  for(const x of [-3.45,3.45]){
    const shoulder=new THREE.Mesh(new THREE.BoxGeometry(.20,.06,130),shoulderMat);
    shoulder.position.set(x,-.05,0);shoulder.receiveShadow=true;roadGroup.add(shoulder);
  }
  const lineMat=new THREE.MeshBasicMaterial({color:0xb2cad2,transparent:true,opacity:.72,depthWrite:false});
  const white=new THREE.MeshBasicMaterial({color:0xd6e4e8,transparent:true,opacity:.8,depthWrite:false});
  for(const x of [-3.12,3.12]){
    const edge=new THREE.Mesh(new THREE.PlaneGeometry(.04,130),lineMat);
    edge.rotation.x=-Math.PI/2;edge.position.set(x,.018,0);roadGroup.add(edge);
  }
  // One instanced draw instead of ~35 individual meshes; identical stripe geometry.
  const stripePositions=[];
  for(let z=-63;z<65;z+=3.75)stripePositions.push(z);
  const stripes=new THREE.InstancedMesh(new THREE.PlaneGeometry(.082,1.7),white,stripePositions.length);
  const stripeMatrix=new THREE.Matrix4();
  const stripeRotation=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2);
  const stripeScale=new THREE.Vector3(1,1,1);
  for(let i=0;i<stripePositions.length;i++){
    stripeMatrix.compose(new THREE.Vector3(0,.019,stripePositions[i]),stripeRotation,stripeScale);
    stripes.setMatrixAt(i,stripeMatrix);
  }
  stripes.instanceMatrix.needsUpdate=true;
  stripes.computeBoundingSphere();
  roadGroup.add(stripes);
  const edgeGlowMat=new THREE.MeshBasicMaterial({color:0x378b9b,transparent:true,opacity:.12,blending:THREE.AdditiveBlending,depthWrite:false});
  for(const x of [-3.43,3.43]){
    const line=new THREE.Mesh(new THREE.PlaneGeometry(.16,130),edgeGlowMat);
    line.rotation.x=-Math.PI/2;line.position.set(x,.026,0);roadGroup.add(line);
  }
  return roadGroup;
}

function makePothole(scene){
  // Cracked 3D asphalt opening with an irregular raised rim and dark depressed core.
  const group=new THREE.Group();group.position.set(.77,.025,-4.08);
  const n=28, outer=[], inner=[], bottom=[], pos=[],idx=[];
  for(let i=0;i<n;i++){
    const a=i*TWO_PI/n;
    const jitter=(Math.sin(i*2.7)+Math.cos(i*4.8))*.044;
    const radius=1.0+jitter;
    outer.push(new THREE.Vector3(Math.cos(a)*.74*radius,.012,Math.sin(a)*.55*radius));
    inner.push(new THREE.Vector3(Math.cos(a)*.57*radius,-.016,Math.sin(a)*.41*radius));
    bottom.push(new THREE.Vector3(Math.cos(a)*.43*radius,-.032,Math.sin(a)*.29*radius));
  }
  function strip(a,b,material){
    const g=new THREE.BufferGeometry(),data=[];
    for(let i=0;i<n;i++){const j=(i+1)%n;const v=[a[i],b[i],b[j],a[i],b[j],a[j]];v.forEach(p=>data.push(p.x,p.y,p.z));}
    g.setAttribute('position',new THREE.Float32BufferAttribute(data,3));g.computeVertexNormals();
    group.add(new THREE.Mesh(g,material));
  }
  strip(outer,inner,new THREE.MeshStandardMaterial({color:0x41515b,roughness:1,side:THREE.DoubleSide}));
  strip(inner,bottom,new THREE.MeshStandardMaterial({color:0x17252d,roughness:1,side:THREE.DoubleSide}));
  const black=new THREE.Mesh(new THREE.CircleGeometry(.44,30),new THREE.MeshBasicMaterial({color:0x030e16,side:THREE.DoubleSide}));
  black.rotation.x=-Math.PI/2;black.scale.y=.72;black.position.y=.008;group.add(black);
  scene.add(group);
  return {group,position:new THREE.Vector3(.77,.055,-4.08)};
}

// Lightweight gradient contact shadow: one transparent quad, no shadow-map
// depth pass for every mesh in the detailed car/motorcycle GLBs.
function makeContactShadow(scene){
  const canvas=document.createElement('canvas');canvas.width=96;canvas.height=96;
  const ctx=canvas.getContext('2d');
  const gradient=ctx.createRadialGradient(48,48,5,48,48,47);
  gradient.addColorStop(0,'rgba(0,0,0,.54)');
  gradient.addColorStop(.43,'rgba(0,0,0,.28)');
  gradient.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(2.9,5.4),new THREE.MeshBasicMaterial({
    map:texture,transparent:true,opacity:.82,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1
  }));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=.042;shadow.renderOrder=2;
  scene.add(shadow);return shadow;
}

function makeScan(scene){
  // Shader fades across the projected ground. It never turns the whole road neon.
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uOpacity:{value:0},uTime:{value:0}},vertexShader:`varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`varying vec2 vUv; uniform float uOpacity; uniform float uTime; void main(){
      float edge=pow(smoothstep(0.,.25,vUv.x)*(1.-smoothstep(.75,1.,vUv.x)),.6);
      float leading=smoothstep(0.,.18,vUv.y)*(1.-smoothstep(.83,1.,vUv.y));
      float stripe=pow(1.-abs(fract(vUv.y*10.0-uTime*.75)-.5)*2.,9.)*.17;
      float a=(.085+stripe)*edge*leading*uOpacity;
      gl_FragColor=vec4(.25,.9,.85,a);
    }`});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(4.8,7.4),mat);
  mesh.rotation.x=-Math.PI/2;mesh.position.y=.075;mesh.renderOrder=3;scene.add(mesh);
  return {mesh,mat};
}
function makeRing(scene,position){
  const group=new THREE.Group();group.position.copy(position);group.position.y=.083;
  const rim=new THREE.Mesh(new THREE.RingGeometry(.88,.93,64),new THREE.MeshBasicMaterial({color:COLORS.cyan,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));
  rim.rotation.x=-Math.PI/2;group.add(rim);
  const center=new THREE.Mesh(new THREE.CircleGeometry(.10,24),new THREE.MeshBasicMaterial({color:0x76fff0,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));center.rotation.x=-Math.PI/2;group.add(center);
  scene.add(group);return {group,rim,center};
}
function makeStudioLights(scene){
  scene.add(new THREE.AmbientLight(0xb2d9e5,1.65));
  const hemisphere=new THREE.HemisphereLight(0xc9f7ff,0x102938,2.0);scene.add(hemisphere);
  const key=new THREE.DirectionalLight(0xf4ffff,3.25);key.position.set(-4,14,8);key.castShadow=false;
  key.shadow.mapSize.set(1024,1024);key.shadow.camera.left=-15;key.shadow.camera.right=15;key.shadow.camera.top=15;key.shadow.camera.bottom=-15;key.shadow.bias=-.00022;
  scene.add(key);
  const fill=new THREE.DirectionalLight(0x58ced3,1.4);fill.position.set(7,8,-9);scene.add(fill);
}
function installHUD(container){
  let hud=container.querySelector('.rw-pothole-target');
  if(!hud){hud=document.createElement('div');hud.className='rw-pothole-target';hud.setAttribute('aria-hidden','true');hud.innerHTML='<span class="rw-target-corners"></span><span class="rw-target-tag">POTHOLE DETECTED <small>ILLUSTRATIVE</small></span>';container.appendChild(hud)}
  let phone=container.querySelector('.rw-mobile-camera-hud');
  if(!phone){
    phone=document.createElement('div');phone.className='rw-mobile-camera-hud';
    phone.setAttribute('aria-hidden','true');
    phone.innerHTML='<span class="rw-mobile-camera-hud__icon"><i></i></span><span class="rw-mobile-camera-hud__copy"><small>ROADWATCH MOBILE CAMERA</small><strong data-rw-camera-state>On-device capture</strong></span>';
    container.appendChild(phone);
  }
  let result=container.querySelector('.rw-vision-result');
  if(!result){
    result=document.createElement('div');result.className='rw-vision-result';
    result.setAttribute('aria-hidden','true');
    result.innerHTML='<div class="rw-vision-result__head"><span class="rw-result-dot"></span><span>ROADWATCH / DETECTION</span><span class="rw-result-tick">✓</span></div><strong class="rw-vision-result__title" data-rw-detect-title>Pothole identified</strong><div class="rw-vision-result__row"><span>CLASS</span><b>Pothole</b></div><div class="rw-vision-result__row"><span>GPS</span><b data-rw-gps-status>Locating…</b></div><div class="rw-vision-result__foot">ILLUSTRATIVE · NO LIVE DATA</div>';
    container.appendChild(result);
  }
  let pin=container.querySelector('.rw-gps-marker');
  if(!pin){
    pin=document.createElement('div');pin.className='rw-gps-marker';
    pin.setAttribute('aria-hidden','true');
    pin.innerHTML='<svg viewBox="0 0 20 28" aria-hidden="true"><path d="M10 1.5c-5 0-8.5 3.65-8.5 8.7C1.5 16.4 10 26 10 26s8.5-9.6 8.5-15.8C18.5 5.15 15 1.5 10 1.5Z" fill="#45d8ba" stroke="#b8fff2" stroke-width="1.2"/><circle cx="10" cy="10.2" r="3.4" fill="#08323c"/></svg><span>GPS LINKED <small>DEMO</small></span>';
    container.appendChild(pin);
  }
  let fallback=container.querySelector('.rw-3d-fallback');
  if(!fallback){fallback=document.createElement('div');fallback.className='rw-3d-fallback';fallback.setAttribute('role','status');fallback.hidden=true;fallback.textContent='The optional 3D vehicle preview could not load; other RoadWatch features remain available.';container.appendChild(fallback)}
  let loading=container.querySelector('.rw-3d-loading');
  if(!loading){loading=document.createElement('div');loading.className='rw-3d-loading';loading.textContent='PREPARING 3D ROAD SCENE';container.appendChild(loading)}
  return {hud,phone,result,pin,fallback,loading};
}
function projectPosition(vector,camera,bounds,scratch){
  // Project with an existing vector and cached dimensions; never force layout here.
  const xy=scratch.copy(vector).project(camera);
  return {x:(xy.x*.5+.5)*bounds.width,y:(-xy.y*.5+.5)*bounds.height,visible:xy.z>=-1&&xy.z<=1};
}

class RoadVisionScene{
  constructor(canvas){
    this.canvas=canvas;this.container=canvas.closest('[data-vision-scene]')||canvas.parentElement;
    this.mode='car';this.ready=false;this.visible=true;this.failed=false;this.running=true;
    this.epoch=performance.now();this.lastPhase=-1;this.lastTime=performance.now();this.frame=0;
    this.onFrame=this.tick.bind(this);this.pausedAt=0;this.lastFrameTime=0;this.lastHudTime=0;this.outerVisible=true;
    this._projectionScratch=new THREE.Vector3();this._perimeterPoint=new THREE.Vector3();
    this.maxPixelRatio=Math.min(window.devicePixelRatio||1,perfLimits.maxDPR);
    this.pixelRatio=this.maxPixelRatio;
    this.minPixelRatio=Math.min(this.maxPixelRatio,perfLimits.minDPR);
    this.perfSamples=0;this.perfElapsed=0;this.perfSlow=0;this.perfIntervalStart=performance.now();
    this.lastQualityChange=0;
    this.simulatedMs=0;this.contextLost=false;
    this.models={};this.mixers={};this.cameraRigs={};this.modelGroup=null;
    this._rigPoint=new THREE.Vector3();this._groundTarget=new THREE.Vector3();
    this.isReduced=reducedMotion.matches;
    this.baseCameraPos=new THREE.Vector3(9.5,11.5,14.5);
    this.baseLookAt=new THREE.Vector3(0,.1,-1.0);
    this.pointerTarget={x:0,y:0};
    this.pointerCurrent={x:0,y:0};
    this.isPointerActive=false;
    this.hud=installHUD(this.container);
    this.cameraStateLabel=this.hud.phone.querySelector('[data-rw-camera-state]');
    this.gpsStatusLabel=this.hud.result.querySelector('[data-rw-gps-status]');
    this.detectTitleLabel=this.hud.result.querySelector('[data-rw-detect-title]');
    this.progressBar=this.container.querySelector('[data-vision-progress]');
    this.viewportWidth=0;this.viewportHeight=0;
    this.init();
  }
  init(){
    try{
      this.renderer=new THREE.WebGLRenderer({canvas:this.canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
      this.renderer.setPixelRatio(this.pixelRatio);
      this.renderer.setClearColor(0x071622,0);
      this.renderer.outputColorSpace=THREE.SRGBColorSpace;
      this.renderer.toneMapping=THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure=1.38;
      this.renderer.shadowMap.enabled=false;
      this.renderer.shadowMap.type=THREE.PCFShadowMap;
      this.scene=new THREE.Scene();
      this.scene.fog=new THREE.FogExp2(0x081b29,.012);
      this.camera=new THREE.OrthographicCamera(-10,10,6,-6,.1,160);
      this.camera.position.copy(this.baseCameraPos);
      this.camera.lookAt(this.baseLookAt);
      makeStudioLights(this.scene);
      // No costly shadow-depth rerender of the full GLB each frame.
      // Contact shadow supplies the visual grounding using one quad.
      this.contactShadow=makeContactShadow(this.scene);
      this.road=makeRoad(this.scene);
      this.pothole=makePothole(this.scene);
      this.scan=makeScan(this.scene);
      this.cameraBeam=makeCameraScanBeam(this.scene);
      this.ring=makeRing(this.scene,this.pothole.position);
      this.modelRoot=new THREE.Group();this.modelRoot.position.set(-.42,.025,6);
      this.scene.add(this.modelRoot);
      this.setupEvents();
      this.canvas.addEventListener('webglcontextlost',event=>{
        event.preventDefault();this.contextLost=true;this.pause();
      },{passive:false});
      this.canvas.addEventListener('webglcontextrestored',()=>{
        this.contextLost=false;this.resume();
      });
      this.resize();
      this.load(this.mode);
      if(this.visible&&this.outerVisible)this.setPrimaryActive(true);
      this.requestFrame();
    }catch(e){this.showError(e)}
  }
  async load(mode){
    const status=this.container.querySelector('[data-vision-status]');
    if(status)status.textContent='Loading 3D vehicle';
    try{
      const record=await loadVehicle(mode);
      if(!this.models[mode]){
        this.models[mode]=record;this.mixers[mode]=record.mixer;
        this.cameraRigs[mode]=createMobileCaptureRig(record,mode);
      }
      if(this.mode===mode){
        this.modelRoot.clear();this.modelRoot.add(record.pivot);
        this.modelGroup=record.pivot;this.ready=true;this.failed=false;
        this.hud.fallback.hidden=true;this.hud.loading.hidden=true;this.reset();
      }
    }catch(e){if(this.mode===mode)this.showError(e)}
  }
  showError(error){
    this.failed=true;this.hud.fallback.hidden=false;this.hud.loading.hidden=true;this.hud.hud.style.opacity=0;
    this.hud.phone.style.opacity=0;this.hud.result.style.opacity=0;this.hud.pin.style.opacity=0;if(this.cameraBeam){this.cameraBeam.beam.visible=false;this.cameraBeam.trace.visible=false;}
    this.setPrimaryActive(false);
    console.warn('RoadWatch 3D asset failed to load:',error);
  }
  setMode(mode){
    if(!['car','bike'].includes(mode))return;
    this.mode=mode;
    this.container.querySelectorAll('[data-vehicle]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vehicle===mode)));
    if(this.models[mode]){
      this.modelRoot.clear();this.modelRoot.add(this.models[mode].pivot);
      this.modelGroup=this.models[mode].pivot;this.ready=true;this.failed=false;this.hud.loading.hidden=true;this.reset();
    }else{this.ready=false;this.load(mode)}
  }
  setupEvents(){
    this.container.querySelectorAll('[data-vehicle]').forEach(button=>button.addEventListener('click',()=>this.setMode(button.dataset.vehicle)));
    this.container.querySelectorAll('[data-replay]').forEach(button=>button.addEventListener('click',()=>this.reset()));
    if('ResizeObserver' in window){this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(this.canvas)}
    else window.addEventListener('resize',()=>this.resize(),{passive:true});
    if('IntersectionObserver' in window){
      this.viewObserver=new IntersectionObserver(entries=>{
        const next=entries[0].isIntersecting;
        if(next===this.visible)return;
        this.visible=next;
        if(next&&this.outerVisible)this.resume();else this.pause();
      },{threshold:.015});
      this.viewObserver.observe(this.canvas);
    }
    this.canvas.addEventListener('pointermove',event=>this.onPointerMove(event));
    this.canvas.addEventListener('pointerleave',()=>this.onPointerLeave());
    this.canvas.addEventListener('pointerdown',event=>this.onPointerMove(event));
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pause();else if(this.visible&&this.outerVisible)this.resume();});
    // Home is hosted in a very tall same-origin iframe. Its internal
    // IntersectionObserver cannot see when the parent page scrolls past it.
    try{
      if(window.parent!==window && window.frameElement){
        this.checkParentViewport=()=>{
          const frame=window.frameElement.getBoundingClientRect();
          const child=this.canvas.getBoundingClientRect();
          const top=frame.top+child.top,left=frame.left+child.left;
          const visible=top+child.height>0&&top<window.parent.innerHeight&&
            left+child.width>0&&left<window.parent.innerWidth;
          if(visible!==this.outerVisible){
            this.outerVisible=visible;
            if(visible&&this.visible)this.resume();else this.pause();
          }
        };
        window.parent.addEventListener('scroll',this.checkParentViewport,{passive:true});
        window.parent.addEventListener('resize',this.checkParentViewport,{passive:true});
        this.checkParentViewport();
      }
    }catch(_){/* Cross-origin embedding: use local observer only. */}
    reducedMotion.addEventListener?.('change',()=>{this.isReduced=reducedMotion.matches;this.reset()});
  }
  onPointerMove(event){
    if(this.isReduced)return;
    const rect=this.canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const x=((event.clientX-rect.left)/rect.width)*2-1;
    const y=((event.clientY-rect.top)/rect.height)*2-1;
    this.pointerTarget.x=clamp(x,-1,1);
    this.pointerTarget.y=clamp(y,-1,1);
    this.isPointerActive=true;
  }
  onPointerLeave(){
    this.pointerTarget.x=0;this.pointerTarget.y=0;this.isPointerActive=false;
  }
  updateInteractiveCamera(delta){
    // Frame-independent exponential damping: stable pointer tracking at 30/60/120/144Hz.
    const damping=1-Math.exp(-(this.isPointerActive ? 5.0 : 3.1)*Math.max(0,delta));
    this.pointerCurrent.x=lerp(this.pointerCurrent.x,this.pointerTarget.x,damping);
    this.pointerCurrent.y=lerp(this.pointerCurrent.y,this.pointerTarget.y,damping);
    const swayX=this.pointerCurrent.x*1.5;
    const swayY=this.pointerCurrent.y*.85;
    this.camera.position.set(
      this.baseCameraPos.x+swayX,
      this.baseCameraPos.y-swayY*.9,
      this.baseCameraPos.z-swayX*.48
    );
    this.camera.lookAt(
      this.baseLookAt.x+this.pointerCurrent.x*.8,
      this.baseLookAt.y-this.pointerCurrent.y*.16,
      this.baseLookAt.z+this.pointerCurrent.x*.25
    );
    if(this.modelRoot){
      this.modelRoot.rotation.y=this.pointerCurrent.x*.06;
      this.modelRoot.rotation.x=-this.pointerCurrent.y*.015;
    }
  }
  resize(force=false){
    if(!this.renderer)return;
    const r=this.canvas.getBoundingClientRect();if(r.width<8||r.height<8)return;
    const width=Math.round(r.width),height=Math.round(r.height);
    if(!force&&this.viewportWidth===width&&this.viewportHeight===height)return;
    this.viewportWidth=width;this.viewportHeight=height;
    this.renderer.setSize(width,height,false);
    const aspect=width/height;
    const halfH=aspect<1?8.2:6.1;
    this.camera.left=-halfH*aspect;this.camera.right=halfH*aspect;
    this.camera.top=halfH;this.camera.bottom=-halfH;
    this.camera.updateProjectionMatrix();
  }
  // Notify the older, secondary WebGL module that the vehicle preview
  // owns the GPU. It can resume its optional scenes on hide/scroll-out.
  setPrimaryActive(active){
    if(window.__rwPrimary3DActive===active)return;
    window.__rwPrimary3DActive=active;
    document.documentElement.classList.toggle('rw-vision-focus',active);
    window.dispatchEvent(new Event('rw-primary-3d-visibility'));
  }
  reset(){this.epoch=performance.now();this.lastPhase=-1;this.lastHudTime=0;this.simulatedMs=0;this.lastTime=performance.now();}
  pause(){
    this.setPrimaryActive(false);
    if(!this.pausedAt)this.pausedAt=performance.now();
    if(this.frame){cancelAnimationFrame(this.frame);this.frame=0;}
  }
  resume(){
    if(this.contextLost||document.hidden||!this.visible||!this.outerVisible){this.setPrimaryActive(false);return;}
    const now=performance.now();
    // Freeze the simulated drive when it is offscreen: no sudden jump on return.
    if(this.pausedAt)this.epoch+=now-this.pausedAt;
    this.pausedAt=0;this.lastTime=now;this.lastFrameTime=0;this.lastHudTime=0;
    this.resize();this.setPrimaryActive(true);this.requestFrame();
  }
  requestFrame(){
    if(this.frame||!this.renderer||this.contextLost||!this.visible||!this.outerVisible||document.hidden)return;
    this.frame=requestAnimationFrame(this.onFrame);
  }
  samplePerformance(now){
    if(this.lastFrameTime){
      const dt=now-this.lastFrameTime;
      if(dt>0&&dt<250){
        this.perfSamples++;this.perfElapsed+=dt;if(dt>24)this.perfSlow++;
      }
    }
    this.lastFrameTime=now;
    if(now-this.perfIntervalStart<perfLimits.sampleMs)return;
    const count=this.perfSamples;
    if(count>5){
      const average=this.perfElapsed/count;
      const slow=this.perfSlow/count;
      // Downshift quickly when frame deadlines are frequently missed;
      // recover slowly to prevent oscillating sharpness / resolution.
      if((average>22||slow>.32) && now-this.lastQualityChange>2900 &&
         this.pixelRatio>this.minPixelRatio+.01){
        this.applyQuality(Math.max(this.minPixelRatio,this.pixelRatio-.15),now);
      }else if(average<18.5&&slow<.08&&now-this.lastQualityChange>11000&&
         this.pixelRatio<this.maxPixelRatio-.01){
        this.applyQuality(Math.min(this.maxPixelRatio,this.pixelRatio+.10),now);
      }
    }
    this.perfSamples=0;this.perfElapsed=0;this.perfSlow=0;this.perfIntervalStart=now;
  }
  applyQuality(next,now){
    this.pixelRatio=Math.round(next*100)/100;
    this.lastQualityChange=now;
    this.renderer.setPixelRatio(this.pixelRatio);
    // Shadows remain on at normal quality; low-end devices get a lighter mode.
    // Keep native shadows disabled for the full run; toggling them during
    // quality changes causes shader recompiles and long dropped frames.
    this.resize(true);
  }
  updateStage(phase){
    const stage=phase<.15?0:phase<.51?1:phase<.73?2:phase<.91?3:0;
    if(stage===this.lastPhase)return;
    this.lastPhase=stage;
    for(const el of this.container.querySelectorAll('[data-vision-phase]'))el.textContent=CAPTIONS[stage][0];
    for(const el of this.container.querySelectorAll('[data-vision-status]'))el.textContent=CAPTIONS[stage][1];
  }
  updateHud(phase){
    // Track the pothole's real projected location; never fake a centered bounding box.
    const active=fade(phase,.50,.59,.87,.94);
    this.hud.hud.style.opacity=String(active);
    this.hud.hud.classList.toggle('rw-pothole-target--linked',phase>=.73);
    this.hud.hud.classList.toggle('rw-target--details-visible',phase>=.65);
    const bounds={width:this.viewportWidth,height:this.viewportHeight};
    if(active>.015){
      // Derive the bounding frame from the SAME world-space perimeter used
      // by the pothole mesh. No separately positioned decorative rectangle.
      let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
      // Use a single scratch vector and scalar extrema, with no per-frame arrays.
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        this._perimeterPoint.set(
          this.pothole.position.x+Math.cos(a)*.79,
          this.pothole.position.y,
          this.pothole.position.z+Math.sin(a)*.60
        );
        const pixel=projectPosition(this._perimeterPoint,this.camera,bounds,this._projectionScratch);
        if(pixel.x<minX)minX=pixel.x;if(pixel.x>maxX)maxX=pixel.x;
        if(pixel.y<minY)minY=pixel.y;if(pixel.y>maxY)maxY=pixel.y;
      }
      const width=clamp(maxX-minX+19,55,175);
      const height=clamp(maxY-minY+20,42,125);
      const cx=clamp((minX+maxX)/2,width/2+2,bounds.width-width/2-2);
      const cy=clamp((minY+maxY)/2,height/2+2,bounds.height-height/2-2);
      this.hud.hud.style.width=`${width}px`;
      this.hud.hud.style.height=`${height}px`;
      this.hud.hud.style.left=`${cx}px`;
      this.hud.hud.style.top=`${cy}px`;
    }
    // A low-profile label follows the transparent mobile camera as the car or
    // motorcycle drives, visually explaining where the scanning originates.
    const rig=this.cameraRigs[this.mode];
    const cameraOpacity=fade(phase,.065,.18,.78,.88);
    this.hud.phone.style.opacity=String(rig?cameraOpacity:0);
    if(rig&&cameraOpacity>.015){
      rig.origin.getWorldPosition(this._rigPoint);
      const pixel=projectPosition(this._rigPoint,this.camera,bounds,this._projectionScratch);
      const compact=bounds.width<560;
      const left=compact?10:clamp(pixel.x+19,10,Math.max(10,bounds.width-178));
      const top=compact?clamp(pixel.y-40,150,Math.max(150,bounds.height-126)):
        clamp(pixel.y-55,24,Math.max(28,bounds.height-146));
      this.hud.phone.style.left=`${left}px`;
      this.hud.phone.style.top=`${top}px`;
      const nextLabel=phase<.2?'Camera active':phase<.55?'Scanning asphalt':'Observation captured';
      if(this.cameraStateLabel&&this.cameraStateLabel.textContent!==nextLabel)this.cameraStateLabel.textContent=nextLabel;
    }
    const pinOpacity=fade(phase,.70,.76,.89,.95);
    this.hud.pin.style.opacity=String(pinOpacity);
    if(pinOpacity>.015){
      const pixel=projectPosition(this.pothole.position,this.camera,bounds,this._projectionScratch);
      this.hud.pin.style.left=`${clamp(pixel.x,44,bounds.width-44)}px`;
      this.hud.pin.style.top=`${clamp(pixel.y-68,26,bounds.height-140)}px`;
    }
    const resultOpacity=fade(phase,.60,.67,.88,.94);
    // Only one full status readout at a time: the detailed result replaces
    // the old phase badge. Prevents the exact overlap highlighted in v7.
    this.container.classList.toggle('rw-result-active',resultOpacity>.08);
    this.hud.result.style.opacity=String(resultOpacity);
    this.hud.result.classList.toggle('rw-vision-result--linked',phase>=.73);
    const gpsText=phase>=.73?'Location linked · Demo':'Acquiring · Demo';
    if(this.gpsStatusLabel&&this.gpsStatusLabel.textContent!==gpsText)this.gpsStatusLabel.textContent=gpsText;
    const titleText=phase>=.73?'Pothole geotagged':'Pothole detected';
    if(this.detectTitleLabel&&this.detectTitleLabel.textContent!==titleText)this.detectTitleLabel.textContent=titleText;
  }
  updateMotion(phase,t,now,delta){
    // The camera stays on a fixed diagonal setup, but gently reacts to hover
    // movement so the user can feel the model from slightly different angles.
    this.updateInteractiveCamera(delta);
    this.camera.updateMatrixWorld();
    let z;
    if(phase<.50)z=lerp(6.0,-.72,ease(phase/.50));
    else if(phase<.79)z=lerp(-.72,-1.0,ease((phase-.50)/.29));
    else z=lerp(-1.0,-8.8,ease((phase-.79)/.21));
    this.modelRoot.position.set(-.42,.025,z);
    this.contactShadow.position.set(-.42,.042,z);
    this.contactShadow.visible=phase<.975 && phase>.015;
    this.modelRoot.position.y+=this.isReduced?0:Math.sin(t*2.7)*.012;
    this.modelRoot.rotation.z=this.mode==='bike' ? Math.sin(t*1.6)*.014 + this.pointerCurrent.x*.012 : 0;
    this.modelRoot.visible=phase<.975 && phase>.015;
    const scanOpacity=fade(phase,.16,.25,.63,.76);
    this.scan.mesh.position.z=z-3.75;
    this.scan.mat.uniforms.uOpacity.value=scanOpacity*.34;
    const rig=this.cameraRigs[this.mode];
    if(rig){
      rig.update(phase,t);
      // Camera origin moves with the actual vehicle. The scanning footprint
      // advances toward the damaged patch, rather than originating at the road.
      this._groundTarget.set(
        lerp(-.42,.77,ease((phase-.29)/.28)),
        .065,
        Math.max(-4.08,z-3.28)
      );
      this.modelRoot.updateMatrixWorld(true);
      updateCameraScanBeam(this.cameraBeam,rig.origin,this._groundTarget,phase);
    }
    this.scan.mat.uniforms.uTime.value=t;
    const ringOpacity=fade(phase,.52,.6,.81,.9);
    this.ring.rim.material.opacity=.55*ringOpacity;
    this.ring.center.material.opacity=.64*ringOpacity;
    const pulse=1+(Math.sin(t*3.9)*.055);
    this.ring.group.scale.set(pulse,1,pulse);
    // Expensive projected HTML overlays need at most ~30 updates per second;
    // the WebGL 3D scene itself continues to move at display refresh rate.
    if(now-this.lastHudTime>=perfLimits.hudMs){
      this.lastHudTime=now;
      this.updateStage(phase);
      this.updateHud(phase);
      if(this.progressBar)this.progressBar.style.width=(phase*100).toFixed(1)+'%';
    }
  }
  tick(now){
    this.frame=0;
    if(!this.renderer||this.contextLost||!this.visible||!this.outerVisible||document.hidden)return;
    const rawDelta=Math.max(0,(now-this.lastTime)/1000);this.lastTime=now;
    // A delayed frame must not jump the vehicle several metres forward.
    // Use a bounded simulation clock. GPU stays unrestricted at display Hz.
    const delta=Math.min(rawDelta,.045);
    this.simulatedMs+=this.isReduced?0:delta*1000;
    const phase=this.isReduced?.64:((this.simulatedMs%12200)/12200);
    if(this.ready){
      this.updateMotion(phase,this.simulatedMs/1000,now,delta);
      this.mixers[this.mode]?.update(this.isReduced?0:delta*.75);
    }
    this.renderer.render(this.scene,this.camera);
    if(this.ready)this.samplePerformance(now);
    this.requestFrame();
  }
}

function initScenes(){
  document.querySelectorAll('canvas[data-vision-drive]').forEach(canvas=>{
    if(canvas.dataset.threeMounted)return;canvas.dataset.threeMounted='true';
    new RoadVisionScene(canvas);
  });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initScenes);else initScenes();
