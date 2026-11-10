/* Sync Center reads only existing /detections. No device list, upload stats,
   queue sizes or acknowledgements are fabricated. No mobile-app changes. */
(()=>{'use strict';const $=id=>document.getElementById(id);const set=(id,v)=>{const el=$(id);if(el)el.textContent=v};let root=null;let loading=false;
const ts=d=>{const n=Date.parse(d?.detected_at||'');return Number.isFinite(n)?n:null;};
function showRecent(data){const box=$('rw21-sync-recent');if(!box)return;box.replaceChildren();
 const rows=[...(Array.isArray(data)?data:[])].sort((a,b)=>(ts(b)||0)-(ts(a)||0)).slice(0,8);
 if(!rows.length){box.innerHTML='<p class="rw21-placeholder">No received pothole records are available.</p>';return;}
 for(const item of rows){const row=document.createElement('div');row.className='rw21-sync-recent__item';const id=document.createElement('span');id.textContent=`#${item.id??'—'}`;const body=document.createElement('div');const title=document.createElement('strong');title.textContent='Pothole observation';const subtitle=document.createElement('small');const n=Number(item.confidence);subtitle.textContent=`Confidence: ${Number.isFinite(n)?(n*100).toFixed(1)+'%':'not available'} · ${item.client_detection_id?'Client ID present':'Client ID not provided'}`;body.append(title,subtitle);const time=document.createElement('time');time.textContent=ts(item)!==null?new Date(ts(item)).toLocaleString():'Time unavailable';row.append(id,body,time);box.append(row)}
}
async function refresh(){if(loading||!root?.isConnected)return;loading=true;const button=$('rw21-sync-refresh');if(button){button.disabled=true;button.textContent='Refreshing…';}
 set('rw21-sync-api','Checking…');set('rw21-sync-message','Reading received pothole records…');
 try{const data=await RoadWatchAPI.getDetections();if(!root?.isConnected)return;const records=Array.isArray(data)?data:[];
 set('rw21-sync-api','Reachable');set('rw21-sync-count',records.length.toLocaleString());
 const recent=records.map(ts).filter(x=>x!==null).sort((a,b)=>b-a)[0];
 set('rw21-sync-latest',recent?new Date(recent).toLocaleString():'Not recorded');
 set('rw21-sync-ids',records.filter(d=>String(d.client_detection_id||'').trim()).length.toLocaleString());
 set('rw21-sync-message','Snapshot read successfully. This confirms record retrieval, not phone connectivity or offline queue status.');
 showRecent(records);
 }catch(error){if(!root?.isConnected)return;set('rw21-sync-api','Unavailable');set('rw21-sync-count','—');set('rw21-sync-latest','—');set('rw21-sync-ids','—');set('rw21-sync-message',`Server information unavailable: ${error.message}`);showRecent([]);}
 finally{loading=false;if(button?.isConnected){button.disabled=false;button.textContent='↻ Refresh snapshot';}}
}
function init(){root=document.querySelector('.rw21-sync');if(!root)return;root.querySelector('#rw21-sync-refresh')?.addEventListener('click',refresh);void refresh()}
window.initializeRoadWatchSync=init;
})();
