// Similarity and provenance are distinct measures. Never assign an
// invented similarity score to a connection backed only by a source.
export function emphasis(link){
  if(link.evidence.length) return Math.min(1,Math.max(0,link.strength/90));
  const fact=link.facts?.[0];
  if(!fact)return link.history?.kind==='Influence'?.94:.45;
  const tier={Community:.13,Catalogue:.40,Official:.72}[fact.tier]??.2;
  const detail={Timeline:.18,World:.12,Artist:.04,Writer:.04,Studio:-.09,'Related edition':-.08}[fact.kind]??0;
  const extra=new Set(link.facts.map(f=>f.kind)).size-1;
  return Math.min(1,tier+detail+Math.min(.09,extra*.045));
}
export function lineWeight(link){
  return .34+4.8*emphasis(link)**1.85;
}
