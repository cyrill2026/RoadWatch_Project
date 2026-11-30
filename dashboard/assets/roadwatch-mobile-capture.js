/* RoadWatch / Mobile Vision Rig — version 7
   Presentation only. Adds an in-cabin phone rig for the car, a transparent
   roof/cabin treatment, and a compact handlebar-mounted device for the bike.
   No live sensors, camera permissions, or backend calls occur here.
*/
import * as THREE from 'three';

const steel = new THREE.MeshStandardMaterial({color:0x426577,metalness:.72,roughness:.27});
const mountDark = new THREE.MeshStandardMaterial({color:0x101f2b,metalness:.35,roughness:.40});
const edge = new THREE.MeshPhysicalMaterial({color:0x84dce8,metalness:.22,roughness:.19,transparent:true,opacity:.57,clearcoat:.9,clearcoatRoughness:.15,depthWrite:false});
const glass = new THREE.MeshPhysicalMaterial({color:0x0a2635,metalness:.14,roughness:.10,transparent:true,opacity:.24,clearcoat:1,clearcoatRoughness:.08,depthWrite:false,transmission:.12});
const live = new THREE.MeshBasicMaterial({color:0x5bf1dc,transparent:true,opacity:.82,depthWrite:false});
const darkGlass = new THREE.MeshPhysicalMaterial({color:0x0a202a,metalness:.24,roughness:.19,transparent:true,opacity:.77,clearcoat:1,depthWrite:false});
const cabinGlowMat = new THREE.MeshBasicMaterial({color:0x6cf6e6,transparent:true,opacity:.08,depthWrite:false,blending:THREE.AdditiveBlending});

function roundedShape(w,h,r){
  const x=-w/2, y=-h/2, s=new THREE.Shape();
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
  s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);
  s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  return s;
}
function roundedBody(w,h,d,r,material){
  const geo=new THREE.ExtrudeGeometry(roundedShape(w,h,r),{
    depth:d,steps:1,curveSegments:8,bevelEnabled:true,bevelThickness:.007,bevelSize:.007,bevelSegments:3
  });
  geo.translate(0,0,-d/2);
  return new THREE.Mesh(geo,material);
}
function cylinderBetween(a,b,r,material){
  const d=new THREE.Vector3().subVectors(b,a), cyl=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),8),material);
  cyl.position.copy(a).add(b).multiplyScalar(.5);
  cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
  return cyl;
}
function drawPhoneUI(context,phase,mode){
  const c=context.canvas,w=c.width,h=c.height;context.clearRect(0,0,w,h);
  const gradient=context.createLinearGradient(0,0,0,h);
  gradient.addColorStop(0,'#0b3441');gradient.addColorStop(.62,'#0c2633');gradient.addColorStop(1,'#061620');
  context.fillStyle=gradient;context.fillRect(0,0,w,h);
  context.fillStyle='#80f9e7';context.font='bold 24px Arial,sans-serif';context.fillText('ROADWATCH',27,46);
  context.font='bold 16px Arial,sans-serif';context.fillStyle='#bad3d8';context.fillText('MOBILE VISION',27,73);
  context.strokeStyle='rgba(91,217,208,.24)';context.lineWidth=2;
  for(let y=125;y<h-80;y+=40){context.beginPath();context.moveTo(15,y);context.lineTo(w-15,y);context.stroke();}
  context.strokeStyle='rgba(106,247,224,.6)';context.lineWidth=5;
  const pX=w/2,pY=h*.51;
  context.beginPath();context.moveTo(pX-58,pY-52);context.lineTo(pX-72,pY-52);context.lineTo(pX-72,pY-35);
  context.moveTo(pX+58,pY-52);context.lineTo(pX+72,pY-52);context.lineTo(pX+72,pY-35);
  context.moveTo(pX-58,pY+52);context.lineTo(pX-72,pY+52);context.lineTo(pX-72,pY+35);
  context.moveTo(pX+58,pY+52);context.lineTo(pX+72,pY+52);context.lineTo(pX+72,pY+35);context.stroke();
  context.strokeStyle='#83cbd6';context.lineWidth=3;context.beginPath();
  context.moveTo(w*.3,h*.78);context.lineTo(w*.47,h*.44);
  context.moveTo(w*.7,h*.78);context.lineTo(w*.53,h*.44);context.stroke();
  const scanning=phase>.18&&phase<.55;
  const detected=phase>=.55;
  const status=detected?'POTHOLE':scanning?'SCANNING':'CAMERA READY';
  context.fillStyle=detected?'#82ffe3':'#a4dfe5';context.font='bold 19px Arial,sans-serif';
  context.fillText(status,27,h-65);
  context.font='14px Arial,sans-serif';context.fillStyle='#6e9da8';context.fillText(mode==='car'?'IN-CABIN CAMERA':'HANDLEBAR CAMERA',27,h-33);
  context.fillStyle=detected?'#71f8b2':'#68e4d6';context.beginPath();context.arc(w-27,39,8,0,Math.PI*2);context.fill();
}

