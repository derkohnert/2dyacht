// Chart units throughout. Normals point out to sea, independent of polygon winding.
const Coast=(()=>{
  const clamp=x=>Math.min(1,Math.max(0,x));
  const smooth=x=>(x=clamp(x),x*x*(3-2*x));
  const relief=(x,y)=>smooth(.42+.52*Math.sin(x*.021+y*.013)+.34*Math.cos(y*.036-x*.008)+.13*Math.sin(x*.097+y*.071));

  // Preserve all surveyed points (including pier roots). Add small coves between them.
  function coves(points){
    return points.flatMap(([x,y],i)=>{
      const [u,v]=points[(i+1)%points.length],dx=u-x,dy=v-y;
      const count=Math.ceil(Math.hypot(dx,dy)/14);
      return Array.from({length:count},(_,j)=>{
        const t=j/count,bend=Math.sin(Math.PI*t)*(.071*Math.sin(i*3.71)+.038*Math.sin(i*23+t*10));
        return [x+t*dx-bend*dy,y+t*dy+bend*dx];
      });
    });
  }

  // The same faceted outlines feed the race map, collision fans and perspective scene.
  function island([x,y,r]){
    return Array.from({length:80},(_,i)=>{
      const a=i*Math.PI/40,b=a+x*.04;
      const radius=r*(.91+.045*Math.sin(3*b)+.032*Math.cos(7*b)+.014*Math.sin(13*b));
      return [x+radius*Math.cos(a),y+radius*Math.sin(a)];
    });
  }

  function winding(points){
    return Math.sign(points.reduce((sum,[x,y],i)=>{
      const [u,v]=points[(i+1)%points.length];return sum+x*v-y*u;
    },0))||1;
  }
  function contactStrips(points){
    const sign=winding(points);
    return points.map(([x,y],i)=>{
      const [X,Y]=points[(i+1)%points.length],k=sign*9/Math.hypot(X-x,Y-y),u=(y-Y)*k,v=(X-x)*k;
      return {x,y,X,Y,poly:[[x,y],[X,Y],[X+u,Y+v],[x+u,y+v]]};
    });
  }

  function build(map,obstacle){
    const paths=[],edges=[],bins=new Map(),cell=64,range=104;
    function add(points,kind,bank=null){
      const sign=winding(points);
      const path={points,kind,edges:[],open:!!bank};
      paths.push(path);
      for(let i=0;i<points.length;i++){
        const [x,y]=points[i],[u,v]=points[(i+1)%points.length];
        const dx=u-x,dy=v-y,len=Math.hypot(dx,dy);
        if(!len||bank&&(i===0||i>=points.length-2))continue;
        let material=kind;
        if(kind==='port')material=x<530?'cliff':map.shorePlan.soller&&bank.edge&&x>1040?'beach':'wall';
        const hard=material==='wall'||material==='rock'?1:material==='cliff'?.89:
          map.shores?shoreProfile(map,bank.edge,x).rockMix:relief((x+u)/2,(y+v)/2);
        const edge={x,y,dx,dy,len,inv:1/(len*len),nx:sign*dy/len,ny:-sign*dx/len,hard,kind:material};
        edges.push(edge);path.edges.push(edge);
        // Only index the coastal shelf. Open-ocean lookups need just one empty cell.
        for(let a=Math.floor((Math.min(x,u)-range)/cell);a<=Math.floor((Math.max(x,u)+range)/cell);a++){
          for(let b=Math.floor((Math.min(y,v)-range)/cell);b<=Math.floor((Math.max(y,v)+range)/cell);b++){
            const key=a+b*65536;
            if(!bins.has(key))bins.set(key,[]);
            bins.get(key).push(edge);
          }
        }
      }
    }
    if(map.shores){
      for(const bank of map.shores)add([[0,bank.edge],...bank.points,[960,bank.edge]],'beach',bank);
      for(const item of map.rocks)add(obstacle(item),'rock');
      if(!map.training)for(const [x,y] of map.docks){
        const w=map.course===undefined?40:32;
        add([[x-w,y-63],[x+w,y-63],[x+w,y-10],[x-w,y-10]],'wall');
      }
    }else if(map.route){
      for(const poly of map.shorelines)add(poly,'island');
      for(const bank of map.banks??[])add([[0,bank.edge],...bank.points,[map.route.width,bank.edge]],'cliff',bank);
    }else{
      const ground=map.ground??map.shorelines??[];
      const plan=map.shorePlan;
      if(plan){
        plan.shores.forEach((s,i)=>{
          const edge=i*map.height;
          add([[0,edge],...s,[s.at(-1)[0],edge]],plan.island?'port':'wall',{edge});
        });
      }
      for(let i=plan?.banksEnd??0;i<ground.length;i++){
        add(ground[i],map.practice?'island':map.gates&&i<2?'beach':'wall');
      }
      for(const p of map.reefs??[])add(p,'rock');
      for(const p of map.gatePiers??[])add(p,'wall');
    }

    function sample(x,y,out={}){
      let nearest=null,best=range*range,side=0;
      const list=bins.get(Math.floor(x/cell)+Math.floor(y/cell)*65536);
      if(list)for(const e of list){
        const a=x-e.x,b=y-e.y,t=clamp((a*e.dx+b*e.dy)*e.inv);
        const d=(a-t*e.dx)**2+(b-t*e.dy)**2;
        if(d>=best)continue;
        best=d;nearest=e;side=a*e.nx+b*e.ny;
      }
      const d=Math.sqrt(best),hard=nearest?.hard??0;
      out.distance=side<0?-d:d;out.hard=hard;
      out.nx=nearest?.nx??0;out.ny=nearest?.ny??0;
      // Sand shoals progressively, rock shelves fall away quickly, quays are dredged.
      const floor=nearest?.kind==='wall'?.29:.025+.085*hard;
      out.depth=floor+(1-floor)*smooth(d/(96-55*hard));
      return out;
    }
    // Fill each polygon independently so overlapping piers stay solid. This
    // also masks deep inland vertices which are beyond the nearest-edge index.
    function landMask(mask,cells,left,top,step){
      mask.fill(0);
      const rows=Array.from({length:cells},()=>[]);
      for(const {points} of paths){
        let first=cells,last=-1;
        for(let i=0;i<points.length;i++){
          const [x,y]=points[i],[u,v]=points[(i+1)%points.length];
          const from=Math.max(0,Math.ceil((Math.min(y,v)-top)/step-.5));
          const to=Math.min(cells,Math.ceil((Math.max(y,v)-top)/step-.5));
          if(from>=to)continue;
          first=Math.min(first,from);last=Math.max(last,to-1);
          for(let j=from;j<to;j++){
            const t=(top+(j+.5)*step-y)/(v-y);
            rows[j].push(Math.max(0,Math.min(cells,Math.ceil((x+t*(u-x)-left)/step-.5))));
          }
        }
        for(let j=first;j<=last;j++){
          const hits=rows[j];hits.sort((a,b)=>a-b);
          for(let i=1;i<hits.length;i+=2)mask.fill(1,j*cells+hits[i-1],j*cells+hits[i]);
          hits.length=0;
        }
      }
    }
    return {paths,edges,sample,landMask};
  }

  // Dry sand, wet lip and broken limestone ledges are painted once into the chart.
  function paint(c,points,offsetX=0,offsetY=0){
    c.save();c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.closePath();c.clip();c.lineCap='round';
    for(let i=0;i<points.length;i++){
      const [x,y]=points[i],[u,v]=points[(i+1)%points.length];
      const hard=relief((x+u)/2+offsetX,(y+v)/2+offsetY),width=18+7*Math.sin(x*.053+y*.073);
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v);
      c.lineWidth=width*(2-hard);c.strokeStyle=hard>.68?'#817868':hard>.4?'#c9b181':'#edd5a1';c.stroke();
      c.lineWidth=6;c.strokeStyle=hard>.68?'#525950':'#c6ac7d';c.stroke();
      const n=Math.ceil(Math.hypot(u-x,v-y)/3);
      for(let j=0;j<n;j++){
        const t=(j+.5)/n,a=i*83+j*17,r=.6+hard*(3+1.6*Math.sin(a));
        const px=x+(u-x)*t+Math.sin(a*7)*width*.36,py=y+(v-y)*t+Math.cos(a*3)*width*.36;
        c.fillStyle=hard>.5?'#524f46':'#b59161';c.beginPath();c.ellipse(px,py,r*1.6,r,a,0,Math.PI*2);c.fill();
        c.fillStyle=hard>.5?'#b4aa91':'#fff0c4';c.beginPath();c.ellipse(px-.5*r,py-.65*r,r*1.28,r*.7,a,0,Math.PI*2);c.fill();
      }
    }
    c.restore();
  }
  return {build,paint,coves,island,relief,contactStrips};
})();
