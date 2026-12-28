
const normal=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
export function createEngine(catalogue=[]){
const books=catalogue.map(([id,title,alias,type,genres,themes,authors,terms])=>({id,title,alias,type,genres,themes,authors,terms}));
const lookup=new Map();
for(const b of books)for(const s of [b.title,b.alias])if(normal(s))lookup.set(normal(s),b);
const vocabulary=new Set(books.flatMap(b=>b.terms));
function network(shelf=[],discover=true){
  const used=new Set();
  const nodes=shelf.map(r=>{
    const b=lookup.get(normal(r.title));
    if(b)used.add(b.id);
    return {...b,...r,local:true,genres:[...r.genres,...(b?.genres||[])],
      terms:[...(b?.terms||[]),...(r.terms||[]).filter(w=>vocabulary.has(w))]};
  });
  if(discover)for(const b of books)if(!used.has(b.id))nodes.push({...b});
  const index=new Map(),links=[];
  nodes.forEach((n,i)=>{
    n.index=i;n.near=new Map();n.tags=new Map();
    function add(group,values,weight){
      for(const value of values||[]){
        if(!value.trim()||value==='Award Winning')continue;
        const key=group+normal(value);
        if(n.tags.has(key))continue;
        if(!index.has(key))index.set(key,[]);
        index.get(key).push(i);
        n.tags.set(key,{group,value,weight});
      }
    }
    add('Creator',n.authors,10);add('Theme',n.themes,4);add('Synopsis',n.terms,2);
    add('Praised',n.good,5);add('Criticised',n.bad,5);add('Genre',n.genres,1);
  });
  for(const a of nodes){
    const candidates=new Map();
    for(const [key,t] of a.tags){
      const ids=index.get(key),w=t.weight*(1+Math.log(nodes.length/ids.length)*.35);
      // Bound common-tag work on large shelves, sampling around this title.
      const start=ids.length>300?ids.indexOf(a.index)-150:0;
      for(let j=0;j<Math.min(ids.length,300);j++){
        const i=ids[(start+j+ids.length)%ids.length];
        if(i!==a.index)candidates.set(i,(candidates.get(i)||0)+w);
      }
    }
    const ranked=[];
    for(const [i,base] of candidates){
      const b=nodes[i];
      const similar=a.score!=null&&b.score!=null&&Math.abs(a.score-b.score)<=.5;
      const score=(base+(similar?1:0)+(a.type&&a.type===b.type ? .25 : 0))/Math.sqrt(a.tags.size+b.tags.size);
      ranked.push({b,score,similar});
    }
    ranked.sort((x,y)=>y.score-x.score);
    // Retain a shelf connection even when catalogue matches are stronger.
    const firstLocal=a.local&&ranked.find(r=>r.b.local);
    const picks=ranked.slice(0,a.local?5:2);
    if(firstLocal&&!picks.includes(firstLocal))picks.push(firstLocal);
    for(const {b,score,similar} of picks){
      if(a.near.has(b))continue;
      const why=[...a.tags].filter(([k])=>b.tags.has(k)).map(([,t])=>t.group+' · '+t.value);
      if(similar)why.push('Ratings within 0.5');
      if(a.type&&a.type===b.type)why.push(a.type);
      const edge={source:a,target:b,score,why};
      links.push(edge);a.near.set(b,edge);b.near.set(a,edge);
    }
  }
  for(const n of nodes)n.r=3+Math.min(8,n.near.size*.55)+(n.local?1.5:0);
  return {nodes,links};
}

return network;
}

// Greedy weighted modularity. Merge the strongest pair of communities per
// round per group, without merging disconnected groups to reach a quota.
export function communities(nodes,links){
  const total=links.reduce((s,l)=>s+l.score*2,0);
  for(const n of nodes)n.group=n.index;
  for(let round=0;round<25;round++){
    const mass=new Map(),pairs=new Map();
    for(const l of links){
      const a=l.source.group,b=l.target.group;
      for(const g of [a,b])mass.set(g,(mass.get(g)||0)+l.score);
      if(a===b)continue;
      const key=Math.min(a,b)+':'+Math.max(a,b);
      if(!pairs.has(key))pairs.set(key,{a,b,w:0});
      pairs.get(key).w+=l.score;
    }
    const merge=new Map(),busy=new Set();
    for(const p of pairs.values())p.gain=p.w-mass.get(p.a)*mass.get(p.b)/total;
    for(const p of [...pairs.values()].sort((a,b)=>b.gain-a.gain)){
      if(p.gain<=0||busy.has(p.a)||busy.has(p.b))continue;
      merge.set(p.b,p.a);busy.add(p.a);busy.add(p.b);
    }
    if(!merge.size)break;
    for(const n of nodes)n.group=merge.get(n.group)??n.group;
  }
  const counts=new Map();
  for(const n of nodes)counts.set(n.group,(counts.get(n.group)||0)+1);
  const groups=[...counts].filter(([,v])=>v>=3).sort((a,b)=>b[1]-a[1]).slice(0,15).map(([k])=>k);
  for(const n of nodes)n.cluster=groups.indexOf(n.group);
  return groups.length;
}
