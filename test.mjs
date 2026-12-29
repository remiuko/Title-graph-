import assert from 'node:assert/strict';
import catalogue from './library.js';
import {createEngine,communities} from './network.js';
const run=createEngine(catalogue);
const {nodes,links}=run();
assert.equal(nodes.length,catalogue.length);
assert.equal(new Set(nodes.map(n=>n.id)).size,nodes.length);
assert(communities(nodes,links)>1);
for(const {source,target,why,score} of links){
  assert(source!==target && score>0 && why[0].includes(' · '));
  assert.equal(source.near.get(target),target.near.get(source));
}
for(const signal of ['Creator','Theme','Synopsis'])assert(links.some(l=>l.why.some(r=>r.startsWith(signal))));
const shelf=[{title:'Shingeki no Kyojin',genres:[],good:['Plot']},{title:'Novel',genres:[],good:['Plot']},{title:'Other',genres:[],bad:['Plot']}];
assert.equal(run(shelf).nodes.length,catalogue.length+2);
assert.equal(run(shelf,false).links.length,1);
assert.equal(createEngine()([],false).nodes.length,0);
console.log(nodes.length,links.length);
import {personalGraph} from './personal.js';
const snapshot=[...shelf,{title:'No data',genres:[]}];
const combined=personalGraph(run,snapshot,true);
assert.equal(combined.nodes.filter(n=>n.local).length,snapshot.length);
assert(combined.links.every(l=>l.source.local||l.target.local));
assert(combined.nodes.every(n=>n.local||[...n.near.keys()].every(b=>b.local)));
assert.equal(personalGraph(run,snapshot,false).nodes.length,4);
for(const l of [...links,...combined.links]){
  if(!l.evidence.length){assert(l.history?.refs.length||l.facts?.length);continue}
  const raw=l.evidence.reduce((s,e)=>s+e.points,0)/Math.sqrt(l.features);
  assert(Math.abs(raw-l.score)<1e-8);
  assert.equal(Math.round(100*raw/(raw+5)),l.context);
}
assert(new Set(links.map(l=>l.width)).size>20);
const solo=nodes.find(n=>n.id===121496);
const matches=[...solo.near.values()];
assert(![...solo.near.keys()].some(n=>/Toriko|Hunter x Hunter/i.test(n.title)));
assert(matches.find(l=>l.match?.shared.length===4).strength>matches.find(l=>l.match?.shared.length===1).strength);
assert.equal(createEngine()([{title:'One',genres:['Action','Fantasy']},{title:'Two',genres:['Action','Fantasy']}]).links.length,0);
const mha=nodes.find(n=>n.id===75989);
assert.equal([...mha.near.values()].filter(l=>l.history?.kind==='Influence').length,3);
const berserk=nodes.find(n=>n.id===2);
assert([...berserk.near.values()].some(l=>!l.history&&l.why.some(t=>t.startsWith('Art ·'))));
assert(!berserk.near.has(solo));
assert(!run([{title:'Berserk',genres:[]},{title:'Solo Levelling',genres:[]}],false).links.length);
for(const l of links.filter(l=>l.history?.kind==='Influence')){
  assert(l.history.refs.some(([,url])=>url.startsWith('https://')));
  assert(![l.source,l.target].includes(solo));
}
const pair=(a,b)=>nodes.find(n=>n.id===a).near.get(nodes.find(n=>n.id===b));
const has=(a,b,kind)=>pair(a,b)?.facts?.some(f=>f.kind===kind);
assert(has(146878,183811,'World'));
assert(!has(146878,150088,'World'));
assert(has(172750,174691,'World'));
assert(has(172750,8586,'Artist'));
assert(has(11,95210,'Assistant')&&has(11,95210,'Timeline'));
assert(has(121496,147863,'Studio')&&!has(121496,147863,'World'));
assert.deepEqual(pair(-5,149880).facts.map(f=>[f.kind,f.tier]),[['Writer','Official'],['World','Community']]);
assert.equal(pair(149880,168980).facts.find(f=>f.kind==='Timeline').from,'Absolute Sword Sense');
const sample=['Absolute Regression','Kingdom','Eternally Regressing Knight','The Legend of the Northern Blade','A Regressor’s Tale of Cultivation','The Shepherd Wizard','Murim Psychopath','Myst, Might, Mayhem','The Regressed Mercenary Has a Plan','Death God','Bad Born Blood','Absolute Dominion','Reborn Rich','Nano Machine','Log-in Murim','Return of Mount Hua Sect','Invincible Mumu'];
const personal=run(sample.map(title=>({title,genres:[]})),false);
assert(personal.nodes.every(n=>n.id&&n.near.size));
for(const l of links)for(const f of l.facts||[])assert(f.refs.length&&f.refs.every(([,url])=>url.startsWith('https://')));

