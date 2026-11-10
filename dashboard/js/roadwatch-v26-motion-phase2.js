/* RoadWatch v26 | Phase 2: premium operational micro-motion.
 * Additive only: NEVER animate Leaflet nodes, map parents, charts/canvas,
 * page-content roots, route panels or network-powered detection values.
 * Safe without GSAP: Web Animations fallback, no fake data, no UI rewrites.
 */
(()=>{'use strict';
  if(window.RoadWatchPhase2) return;
  const root=document.getElementById('page-content');
  if(!root) return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const fine=window.matchMedia('(hover:hover) and (pointer:fine)');
  const cardSelector='.stat-card,.analytics-metric-card,.activity-summary-card,.quick-action-card';
  const blocked='.leaflet-container,.leaflet-pane,.leaflet-control,.map-toolbar,.overview-map-card,.map-container-card,.rw-map-panel,[role="dialog"],.record-details-overlay';
  const values='#analytics-total,#analytics-confidence,#analytics-high-confidence,#analytics-classified-total,#activity-total,#activity-today,#activity-latest,#pothole-count';
  let intensity='full',queued=false,lastMove=null,raf=0;
  const cards=new WeakSet(),valuesSeen=new WeakSet(),feedSeen=new WeakSet(),animations=new WeakMap();
  const focusable='button:not(:disabled),a[href],input[type="button"],input[type="submit"]';
  document.documentElement.classList.add('rw26-phase2');

  function allowed(element){return element && element.isConnected && !element.closest(blocked) && !element.closest('#login-gate');}
  function motionOn(){return !reduced.matches && intensity!=='off';}
  function seconds(s){return s*(intensity==='calm'?.68:1);}
  function stop(el){const prev=animations.get(el); if(prev){try{prev.kill?.();prev.cancel?.();}catch(_){}}}
  function run(el,from,to,duration=.42,ease='power3.out'){
    if(!el||!el.isConnected||!motionOn())return;
    stop(el);
    if(window.gsap){
      const tween=window.gsap.fromTo(el,from,{...to,duration:seconds(duration),ease,overwrite:'auto',onComplete:()=>{
        // Only animation-owned properties; leave any existing CSS styles alone.
        window.gsap.set(el,{clearProps:'transform,opacity,visibility'});
      }});
      animations.set(el,tween);
    }else if(el.animate){
      const frame=state=>({
        opacity:state.opacity??1,
        transform:`translate3d(${state.x||0}px,${state.y||0}px,0) scale(${state.scale??1}) rotate(${state.rotation||0}deg)`
      });
      const a=el.animate([frame(from),frame(to)],{duration:Math.round(seconds(duration)*1000),easing:'cubic-bezier(.16,1,.3,1)'});
      animations.set(el,a);
    }
  }
  function hover(el,enter){
    if(!motionOn()||!fine.matches||!allowed(el))return;
    const visual=el.querySelector('.rw26p2-sheen');
    if(visual){
      stop(visual);
      if(window.gsap){animations.set(visual,window.gsap.to(visual,{opacity:enter?.94:0,duration:seconds(enter?.28:.44),ease:'power2.out',overwrite:'auto'}));}
      else visual.style.opacity=enter?'.94':'0';
    }
    el.classList.toggle('rw26p2-hover',enter);
    const arrow=el.matches('.quick-action-card')?el.querySelector('.quick-action-arrow'):null;
    if(arrow && motionOn()){
      stop(arrow);
      if(window.gsap){
        animations.set(arrow,window.gsap.to(arrow,{
          x:enter?7:0,rotation:enter?-5:0,duration:seconds(.35),ease:'power3.out',overwrite:'auto',
          onComplete:enter?undefined:()=>window.gsap.set(arrow,{clearProps:'transform'})
        }));
      }else if(arrow.animate){
        const from=enter?'translateX(0px) rotate(0deg)':'translateX(7px) rotate(-5deg)';
        const to=enter?'translateX(7px) rotate(-5deg)':'translateX(0px) rotate(0deg)';
        animations.set(arrow,arrow.animate([{transform:from},{transform:to}],{
          duration:Math.round(seconds(.35)*1000),easing:'cubic-bezier(.16,1,.3,1)',fill:enter?'forwards':'none'
        }));
      }
    }
  }
  function decorateCard(card){
    if(cards.has(card)||!allowed(card))return;
    cards.add(card);
    card.classList.add('rw26p2-card');
    const sheen=document.createElement('span');
    sheen.className='rw26p2-sheen';
    sheen.setAttribute('aria-hidden','true');
    card.appendChild(sheen);
    // Reveal only the card's inner details. Never animate card containers.
    const sections=card.matches('.stat-card')?'.stat-card-top,.stat-value-row,.stat-card-footer':
      card.matches('.analytics-metric-card')?'.analytics-metric-top, .metric-description, strong[id]':
      card.matches('.activity-summary-card')?'.activity-summary-top, .activity-summary-description, strong[id]':
      '.quick-action-icon,.quick-action-arrow';
    const items=[...card.querySelectorAll(sections)].filter(el=>el!==sheen).slice(0,4);
    // Avoid fades for offscreen cards; they must remain visible while scrolling.
    const bounds=card.getBoundingClientRect();
    if(bounds.bottom<0||bounds.top>innerHeight*.97||!motionOn())return;
    items.forEach((el,i)=>{
      // A slight stagger draws attention without concealing live values.
      const start=()=>run(el,{opacity:.65},{opacity:1},.48,'power3.out');
      if(i===0)start();
      else if(window.gsap)window.gsap.delayedCall(seconds(i*.075),()=>{if(el.isConnected)start();});
      else setTimeout(()=>{if(el.isConnected)start();},Math.round(seconds(i*75)));
    });
  }
  function attachValues(){
    for(const el of root.querySelectorAll(values)){
      if(valuesSeen.has(el)||!allowed(el))continue;
      valuesSeen.add(el);let last=el.textContent.trim();
      const observer=new MutationObserver(()=>{
        if(!el.isConnected){observer.disconnect();return;}
        const next=el.textContent.trim();if(next===last)return;last=next;
        if(!motionOn()||!next||next==='--')return;
        run(el,{opacity:.7,y:7,scale:.98},{opacity:1,y:0,scale:1},.5,'power3.out');
        const card=el.closest(cardSelector);
        if(card){card.classList.remove('rw26p2-updated');void card.offsetWidth;card.classList.add('rw26p2-updated');
          setTimeout(()=>card.classList.remove('rw26p2-updated'),850);}
      });
      observer.observe(el,{childList:true,characterData:true,subtree:true});
    }
  }
  function attachFeed(){
    const feed=root.querySelector('#activity-timeline');if(!feed||feedSeen.has(feed))return;
    feedSeen.add(feed);
    const seen=new WeakSet();
    const reveal=()=>{
      if(!motionOn())return;
      const items=[...feed.querySelectorAll('.activity-item')].slice(0,8);
      items.forEach((item,index)=>{
        if(seen.has(item))return;seen.add(item);
        const content=item.querySelector('.activity-content');
        const mark=item.querySelector('.activity-marker');
        if(content){
          const play=()=>run(content,{opacity:.5,x:15},{opacity:1,x:0},.52);
          if(window.gsap)window.gsap.delayedCall(seconds(index*.055),()=>{if(content.isConnected)play();});
          else setTimeout(()=>{if(content.isConnected)play();},Math.round(seconds(index*55)));
        }
        if(mark)run(mark,{scale:.7},{scale:1},.4,'back.out(2.1)');
      });
    };
    new MutationObserver(records=>{if(records.some(r=>r.addedNodes.length))requestAnimationFrame(reveal);})
      .observe(feed,{childList:true});
    reveal();
  }
  function refresh(){
    for(const el of root.querySelectorAll(cardSelector))decorateCard(el);
    attachValues();attachFeed();
  }
  function queueRefresh(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;refresh();});}
  new MutationObserver(records=>{
    if(records.some(r=>r.addedNodes.length))queueRefresh();
  }).observe(root,{childList:true,subtree:true});

  function eventCard(e){
    if(!(e.target instanceof Element))return null;
    const c=e.target.closest(cardSelector);
    return c&&root.contains(c)&&cards.has(c)&&allowed(c)?c:null;
  }
  root.addEventListener('pointerover',e=>{
    if(!fine.matches||!motionOn())return;
    const card=eventCard(e);
    if(card && !(e.relatedTarget instanceof Node&&card.contains(e.relatedTarget)))hover(card,true);
  },{passive:true});
  root.addEventListener('pointerout',e=>{
    const card=eventCard(e);
    if(card&&!(e.relatedTarget instanceof Node&&card.contains(e.relatedTarget)))hover(card,false);
  },{passive:true});
  root.addEventListener('pointermove',e=>{
    if(!fine.matches||!motionOn())return;
    const card=eventCard(e);if(!card)return;
    lastMove={card,x:e.clientX,y:e.clientY};
    if(raf)return;
    raf=requestAnimationFrame(()=>{
      raf=0;const m=lastMove;if(!m||!m.card.isConnected)return;
      const r=m.card.getBoundingClientRect();if(!r.width||!r.height)return;
      m.card.style.setProperty('--rw26p2-x',((m.x-r.left)/r.width*100).toFixed(1)+'%');
      m.card.style.setProperty('--rw26p2-y',((m.y-r.top)/r.height*100).toFixed(1)+'%');
    });
  },{passive:true});
  // One-time light ripple on real actions; does not replace or delay the click.
  document.addEventListener('pointerdown',e=>{
    if(e.button!==0||!motionOn()||!(e.target instanceof Element))return;
    const btn=e.target.closest(focusable);
    if(!btn||btn.disabled||(!root.contains(btn)&&!btn.closest('.rw-topbar-tools'))||!allowed(btn))return;
    const rect=btn.getBoundingClientRect();if(!rect.width||!rect.height)return;
    const dot=document.createElement('span');dot.className='rw26p2-ripple';dot.setAttribute('aria-hidden','true');
    dot.style.left=(e.clientX-rect.left)+'px';dot.style.top=(e.clientY-rect.top)+'px';
    const computed=getComputedStyle(btn);
    if(computed.position==='static')btn.classList.add('rw26p2-ripple-anchor');
    btn.appendChild(dot);
    const finish=()=>{dot.remove();};
    if(window.gsap){window.gsap.fromTo(dot,{scale:0,opacity:.65},{scale:10,opacity:0,duration:seconds(.56),ease:'power2.out',onComplete:finish});}
    else if(dot.animate){const a=dot.animate([{transform:'translate(-50%,-50%) scale(0)',opacity:.65},{transform:'translate(-50%,-50%) scale(10)',opacity:0}],{duration:Math.round(seconds(.56)*1000),easing:'ease-out'});a.addEventListener('finish',finish,{once:true});}
    else finish();
  },{passive:true});
  // Small waypoint on active nav is already animated in the v26 starter.
  // Do NOT double-animate its icon; instead gently reveal only breadcrumb text.
  const breadcrumb=document.getElementById('navbar-title');
  if(breadcrumb){let old=breadcrumb.textContent.trim();new MutationObserver(()=>{
    const next=breadcrumb.textContent.trim();if(!next||next===old)return;old=next;
    run(breadcrumb,{opacity:.65,y:5},{opacity:1,y:0},.3);
  }).observe(breadcrumb,{childList:true,characterData:true,subtree:true});}
  reduced.addEventListener?.('change',()=>{
    if(reduced.matches){root.querySelectorAll('.rw26p2-hover').forEach(el=>{
      el.classList.remove('rw26p2-hover');
      const sheen=el.querySelector('.rw26p2-sheen');if(sheen){stop(sheen);sheen.style.opacity='0';}
    });}
  });
  const setIntensity=mode=>{
    if(!['full','calm','off'].includes(mode))return intensity;
    intensity=mode;
    document.documentElement.dataset.rw26p2Intensity=intensity;
    if(mode==='off'){
      root.querySelectorAll('.rw26p2-hover').forEach(el=>{
        el.classList.remove('rw26p2-hover');const s=el.querySelector('.rw26p2-sheen');if(s)s.style.opacity='0';
      });
    }
    return intensity;
  };
  setIntensity('full');
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',refresh,{once:true});else refresh();
  // GSAP loads asynchronously on initial launch. Recheck once, then event-time
  // GSAP availability is evaluated dynamically without polling or blocking.
  window.addEventListener('load',()=>setTimeout(queueRefresh,850),{once:true});
  window.RoadWatchPhase2={version:'v26-phase2-1',get engine(){return window.gsap?'GSAP':'Web Animations fallback';},get intensity(){return intensity;},setIntensity,refresh,
    notes:'Animated card contents, pointer lights, buttons and activity feed; maps/page roots untouched.'};
})();
