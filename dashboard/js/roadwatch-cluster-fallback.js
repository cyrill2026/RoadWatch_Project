/* RoadWatch offline-friendly lightweight clustering fallback.
   The maintained Leaflet.markercluster library is preferred when available.
   This fallback groups markers in projected map pixels when CDN access fails.
*/
(function(){
'use strict';
window.RoadWatchClusterFallback=function(map){
 const rendered=L.layerGroup().addTo(map),markers=[];
 let active=true;
 function draw(){
  if(!active)return;
  rendered.clearLayers();
  const zoom=map.getZoom(), groups=new Map();
  for(const marker of markers){
    const position=marker.getLatLng();
    const pt=map.project(position,zoom);
    // At high zoom, show individual markers without aggregating nearby road points.
    if(zoom>=17){rendered.addLayer(marker);continue;}
    const size=zoom<9?95:zoom<13?70:55;
    const key=Math.floor(pt.x/size)+':'+Math.floor(pt.y/size);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(marker);
  }
  for(const members of groups.values()){
   if(members.length===1){rendered.addLayer(members[0]);continue;}
   const first=members[0].getLatLng();
   const mean=members.reduce((acc,m)=>{const p=m.getLatLng();acc.lat+=p.lat;acc.lng+=p.lng;return acc},{lat:0,lng:0});
   const center=[mean.lat/members.length,mean.lng/members.length];
   const cluster=L.marker(center,{
    title:`${members.length} potholes in this area`,
    icon:L.divIcon({className:'rw-aurora-cluster-wrap',html:`<span class="rw-aurora-cluster" aria-label="${members.length} nearby potholes">${members.length}</span>`,iconSize:[46,46],iconAnchor:[23,23]})
   });
   cluster.on('click',()=>{
    const bounds=L.latLngBounds(members.map(m=>m.getLatLng()));
    if(bounds.isValid()&&members.length>1){map.fitBounds(bounds.pad(.4),{maxZoom:Math.min(17,map.getZoom()+3),animate:true});}
   });
   rendered.addLayer(cluster);
  }
 }
 map.on('zoomend',draw);
 return {
  addLayers(items){markers.push(...items);draw();},
  addLayer(item){markers.push(item);draw();},
  clearLayers(){markers.length=0;rendered.clearLayers();},
  getLayers(){return markers.slice();},
  zoomToShowLayer(item,callback){map.setView(item.getLatLng(),17,{animate:true});setTimeout(()=>{draw();callback?.()},360);},
  dispose(){active=false;map.off('zoomend',draw);rendered.clearLayers();map.removeLayer(rendered);},
  layer:rendered
 };
};
})();
