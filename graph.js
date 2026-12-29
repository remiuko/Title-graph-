import {emphasis,lineWeight} from './link-style.js?v=1';
const weights=new WeakMap();
import {curate} from './curate.js?v=12';
import {receiveShelf,personalGraph} from './personal.js?v=5';
import {createEngine,communities} from './network.js?v=12';
import catalogue from './library.js?v=7';
import {meta} from './records.js?v=7';
import {orderLinks} from './connections.js?v=7';

import {forceSimulation,forceLink,forceManyBody,forceX,forceY,forceCollide,forceZ,Fuse} from './force.js?v=8';
import {camera,shortestPath} from './explore.js?v=8';
const $=s=>document.querySelector(s),canvas=$('canvas'),ctx=canvas.getContext('2d'),panel=$('aside');
const colours=['#fd705f','#44d3e4','#c88aff','#78db87','#ffac54','#6699ff','#f4dc58','#f279bc','#60bda2','#9dd6ff','#ff947d','#bccc64','#e8acda','#9986f7','#efba83'];

// Keep the cluster hues, mixed into the same neutral graphite palette.
const muted=colours.map(hex=>{
  const channels=hex.slice(1).match(/../g).map(pair=>parseInt(pair,16));
  const mean=(channels[0]+channels[1]+channels[2])/3;
  return 'rgb('+channels.map(v=>Math.round(185+(v-mean)*.16)).join(',')+')';
});