function cloneTransparent(mat, opacity, colorShift=false){
  const m=mat.clone();
  m.transparent=true;
  m.opacity=opacity;
  m.depthWrite=false;
  if('roughness' in m) m.roughness=Math.min(m.roughness ?? .4,.22);
  if('metalness' in m) m.metalness=Math.min(m.metalness ?? .2,.18);
  if('transmission' in m) m.transmission=Math.max(m.transmission ?? 0,.18);
  if(colorShift && m.color) m.color.lerp(new THREE.Color(0xaeeff3),.25);
  m.side=THREE.DoubleSide;
  return m;
}
function applyCarCabinTransparency(vehicle){
  if(vehicle.pivot.userData.rwCabinPrepared) return;
  vehicle.pivot.userData.rwCabinPrepared=true;
  vehicle.pivot.updateMatrixWorld(true);
  const overall=new THREE.Box3().setFromObject(vehicle.pivot);
  const size=new THREE.Vector3(); overall.getSize(size);
  const min=overall.min;
  vehicle.pivot.traverse(node=>{
    if(!node.isMesh || !node.material || node.userData?.rwMaterialPrepared) return;
    const box=new THREE.Box3().setFromObject(node);
    const center=new THREE.Vector3(); const nodeSize=new THREE.Vector3();
    box.getCenter(center); box.getSize(nodeSize);
    const relY=(center.y-min.y)/Math.max(size.y,.01);
    const relX=Math.abs(center.x-(overall.min.x+overall.max.x)/2)/Math.max(size.x/2,.01);
    const relZ=Math.abs(center.z-(overall.min.z+overall.max.z)/2)/Math.max(size.z/2,.01);
    const isRoofLike = relY>.58 && relX<.52 && relZ<.42 && nodeSize.y<size.y*.28;
    const isGlassLike = relY>.42 && relX<.62 && relZ<.60 && nodeSize.y<size.y*.42;
    if(!(isRoofLike||isGlassLike)) return;
    const mats=Array.isArray(node.material)?node.material:[node.material];
    node.material=mats.map(m=>cloneTransparent(m,isRoofLike?.18:.12,true));
    if(!Array.isArray(node.material)) node.material=node.material[0];
    node.renderOrder=6;
    node.userData.rwMaterialPrepared=true;
  });
}
function createCarGlassCanopy(size){
  const canopy=new THREE.Group();
  const roof=new THREE.Mesh(new THREE.BoxGeometry(size.x*.46,.035,size.z*.30),glass);
  roof.position.set(0,size.y*.02,0);
  canopy.add(roof);
  const front=new THREE.Mesh(new THREE.PlaneGeometry(size.x*.42,size.y*.26),glass);
  front.position.set(0,-size.y*.06,-size.z*.16);
  front.rotation.x=-0.58;
  canopy.add(front);
  const rear=new THREE.Mesh(new THREE.PlaneGeometry(size.x*.36,size.y*.18),glass);
  rear.position.set(0,-size.y*.03,size.z*.14);
  rear.rotation.x=0.55;
  canopy.add(rear);
  const left=new THREE.Mesh(new THREE.PlaneGeometry(size.z*.26,size.y*.18),glass);
  left.position.set(-size.x*.23,-size.y*.03,-size.z*.01);
  left.rotation.y=Math.PI/2; left.rotation.z=.06;
  canopy.add(left);
  const right=left.clone(); right.position.x*=-1; right.rotation.z*=-1; canopy.add(right);
  const glow=new THREE.Mesh(new THREE.BoxGeometry(size.x*.42,size.y*.16,size.z*.21),cabinGlowMat);
  glow.position.set(0,-size.y*.06,-size.z*.02);
  canopy.add(glow);
  return canopy;
}

