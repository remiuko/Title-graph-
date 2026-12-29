import {connect} from './connections.js?v=7';
import {meta} from './records.js?v=7';
import {readings} from './readings.js?v=7';
import {historyLinks} from './history.js?v=7';
import {anchors,axes,comparison,motifs} from './mechanics.js?v=7';

const normal=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
export function createEngine(catalogue=[]){
const books=catalogue.map(([id,title,alias,type,genres,themes,authors,terms])=>({id,title,alias,type,genres,themes,authors,terms}));
const lookup=new Map(),aliases=new Map(),ani=new Map();
for(const b of books){
  const data=meta[b.id];
  b.names=[b.title,b.alias,...(anchors[b.id]?.slice(2)||[]),...(data?.names||[])].filter(Boolean);
  if(data?.al)ani.set(data.al,b);
  lookup.set(normal(b.title),b);
  for(const name of b.names){
    const key=normal(name);
    if(key)aliases.set(key,aliases.has(key)&&aliases.get(key)!==b?null:b);
  }
}
const vocabulary=new Set(books.flatMap(b=>b.terms));
function resolve(r){
  const key=normal(r.title);
  return ani.get(+r.al)||lookup.get(key)||aliases.get(key);
}
function network(shelf=[],discover=true){
  const used=new Set();
  const nodes=shelf.map(r=>{
    const b=resolve(r);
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
    for(const [lens,label,ids] of readings)if(ids.includes(n.id))add(lens,[label],4);
    add('Motif',motifs(n.terms),3);
    // Normalise synonymous catalogue fields before comparing the two datasets.
    const details=meta[n.id]?.tags||[];
    add('Detail',details,1.25);
    add('Mechanic',[...(anchors[n.id]?.[0]||'')].map(code=>axes[code]),4);
    add('Creator',n.authors,10);add('Theme',n.themes?.filter(t=>!details.includes(t)),4);add('Synopsis',n.terms,2);
    add('Praised',n.good,5);add('Criticised',n.bad,5);add('Genre',n.genres?.filter(t=>!details.includes(t)),1);
  });
  // Only strong signals can initiate a pair. Common words and genres
  // contribute to its score after it qualifies.
  const curated=new Map();
  for(const h of historyLinks)for(const [x,y] of [[h.from,h.to],[h.to,h.from]]){
    if(!curated.has(x))curated.set(x,new Set());
    curated.get(x).add(y);
  }
  for(const n of nodes)for(const [k,t] of n.tags){
    t.frequency=index.get(k).length;
    t.points=t.weight*(1+Math.log(nodes.length/t.frequency)*.35);
  }
  for(const a of nodes){
    const candidates=new Set();
    for(const [key,t] of a.tags){
      if(t.group==='Genre'||t.group==='Synopsis')continue;
      for(const i of index.get(key))if(i!==a.index)candidates.add(i);
    }
    const ranked=[];
    for(const i of candidates){
      const b=nodes[i],match=comparison(a,b);
      let base=0;
      const counts=Object.create(null);
      for(const [key,t] of a.tags)if(b.tags.has(key)){
        base+=t.points;
        counts[t.group]=(counts[t.group]||0)+1;
      }
      const count=g=>counts[g]||0;
      // A word or genre is too broad to establish a relationship.
      const themes=count('Theme'),keywords=count('Synopsis'),genres=count('Genre'),mechanics=count('Mechanic');
      const reading=count('Art')||count('Story')||count('Characters')||count('Power rules');
      const documented=curated.get(a.id)?.has(b.id);
      const detail=count('Detail');
      const light=(detail>=2&&(genres>=2||themes||keywords))||(detail&&themes&&keywords);
      const contextual=themes>=2||themes&&(genres>=2||keywords>=2);
      const specific=reading||match||count('Creator')||count('Praised')||count('Criticised')||
        mechanics>=2||count('Motif')||mechanics&&themes;
      if(!specific&&!documented&&!light&&!contextual)continue;
      const similar=a.score!=null&&b.score!=null&&Math.abs(a.score-b.score)<=.5;
      const weak=!specific&&themes<2;
      const score=(base+(similar?1:0)+(a.type&&a.type!=="Unknown"&&a.type===b.type ? .25 : 0))/Math.sqrt(a.tags.size+b.tags.size);
      ranked.push({b,score,similar,match,reading,documented,weak});
    }
    ranked.sort((x,y)=>y.score-x.score);
    // Retain a shelf connection even when catalogue matches are stronger.
    const firstLocal=a.local&&ranked.find(r=>r.b.local);
    const picks=ranked.slice(0,a.local?5:2);
    if(firstLocal&&!picks.includes(firstLocal))picks.push(firstLocal);
    for(const r of ranked)if((r.match||r.reading||r.documented||a.local&&r.b.local&&r.weak)&&!picks.includes(r))picks.push(r);
    for(const {b,score,similar,match,weak} of picks){
      if(a.near.has(b))continue;
      const evidence=[...a.tags].filter(([k])=>b.tags.has(k)).map(([,t])=>({
        label:t.group+' · '+t.value,points:t.points,frequency:t.frequency
      }));
      if(similar)evidence.push({label:'Ratings within 0.5',points:1});
      if(a.type&&a.type!=='Unknown'&&a.type===b.type)evidence.push({label:'Format · '+a.type,points:.25});
      evidence.sort((x,y)=>y.points-x.points);
      const why=evidence.map(t=>t.label);
      const context=Math.round(100*score/(score+5));
      const strength=weak?Math.round(context*.45):match?17*match.shared.length+Math.round(context*.15):context;
      const edge={source:a,target:b,score,why,evidence,strength,context,match,weak,
        features:a.tags.size+b.tags.size,pool:nodes.length,width:.3+5*(strength/100)**2};
      links.push(edge);a.near.set(b,edge);b.near.set(a,edge);
    }
  }
  // Curated relationships survive the automatic top-neighbour cut.
  const byId=new Map(nodes.filter(n=>n.id).map(n=>[n.id,n]));
  for(const h of historyLinks){
    const a=byId.get(h.from),b=byId.get(h.to);
    if(!a||!b)continue;
    let edge=a.near.get(b);
    if(!edge){
      edge={source:a,target:b,score:4,why:[],evidence:[],width:h.kind==='Influence'?2.8:1.5};
      links.push(edge);a.near.set(b,edge);b.near.set(a,edge);
    }
    if(h.kind==='Influence'&&!h.refs.some(ref=>ref?.[1]?.startsWith('https://')))continue;
    edge.history={...h,from:a.title,to:b.title};
    edge.why.unshift(h.kind+' · '+h.note);
  }
  connect(nodes,links);
  for(const n of nodes)n.r=3+Math.min(8,n.near.size*.55)+(n.local?1.5:0);
  return {nodes,links};
}

network.catalogueId=row=>resolve(row)?.id;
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