let curated=true,split=true;
let tracker,searchIndex,routeStart,route,view,hintTimer,flight;
let spatial=false,yaw=0,pitch=0,distanceToCamera=900,nodeSize=1;
const pivot={x:0,y:0,z:0};
$('#spatial').onclick=e=>{
  spatial=!spatial;
  e.currentTarget.setAttribute('aria-pressed',spatial);
  clearTimeout(hintTimer);
  $('#hint').hidden=!spatial;
  hintTimer=setTimeout(()=>$('#hint').hidden=true,4000);
  if(!nodes.length)return;
  for(const n of nodes){
    n.z=spatial?n.cz:0;
    n.vz=0;
  }
  sim.numDimensions(spatial?3:2).force('z',spatial?forceZ(n=>n.cz):null);
  tune();
  if(reduced.matches)sim.stop().alpha(.55).tick(85);
  else sim.alpha(.55).restart();
  fit();
  if(selected)focusNode(selected);
};
let rows=[],nodes=[],links=[],sim,selected,hover,colour=true;
let w,h,overview=1,scale=1,x=0,y=0,frame=0;
let visible=null,target=0,anchor;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function schedule(){if(!frame)frame=requestAnimationFrame(paint)}
function build(){
  sim?.stop();searchIndex=null;
  clear();
  const filter=$('#format').value;
  const subset=catalogue.filter(([, , ,type])=>filter==='All'||type===filter||
    (filter==='Both'&&['Manhwa','Manga'].includes(type)));
  const personal=['Mine','Linked','Backlog'].includes(filter);
  const canTrim=['Both','Manga','Manhwa','Linked'].includes(filter);
  $('#curated').hidden=!canTrim;
  const shelf=filter==='Backlog'?rows.filter(r=>r.backlog):rows;
  if(personal&&!shelf.length){
    nodes=[];links=[];
    $('#empty').hidden=false;
    $('#empty').textContent=filter==='Backlog'?'Your backlog is empty.':'Open “My titles + links” from Title Graph in Clean Tracker on the device that holds your library.';
    $('#stats').textContent='No shelf connected';
    schedule();return;
  }
  const engine=createEngine(personal?catalogue:subset);
  const linked=filter==='Linked';
  ({nodes,links}=personal?personalGraph(engine,shelf,linked):engine());
  if(canTrim&&curated){
    const personalIds=new Set(rows.map(engine.catalogueId).filter(id=>id!=null));
    ({nodes,links}=curate({nodes,links},{personalIds,linked}));
  }
  const hubs=[...nodes].sort((a,b)=>b.near.size-a.near.size);
  for(const [rank,n] of hubs.entries()){
    n.hub=rank<10&&n.near.size>=6;
    n.r=3+Math.min(6.4,.26*n.near.size);
  }
  $('#personalOnly').checked=personal;
  for(const l of links)weights.set(l,emphasis(l));
  const groups=communities(nodes,links);
  // Compress the middle and let smaller communities sit farther out.
  const radius=12*Math.sqrt(nodes.length);
  for(const n of nodes){
    const i=n.cluster<0?groups+n.index:n.cluster;
    const a=i*2.399963;
    const d=n.cluster<0?radius*(.91+.22*Math.sin(i*31)):radius*Math.sqrt((i+.5)/groups);
    n.cz=radius*(.43*Math.sin(i*7.12)+.12*Math.sin(n.index*14));
    n.z=spatial?n.cz:0;
    n.cx=d*Math.cos(a);n.cy=d*Math.sin(a);
    n.x=n.cx+Math.sin(n.index*17)*40;n.y=n.cy+Math.cos(n.index*21)*40;
  }
  // Low-degree neighbours gather around their strongest connected hub.
  for(const n of nodes){
    if(n.near.size>4)continue;
    const hub=[...n.near.keys()].filter(b=>b.hub).sort((a,b)=>b.near.size-a.near.size)[0];
    if(hub){
      n.cx=hub.cx;n.cy=hub.cy;
      n.cluster=hub.cluster;
    }
  }
  $('#stats').textContent=nodes.length+' titles · '+links.length+' links';
  if(personal)$('#stats').textContent=shelf.length+' personal · '+(nodes.length-shelf.length)+' related · '+links.length+' links';
  $('#empty').hidden=!!nodes.length;
  // Virtual coordinates keep the layout stable through resize and fullscreen.
  sim=forceSimulation(nodes,spatial?3:2).force('z',spatial?forceZ(n=>n.cz):null).force('links',forceLink(links))
    .force('repel',forceManyBody().distanceMax(230))
    .force('collision',forceCollide(n=>n.r+6))
    .force('x',forceX(n=>n.cx)).force('y',forceY(n=>n.cy))
    .alphaDecay(.047).on('tick',schedule);
  tune();
  sim.tick(reduced.matches?130:42);
  if(reduced.matches)sim.stop();
  fit();
}
function tune(){
  const value=id=>Number($('#'+id).value)/100;
  nodeSize=value('size');
  if(!nodes.length)return;
  sim.force('z')?.strength(.085*value('centre'));
  sim.force('x').strength(.073*value('centre'));
  sim.force('y').strength(.073*value('centre'));
  sim.force('repel').strength(-52*value('repulsion'));
  const pull=value('pull'),length=value('length');
  sim.force('links').distance(l=>length*(l.source.hub||l.target.hub?47:30+46/(1+l.score)))
    .strength(l=>Math.min(.82,pull*(l.source.hub||l.target.hub?.45:l.source.group===l.target.group?Math.min(.6,.15*l.score):.032)));
}
function retune(){
  for(const input of document.querySelectorAll('#controls input'))input.nextElementSibling.value=input.value+'%';
  tune();if(nodes.length)sim.alpha(.4).restart();
}
$('#controls').oninput=e=>{
  if(e.target.id!=='size')return retune();
  nodeSize=Number(e.target.value)/100;
  e.target.nextElementSibling.value=e.target.value+'%';
  schedule();
};
$('#restore').onclick=()=>{
  for(const input of document.querySelectorAll('#controls input'))input.value=100;
  retune();
};
$('#physics').onclick=()=>$('#controls').hidden=!$('#controls').hidden;
$('#hideForces').onclick=()=>$('#controls').hidden=true;
function fit(){
  flight=null;yaw=pitch=pivot.x=pivot.y=pivot.z=0;
  target=0;
  const radius=nodes.reduce((r,n)=>Math.max(r,Math.hypot(n.x,n.y,spatial?n.z:0)+n.r),90);
  distanceToCamera=radius*2.8;
  scale=overview=Math.min(2,.48*Math.min(w,h)/radius);
  x=y=0;schedule();
}
function resize(){
  const ratio=Math.min(2,devicePixelRatio||1);
  w=canvas.clientWidth;h=canvas.clientHeight;
  canvas.width=w*ratio;canvas.height=h*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);
  if(selected)focusNode(selected);else fit();
}
function tint(n){return colour?muted[n.cluster]||'#b7b7b9':'#b9b9bb'}
function paint(){
  frame=0;
  if(flight){
    const t=Math.min(1,(performance.now()-flight.start)/420);
    const eased=1-(1-t)**3;
    const blend=(a,b)=>a+(b-a)*eased;
    const {node,from}=flight;
    for(const k of ['x','y','z'])pivot[k]=blend(from[k],node[k]);
    scale=blend(flight.scale,flight.to);
    x=blend(flight.x,flight.dx);y=blend(flight.y,flight.dy);
    if(t<1)schedule();else flight=null;
  }
  if(target){
    const end=Math.abs(target-scale)<.002;
    const next=end?target:scale+(target-scale)*.26;
    zoom(next/scale,...anchor,true);
    if(end)target=0;
  }
  ctx.clearRect(0,0,w,h);
  const active=hover||selected;
  const tip=$('#tip');
  tip.hidden=!hover;
  if(hover&&Number.isFinite(hover.px)){
    tip.textContent=hover.title+' · '+hover.type+' · '+hover.near.size+' links';
    tip.style.left=Math.min(w-tip.offsetWidth-6,Math.max(6,hover.px-tip.offsetWidth/2))+'px';
    tip.style.top=Math.max(4,hover.py-tip.offsetHeight-20)+'px';
  }
  if(spatial)view=camera(yaw,pitch,pivot,distanceToCamera);
  for(const n of nodes){
    if(spatial)view.project(n);
    n.px=w/2+x+(spatial?n.rx:n.x)*scale;
    n.py=h/2+y+(spatial?n.ry:n.y)*scale;
    n.fade=spatial?Math.min(1,Math.max(.24,1+n.depth*1.65/distanceToCamera)):1;
    const perspective=spatial?n.factor:1;
    n.size=nodeSize*Math.max(1.45,Math.sqrt(scale)*n.r*perspective);
    if(visible)n.size=Math.min(n.size,5.4*nodeSize*perspective);
  }
  // A slight bow separates overlapping chords. Keep endpoints exact in
  // screen space during both flat panning and perspective rotation.
  function segment(path,a,b,t){
    const dx=b.px-a.px,dy=b.py-a.py;
    const bend=Math.min(.105-.07*t,26/Math.max(1,Math.abs(dx),Math.abs(dy)));
    path.moveTo(a.px,a.py);
    path.quadraticCurveTo((a.px+b.px)/2-dy*bend,(a.py+b.py)/2+dx*bend,b.px,b.py);
  }
  const strokeScale=Math.min(1.25,Math.max(.65,Math.sqrt(scale)));
  function stroke(path,t,on){
    const strong=t*t,dim=!!(route||active)&&!on;
    const width=on?.34+4.8*t**1.85:(.34+2.35*t**1.85)*strokeScale;
    const alpha=dim?.035+.065*t:on?.44+.5*t:.25+.32*strong;
    const ink=colour?(on?'#bba4ff':t>.6?'#b2accf':'#aaaab8'):'#c2c2c6';
    ctx.strokeStyle=ink;
    if(t>.52&&!dim){
      ctx.globalAlpha=(on?.22:.09)*strong;
      ctx.lineWidth=width+(on?8:4)*strong;
      ctx.stroke(path);
    }
    ctx.globalAlpha=alpha;
    ctx.lineWidth=width;
    ctx.stroke(path);
    if(t>.62&&!dim){
      ctx.strokeStyle=colour?'#f2eaff':'#fff';
      ctx.globalAlpha=alpha*t*.85;
      ctx.lineWidth=width*.28;
      ctx.stroke(path);
    }
  }
  function edge(l){
    if(visible&&(!visible.has(l.source)||!visible.has(l.target)))return;
    const path=new Path2D(),t=weights.get(l)??emphasis(l);
    segment(path,l.source,l.target,t);
    stroke(path,t,true);
  }
  // Batch the background by visual weight, weakest first.
  const batches=[];
  for(const l of links){
    const {source:a,target:b}=l;
    if(visible&&(!visible.has(a)||!visible.has(b)))continue;
    if(active&&!route&&(active===a||active===b))continue;
    const t=weights.get(l)??emphasis(l),bucket=Math.round(t*16);
    segment(batches[bucket]??=new Path2D(),a,b,t);
  }
  batches.forEach((path,i)=>stroke(path,i/16,false));
  if(route){
    for(let i=1;i<route.length;i++){
      const a=route[i-1],b=route[i];
      edge(a.near.get(b));
    }
  }else if(active)for(const l of active.near.values())edge(l);
  const ordered=spatial?[...nodes].sort((a,b)=>a.depth-b.depth):nodes;
  for(const n of ordered){
    if(visible&&!visible.has(n))continue;
    const lit=route||active===n||active?.near.has(n);
    ctx.globalAlpha=active&&!lit?(visible?.58:.17):lit?1:n.fade;
    if(n.px < -32 || n.py < -32 || n.px>w+32 || n.py>h+32)continue;
    if(n===active){
      const radius=n.size+11;
      const glow=ctx.createRadialGradient(n.px,n.py,0,n.px,n.py,radius);
      glow.addColorStop(0,'#b19be660');glow.addColorStop(1,'#b19be600');
      ctx.fillStyle=glow;ctx.fillRect(n.px-radius,n.py-radius,2*radius,2*radius);
    }
    ctx.fillStyle=n===active?'#c0abea':tint(n);
    ctx.beginPath();ctx.arc(n.px,n.py,n.size+(lit?1:0),0,Math.PI*2);ctx.fill();
    if(n.local){ctx.strokeStyle='#dadade';ctx.lineWidth=1;ctx.beginPath();ctx.arc(n.px,n.py,n.size+3,0,7);ctx.stroke()}
  }
  ctx.globalAlpha=1;
  // The overview stays quiet. Bring labels in progressively as the user zooms.
  const relative=scale/overview;
  if(!active&&nodes.length>45&&relative<=1.22)return;
  const labels=visible?[active,...[...visible].filter(n=>n!==active)]:active?[active,...(scale>1.1?active.near.keys():[])]:nodes.filter(n=>relative>1.95||n.hub||nodes.length<=45).sort((a,b)=>b.near.size-a.near.size);
  const boxes=[];
  for(const n of labels){
    if(n.px<0||n.px>w||n.py<0||n.py>h)continue;
    ctx.globalAlpha=active||nodes.length<=45?1:Math.min(1,(relative-(n.hub?1.22:1.95))/.55);
    if(n!==active)ctx.globalAlpha*=n.fade;
    ctx.font=n===active?'600 13px system-ui':'12px system-ui';
    const text=n.title.length>33?n.title.slice(0,31)+'…':n.title;
    const width=ctx.measureText(text).width;
    const left=Math.max(4,Math.min(w-width-4,n.px-width/2)),top=n.py>h-28?n.py-n.size-9:n.py+n.size+16;
    if(!active&&w<600&&boxes.length>=(spatial?3:4))break;
    if(boxes.some(([l,t,r])=>Math.abs(t-top)<(spatial?25:17)&&l<left+width+5&&r+5>left))continue;
    boxes.push([left,top,left+width]);
    ctx.lineWidth=3;ctx.strokeStyle='#161618';ctx.strokeText(text,left,top);
    ctx.fillStyle=n===active?'#d9cef1':'#ceced2';ctx.fillText(text,left,top);
  }
}
function clear(){
  $('main').classList.remove('split');
  routeStart=route=flight=null;
  $('input').placeholder='Find a title…';
  if(visible)fit();
  visible=null;target=0;selected=hover=null;panel.hidden=true;panel.replaceChildren();
  $('#results').replaceChildren();$('input').value='';schedule();
}
function item(host,tag,text){
  const el=document.createElement(tag);el.textContent=text;host.append(el);return el;
}
function focusNode(n){
  target=0;
  const docked=$('main').classList.contains('split');
  const dx=docked?0:w>720?125:0,dy=docked?0:-h*(w>720?.03:.17);
  const prev=scale;
  if(visible){
    const radius=Math.max(55,...[...visible].map(b=>Math.hypot(n.x-b.x,n.y-b.y,spatial?n.z-b.z:0)));
    scale=Math.min(3,(docked?Math.min(w,h):Math.min(w>720?w-345:w,h*(w>720?.94:.64)))*.42/radius);
  }else scale=Math.max(scale,1.35);
  if(spatial){
    flight={node:n,from:{...pivot},x,y,scale:prev,to:scale,dx,dy,
      start:performance.now()-(reduced.matches?420:0)};
    scale=prev;schedule();return;
  }
  x=-n.x*scale+dx;y=-n.y*scale+dy;
  schedule();
}
function addEditor(host,n){
  const editor=item(host,'div','');
  editor.className='editor';
  const label=item(editor,'label','My notes');
  const note=item(label,'textarea','');
  note.placeholder='Write a note about this title…';
  note.ariaLabel='My notes for '+n.title;
  const status=item(editor,'small','Local only');
  const key='titlegraph.note.'+(n.id||JSON.stringify([n.type,n.title]));
  try{note.value=localStorage.getItem(key)||'';if(note.value)status.textContent='Saved locally'}catch{status.textContent='Storage unavailable'}
  note.oninput=()=>{
    try{
      if(note.value)localStorage.setItem(key,note.value);
      else localStorage.removeItem(key);
      status.textContent=note.value?'Saved locally':'Local only';
    }catch{status.textContent='Unable to save. Copy your note before leaving.'}
  };
}
function select(n,centre=true,filtered=null){
  const source=routeStart;
  clear();if(!n)return;
  if(source&&source!==n){
    const steps=shortestPath(source,n);
    select(n);
    const box=document.createElement('section');
    panel.querySelector('strong').after(box);
    if(!steps.length){
      item(box,'small','No path from '+source.title+' in this view.');
      return;
    }
    route=steps;visible=new Set(steps);
    item(box,'small','Shortest path · '+(steps.length-1)+(steps.length===2?' link':' links')+' · Connections do not imply influence.');
    for(const [i,step] of steps.entries()){
      if(i)item(box,'small',steps[i-1].near.get(step).why[0]||'Linked titles');
      item(box,'button',step.title).onclick=()=>select(step);
    }
    focusNode(n);return;
  }
  selected=n;panel.hidden=false;panel.scrollTop=0;
  if(spatial||centre||w<720||n.px<320&&n.py>h*.5)focusNode(n);
  const bar=item(panel,'div','');
  bar.className='note-bar';
  item(bar,'span','Notes');
  item(bar,'div',n.title);
  const close=item(bar,'button','×');close.ariaLabel='Clear selection';close.onclick=clear;
  const toggle=item(bar,'button','Notes');
  toggle.className='notes-toggle';
  const heading=item(panel,'div','');
  heading.className='note-heading';
  item(heading,'strong',n.title);
  item(heading,'small',(n.local?'Personal · ':'')+n.type+' · '+n.near.size+' links');
  const tags=item(heading,'div','');
  tags.className='note-tags';
  for(const genre of new Set(n.genres||[]))item(tags,'span',genre);
  addEditor(panel,n);
  const sources=item(panel,'details','');
  sources.className='sources';
  item(sources,'summary','Title sources');
  if(tracker&&n.local){
    const open=item(sources,'button','Open in Clean Tracker');
    open.onclick=()=>tracker.postMessage({open:n.shelfIndex});
  }
  if(n.id>0){
  const link=item(sources,'a','View on MyAnimeList ↗');
  link.href='https://myanimelist.net/manga/'+n.id;link.target='_blank';link.rel='noopener noreferrer';
  }
  if(meta[n.id]?.url||meta[n.id]?.md){
    const a=item(sources,'a',meta[n.id].url?'Naver Series ↗':'MangaDex ↗');
    a.href=meta[n.id].url||'https://mangadex.org/title/'+meta[n.id].md;
    a.target='_blank';a.rel='noopener noreferrer';
  }
  if(sources.childElementCount===1)sources.remove();
  if(n.id===121496)item(panel,'small','Compare five mechanics across these titles. This is a reference point, not a claim of origin.');
  if(!n.near.size)item(panel,'small','No supported links in this view. Try a broader selection.');
  const headingLinks=item(panel,'h3','Connections');
  item(headingLinks,'span',String(filtered?.length??n.near.size));
  const controls=item(panel,'div','');
  controls.className='note-actions';
  const depth=item(controls,'select','');
  depth.ariaLabel='Connection depth';
  for(const text of ['Whole graph','Direct links','Within two steps'])item(depth,'option',text);
  const trace=item(controls,'button','Find shortest path');
  trace.className='route';
  trace.onclick=()=>{
    if(routeStart){select(n);return}
    routeStart=n;route=visible=null;
    trace.textContent='Cancel · Pick a second title';
    input.placeholder='Find destination…';
    input.focus();fit();
  };
  depth.onchange=()=>{
    if(route){panel.querySelector('section')?.remove();route=null}
    visible=null;
    if(!depth.selectedIndex){fit();return}
    visible=new Set([n,...n.near.keys()]);
    if(depth.selectedIndex===2)for(const b of n.near.keys())for(const c of b.near.keys())visible.add(c);
    hover=null;focusNode(n);
  };
  if(filtered){
    const all=item(panel,'button','Showing '+filtered.length+' matches · Show all links');
    all.onclick=()=>select(n,false);
  }
  for(const [other,l] of (filtered||[...n.near]).sort((a,b)=>orderLinks(a[1],b[1]))){
    const card=item(panel,'article','');
    const btn=item(card,'button','');
    btn.className='connection';
    btn.style.setProperty('--strand',lineWeight(l)+'px');
    item(btn,'span',other.title);
    item(btn,'b',l.strength!=null?l.strength+'/100':l.facts?.[0]?.tier||l.history?.kind||'Source');
    const body=item(card,'div','');
    body.className='connection-body';
    body.hidden=true;
    btn.setAttribute('aria-expanded','false');
    btn.onclick=()=>{
      body.hidden=!body.hidden;
      btn.setAttribute('aria-expanded',!body.hidden);
      if(!body.hidden&&!body.querySelector('.editor')){
        addEditor(body,other);
        follow.after(body.lastElementChild);
      }
    };
    const kind=l.facts?.[0]?.kind||l.history?.kind||l.evidence[0]?.label;
    item(btn,'small',[(other.local?'Personal':other.type),kind].filter(Boolean).join(' · '));
    const follow=item(body,'button','Focus this title →');
    follow.className='focus-title';
    follow.onclick=()=>select(other);
    for(const f of l.facts||[]){
      const line=item(body,'details','');
      const direction=f.kind==='Timeline'||f.kind==='Assistant';
      item(line,'summary',f.tier+' · '+(f.kind==='World'?'Shared universe':f.kind==='Timeline'?'Series order':f.kind)+(f.note.includes(' · ')?' · '+f.note.split(' · ')[0]:'')+(direction?' · '+(n.title===f.from?'later work':'earlier work'):''));
      item(line,'small',f.from+(direction?' → ':' / ')+f.to);
      item(line,'p',f.note);
      for(const [i,[name,url]] of f.refs.entries()){
        const link=item(line,'a',name+(f.refs.length>1?' · '+(i+1):'')+' ↗');
        link.href=url;link.target='_blank';link.rel='noopener noreferrer';
      }
    }
    if(l.history){
      const h=l.history;
      item(body,'small',h.kind+' · '+h.from+(h.kind==='Influence'?' → ':' / ')+h.to);
      item(body,'p',h.note);
      for(const [name,url] of h.refs){
        const a=item(body,'a',name+' ↗');a.href=url;a.rel='noopener noreferrer';a.target='_blank';
      }
    }
    if(!l.evidence.length)continue;
    item(body,'small','Similarity · '+(l.match?'Premise comparison':l.evidence.some(e=>/^(Art|Story|Characters|Power rules) ·/.test(e.label))?'Editorial reading':'Shared metadata'));
    if(l.match){
      item(body,'small',l.match.shared.length+'/5 shared mechanics · '+l.match.shared.join(', '));
      if(!l.history)item(body,'p',l.match.title+' — '+l.match.contrast);
    }else{
      const reasons=l.evidence.filter(t=>!t.label.startsWith('Genre')&&!t.label.startsWith('Synopsis')&&!t.label.startsWith('Format')).slice(0,3);
      item(body,'small',reasons.map(t=>t.label).join(' • '));
    }
    const genres=l.why.filter(t=>t.startsWith('Genre · ')).map(t=>t.slice(8));
    if(genres.length)item(body,'small','Shared genres · '+genres.join(', '));
    const details=item(body,'details','');
    const summary=item(details,'summary',l.strength+'/100 · Why this link?');
    summary.style.setProperty('--thickness',lineWeight(l)+'px');
    if(l.weak)item(details,'small','Light overlap · 45% of the general score.');
    if(l.match)item(details,'small',l.match.shared.length+' × 17 for shared mechanics + '+Math.round(l.context*.15)+' from the general score of '+l.context+'/100.');
    if(l.evidence.some(e=>/^(Art|Story|Characters|Power rules) ·/.test(e.label)))item(details,'small','Art and narrative observations are editorial comparisons, not creator statements.');
    for(const e of l.evidence){
      const row=item(details,'small',e.label+'  +'+e.points.toFixed(2)+(e.frequency?' · '+e.frequency+' titles':''));
      if(e.frequency)row.title=e.frequency+' of '+l.pool+' titles';
    }
    const sum=l.evidence.reduce((s,e)=>s+e.points,0);
    item(details,'small',sum.toFixed(2)+' points ÷ √'+l.features+' features = '+l.score.toFixed(2)+'. Scored across '+l.pool+' titles.');
    const explain=item(details,'button','Scoring guide');
    explain.onclick=()=>$('dialog').showModal();

  }
  function layout(){
    $('main').classList.toggle('split',split);
    toggle.textContent=split?'Compact':'Notes';
    toggle.setAttribute('aria-pressed',split);
    if(split&&!depth.selectedIndex&&!route){depth.selectedIndex=1;depth.onchange()}
    for(const d of panel.querySelectorAll('article details'))d.open=split;

    panel.scrollTop=0;
    schedule();
  }
  toggle.onclick=()=>{split=!split;layout()};
  layout();
}
const input=$('input'),results=$('#results');
input.oninput=()=>{
  results.replaceChildren();
  const q=input.value.trim().toLowerCase();if(!q)return;
  const match=n=>(n.names||[n.title]).some(t=>t.toLowerCase()===q)||n.title.toLowerCase()===q;
  const hits=nodes.filter(n=>[n.title,...(n.names||[])].some(t=>t.toLowerCase().includes(q))).sort((a,b)=>Number(match(b))-Number(match(a))).slice(0,10);
  if(hits.length<10&&q.length>=3){
    searchIndex??=new Fuse(nodes.map(n=>({n,title:n.title,names:n.names,tags:[...n.tags.values()].map(t=>t.value)})),
      {keys:[{name:'title',weight:3},{name:'names',weight:2},'tags'],threshold:.34,ignoreLocation:true});
    for(const {item} of searchIndex.search(q,{limit:15})){
      if(!hits.includes(item.n))hits.push(item.n);
      if(hits.length===10)break;
    }
  }
  for(const n of hits){
    item(results,'button',n.title+' · '+(n.local?'Personal':n.type)).onclick=()=>select(n);
  }
  if(!results.childElementCount)item(results,'small','No matching titles');
};
input.onkeydown=e=>{if(e.key==='Enter')results.querySelector('button')?.click()};
function point(e){const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
function hit([a,b]){
  let best=null,d=Infinity;
  for(const n of nodes){
    if(visible&&!visible.has(n))continue;
    const dist=Math.hypot(n.px-a,n.py-b);
    const metric=spatial&&dist<=n.size?-n.factor:dist;
    if(metric<d&&dist<Math.max(12,n.size+4)){best=n;d=metric}
  }
  return best;
}
function zoom(f,a=w/2,b=h/2,direct=false){
  if(!direct)flight=null;
  if(!direct&&!reduced.matches){
    target=Math.max(.06,Math.min(9,(target||scale)*f));
    anchor=[a,b];schedule();return;
  }
  const next=Math.max(.06,Math.min(9,scale*f));
  x=a-w/2-(a-w/2-x)*next/scale;y=b-h/2-(b-h/2-y)*next/scale;
  scale=next;schedule();
}
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0017),...point(e))};
const fingers=new Map();
let start,drag,moved;
canvas.onpointerdown=e=>{
  flight=null;$('#controls').hidden=true;target=0;canvas.setPointerCapture(e.pointerId);start=point(e);fingers.set(e.pointerId,start);
  moved=fingers.size>1;drag=moved?null:hit(start);hover=null;
};
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
canvas.onpointermove=e=>{
  const p=point(e),old=fingers.get(e.pointerId);
  if(!old){hover=e.pointerType==='touch'?null:hit(p);canvas.style.cursor=hover?'pointer':'grab';schedule();return}
  if(!moved&&distance(start,p)<4)return;
  moved=true;
  if(fingers.size>1){
    const other=[...fingers.values()].find(v=>v!==old);
    zoom(distance(other,p)/Math.max(1,distance(other,old)),(old[0]+other[0])/2,(old[1]+other[1])/2,true);
    x+=(p[0]-old[0])/2;y+=(p[1]-old[1])/2;
  }else if(drag){
    if(spatial&&view)view.move(drag,(p[0]-old[0])/scale,(p[1]-old[1])/scale);
    else {drag.x=drag.fx=(p[0]-w/2-x)/scale;drag.y=drag.fy=(p[1]-h/2-y)/scale;}
    sim.alpha(.23).restart();
  }else if(spatial&&!e.shiftKey){
    yaw+=(p[0]-old[0])*.007;
    pitch=Math.max(-1.55,Math.min(1.55,pitch-(p[1]-old[1])*.007));
  }else{x+=p[0]-old[0];y+=p[1]-old[1]}
  fingers.set(e.pointerId,p);schedule();
};
canvas.onpointerup=canvas.onpointercancel=e=>{
  fingers.delete(e.pointerId);
  if(!moved&&e.type==='pointerup')select(drag,false);
  if(!fingers.size){
    for(const n of nodes)n.fx=n.fy=n.fz=null;
    if(moved&&drag)sim.alpha(.19).restart();
    drag=null;
  }
};
canvas.onpointerleave=()=>{hover=null;schedule()};
const [plus,minus,reset]=document.querySelectorAll('#levels button');
plus.onclick=()=>zoom(1.4);minus.onclick=()=>zoom(1/1.4);reset.onclick=()=>{clear();fit()};
$('#format').onchange=build;
$('#curated').onclick=e=>{
  curated=!curated;
  e.currentTarget.textContent=curated?'Curated':'Full';
  e.currentTarget.setAttribute('aria-pressed',curated);
  build();
};
$('#colour').onclick=e=>{colour=!colour;e.currentTarget.setAttribute('aria-pressed',colour);schedule()};

