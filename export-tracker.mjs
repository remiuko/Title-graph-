// Static data bridge. The tracker never evaluates scripts from the graph site.
import catalogue from './library.js';
import {createEngine} from './network.js';
import {orderLinks} from './connections.js';
import {meta} from './records.js';
const {nodes}=createEngine(catalogue)();
const index=nodes.map(n=>{
  const related=[...n.near].sort((a,b)=>orderLinks(a[1],b[1])).map(([other,l])=>{
    const reasons=[];
    if(l.history)reasons.push(l.history.kind+(l.history.kind==='Influence'?(l.history.from===n.title?' →':' ←'):''));
    for(const f of l.facts||[]){
      const kind=f.kind==='World'?'Shared universe':f.kind==='Timeline'?(n.title===f.from?'Later entry':'Earlier entry'):f.kind;
      reasons.push(kind+(f.tier==='Community'?' (community)':''));
    }
    if(!reasons.length)reasons.push(l.weak?'Light match':l.match?l.match.shared.join(', '):l.why[0]);
    return [other.id,[...new Set(reasons)].join(' · ')];
  });
  return [n.id,n.title,meta[n.id]?.al||0,n.names.filter(t=>t!==n.title),related];
});
process.stdout.write(JSON.stringify(index));