export function createMobileCaptureRig(vehicle,mode){
  vehicle.pivot.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(vehicle.pivot);
  const size=new THREE.Vector3();box.getSize(size);
  const height=Math.max(.75,size.y),length=Math.max(mode==='car'?3.8:1.6,size.z),width=Math.max(mode==='car'?1.7:.6,size.x);
  const car=mode==='car';
  const root=new THREE.Group();root.name=`RoadWatch_${mode}_Mobile_Camera_Mount`;
  root.position.set(0,car?height*.63:height*.765,car?-length*.09:-length*.18);

  if(car){ applyCarCabinTransparency(vehicle); }

  const device=new THREE.Group();device.name='Transparent_Phone_Camera';
  device.rotation.x=car?-.03:-.27;
  device.rotation.z=car?0:.03;
  root.add(device);

  if(car){
    const stalkBase=new THREE.Vector3(0,-.18,.02), stalkTop=new THREE.Vector3(0,-.045,.03);
    root.add(cylinderBetween(stalkBase,stalkTop,.018,steel));
    const dashFoot=new THREE.Mesh(new THREE.CylinderGeometry(.055,.050,.026,14),mountDark);
    dashFoot.rotation.x=Math.PI/2;dashFoot.position.copy(stalkBase);root.add(dashFoot);
    const bracket=new THREE.Mesh(new THREE.BoxGeometry(.14,.03,.04),mountDark);
    bracket.position.set(0,-.065,.022);root.add(bracket);
    const canopy=createCarGlassCanopy({x:width,y:height,z:length});
    canopy.position.set(0,height*.18,-length*.06);
    root.add(canopy);
  }else{
    const armBottom=-.22;
    root.add(cylinderBetween(new THREE.Vector3(0,armBottom,.045),new THREE.Vector3(0,-.04,.042),.026,steel));
    const foot=new THREE.Mesh(new THREE.CylinderGeometry(.077,.072,.035,14),mountDark);
    foot.rotation.x=Math.PI/2;foot.position.set(0,armBottom,.045);root.add(foot);
  }

  const body=roundedBody(car?.325:.365,car?.585:.655,.048,.050,edge);device.add(body);
  const back=roundedBody(car?.288:.326,car?.538:.608,.010,.043,darkGlass);back.position.z=-.033;device.add(back);
  const front=roundedBody(car?.286:.324,car?.533:.603,.008,.038,glass);front.position.z=.035;device.add(front);
  const screenCanvas=document.createElement('canvas');screenCanvas.width=256;screenCanvas.height=448;
  const screenCtx=screenCanvas.getContext('2d');drawPhoneUI(screenCtx,0,mode);
  const screenTexture=new THREE.CanvasTexture(screenCanvas);screenTexture.colorSpace=THREE.SRGBColorSpace;
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(car?.258:.295,car?.50:.567),new THREE.MeshBasicMaterial({map:screenTexture,transparent:true,opacity:.96,depthWrite:false}));
  screen.position.z=.046;device.add(screen);

  const cameraLens=new THREE.Mesh(new THREE.CircleGeometry(.025,20),new THREE.MeshBasicMaterial({color:0x09141f,side:THREE.DoubleSide}));
  cameraLens.position.set(.076,.225,-.047);cameraLens.rotation.y=Math.PI;device.add(cameraLens);
  const lensRim=new THREE.Mesh(new THREE.TorusGeometry(.029,.0045,7,22),live);
  lensRim.position.copy(cameraLens.position);lensRim.position.z-=.002;device.add(lensRim);
  const lensCenter=new THREE.Mesh(new THREE.CircleGeometry(.008,14),new THREE.MeshBasicMaterial({color:0x89fff1,side:THREE.DoubleSide}));
  lensCenter.position.set(.076,.225,-.051);lensCenter.rotation.y=Math.PI;device.add(lensCenter);
  const origin=new THREE.Object3D();origin.position.set(.076,.225,-.082);device.add(origin);
  const beacon=new THREE.Mesh(new THREE.SphereGeometry(.021,10,8),new THREE.MeshBasicMaterial({color:0x63ffde,transparent:true,opacity:.8}));
  beacon.position.set(-.102,.252,.05);device.add(beacon);

  if(car){
    const carrier=new THREE.Mesh(new THREE.BoxGeometry(.39,.18,.05),new THREE.MeshPhysicalMaterial({color:0x79cedd,transparent:true,opacity:.11,depthWrite:false,roughness:.25,metalness:.06,clearcoat:.9}));
    carrier.position.set(0,.01,0);root.add(carrier);
    const cabinAura=new THREE.Mesh(new THREE.SphereGeometry(.34,18,14),cabinGlowMat);
    cabinAura.scale.set(1.2,.66,.95); cabinAura.position.set(0,.03,.02); root.add(cabinAura);
  }else{
    const mountOutline=roundedBody(.425,.70,.015,.063,new THREE.MeshBasicMaterial({color:0x77cfd9,transparent:true,opacity:.13,depthWrite:false}));
    mountOutline.position.z=.005;device.add(mountOutline);
  }

  vehicle.pivot.add(root);
  let lastStage=-1;
  return {
    root,origin,screenTexture,screenCtx,mode,
    update(phase,time){
      const stage=phase<.18?0:phase<.55?1:phase<.82?2:3;
      if(stage!==lastStage){lastStage=stage;drawPhoneUI(screenCtx,phase,mode);screenTexture.needsUpdate=true;}
      beacon.material.opacity=.55+.27*Math.sin(time*3.7);
      if(car){ device.rotation.y=Math.sin(time*1.2)*.018; }
    }
  };
}

