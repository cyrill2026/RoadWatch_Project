/* RoadWatch Orbit / original, self-contained WebGL digital twin.
 * No external scripts or assets. All meshes, signals, and shader code are
 * original and synthetic. No camera/GPS access and no network requests.
 * The v12 vehicle renderer is deliberately NOT modified by this module.
 */
(()=>{
'use strict';
if(window.RoadWatchOrbit) return;
const REDUCED=matchMedia('(prefers-reduced-motion: reduce)');
const DATA_SAVER=Boolean(navigator.connection?.saveData);
const TAU=Math.PI*2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const V_SHADER=`
precision highp float;
attribute vec3 aPosition;
attribute vec3 aColor;
attribute vec3 aNormal;
uniform mat4 uProjection;
uniform mat4 uView;
uniform mat4 uModel;
uniform float uTime;
uniform float uPointSize;
uniform float uMotion;
varying vec3 vColor;
varying float vDepth;
varying float vLight;
void main(){
 vec4 world=uModel*vec4(aPosition,1.0);
 if(uMotion>0.5){world.y+=sin(aPosition.x*1.9+aPosition.z*1.2+uTime*.68)*.15;}
 vec4 view=uView*world;
 gl_Position=uProjection*view;
 gl_PointSize=clamp(uPointSize * (16.0/max(3.0,-view.z)),1.2,8.0);
 vColor=aColor;
 vDepth=clamp(-view.z/30.0,0.0,1.0);
 vec3 normal=normalize((uModel*vec4(aNormal,0.0)).xyz);
 vLight=.60+.40*max(dot(normalize(vec3(.40,.82,.42)),normal),0.0);
}`;
const F_SHADER=`
precision highp float;
uniform float uOpacity;
uniform float uAdditive;
uniform float uTime;
varying vec3 vColor;
varying float vDepth;
varying float vLight;
void main(){
 float alpha=uOpacity;
 if(uAdditive>1.5){
   vec2 c=gl_PointCoord*2.0-1.0;
   float radius=dot(c,c);
   alpha*=1.0-smoothstep(.04,1.0,radius);
 }
 float fog=1.0-smoothstep(.48,1.0,vDepth)*.27;
 vec3 color=vColor*mix(vLight,1.0,step(.5,uAdditive));
 color*=fog;
 gl_FragColor=vec4(color,alpha*fog);
}`;
function createShader(gl,type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));return sh}
function program(gl){const p=gl.createProgram();const v=createShader(gl,gl.VERTEX_SHADER,V_SHADER),f=createShader(gl,gl.FRAGMENT_SHADER,F_SHADER);gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
function ident(){return new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])}
function multiply(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let v=0;for(let k=0;k<4;k++)v+=a[k*4+r]*b[c*4+k];o[c*4+r]=v;}return o}
function translate(x,y,z){const m=ident();m[12]=x;m[13]=y;m[14]=z;return m}
function scale(x,y,z){const m=ident();m[0]=x;m[5]=y;m[10]=z;return m}
function rotateY(a){const m=ident(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m}
function perspective(fov,aspect,near,far){const f=1/Math.tan(fov/2),r=1/(near-far),m=new Float32Array(16);m[0]=f/aspect;m[5]=f;m[10]=(near+far)*r;m[11]=-1;m[14]=2*near*far*r;return m}
function normalize(a){const l=Math.hypot(...a)||1;return a.map(x=>x/l)}
function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function lookAt(eye,target){const z=normalize(eye.map((v,i)=>v-target[i])),x=normalize(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-(x[0]*eye[0]+x[1]*eye[1]+x[2]*eye[2]),-(y[0]*eye[0]+y[1]*eye[1]+y[2]*eye[2]),-(z[0]*eye[0]+z[1]*eye[1]+z[2]*eye[2]),1])}
function hexColor(s){s=s.replace('#','');return[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255)}
class Builder{
 constructor(){this.pos=[];this.colors=[];this.norms=[]}
 vertex(p,c,n=[0,1,0]){this.pos.push(...p);this.colors.push(...c);this.norms.push(...n)}
 tri(a,b,c,color,normal){this.vertex(a,color,normal);this.vertex(b,color,normal);this.vertex(c,color,normal)}
 quad(a,b,c,d,color,normal=[0,1,0]){this.tri(a,b,c,color,normal);this.tri(a,c,d,color,normal)}
 box(x,y,z,w,h,d,color){const x1=x-w/2,x2=x+w/2,y1=y-h/2,y2=y+h/2,z1=z-d/2,z2=z+d/2;const v=[[x1,y1,z1],[x2,y1,z1],[x2,y2,z1],[x1,y2,z1],[x1,y1,z2],[x2,y1,z2],[x2,y2,z2],[x1,y2,z2]];[[0,1,2,3,[0,0,-1]],[5,4,7,6,[0,0,1]],[4,0,3,7,[-1,0,0]],[1,5,6,2,[1,0,0]],[3,2,6,7,[0,1,0]]].forEach(q=>this.quad(v[q[0]],v[q[1]],v[q[2]],v[q[3]],color,q[4]))}
 strip(points,width,color){for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i], dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1,ox=dz/l*width/2,oz=-dx/l*width/2;this.quad([a[0]-ox,a[1],a[2]-oz],[a[0]+ox,a[1],a[2]+oz],[b[0]+ox,b[1],b[2]+oz],[b[0]-ox,b[1],b[2]-oz],color)}}
 lines(){return {positions:new Float32Array(this.pos),colors:new Float32Array(this.colors),normals:new Float32Array(this.norms)}}
}
const roadCenter=z=>.65*Math.sin(z*.165)+.13*Math.sin(z*.54);
function buildMeshes(){
 const asphalt=new Builder(),roadEdges=new Builder(),roadLines=new Builder(),wire=new Builder(),glow=new Builder(),network=new Builder(),pins=new Builder(),crater=new Builder(),grid=new Builder(),sensor=new Builder(),scanPlane=new Builder(),waves=new Builder(),points=new Builder(),trees=new Builder(),rail=new Builder(),towersGeometry=new Builder(),potholePatch=new Builder(),carGlass=new Builder(),wheels=new Builder(),carLights=new Builder();
 const a=hexColor('#152d3c'),b=hexColor('#1d3a49'),c=hexColor('#68e6d6'),d=hexColor('#4a93b7'),e=hexColor('#264b65');
 for(let i=0;i<82;i++){
   let z=-17+i*34/82,zz=-17+(i+1)*34/82,x=roadCenter(z),xx=roadCenter(zz);
   const col=i%5===0?b:a;
   asphalt.quad([x-2.85,0,z],[x+2.85,0,z],[xx+2.85,0,zz],[xx-2.85,0,zz],col);
   for(const side of [-1,1])roadEdges.quad([x+side*2.76,.018,z],[x+side*2.82,.018,z],[xx+side*2.82,.018,zz],[xx+side*2.76,.018,zz],c);
   if(i%5!==0){for(let k=0;k<2;k++)wire.quad([x-2.4+k*2.3,.008,z],[x-2.395+k*2.3,.008,z],[xx-2.395+k*2.3,.008,zz],[xx-2.4+k*2.3,.008,zz],hexColor('#245065'));}
 }
 for(let z=-16;z<16;z+=2.85){const pts=[];for(let i=0;i<4;i++){const zz=z+i*.32;pts.push([roadCenter(zz),.025,zz]);}roadLines.strip(pts,.11,hexColor('#b6d9dc'))}
 for(let side of [-1,1]){
   const rail=[];for(let z=-17;z<=17;z+=.55)rail.push([roadCenter(z)+side*2.87,.055,z]);
   glow.strip(rail,.06,side===-1?c:d);
 }
 for(let z=-18;z<=18;z+=1.65){for(let x=-12;x<=12;x+=1.55){if(Math.abs(x-roadCenter(z))<3.2)continue;let shade=hexColor((Math.round(x*2+z)%3===0)?'#193b52':'#133247');const y=-.045;grid.quad([x-.012,y,z],[x+.012,y,z],[x+.012,y,z+.7],[x-.012,y,z+.7],shade);}}
 for(let x=-12;x<=12;x+=1.55){for(let z=-18;z<=18;z+=1.65){if(Math.abs(x-roadCenter(z))<3.2)continue;const shade=hexColor('#16364e');grid.quad([x,-.047,z-.01],[x+.8,-.047,z-.01],[x+.8,-.047,z+.01],[x,-.047,z+.01],shade);}}
 // Guard rails and safety reflectors: recognizable roadside infrastructure.
 for(const side of [-1,1]){
  const railLine=[];
  for(let z=-14;z<14;z+=.32)railLine.push([roadCenter(z)+side*3.02,.38,z]);
  rail.strip(railLine,.05,hexColor('#66c4d1'));
  for(let z=-13;z<=13;z+=1.7){
   const rx=roadCenter(z)+side*3.02;
   rail.box(rx,.19,z,.10,.38,.14,hexColor('#396779'));
   rail.box(rx,.42,z,.12,.07,.17,hexColor('#a7e9ef'));
  }
 }
 // Layered low-poly tree groups with trunks and a clear asymmetrical outline.
 const treeLoc=[[-4.6,-10,1.25],[-5.5,-5,1.55],[4.8,-9,1.2],[5.2,-2,1.6],[-5.1,0,1.5],[5.1,5,1.2],[-4.5,8,1.65],[4.7,11,1.5],[-5.5,13,1.25]];
 for(const [tx,tz,sc] of treeLoc){
  trees.box(tx,.32*sc,tz,.17*sc,.64*sc,.17*sc,hexColor('#315768'));
  const base=.54*sc;
  const foliage=[['#1a5663',.7,.5],['#237787',.92,.75],['#2d8d91',1.20,.58]];
  for(let i=0;i<foliage.length;i++){
   const [color,yy,rad]=foliage[i],sz=rad*sc;
   const top=[tx,yy*sc+base*.45,tz],back=[tx,yy*sc-sz*.40,tz-sz],front=[tx,yy*sc-sz*.40,tz+sz];
   trees.tri(top,[tx-sz,yy*sc-sz*.4,tz],back,hexColor(color),[0,.6,.4]);
   trees.tri(top,back,[tx+sz,yy*sc-sz*.4,tz],hexColor(color),[.4,.8,0]);
   trees.tri(top,[tx+sz,yy*sc-sz*.4,tz],front,hexColor(color),[.8,.5,0]);
   trees.tri(top,front,[tx-sz,yy*sc-sz*.4,tz],hexColor(color),[-.5,.8,0]);
  }
 }
 // Repeating 3D roadside data totems: original geometry, no external models.
 const towers=[[-4.6,-9,1], [5.2,-5,1.3],[-4.9,1.3,1.8],[5.1,6.8,1.15],[-4.4,12,1.65]];
 for(let i=0;i<towers.length;i++){
   const [x,z,s]=towers[i],clr=i%2?c:d;
   pins.box(x,s*.32,z,.1,s*.64,.10,hexColor('#2c6c83'));
   pins.box(x,s*.72,z,.40,.07,.40,clr);
   pins.box(x,s*.82,z,.15,.08,.15,hexColor('#d0fff5'));
   pins.box(x,.09,z,.85,.014,.85,e);
   towersGeometry.box(x,.28,z,.66,.10,.66,hexColor('#367b8c'));
   // Truss silhouette and animated antenna highlights.
   towersGeometry.box(x,s*.39,z,.09,s*.73,.09,hexColor('#8ad9d5'));
   for(let j=-1;j<=1;j+=2){
     const px=x+j*.23;
     towersGeometry.box(px,s*.36,z,.035,s*.62,.035,hexColor('#356d89'));
   }
   for(let j=0;j<5;j++){
    let zz=z+(j%2?-.12:.12),yy=s*.20+j*s*.13;
    towersGeometry.box(x,yy,zz,.44,.022,.045,hexColor('#60baca'));
   }
   towersGeometry.box(x,s*.86,z,.29,.035,.29,hexColor('#a6fff1'));
   // Three rings per antenna increase legibility as a network visualization.
   for(let ring=0;ring<3;ring++){
    const coords=[];const rad=.3+ring*.28;
    for(let t=0;t<=24;t++){
     const aa=t/24*TAU;
     coords.push([x+Math.cos(aa)*rad,s*.97+ring*.10,z+Math.sin(aa)*rad]);
    }
    towersGeometry.strip(coords,.026,hexColor(ring%2?'#4b9fbc':'#66e6d7'));
   }
 }
 // Luminous arcs connect towers in network mode.
 for(let i=0;i<towers.length-1;i++){
   const [ax,az,as]=towers[i], [bx,bz,bs]=towers[i+1];
   const pts=[];
   for(let t=0;t<=48;t++){
    const u=t/48;
    pts.push([mix(ax,bx,u),mix(as*.93,bs*.93,u)+2.6*Math.sin(Math.PI*u),mix(az,bz,u)]);
   }
   network.strip(pts,.048,hexColor(i%2?'#56b6d8':'#70f6dd'));
 }
 // Dark recessed pothole on road (visible when mode=scan).
 const cz=-3.15,cx=roadCenter(cz)+.68;const steps=32;
 for(let i=0;i<steps;i++){
  const t=i/steps*TAU,t2=(i+1)/steps*TAU;
  const rr=()=>.60+.07*Math.sin(t*5),r=rr(),r2=.60+.07*Math.sin(t2*5);
  const a1=[cx+Math.cos(t)*r,.019,cz+Math.sin(t)*r*.68],a2=[cx+Math.cos(t2)*r2,.019,cz+Math.sin(t2)*r2*.68];
  const b1=[cx+Math.cos(t)*r*.72,-.10,cz+Math.sin(t)*r*.52],b2=[cx+Math.cos(t2)*r2*.72,-.10,cz+Math.sin(t2)*r2*.52];
  // v20: render a dark *visible* depression above the asphalt at y=0.
  // The old crater floor was at y=-.16 and disappeared behind the road,
  // leaving the evidence box framing an apparently empty road segment.
  const rInner=.40+.035*Math.sin(t*5),rInnerNext=.40+.035*Math.sin(t2*5);
  const lip1=[cx+Math.cos(t)*r,.052,cz+Math.sin(t)*r*.68];
  const lip2=[cx+Math.cos(t2)*r2,.052,cz+Math.sin(t2)*r2*.68];
  const in1=[cx+Math.cos(t)*rInner,.060,cz+Math.sin(t)*rInner*.67];
  const in2=[cx+Math.cos(t2)*rInnerNext,.060,cz+Math.sin(t2)*rInnerNext*.67];
  crater.quad(lip1,lip2,in2,in1,hexColor(i%3===0?'#6bbfc8':'#3d7385'));
  crater.tri([cx,.062,cz],in1,in2,hexColor('#06131c'));
  const edgeCol=hexColor(i%2?'#65c8cf':'#3b8ea6');
  waves.quad([cx+Math.cos(t)*.77,.052,cz+Math.sin(t)*.61],[cx+Math.cos(t2)*.77,.052,cz+Math.sin(t2)*.61],[cx+Math.cos(t2)*.80,.052,cz+Math.sin(t2)*.64],[cx+Math.cos(t)*.80,.052,cz+Math.sin(t)*.64],edgeCol);
 }
 // Evidence box is a top-down grid which shares the exact crater position.
 const px1=cx-.96,px2=cx+.96,pz1=cz-.78,pz2=cz+.78;
 for(let k=0;k<=8;k++){
  const xx=mix(px1,px2,k/8);
  // Leave the crater interior uncovered instead of drawing bright grid lines
  // across its black cavity. The outline and its corners remain visible.
  if(Math.abs(xx-cx)<.49){
   potholePatch.strip([[xx,.046,pz1],[xx,.046,cz-.43]],.010,hexColor('#3b9ca0'));
   potholePatch.strip([[xx,.046,cz+.43],[xx,.046,pz2]],.010,hexColor('#3b9ca0'));
  }else potholePatch.strip([[xx,.046,pz1],[xx,.046,pz2]],.010,hexColor('#3b9ca0'));
 }
 for(let k=0;k<=6;k++){
  const zz=mix(pz1,pz2,k/6);
  if(Math.abs(zz-cz)<.36){
   potholePatch.strip([[px1,.046,zz],[cx-.53,.046,zz]],.010,hexColor('#3b9ca0'));
   potholePatch.strip([[cx+.53,.046,zz],[px2,.046,zz]],.010,hexColor('#3b9ca0'));
  }else potholePatch.strip([[px1,.046,zz],[px2,.046,zz]],.010,hexColor('#3b9ca0'));
 }
 const bracketColor=hexColor('#88f9e5');
 const bracketPoints=[[[px1,.05,pz1+.26],[px1,.05,pz1],[px1+.3,.05,pz1]],
  [[px2-.30,.05,pz1],[px2,.05,pz1],[px2,.05,pz1+.26]],
  [[px1,.05,pz2-.26],[px1,.05,pz2],[px1+.3,.05,pz2]],
  [[px2-.30,.05,pz2],[px2,.05,pz2],[px2,.05,pz2-.26]]];
 for(const pts of bracketPoints)potholePatch.strip(pts,.04,bracketColor);
 // A recognizable low-poly sedan, facing -Z: body, cabin, wheels and lamps.
 // Shapes are real 3D triangles; not a 2D sprite or an imported photograph.
 sensor.box(0,.42,.0,1.56,.33,3.05,hexColor('#55b4d0'));
 sensor.box(0,.65,-.95,1.50,.17,1.05,hexColor('#72d4e9'));
 sensor.box(0,.65,1.12,1.48,.13,.68,hexColor('#438ba8'));
 sensor.box(0,.84,.10,1.22,.25,1.40,hexColor('#76cee1'));
 sensor.box(0,1.01,.21,1.10,.07,.90,hexColor('#b4e2ec'));
 sensor.box(0,.56,-1.52,1.33,.17,.05,hexColor('#386e84'));
 sensor.box(0,.61,1.55,1.33,.13,.07,hexColor('#326178'));
 // Angled windshield, side glass and rear-window sections.
 carGlass.quad([-.58,.76,-.61],[.58,.76,-.61],[.53,1.01,-.31],[-.53,1.01,-.31],hexColor('#163e55'),[0,.7,-.5]);
 carGlass.quad([-.54,.98,.65],[.54,.98,.65],[.57,.76,.96],[-.57,.76,.96],hexColor('#20536a'),[0,.6,.5]);
 for(const side of [-1,1]){
   carGlass.quad([side*.615,.77,-.50],[side*.615,.77,.58],[side*.56,.98,.58],[side*.56,.98,-.20],hexColor('#1a4c63'),[side,0,0]);
   // wheel tires occupy four actual 3D positions, visible from the side.
   for(const z of [-1.00,1.05]){
     wheels.box(side*.83,.31,z,.23,.54,.54,hexColor('#071726'));
     wheels.box(side*.969,.31,z,.028,.31,.31,hexColor('#84b9c5'));
     wheels.box(side*.994,.31,z,.016,.09,.09,hexColor('#28556e'));
   }
   carLights.box(side*.54,.61,-1.55,.32,.11,.048,hexColor('#d6ffef'));
   carLights.box(side*.54,.61,1.56,.23,.09,.045,hexColor('#c0746d'));
   carLights.box(side*.58,.35,-1.55,.23,.08,.045,hexColor('#a4e7ec'));
 }
 // Embedded RoadWatch phone sensor, within the cabin and behind the glass.
 sensor.box(-.16,1.075,-.41,.115,.23,.055,hexColor('#153647'));
 sensor.box(-.16,1.075,-.444,.085,.19,.018,hexColor('#58f4d7'));
 // v20: the scan beam is built dynamically from the moving phone to the
 // *same* world-space crater center as the detection reticle (see makeLiveBeam).
 // Do not restore the old fixed local-space fan: it aimed beside the pothole.
 // Decorative environmental points.
 let seed=83;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<300;i++){
   const x=(rand()-.5)*28,z=(rand()-.5)*36,y=.14+rand()*5.2;
   if(Math.abs(x-roadCenter(z))<2.8 && y<1)continue;
   points.vertex([x,y,z],i%5?hexColor('#447b9a'):hexColor('#76efdb'),[0,1,0]);
 }
 return {asphalt:asphalt.lines(),roadEdges:roadEdges.lines(),roadLines:roadLines.lines(),wire:wire.lines(),glow:glow.lines(),pins:pins.lines(),crater:crater.lines(),grid:grid.lines(),sensor:sensor.lines(),scanPlane:scanPlane.lines(),waves:waves.lines(),points:points.lines(),trees:trees.lines(),rail:rail.lines(),towersGeometry:towersGeometry.lines(),potholePatch:potholePatch.lines(),carGlass:carGlass.lines(),wheels:wheels.lines(),carLights:carLights.lines(),network:network.lines()};
}
const GENERATED=buildMeshes();
// Geometry built around the exact scan origin and pothole center every frame.
// This replaces the offset local-space triangle fan without adding dependencies.
function makeLiveBeam(carX,carZ,targetX,targetZ){
 const b=new Builder();
 const from=[carX-.16,1.14,carZ-.45];
 const end=[targetX,.064,targetZ];
 const dx=end[0]-from[0],dz=end[2]-from[2];
 const len=Math.hypot(dx,dz)||1;
 const nx=-dz/len,nz=dx/len;
 const lipL=[end[0]+nx*.62,.071,end[2]+nz*.62];
 const lipR=[end[0]-nx*.62,.071,end[2]-nz*.62];
 b.tri(from,lipL,lipR,hexColor('#268f92'));
 // Narrow bright center makes the phone-to-evidence relationship legible.
 b.tri(from,[end[0]+nx*.13,.080,end[2]+nz*.13],[end[0]-nx*.13,.080,end[2]-nz*.13],hexColor('#58dcc7'));
 for(let i=1;i<8;i++){
   const t=i/8;
   const w=.12+.52*t;
   const cx=mix(from[0],end[0],t),cz=mix(from[2],end[2],t),cy=mix(from[1],end[1],t)-.010;
   b.strip([[cx+nx*w,cy,cz+nz*w],[cx-nx*w,cy,cz-nz*w]],.012,hexColor('#51c6c5'));
 }
 // World-space target rim crosshair, not a separate point on the road.
 const r=.78;
 for(let k=0;k<4;k++){
   const aa=k*Math.PI/2;
   const p=[end[0]+Math.cos(aa)*r,.069,end[2]+Math.sin(aa)*r*.68];
   const q=[end[0]+Math.cos(aa+.22)*r,.069,end[2]+Math.sin(aa+.22)*r*.68];
   b.strip([p,q],.028,hexColor('#7beee2'));
 }
 return b.lines();
}
function refreshDynamicMesh(gl,meshData,raw){
 meshData.count=raw.positions.length/3;
 for(const [key,array] of Object.entries({position:raw.positions,color:raw.colors,normal:raw.normals})){
  gl.bindBuffer(gl.ARRAY_BUFFER,meshData.buffers[key]);
  gl.bufferData(gl.ARRAY_BUFFER,array,gl.DYNAMIC_DRAW);
 }
}
function mesh(gl,raw){const buffers={};for(const [key,array]of Object.entries({position:raw.positions,color:raw.colors,normal:raw.normals})){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,array,gl.STATIC_DRAW);buffers[key]=b;}return {buffers,count:raw.positions.length/3}}
// In the Home iframe, child-local IntersectionObserver can report the entire
// multi-section document as visible even while the parent page is elsewhere.
function visibleInOuterViewport(canvas){
 try{
  if(window.parent===window||!window.frameElement)return true;
  const fr=window.frameElement.getBoundingClientRect(),cr=canvas.getBoundingClientRect();
  const x=fr.left+cr.left,y=fr.top+cr.top;
  return x+cr.width>0&&x<window.parent.innerWidth&&
    y+cr.height>0&&y<window.parent.innerHeight;
 }catch(_){return true;}
}
let active=[];let frame=0;let tickStart=0;
function tick(ms){frame=0;if(window.__rwPrimary3DActive)return;if(document.documentElement.classList.contains('rw18-3d-off'))return;const interval=document.documentElement.classList.contains('rw18-calm')?100:32;if(ms-tickStart<interval){if(active.some(sc=>!sc.dead&&sc.visible&&!sc.reduce))frame=requestAnimationFrame(tick);return;}tickStart=ms;const time=ms/1000;let hasVisible=false;for(const sc of active){if(sc.dead)continue;if(!sc.canvas.isConnected){sc.destroy();continue;}if(!sc.visible || sc.reduce || !visibleInOuterViewport(sc.canvas))continue;hasVisible=true;sc.draw(time);}if(hasVisible)frame=requestAnimationFrame(tick)}
function requestLoop(){if(window.__rwPrimary3DActive||frame||document.hidden||REDUCED.matches||document.documentElement.classList.contains('rw18-3d-off'))return;frame=requestAnimationFrame(tick)}
class OrbitScene{
 constructor(canvas,{role='showcase',initialMode='scan'}={}){
   this.canvas=canvas;this.role=role;this.reduce=REDUCED.matches;this.mode=initialMode;this.clockOffset=performance.now()/1000;this.pointer={x:0,y:0};this.smooth={x:0,y:0};this.scroll=0;this.visible=true;this.dead=false;this.isCoarse=matchMedia('(pointer:coarse)').matches;
   // v21 optional cinematic viewpoints; original wide shot is unchanged.
   this.cameraMode='wide';this.cameraFocus=[0,.47,-1.0];this.cameraZoom=1;
   this.gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:!this.isCoarse,depth:true,powerPreference:'high-performance'});
   if(!this.gl){canvas.parentElement?.classList.add('rw18-no-webgl');return;}
   const gl=this.gl;this.shader=program(gl);this.attrs={position:gl.getAttribLocation(this.shader,'aPosition'),color:gl.getAttribLocation(this.shader,'aColor'),normal:gl.getAttribLocation(this.shader,'aNormal')};this.uniforms={};for(const u of ['uProjection','uView','uModel','uOpacity','uAdditive','uTime','uPointSize','uMotion'])this.uniforms[u]=gl.getUniformLocation(this.shader,u);
   this.meshes={};for(const [name,raw] of Object.entries(GENERATED))this.meshes[name]=mesh(gl,raw);
   if(this.role!=='ambient')this.meshes.liveBeam=mesh(gl,makeLiveBeam(-.52,1.2,roadCenter(-3.15)+.68,-3.15));
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   this.resizeObserver='ResizeObserver' in window?new ResizeObserver(()=>this.resize()):null;
   this.resizeObserver?.observe(canvas);
   this.intersection='IntersectionObserver'in window?new IntersectionObserver(entries=>{this.visible=entries[0].isIntersecting;if(this.visible){this.draw(performance.now()/1000);requestLoop()}},{threshold:0.01}):null;
   this.intersection?.observe(canvas);
   this.handler=(event)=>this.pointerMove(event);canvas.addEventListener('pointermove',this.handler,{passive:true});canvas.addEventListener('pointerleave',()=>{this.pointer.x=0;this.pointer.y=0},{passive:true});
   this.resize();this.draw(performance.now()/1000);
   canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.visible=false},{passive:false});
   active.push(this);requestLoop();
 }
 setMode(mode){if(!['scan','locate','network'].includes(mode))return;this.mode=mode;this.clockOffset=performance.now()/1000;this.draw(performance.now()/1000)}
 pointerMove(ev){if(this.reduce||this.role==='ambient')return;const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return;this.pointer.x=clamp(((ev.clientX-r.left)/r.width-.5)*2,-1,1);this.pointer.y=clamp(((ev.clientY-r.top)/r.height-.5)*2,-1,1);if(this.reduce)this.draw(performance.now()/1000);}
 resize(){if(!this.gl)return;const rect=this.canvas.getBoundingClientRect();if(rect.width<1||rect.height<1)return;const ratio=clamp(devicePixelRatio||1,1,this.role==='ambient'?1:1.15)*(this.isCoarse?.84:1);const w=Math.min(1600,Math.max(1,Math.floor(rect.width*ratio))),h=Math.min(1080,Math.max(1,Math.floor(rect.height*ratio)));if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h;this.gl.viewport(0,0,w,h)}this.width=w;this.height=h;this.draw(performance.now()/1000)}
 draw(time){if(this.dead||!this.gl||!this.width||!this.height)return;const gl=this.gl,pr=this.shader,u=this.uniforms;
   this.smooth.x=mix(this.smooth.x,this.pointer.x,.035);this.smooth.y=mix(this.smooth.y,this.pointer.y,.035);
   const activeScroll=this.scroll;
   const mode=this.mode;
   const ambient=this.role==='ambient';
   const motionTime=this.reduce?0:time-(this.clockOffset||0);
   const carZ=mode==='scan'?mix(2.45,-2.0,ease(((motionTime%12)/12)*1.16)):mode==='locate'?-1.9:1.5+Math.sin(motionTime*.32)*1.1;
   const focusTarget=this.cameraMode==='vehicle'?[roadCenter(carZ)-.52,.60,carZ]:this.cameraMode==='pothole'?[roadCenter(-3.15)+.68,.20,-3.15]:[0,.47,-1.0];
   const nextZoom=this.cameraMode==='pothole'?.73:this.cameraMode==='vehicle'?.88:1;
   for(let i=0;i<3;i++)this.cameraFocus[i]=mix(this.cameraFocus[i],focusTarget[i],this.reduce?1:.045);
   this.cameraZoom=mix(this.cameraZoom,nextZoom,this.reduce?1:.055);
   const focus=this.cameraFocus,zoom=this.cameraZoom;
   const orbitX=ambient?11:focus[0]+8.0*zoom+this.smooth.x*1.25+Math.sin(time*.13)*.16;
   const orbitY=ambient?9.5:focus[1]+6.88*zoom-this.smooth.y*.95-activeScroll*.30;
   const orbitZ=ambient?16:focus[2]+11.9*zoom-this.smooth.x*.50;
   const view=lookAt([orbitX,orbitY,orbitZ],ambient?[0,.47,-1.0]:focus);
   const fov=ambient?.76:.80;const proj=perspective(fov,this.width/this.height,.12,65);
   // Project exact road and camera coordinates for HTML detection HUD alignment.
   const pv=multiply(proj,view);
   const toScreen=(x,y,z)=>{
     const w=pv[3]*x+pv[7]*y+pv[11]*z+pv[15]||1;
     return {x:(.5+.5*(pv[0]*x+pv[4]*y+pv[8]*z+pv[12])/w)*100,y:(.5-.5*(pv[1]*x+pv[5]*y+pv[9]*z+pv[13])/w)*100};
   };
   const holeX=roadCenter(-3.15)+.68,holeZ=-3.15;
   const corners=[
    toScreen(holeX-.96,.070,holeZ-.78),toScreen(holeX+.96,.070,holeZ-.78),
    toScreen(holeX+.96,.070,holeZ+.78),toScreen(holeX-.96,.070,holeZ+.78)
   ];
   this.overlayPoints={hole:toScreen(holeX,.075,holeZ),
    box:{width:Math.max(...corners.map(p=>p.x))-Math.min(...corners.map(p=>p.x)),height:Math.max(...corners.map(p=>p.y))-Math.min(...corners.map(p=>p.y))},
    car:toScreen(roadCenter(-.9)-.52,1.12,-.9)};
   this.updateHud?.();
   gl.useProgram(pr);gl.viewport(0,0,this.width,this.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniformMatrix4fv(u.uProjection,false,proj);gl.uniformMatrix4fv(u.uView,false,view);gl.uniform1f(u.uTime,time);
   function run(name,opacity=1,{model=ident(),points=false,additive=false,motion=false,depth=true}={}){
      const item=this.meshes[name];if(!item)return;
      gl.depthMask(depth);gl.uniformMatrix4fv(u.uModel,false,model);gl.uniform1f(u.uOpacity,opacity);gl.uniform1f(u.uAdditive,points?2:additive?1:0);gl.uniform1f(u.uPointSize,points?3.1:1);gl.uniform1f(u.uMotion,motion?1:0);
      const pointers=[['position',3],['color',3],['normal',3]];
      for(const [key,n]of pointers){const loc=this.attrs[key];if(loc<0)continue;gl.bindBuffer(gl.ARRAY_BUFFER,item.buffers[key]);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(loc);}
      gl.drawArrays(points?gl.POINTS:gl.TRIANGLES,0,item.count);
    }
   const draw=run.bind(this);
   draw('grid',ambient?.10:.18);draw('asphalt',ambient?.19:.88);draw('wire',ambient?.09:.38);
   draw('roadEdges',ambient?.36:.95);draw('roadLines',ambient?.27:.90);
   draw('crater',ambient?.17:.98);draw('glow',ambient?.4:.92,{additive:true,depth:false});draw('potholePatch',ambient?.12:mode==='scan'?.57:.24,{additive:true,depth:false});
   draw('rail',ambient?.18:.86);draw('trees',ambient?.14:.93);draw('towersGeometry',ambient?.22:.88);draw('pins',ambient?.25:mode==='locate'?1:.70);if(mode==='network'&&!ambient)draw('network',.75,{additive:true,depth:false});
   if(!ambient){
     const t=this.reduce?0:time-(this.clockOffset||0);
     const z=mode==='scan'?mix(2.45,-2.0,ease(((t%12)/12)*1.16)):mode==='locate'?-1.9:1.5+Math.sin(t*.32)*1.1;
     const x=roadCenter(z)-.52;
     const model=multiply(translate(x,.015,z),rotateY(.032*Math.sin(t*.5)));
     draw('sensor',.98,{model});draw('carGlass',.94,{model});draw('wheels',1,{model});
     // Respect the depth buffer: additive, depth-disabled lamps previously
     // shone through the body and looked like detached red backlighting.
     draw('carLights',.87,{model,depth:true});
     if(mode==='scan'){
       // The scan funnel terminates at the actual pothole regardless of vehicle
       // position, camera perspective, and canvas size.
       const holeZ=-3.15,holeX=roadCenter(holeZ)+.68;
       const real=makeLiveBeam(x,z,holeX,holeZ);
       refreshDynamicMesh(gl,this.meshes.liveBeam,real);
       draw('liveBeam',.20,{additive:true,depth:false});
     }
     if(mode==='scan' || mode==='locate'){
       const pulse=Math.abs(Math.sin(t*1.4));const wx=roadCenter(-3.15)+.68,wz=-3.15;const cmod=multiply(translate(wx,.12,wz),multiply(scale(1+pulse*.32,1,1+pulse*.32),translate(-wx,0,-wz)));
       draw('waves',.38+pulse*.5,{model:cmod,additive:true,depth:false});
     }else{
       const rotation=multiply(translate(0,.3,0),rotateY(t*.16));
       draw('pins',.28,{model:rotation,additive:true,depth:false});
     }
   }
   draw('points',ambient?.27:.55,{points:true,motion:!this.reduce,depth:false});
   gl.depthMask(true);
 }
 destroy(){this.dead=true;this.visible=false;this.resizeObserver?.disconnect();this.intersection?.disconnect();this.canvas.removeEventListener('pointermove',this.handler);const gl=this.gl;if(gl){for(const mesh of Object.values(this.meshes))for(const buf of Object.values(mesh.buffers))gl.deleteBuffer(buf);gl.deleteProgram(this.shader);}active=active.filter(s=>s!==this)}
}

