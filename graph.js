import {createEngine,communities} from './network.js';
import catalogue from './catalogue.js';
const network=createEngine(catalogue);
import {forceSimulation,forceLink,forceManyBody,forceX,forceY,forceCollide} from './force.js';
const $=s=>document.querySelector(s),canvas=$('canvas'),ctx=canvas.getContext('2d'),panel=$('aside');
const colours=['#fd705f','#44d3e4','#c88aff','#78db87','#ffac54','#6699ff','#f4dc58','#f279bc','#60bda2','#9dd6ff','#ff947d','#bccc64','#e8acda','#9986f7','#efba83'];

let rows=[],nodes=[],links=[],sim,selected,hover,discover=true,colour=false;
let w,h,scale=1,x=0,y=0,frame=0;
function schedule(){if(!frame)frame=requestAnimationFrame(paint)}
function build(){
  sim?.stop();
  clear();
  ({nodes,links}=network(rows,discover));
  communities(nodes,links);
  $('#stats').textContent=nodes.length+' titles · '+links.length+' links';
  $('#empty').hidden=!!nodes.length;
  // Virtual coordinates keep the layout stable through resize and fullscreen.
  sim=forceSimulation(nodes).force('links',forceLink(links).distance(l=>45+50/(1+l.score)).strength(l=>Math.min(.42,.09*l.score)))
    .force('repel',forceManyBody().strength(-105).distanceMax(330))
    .force('collision',forceCollide(n=>n.r+6))
    .force('x',forceX().strength(.042)).force('y',forceY().strength(.042))
    .alphaDecay(.047).on('tick',schedule);
  sim.tick(32);
  fit();
}
function fit(){
  const radius=nodes.reduce((r,n)=>Math.max(r,Math.hypot(n.x,n.y)+n.r),90);
  scale=Math.min(2,.46*Math.min(w,h)/radius);
  x=y=0;schedule();
}
function resize(){
  const ratio=Math.min(2,devicePixelRatio||1);
  w=canvas.clientWidth;h=canvas.clientHeight;
  canvas.width=w*ratio;canvas.height=h*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);
  if(selected)focusNode(selected);else fit();
}
function tint(n){return colour?colours[n.cluster]||'#aaaab0':n.local?'#fff':'#cdcdcf'}
function paint(){
  frame=0;ctx.clearRect(0,0,w,h);
  const active=hover||selected;
  for(const n of nodes){
    n.px=w/2+x+n.x*scale;n.py=h/2+y+n.y*scale;
    n.size=Math.max(1.8,n.r*Math.sqrt(scale));
  }
  function edge(a,b,on){
    ctx.strokeStyle=on?'#a286ff':colour?tint(a):'#bec0cc';
    ctx.globalAlpha=on?.85:active?.028:colour?.25:.14;
    ctx.lineWidth=on?1.45:.8;ctx.beginPath();ctx.moveTo(a.px,a.py);
    const k=colour?.12:.035;
    ctx.quadraticCurveTo((a.px+b.px)/2+k*(b.py-a.py),(a.py+b.py)/2-k*(b.px-a.px),b.px,b.py);ctx.stroke();
  }
  for(const l of links)edge(l.source,l.target,false);
  if(active)for(const b of active.near.keys())edge(active,b,true);
  for(const n of nodes){
    const lit=active===n||active?.near.has(n);
    ctx.globalAlpha=active&&!lit?.17:1;
    ctx.fillStyle=n===active?'#a482ff':lit?'#fff':tint(n);
    ctx.beginPath();ctx.arc(n.px,n.py,n.size+(lit?2:0),0,Math.PI*2);ctx.fill();
    if(n.local){ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.beginPath();ctx.arc(n.px,n.py,n.size+3,0,7);ctx.stroke()}
  }
  ctx.globalAlpha=1;
  const labels=active?[active,...active.near.keys()]:nodes.filter(n=>scale>1.65||n.near.size>=9||n.local&&scale>.85);
  const boxes=[];
  for(const n of labels){
    if(n.px<0||n.px>w||n.py<0||n.py>h)continue;
    ctx.font=n===active?'600 14px system-ui':'12px system-ui';
    const text=n.title.length>33?n.title.slice(0,31)+'…':n.title;
    const width=ctx.measureText(text).width;
    const left=Math.max(4,Math.min(w-width-4,n.px-width/2)),top=n.py>h-28?n.py-n.size-9:n.py+n.size+16;
    if(boxes.some(([l,t,r])=>Math.abs(t-top)<17&&l<left+width+5&&r+5>left))continue;
    boxes.push([left,top,left+width]);
    ctx.lineWidth=3;ctx.strokeStyle='#161618';ctx.strokeText(text,left,top);
    ctx.fillStyle=n===active?'#d6c6ff':'#eee';ctx.fillText(text,left,top);
  }
}
function clear(){
  selected=hover=null;panel.hidden=true;panel.replaceChildren();
  $('#results').replaceChildren();$('input').value='';schedule();
}
function item(host,tag,text){
  const el=document.createElement(tag);el.textContent=text;host.append(el);return el;
}
function focusNode(n){
  scale=Math.max(scale,1.35);
  x=-n.x*scale+(w>720?100:0);y=-n.y*scale-h*(w>720 ? .09 : .22);
  schedule();
}
function select(n,centre=true){
  clear();if(!n)return;
  selected=n;panel.hidden=false;panel.scrollTop=0;
  if(centre||w<720||n.px<320&&n.py>h*.5)focusNode(n);
  const close=item(panel,'button','×');close.ariaLabel='Clear selection';close.onclick=clear;
  item(panel,'strong',n.title);
  item(panel,'small',(n.local?'My library':'Catalogue')+' · '+n.near.size+' links');
  const link=item(panel,'a','View on MyAnimeList ↗');
  link.href='https://myanimelist.net/manga/'+n.id;link.target='_blank';link.rel='noopener noreferrer';
  for(const [other,l] of [...n.near].sort((a,b)=>b[1].score-a[1].score)){
    const btn=item(panel,'button',other.title);
    item(btn,'small',l.why.join('  •  '));btn.onclick=()=>select(other);
  }
  schedule();
}
const input=$('input'),results=$('#results');
input.oninput=()=>{
  results.replaceChildren();
  const q=input.value.trim().toLowerCase();if(!q)return;
  for(const n of nodes.filter(n=>[n.title,n.alias].some(t=>t?.toLowerCase().includes(q))).slice(0,10)){
    item(results,'button',n.title+(n.local?' · Library':'')).onclick=()=>select(n);
  }
  if(!results.childElementCount)item(results,'small','No matching titles');
};
input.onkeydown=e=>{if(e.key==='Enter')results.querySelector('button')?.click()};
function point(e){const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
function hit([a,b]){
  let best=null,d=Infinity;
  for(const n of nodes){
    const dist=Math.hypot(n.px-a,n.py-b);
    if(dist<d&&dist<Math.max(12,n.size+4)){best=n;d=dist}
  }
  return best;
}
function zoom(f,a=w/2,b=h/2){
  const next=Math.max(.06,Math.min(9,scale*f));
  x=a-w/2-(a-w/2-x)*next/scale;y=b-h/2-(b-h/2-y)*next/scale;
  scale=next;schedule();
}
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0017),...point(e))};
const fingers=new Map();
let start,drag,moved;
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);start=point(e);fingers.set(e.pointerId,start);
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
    zoom(distance(other,p)/Math.max(1,distance(other,old)),...other);
  }else if(drag){
    drag.x=drag.fx=(p[0]-w/2-x)/scale;drag.y=drag.fy=(p[1]-h/2-y)/scale;
    sim.alpha(.23).restart();
  }else{x+=p[0]-old[0];y+=p[1]-old[1]}
  fingers.set(e.pointerId,p);schedule();
};
canvas.onpointerup=canvas.onpointercancel=e=>{
  fingers.delete(e.pointerId);
  if(!moved&&e.type==='pointerup')select(drag,false);
  if(!fingers.size){for(const n of nodes)n.fx=n.fy=null;drag=null}
};
canvas.onpointerleave=()=>{hover=null;schedule()};
const [plus,minus,reset]=document.querySelectorAll('#zoom button');
plus.onclick=()=>zoom(1.4);minus.onclick=()=>zoom(1/1.4);reset.onclick=()=>{clear();fit()};
$('#colour').onclick=e=>{colour=!colour;e.currentTarget.setAttribute('aria-pressed',colour);schedule()};

$('#help').onclick=()=>$('dialog').showModal();
$('#done').onclick=()=>$('dialog').close();
onkeydown=e=>{if(e.key==='Escape'&&!$('dialog').open)clear()};
new ResizeObserver(resize).observe(canvas);
resize();
build();