import {camera,shortestPath} from './explore.js';
const [a,b,c,d,e]=Array.from({length:5},()=>({near:new Map()}));
a.near.set(b,1).set(c,1);
b.near.set(a,1).set(c,1);
c.near.set(d,1);
assert.deepEqual(shortestPath(a,d),[a,c,d]);
assert.deepEqual(shortestPath(a,e),[]);
const view=camera(.75,-.37,{x:2,y:4,z:6},500);
const point={x:70,y:52,z:25};
view.project(point);
const {rx,ry,depth:originalDepth}=point;
view.move(point,30,-20);
view.project(point);
assert(Math.abs(point.rx-rx-30)<1e-8 && Math.abs(point.ry-ry+20)<1e-8);
assert(Math.abs(point.depth-originalDepth)<1e-8);

import {curate} from './curate.js';
const overview=curate(createEngine(catalogue.filter(row=>['Manga','Manhwa'].includes(row[3])))());
const kept=new Set(overview.nodes);
assert(kept.size<500&&kept.size>300);
for(const n of kept){
  assert.equal(overview.nodes[n.index],n);
  for(const [other,l] of n.near)assert(kept.has(other)&&other.near.get(n)===l);
}
assert.equal(overview.links.length*2,overview.nodes.reduce((s,n)=>s+n.near.size,0));
assert(overview.nodes.filter(n=>n.authors.includes('Mi Ri Hwang')).length<=3);
for(const title of ['Solo Leveling','Berserk','Gosu','Invincible Mumu','Yongbi the Invincible'])assert(overview.nodes.some(n=>n.title===title),title);
assert(!overview.nodes.some(n=>n.title.includes('Nagatoro: Comic Anthology')));

const titles=new Set(overview.nodes.map(n=>n.title));
for(const title of ['Reborn Rich','Solo Leveling: Ragnarok','The Breaker: New Waves','Kengan Omega','Hajime no Ippo'])assert(titles.has(title),title);
for(const title of ['True Beauty','Full House II','Death Note Short Stories','Goblin Slayer: Brand New Day','Deku & Bakugou: Rising','My Dress-Up Darling'])assert(!titles.has(title),title);
for(const n of personal.nodes)assert(overview.nodes.some(b=>n.id===b.id),n.title);
const mixed=['True Beauty','Unlisted personal work','Berserk'].map(title=>({title,genres:[]}));
const scoped=curate(personalGraph(run,mixed,true),{linked:true});
assert.deepEqual(scoped.nodes.filter(n=>n.local).map(n=>n.title),mixed.map(n=>n.title));
const ids=new Set(mixed.map(run.catalogueId).filter(id=>id!=null));
assert(curate(run(),{personalIds:ids}).nodes.some(n=>n.title==='True Beauty'));
assert.equal(run.catalogueId({title:'Return of Mount Hua Sect'}),run.catalogueId({title:'Return of the Blossoming Blade'}));
import {lineWeight} from './link-style.js'
const widths=[10,25,45,65,85].map(strength=>lineWeight({strength,evidence:[{}]}))
assert(widths.every((w,i)=>!i||w>widths[i-1]))
assert(widths.at(-1)>10*widths[0])
const tierWidth=tier=>lineWeight({facts:[{kind:'World',tier}],evidence:[]})
assert(tierWidth('Official')>tierWidth('Catalogue')&&tierWidth('Catalogue')>tierWidth('Community'))
