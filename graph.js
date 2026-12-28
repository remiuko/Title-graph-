import {createEngine,communities} from './network.js?v=3';
import catalogue from './catalogue.js?v=3';

import {forceSimulation,forceLink,forceManyBody,forceX,forceY,forceCollide} from './force.js';
const $=s=>document.querySelector(s),canvas=$('canvas'),ctx=canvas.getContext('2d'),panel=$('aside');
const colours=['#fd705f','#44d3e4','#c88aff','#78db87','#ffac54','#6699ff','#f4dc58','#f279bc','#60bda2','#9dd6ff','#ff947d','#bccc64','#e8acda','#9986f7','#efba83'];

let rows=[],nodes=[],links=[],sim,selected,hover,discover=true,colour=true;
let w,h,scale=1,x=0,y=0,frame=0;
let visible=null,target=0,anchor;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function schedule(){if(!frame)frame=requestAnimationFrame(paint)}
function build(){
  sim?.stop();
  clear();
  const filter=$('#format').value;
  const subset=catalogue.filter(([, , ,type])=>filter==='All'||type===filter||
    (filter==='Both'&&['Manhwa','Manga'].includes(type)));
  const network=createEngine(subset);
  ({nodes,links}=network(rows,discover));
  const hubs=[...nodes].sort((a,b)=>b.near.size-a.near.size);
  for(const [rank,n] of hubs.entries()){
    n.hub=rank<10&&n.near.size>=6;
    n.r=2.6+Math.pow(n.near.size,1.65)*.29;
  }
  const groups=communities(nodes,links);
  // Compress the middle and let smaller communities sit farther out.
  const radius=17*Math.sqrt(nodes.length);
  for(const n of nodes){
    const i=n.cluster<0?groups+n.index:n.cluster;
    const a=i*2.399963;
    const d=n.cluster<0?radius*1.12:radius*Math.sqrt((i+.5)/groups);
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
  $('#empty').hidden=!!nodes.length;
  // Virtual coordinates keep the layout stable through resize and fullscreen.
  sim=forceSimulation(nodes).force('links',forceLink(links).distance(l=>l.source.hub||l.target.hub?47:30+46/(1+l.score)).strength(l=>l.source.hub||l.target.hub?.53:l.source.group===l.target.group?Math.min(.6,.15*l.score):.032))
    .force('repel',forceManyBody().strength(-52).distanceMax(155))
    .force('collision',forceCollide(n=>n.r+6))
    .force('x',forceX(n=>n.cx).strength(.105)).force('y',forceY(n=>n.cy).strength(.105))
    .alphaDecay(.047).on('tick',schedule);
  sim.tick(42);
  fit();
}
function fit(){
  target=0;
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
  frame=0;
  if(target){
    const end=Math.abs(target-scale)<.002;
    const next=end?target:scale+(target-scale)*.26;
    zoom(next/scale,...anchor,true);
    if(end)target=0;
  }
  ctx.clearRect(0,0,w,h);
  const active=hover||selected;
  for(const n of nodes){
    n.px=w/2+x+n.x*scale;n.py=h/2+y+n.y*scale;
    n.size=Math.max(1.8,n.r*Math.sqrt(scale));
  }
  function edge(a,b,on){
    if(visible&&(!visible.has(a)||!visible.has(b)))return;
    ctx.strokeStyle=on?'#a286ff':colour?tint(a):'#bec0cc';
    ctx.globalAlpha=on?.85:active?.018:colour?.25:.115;
    ctx.lineWidth=on?1.45:.8;ctx.beginPath();ctx.moveTo(a.px,a.py);
    const k=colour?.12:.035;
    ctx.quadraticCurveTo((a.px+b.px)/2+k*(b.py-a.py),(a.py+b.py)/2-k*(b.px-a.px),b.px,b.py);ctx.stroke();
  }
  for(const l of links)edge(l.source,l.target,false);
  if(active)for(const b of active.near.keys())edge(active,b,true);
  for(const n of nodes){
    if(visible&&!visible.has(n))continue;
    const lit=active===n||active?.near.has(n);
    ctx.globalAlpha=active&&!lit?(visible?.58:.17):1;
    if(n===active||n.hub){
      const glow=ctx.createRadialGradient(n.px,n.py,0,n.px,n.py,30);
      const halo=n===active?'#9c75ff':tint(n);
      glow.addColorStop(0,halo+'a0');glow.addColorStop(1,halo+'00');
      ctx.fillStyle=glow;ctx.fillRect(n.px-30,n.py-30,60,60);
    }
    ctx.fillStyle=n===active?'#a482ff':lit?'#fff':tint(n);
    ctx.beginPath();ctx.arc(n.px,n.py,n.size+(lit?2:0),0,Math.PI*2);ctx.fill();
    if(n.hub){ctx.strokeStyle=tint(n);ctx.lineWidth=.8;ctx.beginPath();ctx.arc(n.px,n.py,n.size+3,0,7);ctx.stroke()}
    if(n.local){ctx.strokeStyle='#fff';ctx.lineWidth=1;ctx.beginPath();ctx.arc(n.px,n.py,n.size+3,0,7);ctx.stroke()}
  }
  ctx.globalAlpha=1;
  const labels=visible?[active,...[...visible].filter(n=>n!==active)]:active?[active,...(scale>1.1?active.near.keys():[])]:nodes.filter(n=>scale>1.1||n.hub).sort((a,b)=>b.near.size-a.near.size);
  const boxes=[];
  for(const n of labels){
    if(n.px<0||n.px>w||n.py<0||n.py>h)continue;
    ctx.globalAlpha=active||n.hub?1:Math.min(1,(scale-1.1)/.85);
    ctx.font=n===active?'600 14px system-ui':n.hub?'600 '+Math.min(18,11+n.near.size*.45)+'px system-ui':'12px system-ui';
    const text=n.title.length>33?n.title.slice(0,31)+'…':n.title;
    const width=ctx.measureText(text).width;
    const left=Math.max(4,Math.min(w-width-4,n.px-width/2)),top=n.py>h-28?n.py-n.size-9:n.py+n.size+16;
    if(!active&&w<600&&boxes.length>=4)break;
    if(boxes.some(([l,t,r])=>Math.abs(t-top)<17&&l<left+width+5&&r+5>left))continue;
    boxes.push([left,top,left+width]);
    ctx.lineWidth=3;ctx.strokeStyle='#161618';ctx.strokeText(text,left,top);
    ctx.fillStyle=n===active?'#d6c6ff':'#eee';ctx.fillText(text,left,top);
  }
}
function clear(){
  if(visible)fit();
  visible=null;target=0;selected=hover=null;panel.hidden=true;panel.replaceChildren();
  $('#results').replaceChildren();$('input').value='';schedule();
}
function item(host,tag,text){
  const el=document.createElement(tag);el.textContent=text;host.append(el);return el;
}
function focusNode(n){
  target=0;
  if(visible){
    const radius=Math.max(55,...[...visible].map(b=>Math.hypot(n.x-b.x,n.y-b.y)));
    scale=Math.min(3,Math.min(w>720?w-345:w,h*(w>720?.94:.64))*.42/radius);
  }else scale=Math.max(scale,1.35);
  x=-n.x*scale+(w>720?125:0);y=-n.y*scale-h*(w>720 ? .03 : .17);
  schedule();
}
function select(n,centre=true){
  clear();if(!n)return;
  selected=n;panel.hidden=false;panel.scrollTop=0;
  if(centre||w<720||n.px<320&&n.py>h*.5)focusNode(n);
  const close=item(panel,'button','×');close.ariaLabel='Clear selection';close.onclick=clear;
  item(panel,'strong',n.title);
  item(panel,'small',(n.type)+' · '+n.near.size+' links');
  const link=item(panel,'a','View on MyAnimeList ↗');
  link.href='https://myanimelist.net/manga/'+n.id;link.target='_blank';link.rel='noopener noreferrer';
  const depth=item(panel,'select','');
  depth.ariaLabel='Connection depth';
  for(const text of ['Whole graph','Direct links','Within two steps'])item(depth,'option',text);
  depth.onchange=()=>{
    visible=null;
    if(!depth.selectedIndex){fit();return}
    visible=new Set([n,...n.near.keys()]);
    if(depth.selectedIndex===2)for(const b of n.near.keys())for(const c of b.near.keys())visible.add(c);
    hover=null;focusNode(n);
  };
  for(const [other,l] of [...n.near].sort((a,b)=>b[1].score-a[1].score)){
    const btn=item(panel,'button',other.title+' · '+other.type);
    item(btn,'small',l.why.join('  •  '));btn.onclick=()=>select(other);
  }
  schedule();
}
const input=$('input'),results=$('#results');
input.oninput=()=>{
  results.replaceChildren();
  const q=input.value.trim().toLowerCase();if(!q)return;
  for(const n of nodes.filter(n=>[n.title,n.alias].some(t=>t?.toLowerCase().includes(q))).slice(0,10)){
    item(results,'button',n.title+' · '+n.type).onclick=()=>select(n);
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
    if(dist<d&&dist<Math.max(12,n.size+4)){best=n;d=dist}
  }
  return best;
}
function zoom(f,a=w/2,b=h/2,direct=false){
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
  target=0;canvas.setPointerCapture(e.pointerId);start=point(e);fingers.set(e.pointerId,start);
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
    zoom(distance(other,p)/Math.max(1,distance(other,old)),...other,true);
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
$('#format').onchange=build;
$('#colour').onclick=e=>{colour=!colour;e.currentTarget.setAttribute('aria-pressed',colour);schedule()};

$('#help').onclick=()=>$('dialog').showModal();
$('#done').onclick=()=>$('dialog').close();
onkeydown=e=>{
  if($('dialog').open)return;
  if(e.key==='Escape'){clear();return}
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
build();
