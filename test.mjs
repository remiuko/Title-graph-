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
