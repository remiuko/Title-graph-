import assert from 'node:assert/strict';
import catalogue from './catalogue.js';
import {createEngine,communities} from './network.js';
const run=createEngine(catalogue);
const {nodes,links}=run();
assert.equal(nodes.length,860);
assert.equal(new Set(nodes.map(n=>n.id)).size,nodes.length);
assert(communities(nodes,links)>1);
for(const {source,target,why,score} of links){
  assert(source!==target && score>0 && why[0].includes(' · '));
  assert.equal(source.near.get(target),target.near.get(source));
}
for(const signal of ['Creator','Theme','Synopsis'])assert(links.some(l=>l.why.some(r=>r.startsWith(signal))));
const shelf=[{title:'Shingeki no Kyojin',genres:[],good:['Plot']},{title:'Novel',genres:[],good:['Plot']},{title:'Other',genres:[],bad:['Plot']}];
assert.equal(run(shelf).nodes.length,862);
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
  if(!l.evidence.length){assert(l.history?.refs.length);continue}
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
