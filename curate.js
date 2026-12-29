// Filter after scoring so a hidden title never manufactures a new match.
import originals from './catalogue.js?v=3';
const rank=new Map(), counts=new Map();
for(const [id,,,type] of originals){
  const i=counts.get(type)||0;
  rank.set(id,i);
  counts.set(type,i+1);
}
const companion=/\b(anthology|gaiden|side stor(?:y|ies)|spin[- ]?off|omake|special|extra chapter|cross epoch|4[- ]?koma|chibi|one[- ]?shot|fanbook|official comic|resurrection f|episode of bardock|digital colored comics|the day naruto became hokage|strawberry flavor)\b/i;
const oldPrint=new Set(['Masca','Full House II','Bride of the Water God','A Kiss to the Prince','Demon Diary','Angel Diary','Dear My Girls','Model','Savage Garden','Boy Princess','Red Lion','100% Perfect Girl','The Tarot Café']);
export function curate({nodes,links}){
  const keep=new Set(),families=new Map(),authors=new Map();
  for(const n of nodes){
    if(n.local||!['Manga','Manhwa'].includes(n.type)){keep.add(n);continue}
    const edges=[...n.near.values()];
    const significant=edges.some(l=>l.history||l.match||l.why.some(w=>/^(Story|Characters|Power rules|Art|Assistant) ·/.test(w)));
    if(significant){keep.add(n);continue}
    if(!edges.length||companion.test(n.title))continue;
    const facts=edges.flatMap(l=>l.facts||[]);
    const continuity=facts.some(f=>['World','Timeline'].includes(f.kind));
    const base=rank.has(n.id);
    const distinct=edges.filter(l=>l.evidence.some(e=>/^(Theme|Synopsis) ·/.test(e.label)));
    if(!base&&!continuity&&(!distinct.length||edges.length<3))continue;
    if(!continuity&&oldPrint.has(n.title)&&distinct.length<2)continue;
    if(n.type==='Manhwa'&&n.genres.includes('Romance')&&!continuity&&rank.get(n.id)>=55&&distinct.length<3)continue;
    if(!continuity&&edges.length<2&&(rank.get(n.id)??Infinity)>=100)continue;
    // Group derivative editions by the original work, even if titles differ.
    const parent=facts.find(f=>['Side story','Related edition','Timeline'].includes(f.kind)&&f.to===n.title);
    if(parent&&parent.kind!=='Timeline'&&!base&&!distinct.length&&!facts.some(f=>f.kind==='World'))continue;
    // Several near-complete same-author cliques crowd out independent series.
    if(!continuity&&n.type==='Manhwa'&&n.authors.length===1){
      const author=n.authors[0],used=authors.get(author)||0;
      const peers=[...n.near.keys()].filter(b=>b.authors?.includes(author)).length;
      if(used>=3&&peers>=5&&peers>=edges.length*.6)continue;
      authors.set(author,used+1);
    }
    const world=[...n.near].filter(([,l])=>l.facts?.some(f=>f.kind==='World'));
    if(!base&&world.length>=10&&world.filter(([b])=>keep.has(b)).length>=6&&
       !facts.some(f=>f.kind==='Timeline'||f.tier==='Official')&&distinct.length<2)continue;
    const family=/jojo.*part [0-9]/i.test(n.title)?'jojo':parent?.from||n.title.split(/: | - | Part \d/i)[0].toLowerCase();
    if((families.get(family)||0)>=2&&!base)continue;
    families.set(family,(families.get(family)||0)+1);
    keep.add(n);
  }
  const retained=nodes.filter(n=>{
    if(!keep.has(n))return false;
    for(const b of n.near.keys())if(!keep.has(b))n.near.delete(b);
    return n.local||n.near.size;
  });
  retained.forEach((n,i)=>n.index=i);
  return {nodes:retained,links:links.filter(l=>keep.has(l.source)&&keep.has(l.target))};
}