const board=$('#board'),ranking=$('#ranking');
function rank(){
  const signal=$('#signal').value,order=$('#sort').value,min=Number($('#minimum').value);
  const table=nodes.map(n=>{
    const matches=[...n.near].filter(([,l])=>(!min||l.strength>=min)&&(['Official','Catalogue','Community'].includes(signal)?l.facts?.some(f=>f.tier===signal):signal==='Continuity'?l.facts?.some(f=>['World','Timeline','Side story'].includes(f.kind)):signal==='Influence'?l.history?.kind==='Influence':!signal||l.why.some(w=>w.startsWith(signal+' · '))));
    return {n,matches,count:matches.length};
  }).filter(r=>(!min&&!signal)||r.count);
  table.sort((a,b)=>(order==='alpha'?0:order==='most'?b.count-a.count:a.count-b.count)||a.n.title.localeCompare(b.n.title));
  const personalOnly=$('#personalOnly');
  personalOnly.parentElement.hidden=!nodes.some(n=>n.local);
  const ranked=personalOnly.checked&&!personalOnly.parentElement.hidden?table.filter(t=>t.n.local):table;
  const max=Math.max(1,...table.map(t=>t.count));
  const total=table.reduce((sum,t)=>sum+t.count,0)/2;
  $('#totals').textContent=table.length+' titles · '+total+' links · '+(table.length?2*total/table.length:0).toFixed(1)+' per title';
  $('#count').textContent=table.length?'Select a title to see matching links.':'No matches for this link type.';
  if(ranked!==table)$('#count').textContent=ranked.length+' personal titles ranked by their links in this view.';
  ranking.replaceChildren();
  ranking.scrollTop=0;
  let i=0;
  function more(){
    for(const {n,count,matches} of ranked.slice(i,i+25)){
      const button=item(ranking,'button','');
      item(button,'span',String(++i));
      const body=item(button,'div',n.title);
      item(body,'small',(n.local?'Personal · ':'')+n.type);
      item(button,'b',String(count));
      button.style.setProperty('--share',100*count/max+'%');
      button.onclick=()=>{board.close();select(n,true,signal||min?matches:null)};
    }
    if(i<ranked.length){
      const next=item(ranking,'button','Show more');
      next.onclick=()=>{next.remove();more()};
    }
  }
  more();
}
$('#minimum').onchange=$('#personalOnly').onchange=$('#sort').onchange=$('#signal').onchange=rank;
$('#dashboard').onclick=()=>{rank();board.showModal()};
$('#closeBoard').onclick=()=>board.close();
$('#help').onclick=()=>$('dialog').showModal();
$('#done').onclick=()=>$('dialog').close();
onkeydown=e=>{
  if(document.querySelector('dialog[open]'))return;
  if(e.target.matches('textarea'))return;
  if(e.key==='Escape'){$('#controls').hidden=true;clear();return}
  if(e.target.matches('input,select')||e.metaKey||e.ctrlKey||e.altKey)return;
  const step=e.shiftKey?90:35;
  switch(e.key){
    case '+':case '=':zoom(1.3);break;
    case '-':zoom(1/1.3);break;
    case 'ArrowLeft':x+=step;break;
    case 'ArrowRight':x-=step;break;
    case 'ArrowUp':y+=step;break;
    case 'ArrowDown':y-=step;break;
    default:return;
  }
  e.preventDefault();schedule();
};
new ResizeObserver(resize).observe(canvas);
resize();
const params=new URLSearchParams(location.search);
function showShelf(snapshot){
  rows=snapshot.map((r,shelfIndex)=>({...r,shelfIndex}));
  $('#format').value=rows.length?'Linked':'Both';
  $('#backlog').hidden=!rows.length;
  build();
}
if(parent!==window&&params.has('embed')){
  window.addEventListener('message',function attach(e){
    if(e.source!==parent||e.origin!==location.origin||e.data?.type!=='tracker-graph-v1'||!e.ports[0])return;
    window.removeEventListener('message',attach);
    tracker=e.ports[0];
    showShelf(e.data.rows);
    tracker.postMessage({ready:true});
  });
}else if(location.hash.startsWith('#shelf=')){
  receiveShelf(showShelf,()=>{ $('#format').value='Mine';build() });
}else{
  const initial=Number(params.get('title'));
  if(initial)$('#format').value='All';
  build();
  const n=initial&&nodes.find(t=>t.id===initial);
  if(n)select(n);
}
