/* RoadWatch v21 Reports — actual authenticated backend data only.
   No inferred severity or invented trends. CSV is safely escaped for spreadsheet
   software; printable report supports Save as PDF from the browser dialog. */
(()=>{'use strict';let root=null,records=[],filtered=[],initialized=false;
const $=id=>document.getElementById(id);
const txt=(id,v)=>{const el=$(id);if(el)el.textContent=v};
const valid=(n)=>n===null||n===undefined||n===''?null:(Number.isFinite(Number(n))?Number(n):null);
const pct=d=>{const n=valid(d.confidence);return n===null?null:Math.max(0,Math.min(1,n));};
const gps=d=>{const lat=valid(d.latitude),lng=valid(d.longitude);return lat!==null&&lng!==null&&Math.abs(lat)<=90&&Math.abs(lng)<=180;};
const time=d=>{const t=Date.parse(d.detected_at||'');return Number.isFinite(t)?t:null};
const status=d=>String(d.verification_status||'Unverified');
const formatDate=t=>t===null?'Unknown':new Date(t).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
const escapeHTML=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const csvCell=v=>{let s=String(v??'');if(/^[\t\r\n ]*[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
function recalc(){if(!root?.isConnected)return;const from=$('rw21-report-from')?.value||'',to=$('rw21-report-to')?.value||'';
 const start=from?Date.parse(from+'T00:00:00'):null,end=to?Date.parse(to+'T23:59:59.999'):null;
 const min=Number($('rw21-report-confidence')?.value||0)/100,st=$('rw21-report-status')?.value||'All';
 filtered=records.filter(d=>{const c=pct(d),t=time(d);return (c===null?min===0:c>=min)&&(!from||t!==null&&t>=start)&&(!to||t!==null&&t<=end)&&(st==='All'||status(d)===st);});
 txt('rw21-report-confidence-label',`${Math.round(min*100)}%`);txt('rw21-report-count',filtered.length.toLocaleString());
 const conf=filtered.map(pct).filter(x=>x!==null),avg=conf.length?conf.reduce((a,b)=>a+b,0)/conf.length:null;
 txt('rw21-report-average',avg===null?'—':(avg*100).toFixed(1)+'%');
 txt('rw21-report-gps',filtered.filter(gps).length.toLocaleString());
 txt('rw21-report-verified',filtered.filter(d=>status(d)==='Verified').length.toLocaleString());
 txt('rw21-report-table-summary',`${filtered.length.toLocaleString()} records matched`);
 for(const id of ['rw21-report-csv','rw21-report-print'])if($(id))$(id).disabled=filtered.length===0;
 renderTimeline();renderStatus();renderTable();
}
function renderTimeline(){const container=$('rw21-report-timeline');if(!container)return;container.replaceChildren();
 const dates=new Map();for(const d of filtered){const t=time(d);if(t===null)continue;const key=new Date(t).toISOString().slice(0,10);dates.set(key,(dates.get(key)||0)+1)}
 if(!dates.size){container.innerHTML='<p class="rw21-placeholder">No dated observations match these filters.</p>';return;}
 const entries=[...dates.entries()].sort(([a],[b])=>a.localeCompare(b));const visible=entries.slice(-18),max=Math.max(...visible.map(x=>x[1]),1);
 const chart=document.createElement('div');chart.className='rw21-timeline__columns';
 for(const [date,count] of visible){const bar=document.createElement('div');bar.className='rw21-timeline__col';bar.title=`${date}: ${count} recorded detections`;
 const pillar=document.createElement('span');pillar.className='rw21-timeline__bar';pillar.style.height=`${Math.max(6,count/max*100)}%`;
 const label=document.createElement('small');label.textContent=date.slice(5);const n=document.createElement('b');n.textContent=count;
 bar.append(n,pillar,label);chart.append(bar)}container.append(chart);
}
function renderStatus(){const container=$('rw21-report-status-bars');if(!container)return;container.replaceChildren();const entries=[['Unverified',0],['Verified',0],['Resolved',0],['Other',0]];
 const vals=Object.fromEntries(entries);for(const d of filtered){const s=status(d);vals[s in vals?s:'Other']++}const total=filtered.length;
 if(!total){container.innerHTML='<p class="rw21-placeholder">No matching records.</p>';return;}
 for(const [name,count] of Object.entries(vals)){if(name==='Other'&&!count)continue;const row=document.createElement('div');row.className='rw21-status-bars__row';const head=document.createElement('div');const left=document.createElement('strong');left.textContent=name;const right=document.createElement('span');right.textContent=`${count} (${Math.round(count/total*100)}%)`;head.append(left,right);const track=document.createElement('div');track.className='rw21-status-bars__track';const fill=document.createElement('i');fill.style.width=`${(count/total*100).toFixed(1)}%`;track.append(fill);row.append(head,track);container.append(row)}
}
function renderTable(){const tbody=$('rw21-report-table-body');if(!tbody)return;tbody.replaceChildren();
 if(!filtered.length){const tr=document.createElement('tr');tr.innerHTML='<td colspan="5">No records match the current filters.</td>';tbody.append(tr);return;}
 const top=[...filtered].sort((a,b)=>(time(b)||0)-(time(a)||0)).slice(0,20);
 for(const d of top){const tr=document.createElement('tr');const coords=gps(d)?`${Number(d.latitude).toFixed(5)}, ${Number(d.longitude).toFixed(5)}`:'Not recorded';
 for(const value of [d.id??'—',formatDate(time(d)),pct(d)===null?'—':(pct(d)*100).toFixed(1)+'%',coords,status(d)]){const td=document.createElement('td');td.textContent=value;tr.append(td)}tbody.append(tr)}
}
function csvExport(){if(!filtered.length)return;const heads=['id','damage_type','confidence','latitude','longitude','detected_at','verification_status','client_detection_id'];
 const lines=[heads.map(csvCell).join(',')];for(const d of filtered)lines.push(heads.map(k=>csvCell(d[k])).join(','));
 const blob=new Blob(['\ufeff'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`roadwatch-potholes-${new Date().toISOString().slice(0,10)}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function printReport(){if(!filtered.length)return;
 const popup=window.open('','_blank');if(!popup){txt('rw21-reports-state','Pop-up blocked. Allow pop-ups to print this report.');return;}
 const dates=`${$('rw21-report-from')?.value||'All'} through ${$('rw21-report-to')?.value||'All'}`;
 const rows=filtered.slice(0,250).map(d=>{const cols=[d.id??'—',formatDate(time(d)),pct(d)===null?'—':(pct(d)*100).toFixed(1)+'%',gps(d)?`${Number(d.latitude).toFixed(5)}, ${Number(d.longitude).toFixed(5)}`:'Not recorded',status(d)];return `<tr>${cols.map(v=>`<td>${escapeHTML(v)}</td>`).join('')}</tr>`}).join('');
 popup.document.open();popup.document.write(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>RoadWatch Report</title><style>body{font:12px system-ui,sans-serif;color:#142333;margin:30px}h1{font-size:25px}h2{font-size:17px}.meta{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:20px 0}.meta>div{padding:15px;border:1px solid #b8c9d4;border-radius:8px}table{width:100%;border-collapse:collapse}td,th{padding:7px;text-align:left;border:1px solid #d4dee4}th{background:#ecf6f6}p{line-height:1.6;color:#475969}footer{margin-top:18px;font-size:10px}@media print{body{margin:12mm}thead{display:table-header-group}}</style></head><body><h1>RoadWatch — Pothole Monitoring Report</h1><p>Generated ${escapeHTML(new Date().toLocaleString())} from authenticated detections. Date filter: ${escapeHTML(dates)}. Confidence filter: ${escapeHTML($('rw21-report-confidence')?.value||0)}% minimum. Status: ${escapeHTML($('rw21-report-status')?.value||'All')}.</p><div class="meta"><div><b>Matched observations</b><h2>${filtered.length}</h2></div><div><b>With GPS</b><h2>${filtered.filter(gps).length}</h2></div><div><b>Verified</b><h2>${filtered.filter(d=>status(d)==='Verified').length}</h2></div></div><h2>Recorded observations</h2><table><thead><tr><th>ID</th><th>Timestamp</th><th>Confidence</th><th>Coordinates</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table><footer>Shows the first ${Math.min(filtered.length,250)} records of ${filtered.length}. Export CSV for the full selection. Confidence does not quantify pothole severity. No images, personal information, or upload queue telemetry are included.</footer></body></html>`);popup.document.close();popup.focus();setTimeout(()=>popup.print(),400);
}
async function load(){txt('rw21-reports-state','Loading records…');try{const data=await RoadWatchAPI.getDetections();if(!root?.isConnected)return;records=Array.isArray(data)?data:[];txt('rw21-reports-state',`Loaded ${records.length.toLocaleString()} records`);recalc()}catch(e){if(!root?.isConnected)return;records=[];txt('rw21-reports-state',`Could not retrieve records: ${e.message}`);recalc();}}
function init(){root=document.querySelector('.rw21-reports');if(!root)return;records=[];filtered=[];
 ['rw21-report-from','rw21-report-to','rw21-report-status'].forEach(id=>$(id)?.addEventListener('change',recalc));$('rw21-report-confidence')?.addEventListener('input',()=>txt('rw21-report-confidence-label',`${$('rw21-report-confidence').value}%`));$('rw21-report-confidence')?.addEventListener('change',recalc);
 $('rw21-report-reset')?.addEventListener('click',()=>{for(const id of ['rw21-report-from','rw21-report-to'])$(id).value='';$('rw21-report-status').value='All';$('rw21-report-confidence').value='0';recalc()});
 $('rw21-report-refresh')?.addEventListener('click',load);$('rw21-report-csv')?.addEventListener('click',csvExport);$('rw21-report-print')?.addEventListener('click',printReport);void load();}
window.initializeRoadWatchReports=init;
})();
