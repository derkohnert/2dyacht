import * as T from 'three';

// A flock in one draw call. The vertices are local to the moving ocean origin.
// Wrap the flight path well outside the near field and fade at the horizon.
export function seabirds(scene){
  const geometry=new T.BufferGeometry();
  const positions=new T.BufferAttribute(new Float32Array(5*12*3),3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',positions);
  const indices=[],colors=[];
  for(let i=0;i<5;i++){
    const k=12*i;
    indices.push(k,k+1,k+2,k,k+2,k+3);
    for(let side=0;side<2;side++){
      const n=k+4+4*side;
      indices.push(k,n,n+1,k,n+1,k+2,n,n+2,n+1,n+1,n+2,n+3);
    }
    for(let j=0;j<12;j++){
      const tip=j===6||j===7||j>=10;
      const color=new T.Color(tip?0x323d49:j<4?0xfaf5e3:0xaebec8);
      colors.push(color.r,color.g,color.b);
    }
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  const flock=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true}));
  flock.frustumCulled=false;scene.add(flock);
  return (t,ship,scale,darkness,quality)=>{
    let chosen=null,distance=Infinity;
    const span=Math.min(2600,140/scale);
    Wildlife.flocks({x:ship.x-span/2,y:ship.y-span/2,width:span,height:span},t,quality,b=>{
      const d=Math.hypot(b.x-ship.x,b.y-ship.y);
      if(d<distance){chosen=b;distance=d;}
    });
    if(!chosen){flock.visible=false;return;}
    const x=(chosen.x-ship.x)*scale,z=(chosen.y-ship.y)*scale;
    const alpha=T.MathUtils.clamp((74-Math.hypot(x,z))/22,0,1)*T.MathUtils.clamp((.55-darkness)*5,0,1);
    flock.visible=quality<2&&alpha>.01;
    if(!flock.visible)return;
    flock.material.opacity=alpha;
    const count=Math.min(chosen.count,quality?3:5);
    geometry.setDrawRange(0,count*30);
    flock.position.set(x,chosen.height*scale+Math.sin(t*.56)*.15,z);
    flock.rotation.y=-chosen.a;
    flock.scale.setScalar(Math.min(1.5,scale*9*(chosen.heron?1.3:chosen.swallow?.55:.88)));
    for(let i=0;i<count;i++){
      const k=i*12,dx=-1.24*i,dz=(i%2?-1:1)*i*.78,dy=.64*Math.cos(i*8+t*.9);
      const flap=Math.sin(chosen.beat+i*13)*Math.max(0,Math.sin(t*.85+i))*.44;
      const bank=.18*Math.sin(t*.54+i*.38);
      positions.setXYZ(k,dx+.23,dy,dz);
      positions.setXYZ(k+1,dx,dy+.08,dz+.09);
      positions.setXYZ(k+2,dx-.38,dy-.04,dz);
      positions.setXYZ(k+3,dx,dy+.08,dz-.09);
      for(let j=0;j<2;j++){
        const s=j?1:-1,n=k+4+j*4,wing=flap+bank*s;
        positions.setXYZ(n,dx+.12,dy+.14+wing*.41,dz+s*.42);
        positions.setXYZ(n+1,dx-.13,dy+.08+wing*.41,dz+s*.46);
        positions.setXYZ(n+2,dx-.22,dy+wing,dz+s*(.89-wing*wing*.4));
        positions.setXYZ(n+3,dx-.21,dy+wing*.62,dz+s*.62);
      }
    }
    positions.needsUpdate=true;
  };
}