/* Graceful 2.5D Canvas2D renderer for browsers without WebGL / GPUs blocked by policy.
   The WebGL scene above remains the primary live 3D implementation. */
class FallbackScene{
 constructor(canvas,{role='showcase',initialMode='scan'}={}){
  this.canvas=canvas;this.role=role;this.mode=initialMode;this.clockOffset=performance.now()/1000;this.visible=true;this.reduce=REDUCED.matches;this.dead=false;this.pointer={x:0,y:0};this.smooth={x:0,y:0};this.scroll=0;this.cameraMode='wide';
  this.ctx=canvas.getContext('2d',{alpha:true});if(!this.ctx)return;
  this.resizeObserver='ResizeObserver'in window?new ResizeObserver(()=>this.resize()):null;this.resizeObserver?.observe(canvas);
  this.intersection='IntersectionObserver'in window?new IntersectionObserver(e=>{this.visible=e[0].isIntersecting;if(this.visible){this.draw(performance.now()/1000);requestLoop()}},{threshold:.01}):null;this.intersection?.observe(canvas);
  this.handler=e=>{const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;this.pointer.x=clamp((e.clientX-r.left)/r.width*2-1,-1,1);this.pointer.y=clamp((e.clientY-r.top)/r.height*2-1,-1,1);};
  canvas.addEventListener('pointermove',this.handler,{passive:true});canvas.addEventListener('pointerleave',()=>{this.pointer.x=0;this.pointer.y=0});
  this.resize();active.push(this);requestLoop();
 }
 setMode(mode){if(['scan','locate','network'].includes(mode))this.mode=mode;this.clockOffset=performance.now()/1000;this.draw(performance.now()/1000)}
 resize(){const r=this.canvas.getBoundingClientRect();if(r.width<1||r.height<1)return;const ratio=clamp(devicePixelRatio||1,1,1.15),w=Math.floor(r.width*ratio),h=Math.floor(r.height*ratio);if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=w;this.canvas.height=h}this.width=w;this.height=h;this.draw(performance.now()/1000)}
 draw(time){
  if(this.dead||!this.ctx||!this.width||!this.height)return;
  const c=this.ctx,W=this.width,H=this.height;
  this.smooth.x=mix(this.smooth.x,this.pointer.x,.042);this.smooth.y=mix(this.smooth.y,this.pointer.y,.042);
  const unit=Math.min(W/(W<520?15.5:19),H/11.8),cx=W*.49-this.smooth.x*unit*.25+(this.cameraMode==='pothole'?-unit*.60:this.cameraMode==='vehicle'?unit*.25:0),cy=H*.54-this.smooth.y*unit*.18+(this.cameraMode==='pothole'?unit*.22:this.cameraMode==='vehicle'?-unit*.12:0);
  const P=(x,z,y=0)=>({x:cx+(z*.69+x*.77)*unit,y:cy+(-z*.40+x*.47-y*.87)*unit});
  const p=(pts,fill,stroke='',w=1)=>{if(!pts.length)return;c.beginPath();c.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)c.lineTo(pts[i].x,pts[i].y);c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}};
  const line=(a,b,col,w=1)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke()};
  const glow=(pos,r,col)=>{const g=c.createRadialGradient(pos.x,pos.y,1,pos.x,pos.y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(3,31,43,0)');c.fillStyle=g;c.fillRect(pos.x-r,pos.y-r,2*r,2*r)};
  const label=(at,t,color='#a8e8ee')=>{c.font=`700 ${Math.max(10,unit*.21)}px system-ui`;c.fillStyle=color;c.fillText(t,at.x,at.y)};
  c.clearRect(0,0,W,H);
  const bg=c.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#041b2b');bg.addColorStop(.5,'#0b2b3b');bg.addColorStop(1,'#061b2b');c.fillStyle=bg;c.fillRect(0,0,W,H);
  glow({x:W*.63,y:H*.55},W*.55,'rgba(19,153,170,.18)');
  // Ambient tech terrain: a gridded plane following the same perspective as the road.
  for(let x=-13;x<=13;x+=.90)line(P(x,-14),P(x,14),'rgba(66,147,171,.12)',Math.max(.7,unit*.010));
  for(let z=-14;z<=14;z+=1.1)line(P(-13,z),P(13,z),'rgba(67,157,180,.10)',Math.max(.7,unit*.009));
  // A single contiguous roadway with warm shoulders, painted lane markings, and guard rails.
  const roadStart=-14,roadEnd=14,left=-3,right=3;
  p([P(-3.38,roadStart),P(3.38,roadStart),P(3.38,roadEnd),P(-3.38,roadEnd)],'#17384b');
  p([P(left,roadStart),P(right,roadStart),P(right,roadEnd),P(left,roadEnd)],'#162d3e');
  const laneG=c.createLinearGradient(0,H,W,0);laneG.addColorStop(0,'rgba(72,183,207,.08)');laneG.addColorStop(.6,'rgba(93,202,207,.04)');laneG.addColorStop(1,'rgba(70,167,183,.17)');
  p([P(left,roadStart),P(right,roadStart),P(right,roadEnd),P(left,roadEnd)],laneG);
  for(let z=-13;z<14;z+=1.1){line(P(-2.95,z),P(2.95,z),'rgba(115,189,203,.045)',Math.max(.6,unit*.009));}
  for(const side of [-2.92,2.92]){
   line(P(side,-14,.025),P(side,14,.025),'rgba(191,236,240,.82)',Math.max(1.6,unit*.035));
   line(P(side+Math.sign(side)*.31,-14,.17),P(side+Math.sign(side)*.31,14,.17),'rgba(80,218,230,.74)',Math.max(1.4,unit*.040));
   for(let z=-13;z<=13;z+=2.15){
     line(P(side+Math.sign(side)*.31,z,0),P(side+Math.sign(side)*.31,z,.31),'rgba(93,183,201,.62)',Math.max(1,unit*.025));
     const dot=P(side+Math.sign(side)*.31,z,.31);c.beginPath();c.arc(dot.x,dot.y,Math.max(1.5,unit*.046),0,TAU);c.fillStyle='#89efdf';c.fill();
   }
  }
  for(let z=-13;z<13;z+=2.75){line(P(0,z,.03),P(0,z+1.22,.03),'rgba(234,251,253,.80)',Math.max(2.4,unit*.12));}
  // Low-poly foliage on the shoulders provides scene scale and perspective.
  const treeData=[[-5.0,-9,1.15],[-4.6,-4,1.25],[-5.2,1,1.05],[-4.5,7,1.40],[5.0,-10,1.05],[5.0,-3,1.35],[4.7,3,1.2],[4.6,9,1.15]];
  const drawTree=(x,z,s)=>{
   const base=P(x,z,.1),top=P(x,z,1.05*s);
   line(base,top,'rgba(104,175,177,.56)',unit*.12);
   for(let j=0;j<3;j++){
    const r=(.72-j*.15)*s, yy=(.62+j*.30)*s;
    p([P(x-r,z,yy-.28),P(x,z,yy+.45),P(x+r,z,yy-.28),P(x,z+r*.55,yy-.36)],j===0?'#164959':j===1?'#1e6973':'#287b7e','rgba(89,203,202,.22)',1);
   }
  };
  treeData.forEach(q=>drawTree(...q));
  // Roadside cellular beacons and animated connection rings.
  const towerData=[[-4.6,-6.5,2.3],[4.6,-2.0,2.8],[-4.5,6.8,2.1],[5.0,9.0,2.0]];
  const antenna=[];
  towerData.forEach(([x,z,s],i)=>{
   const base=P(x,z,.06),top=P(x,z,s);antenna.push(top);
   p([P(x-.4,z-.25,.05),P(x+.4,z-.25,.05),P(x+.4,z+.3,.05),P(x-.4,z+.3,.05)],'#1b5668','rgba(119,230,229,.30)',1);
   line(base,top,'rgba(124,218,230,.8)',Math.max(2,unit*.075));
   line(P(x-.24,z,.12),top,'rgba(80,169,187,.56)',Math.max(1,unit*.018));
   line(P(x+.24,z,.12),top,'rgba(80,169,187,.56)',Math.max(1,unit*.018));
   for(let k=1;k<=3;k++){
    const pt=P(x,z,s*.29*k);line(P(x-.21,z,s*.29*k),P(x+.21,z,s*.29*k),'rgba(103,221,230,.65)',Math.max(1,unit*.026));
   }
   glow(top,unit*.7,'rgba(83,241,225,.25)');
   c.fillStyle='#95fff0';c.beginPath();c.arc(top.x,top.y,unit*.10,0,TAU);c.fill();
   for(let r=0;r<2;r++){
    c.strokeStyle=`rgba(93,235,226,${this.mode==='network'?.36:.15})`;c.lineWidth=Math.max(1,unit*.018);c.beginPath();c.ellipse(top.x,top.y,unit*(.29+r*.25),unit*(.11+r*.13),-.1,0,TAU);c.stroke();
   }
  });
  if(this.mode==='network'){
   c.save();c.strokeStyle='rgba(116,244,222,.46)';c.lineWidth=Math.max(1.5,unit*.025);c.setLineDash([unit*.11,unit*.15]);
   for(let i=0;i<antenna.length-1;i++){
    const a=antenna[i],b=antenna[i+1];c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2-unit*2.2,b.x,b.y);c.stroke();
   }
   c.restore();
  }
  // A physically placed, ragged pothole rendered as an irregular surface depression.
  const holePoint=P(.75,4.65,.04);
  const holeAngle=-.48,hr=unit*.62;
  glow(holePoint,hr*3.0,'rgba(80,231,215,.13)');
  c.save();c.translate(holePoint.x,holePoint.y);c.rotate(holeAngle);
  c.beginPath();for(let k=0;k<24;k++){
   const a=k/24*TAU,r=hr*(.90+.13*Math.sin(a*5)+.055*Math.cos(a*9));
   const px=Math.cos(a)*r,py=Math.sin(a)*r*.57;if(!k)c.moveTo(px,py);else c.lineTo(px,py);
  }c.closePath();c.fillStyle='#051720';c.shadowBlur=unit*.25;c.shadowColor='rgba(0,0,0,.65)';c.fill();c.shadowBlur=0;c.strokeStyle='#5c9ba7';c.lineWidth=Math.max(2,unit*.095);c.stroke();
  c.beginPath();c.ellipse(0,0,hr*.62,hr*.30,.02,0,TAU);c.fillStyle='#020b12';c.fill();
  c.restore();
  const pulse=this.reduce?.40:.5+.5*Math.sin(time*2.3);
  if(this.mode==='scan'){
   c.strokeStyle=`rgba(94,249,222,${.18+.27*pulse})`;c.lineWidth=Math.max(1.7,unit*.028);
   c.beginPath();c.ellipse(holePoint.x,holePoint.y,hr*(1.55+.2*pulse),hr*(.78+.16*pulse),holeAngle,0,TAU);c.stroke();
   c.beginPath();c.ellipse(holePoint.x,holePoint.y,hr*(2.0+.3*pulse),hr*(1.12+.3*pulse),holeAngle,0,TAU);c.stroke();
   for(let j=0;j<8;j++){
    const xx=.75-.9+j*.26;line(P(xx,3.82,.043),P(xx,5.48,.043),'rgba(87,235,211,.22)',Math.max(.7,unit*.012));
   }
  }
  // Real 3D-style car composed of projected roof, bonnet, glazing, wheel and lamp surfaces.
  const phase=this.reduce?.27:((time-(this.clockOffset||0))%13)/13;
  const zCar=this.mode==='scan'?mix(-4.50,1.45,ease(phase/.77)):this.mode==='locate'?-1.2:-2.0+Math.sin(time*.35)*.45;
  const xCar=-.52;
  const C=(x,z,y=0)=>P(xCar+x,zCar+z,y);
  const shadowCenter=C(0,0,.05);glow({x:shadowCenter.x+unit*.2,y:shadowCenter.y+unit*.27},unit*2.6,'rgba(0,0,0,.35)');
  const plate=[C(-.82,-1.48,.39),C(.82,-1.48,.39),C(.82,1.45,.39),C(-.82,1.45,.39)];
  // Deep side panels and hood with contrasting planes.
  p([C(-.8,-1.49,.15),C(-.8,1.44,.15),C(-.8,1.44,.67),C(-.8,-1.49,.67)],'#397d99');
  p([C(.8,-1.49,.16),C(.8,1.44,.16),C(.8,1.44,.67),C(.8,-1.49,.67)],'#285d79');
  p([C(-.83,-1.48,.64),C(.83,-1.48,.64),C(.83,1.45,.64),C(-.83,1.45,.64)],'#6dbdd5','rgba(203,247,252,.55)',unit*.016);
  p([C(-.8,.49,.69),C(.8,.49,.69),C(.75,1.48,.69),C(-.75,1.48,.69)],'#80cce0');
  // Passenger compartment, shiny roof, and angled windshields.
  p([C(-.63,-.65,.73),C(.63,-.65,.73),C(.56,.68,1.16),C(-.56,.68,1.16)],'#1e607a');
  p([C(-.56,-.42,1.15),C(.56,-.42,1.15),C(.56,.54,1.15),C(-.56,.54,1.15)],'#b2d9e5','rgba(255,255,255,.35)',unit*.010);
  p([C(-.62,-.67,.75),C(.62,-.67,.75),C(.54,-.41,1.12),C(-.54,-.41,1.12)],'#154157','rgba(152,229,239,.42)',unit*.025);
  p([C(-.54,.54,1.12),C(.54,.54,1.12),C(.62,.75,.75),C(-.62,.75,.75)],'#265b71');
  p([C(-.64,-.59,.76),C(-.55,-.42,1.14),C(-.55,.57,1.14),C(-.64,.76,.76)],'#1a4a62');
  p([C(.64,-.59,.76),C(.55,-.42,1.14),C(.55,.57,1.14),C(.64,.76,.76)],'#17506b');
  // Wheels are projected from 3D ground positions, visible without detached parts.
  for(const side of [-1,1])for(const zz of [-.94,1.03]){
   const w=C(side*.87,zz,.32);
   c.save();c.translate(w.x,w.y);c.rotate(-.55);
   c.fillStyle='#071624';c.beginPath();c.ellipse(0,0,unit*.19,unit*.29,0,0,TAU);c.fill();
   c.strokeStyle='#7daebc';c.lineWidth=Math.max(1.5,unit*.042);c.beginPath();c.ellipse(0,0,unit*.12,unit*.18,0,0,TAU);c.stroke();c.restore();
  }
  line(C(-.54,1.50,.63),C(-.22,1.53,.63),'#eefff5',Math.max(2,unit*.10));
  line(C(.22,1.53,.63),C(.54,1.50,.63),'#eefff5',Math.max(2,unit*.10));
  line(C(-.54,-1.47,.63),C(-.25,-1.49,.63),'#fc988b',Math.max(2,unit*.07));
  line(C(.25,-1.49,.63),C(.54,-1.47,.63),'#fc988b',Math.max(2,unit*.07));
  const phone=C(-.21,.10,1.21);glow(phone,unit*.53,'rgba(92,253,233,.38)');
  c.fillStyle='#0d4551';c.strokeStyle='#bbfff1';c.lineWidth=Math.max(1.3,unit*.017);c.beginPath();c.roundRect(phone.x-unit*.10,phone.y-unit*.22,unit*.21,unit*.36,unit*.04);c.fill();c.stroke();
  // The sensor cone is anchored to the car and points to the exact pothole coordinate.
  if(this.mode==='scan'){
   const origin=C(0,-.45,1.10),left={x:holePoint.x-unit*.65,y:holePoint.y-unit*.14},right={x:holePoint.x+unit*.65,y:holePoint.y+unit*.14};
   p([origin,left,right],`rgba(82,236,215,${.10+.028*Math.sin(time*3)})`);
   line(origin,holePoint,'rgba(101,247,226,.42)',Math.max(1,unit*.019));
   for(let i=0;i<8;i++){
    const t=i/7,a={x:mix(left.x,right.x,t),y:mix(left.y,right.y,t)};
    line(origin,a,'rgba(90,218,214,.10)',Math.max(.6,unit*.009));
   }
  }
  if(this.mode==='locate'){
   // GPS beacon sits over the pothole, not on an unrelated road position.
   const top={x:holePoint.x,y:holePoint.y-unit*1.6};
   line(holePoint,top,'rgba(115,245,218,.56)',Math.max(1,unit*.022));
   glow(top,unit*.75,'rgba(109,252,235,.38)');
   c.fillStyle='#86ffe5';c.beginPath();c.arc(top.x,top.y,unit*.12,0,TAU);c.fill();
  }
  if(this.mode==='network'){
   // Network transmission pulses move through fixed towers.
   const ti=this.reduce?0:time%5/5;
   for(let i=0;i<antenna.length-1;i++){
    let a=antenna[i],b=antenna[i+1],x=mix(a.x,b.x,ti),y=mix(a.y,b.y,ti)-unit*2.2*Math.sin(Math.PI*ti);
    glow({x,y},unit*.45,'rgba(95,250,222,.50)');
   }
  }
  // Tiny environmental stars provide scale but never obscure content.
  for(let i=0;i<120;i++){
   const sx=(i*47%113)/113*W,sy=(i*61%107)/107*H;
   c.fillStyle=i%5?'rgba(127,206,223,.10)':'rgba(111,245,222,.22)';c.fillRect(sx,sy,Math.max(.7,unit*.012),Math.max(.7,unit*.012));
  }
  // Projected feature points are exposed for aligned HTML information panels.
  this.overlayPoints={hole:{x:holePoint.x/W*100,y:holePoint.y/H*100},box:{width:(hr*2.45)/W*100,height:(hr*1.6)/H*100},car:{x:phone.x/W*100,y:phone.y/H*100}};
  this.updateHud?.();
 }
 destroy(){this.dead=true;this.visible=false;this.resizeObserver?.disconnect();this.intersection?.disconnect();this.canvas.removeEventListener('pointermove',this.handler);active=active.filter(s=>s!==this)}
}
const scenes=new WeakMap();
function mountCanvas(canvas,role,mode){if(scenes.has(canvas))return scenes.get(canvas);try{let sc;const test=canvas.getContext('webgl',{alpha:true});if(test){sc=new OrbitScene(canvas,{role,initialMode:mode})}else{sc=new FallbackScene(canvas,{role,initialMode:mode});canvas.parentElement?.classList.add('rw18-canvas-fallback');const label=canvas.parentElement?.querySelector('.rw18-stage__top span:last-child');if(label)label.textContent='3D-STYLE PREVIEW'}if(sc.gl||sc.ctx){scenes.set(canvas,sc);return sc;}return null}catch(e){console.warn('RoadWatch 3D digital twin unavailable',e);canvas.parentElement?.classList.add('rw18-no-webgl');return null}}
function mountShowcase(root){if(root.dataset.rw18Mounted)return;root.dataset.rw18Mounted='1';const canvas=root.querySelector('canvas[data-rw18-canvas]');if(!canvas)return;const scene=mountCanvas(canvas,root.dataset.rw18Role||'showcase','scan');if(!scene)return;
 root.querySelectorAll('[data-rw18-mode]').forEach(button=>button.addEventListener('click',()=>{
  scene.setMode(button.dataset.rw18Mode);
  root.querySelectorAll('[data-rw18-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  const descriptions={scan:['Surface scanning','A simulated on-device vision sweep identifies a sample road-surface anomaly.'],locate:['GPS evidence','The sample pothole receives a location marker and becomes a mapped observation.'],network:['Connected intelligence','The roadside network visualizes how monitoring teams could review synchronized evidence.']};
  const [title,desc]=descriptions[button.dataset.rw18Mode];
  const titleEl=root.querySelector('[data-rw18-status-title]'),descEl=root.querySelector('[data-rw18-status-desc]');if(titleEl)titleEl.textContent=title;if(descEl)descEl.textContent=desc;
 }));
}
function addToWorkspace(deck){if(deck.querySelector('[data-rw18-workspace]'))return;const visual=deck.querySelector('.rw10-workspace__visual');if(!visual)return;const wrap=document.createElement('div');wrap.className='rw18-workspace-3d';wrap.dataset.rw18Workspace='';wrap.setAttribute('aria-hidden','true');wrap.innerHTML='<canvas data-rw18-workspace-canvas></canvas>';visual.prepend(wrap);const sc=mountCanvas(wrap.querySelector('canvas'),'workspace','network');if(sc){visual.classList.add('rw18-has-webgl');}else wrap.remove();}
function findMounts(){document.querySelectorAll('[data-rw18-scene]').forEach(mountShowcase);document.querySelectorAll('.rw10-workspace:not(.rw18-workspace-ready)').forEach(deck=>{deck.classList.add('rw18-workspace-ready');addToWorkspace(deck)});const app=document.querySelector('.main-content');if(app&&!app.querySelector('[data-rw18-ambient]')){const outer=document.createElement('div');outer.className='rw18-ambient-3d';outer.dataset.rw18Ambient='';outer.setAttribute('aria-hidden','true');outer.innerHTML='<canvas></canvas>';app.prepend(outer);const sc=mountCanvas(outer.querySelector('canvas'),'ambient','network');if(!sc)outer.remove();}}
let scanScheduled=false,lastDomScan=0;
function schedule(){
 if(scanScheduled)return;
 scanScheduled=true;
 const delay=Math.max(0,300-(performance.now()-lastDomScan));
 setTimeout(()=>{scanScheduled=false;lastDomScan=performance.now();if(!document.hidden)findMounts();},delay);
}
function onScroll(){const login=document.getElementById('login-gate');let scrollY=window.scrollY||0;if(login&&!login.hidden)scrollY=login.scrollTop||scrollY;const s=clamp(scrollY/1400,0,1);document.documentElement.style.setProperty('--rw18-scroll',s.toFixed(4));for(const scene of active)scene.scroll=s;requestLoop()}
function init(){findMounts();const observer=new MutationObserver(schedule);observer.observe(document.body,{subtree:true,childList:true});let ticking=false;const scroll=()=>{if(ticking)return;ticking=true;requestAnimationFrame(()=>{ticking=false;onScroll()})};window.addEventListener('scroll',scroll,{passive:true});document.querySelector('#login-gate')?.addEventListener('scroll',scroll,{passive:true});document.addEventListener('visibilitychange',requestLoop);window.addEventListener('rw-primary-3d-visibility',requestLoop);
 try{if(window.parent!==window && window.frameElement){
   window.parent.addEventListener('scroll',requestLoop,{passive:true});
   window.parent.addEventListener('resize',requestLoop,{passive:true});
 }}catch(_){/* Keep standalone rendering unchanged. */}window.addEventListener('rw18-preference-change',()=>{for(const scene of active)scene.draw(performance.now()/1000);requestLoop();});REDUCED.addEventListener?.('change',()=>{for(const sc of active){sc.reduce=REDUCED.matches;sc.draw(performance.now()/1000)}requestLoop()});onScroll();}
window.RoadWatchOrbit={init,mountCanvas,scenes};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
