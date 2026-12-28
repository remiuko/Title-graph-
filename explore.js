// Shortest undirected route through the current graph only.
export function shortestPath(start,end){
  const queue=[start],parents=new Map([[start,null]]);
  for(const n of queue){
    if(n===end){
      const path=[];
      for(let current=end;current;current=parents.get(current))path.push(current);
      return path.reverse();
    }
    for(const b of n.near.keys()){
      if(parents.has(b))continue;
      parents.set(b,n);queue.push(b);
    }
  }
  return [];
}

// Rotate about the target. Use the same camera basis for projection and dragging.
export function camera(yaw,pitch,pivot,distance){
  const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.cos(pitch),v=Math.sin(pitch);
  return {
    project(n){
      const x=n.x-pivot.x,y=n.y-pivot.y,z=n.z-pivot.z;
      const depth=c*z-s*x;
      n.depth=v*y+u*depth;
      n.factor=distance/Math.max(distance*.33,distance-n.depth);
      n.rx=(c*x+s*z)*n.factor;
      n.ry=(u*y-v*depth)*n.factor;
    },
    move(n,dx,dy){
      n.fx=n.x+=(c*dx+s*v*dy)/n.factor;
      n.fy=n.y+=u*dy/n.factor;
      n.fz=n.z+=(s*dx-c*v*dy)/n.factor;
    }
  };
}
