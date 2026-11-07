/* RoadWatch / independently licensed vehicle model loader.
   CC0 public-domain GLB assets by 3DAssets.dev, Vehicle Collection HD.
   Cars and motorcycles are NOT generated from flat polygons here.
   They are loaded as actual 3D assets and rendered by Three.js.
   Links and license: see README_VEHICLE_ENGINE_V5.md.
*/
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

export const VEHICLE_URLS = Object.freeze({
  car:'https://cdn.3dassets.dev/assets/18684/v1/model.glb',
  bike:'https://cdn.3dassets.dev/assets/18683/v1/model.glb'
});

const loader=new GLTFLoader();
const modelCache=new Map();

export function loadVehicle(key){
  if(!VEHICLE_URLS[key])return Promise.reject(Error(`Unknown vehicle ${key}`));
  if(modelCache.has(key))return modelCache.get(key);
  const promise=new Promise((resolve,reject)=>{
    loader.load(VEHICLE_URLS[key],gltf=>{
      try{
        const source=gltf.scene;
        source.updateMatrixWorld(true);
        const originalBounds=new THREE.Box3().setFromObject(source);
        const modelSize=new THREE.Vector3();originalBounds.getSize(modelSize);
        // Both models are authored with +Y up, +Z forward, and metres.
        // Center and normalize only to avoid differences in source export precision.
        const targetLength=key==='car'?5.15:2.25;
        const scale=targetLength/Math.max(modelSize.z,0.1);
        const pivot=new THREE.Group();pivot.name=`ROADWATCH_${key.toUpperCase()}`;
        const container=new THREE.Group();container.name='CenteredVehicleModel';
        source.position.set(-(originalBounds.min.x+originalBounds.max.x)*.5*scale,-originalBounds.min.y*scale,-(originalBounds.min.z+originalBounds.max.z)*.5*scale);
        source.scale.multiplyScalar(scale);
        container.add(source);
        // RoadWatch vehicles move toward -Z in the fixed road perspective.
        container.rotation.y=Math.PI;
        pivot.add(container);
        source.traverse(node=>{
          if(node.isMesh){
            node.castShadow=true;
            node.receiveShadow=true;
            // Preserve the original material's texture and finish; don't overwrite
            // it with the previous flat cyan body colors.
            if(node.material){
              const mats=Array.isArray(node.material)?node.material:[node.material];
              mats.forEach(mat=>{mat.needsUpdate=true;});
            }
          }
        });
        const mixer=gltf.animations.length?new THREE.AnimationMixer(source):null;
        if(mixer){
          // The asset author includes an independently animated wheel-roll clip.
          const chosen=gltf.animations.find(clip=>/wheel/i.test(clip.name))||gltf.animations[0];
          const action=mixer.clipAction(chosen);action.setLoop(THREE.LoopRepeat,Infinity);action.play();
        }
        resolve({pivot,container,source,mixer,animations:gltf.animations});
      }catch(e){reject(e);}
    },undefined,reject);
  });
  modelCache.set(key,promise);
  return promise;
}