export function makeCameraScanBeam(scene){
  const data=new Float32Array(9);
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(data,3).setUsage(THREE.DynamicDrawUsage));
  const material=new THREE.MeshBasicMaterial({color:0x5ae9de,transparent:true,opacity:.075,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending});
  const beam=new THREE.Mesh(geometry,material);beam.frustumCulled=false;beam.visible=false;beam.renderOrder=4;scene.add(beam);
  const lineGeometry=new THREE.BufferGeometry();lineGeometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3).setUsage(THREE.DynamicDrawUsage));
  const lineMat=new THREE.LineBasicMaterial({color:0x79f5e5,transparent:true,opacity:.22,depthWrite:false});
  const trace=new THREE.Line(lineGeometry,lineMat);trace.frustumCulled=false;trace.visible=false;trace.renderOrder=5;scene.add(trace);
  return {beam,trace,material,lineMat};
}

const _origin=new THREE.Vector3(),_target=new THREE.Vector3();
export function updateCameraScanBeam(scan,origin,roadTarget,phase){
  const intensity=phase>.17&&phase<.77?Math.min(1,(phase-.17)/.11,(.77-phase)/.09):0;
  scan.beam.visible=intensity>.005;scan.trace.visible=intensity>.005;
  if(intensity<=.005)return;
  origin.getWorldPosition(_origin);
  _target.copy(roadTarget);
  const spread=.68;
  const attribute=scan.beam.geometry.getAttribute('position');
  attribute.setXYZ(0,_origin.x,_origin.y,_origin.z);
  attribute.setXYZ(1,_target.x-spread,.06,_target.z-.70);
  attribute.setXYZ(2,_target.x+spread,.06,_target.z+.70);
  attribute.needsUpdate=true;
  const tracePos=scan.trace.geometry.getAttribute('position');
  tracePos.setXYZ(0,_origin.x,_origin.y,_origin.z);
  tracePos.setXYZ(1,_target.x,_target.y,_target.z);
  tracePos.needsUpdate=true;
  scan.material.opacity=.058*intensity;
  scan.lineMat.opacity=.24*intensity;
}
