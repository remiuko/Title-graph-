// One-shot same-origin transfer. No persistent library, accounts or tracker globals.
export function receiveShelf(onRows,onError){
  const match=location.hash.match(/^#shelf=([a-f0-9-]{36})$/i);
  if(!match)return;
  history.replaceState(null,'',location.pathname+location.search);
  if(!window.BroadcastChannel)return onError();
  const channel=new BroadcastChannel('title-graph-'+match[1]);
  const timer=setTimeout(()=>{channel.close();onError()},20000);
  channel.onmessage=({data})=>{
    if(data?.version!==1||!Array.isArray(data.rows))return;
    clearTimeout(timer);
    channel.close();
    onRows(data.rows);
  };
  channel.postMessage('ready-v1');
}

export function personalGraph(run,rows,includeNeighbours){
  const graph=run(rows,includeNeighbours);
  if(!includeNeighbours)return graph;
  const links=graph.links.filter(l=>l.source.local||l.target.local);
  const nodes=graph.nodes.filter(n=>n.local||[...n.near.keys()].some(b=>b.local));
  nodes.forEach((n,i)=>{
    n.index=i;
    if(!n.local)for(const b of n.near.keys())if(!b.local)n.near.delete(b);
  });
  return {nodes,links};
}
