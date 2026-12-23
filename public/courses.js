// Höhen entlang der Fahrrinne, Abstand der Ufer, Vegetation und Strand.
const courses = [
  ['Dünenbogen', [260,260,295,365,400,365,275,225,225], 158, '#b8a64d66','#ffe2a1'],
  ['Tannenfjord', [275,275,195,230,315,405,385,285,285], 108, '#10453599','#afb6aa'],
  ['Schilfmäander', [260,260,375,355,245,210,320,380,380], 136, '#778d2c88','#dbc078'],
  ['Kupferklamm', [290,290,185,305,375,310,185,270,270], 105, '#99532988','#e9ae82']
];

function makeCourse(course,difficulty,difficultyName){
  const [title,heights,width,tint,sand]=courses[course];
  const route=x=>{
    const t=Math.max(0,Math.min(7.99999,x/96-1)),i=Math.floor(t);
    return heights[i]+(heights[i+1]-heights[i])*(1-Math.cos(Math.PI*(t-i)))/2;
  };
  const docks=[96,480,864].map(x=>[x,route(x)-42]);
  const [pickup,via,drop]=docks,buoys=[],rocks=[];
  for(const x of [192,288,384,576,672,768]){
    const gap=68-difficulty*8;
    for(const side of [-1,1]){
      if((x/96+course)%3===0)rocks.push([x,route(x)+side*(gap+8),20]);
      else buoys.push([x,route(x)+side*gap]);
    }
  }
  const coast=makeCoast(docks,(x,side)=>{
    const phase=course*4+side*2;
    const relief=23*Math.sin(x/54+phase)+11*Math.cos(x/19+phase)+4*Math.sin(x*.32+phase);
    return route(x)+side*Math.max(92,width+relief);
  },true);
  const layout={course,difficulty,n:0,name:title+' · '+difficultyName,count:2,
    mines:[240,720].map((x,i)=>[x,route(x)+(i?1:-1)*73]),start:[96,route(96)],pickup,via,drop,docks,buoys,rocks,...coast,tint,sand,
    enemies:[],bases:[],currents:course%2?-1:0,text:'Am Steg A anlegen und durch die Engstellen über B nach C fahren.'};
  addDifficultyObstacles(layout,difficulty,course+50);
  return layout;
}

function addDifficultyObstacles(layout,difficulty,seed){
  const target=[0,2,5][difficulty];
  if(!target)return layout;
  const candidates=[];
  const [north,south]=layout.shores.map(s=>s.points);
  const passage=layout.course!==undefined?reserveCoursePassage(layout):[];
  // Place rocks near the banks, away from quays and existing obstacles.
  // The broad centre of the passage stays available for larger hulls.
  for(let i=7;i<114;i+=layout.course!==undefined?1:2){
    const x=i*8;
    if(layout.sluice&&Math.abs(x-480)<170)continue;
    const top=Math.max(...north.slice(i-2,i+3).map(p=>p[1]));
    const bottom=Math.min(...south.slice(i-2,i+3).map(p=>p[1]));
    if(bottom-top<164)continue;
    for(const side of [0,1]){
      const random=shoreNoise(i+side*137,seed+31);
      const r=9+Math.floor(random*6);
      const gap=layout.course!==undefined?7:13;
      const y=side?bottom-r-gap:top+r+gap;
      if(layout.docks.some(d=>Math.hypot(x-d[0],y-d[1])<105||
        ((!side||layout.course===undefined)&&Math.abs(x-d[0])<53)))continue;
      candidates.push({x,y,r,order:shoreNoise(i+side*191,seed+7)});
    }
  }
  candidates.sort((a,b)=>a.order-b.order);
  let placed=0;
  for(const {x,y,r} of candidates){
    if(passage.some(p=>Math.hypot(x-p.x,y-p.y)<r+p.radius+4))continue;
    if(layout.rocks.some(([a,b,size])=>Math.hypot(x-a,y-b)<size+r+22))continue;
    if(layout.buoys.some(([a,b])=>Math.hypot(x-a,y-b)<r+35))continue;
    if(layout.mines?.some(([a,b])=>Math.hypot(x-a,y-b)<r+40))continue;
    layout.rocks.push([x,y,r]);
    if(++placed===target)break;
  }
  return layout;
}

function reserveCoursePassage(layout){
  const radius=16;
  const queue=[],seen=new Set(),[north,south]=layout.shores.map(s=>s.points);
  const blocked=(x,y)=>{
    if(y<radius+14||y>600-radius-14)return true;
    const lo=Math.max(0,Math.floor((x-radius)/8)),hi=Math.min(120,Math.ceil((x+radius)/8));
    for(let i=lo;i<=hi;i++)if(y-radius<=north[i][1]||y+radius>=south[i][1])return true;
    return layout.rocks.some(([a,b,r])=>Math.hypot(x-a,y-b)<r+3+radius)||
      [...layout.buoys,...layout.mines].some(([a,b])=>Math.hypot(x-a,y-b)<14+radius);
  };
  for(let y=24;y<580;y+=8)if(!blocked(0,y)){queue.push({x:0,y});seen.add(y);}
  for(let i=0;i<queue.length;i++){
    const p=queue[i];
    if(p.x===960){
      const path=[];
      for(let q=p;q;q=q.prev)path.push({x:q.x,y:q.y,radius});
      return path;
    }
    for(const [dx,dy] of [[8,0],[8,8],[8,-8],[0,8],[0,-8],[-8,0]]){
      const x=p.x+dx,y=p.y+dy,key=x*1000+y;
      if(x<0||x>960||y<0||y>600||seen.has(key))continue;
      seen.add(key);
      if(!blocked(x,y))queue.push({x,y,prev:p});
    }
  }
  return [];
}

function shoreNoise(x,seed){
  const n=Math.sin(x*127.1+seed*311.7)*43758.5453;
  return n-Math.floor(n);
}

function shoreProfile(l,edge,x){
  const seed=l.n*7+(l.course??0)*23+edge*.013+l.difficulty*3;
  const relief=Math.sin(x*.018+seed)+.5*Math.cos(x*.042-seed);
  const rocky=relief>.45;
  const rockMix=Math.max(0,Math.min(1,(relief-.12)/.65));
  const variation=(1+Math.sin(x*.075+seed*3))/2;
  return {
    seed,
    rocky,
    rockMix,
    width:(1-rockMix)*(12+8*(1-relief)+4*variation)+rockMix*(6+4*variation),
    shelf:(1-rockMix)*(17+12*(1-relief))+rockMix*(10+6*variation)
  };
}

function drawShoreBlend(ctx,l,edge,points,profiles){
  // Rasterize a continuous gradient across the whole bank. Adjacent columns
  // share interpolated shoreline heights and widths, so there are no tile seams.
  const layer=document.createElement('canvas');
  layer.width=960;layer.height=600;
  const paint=layer.getContext('2d'),image=paint.createImageData(960,600),data=image.data;
  const sand=l.sand.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16));
  const sign=edge?1:-1;
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  for(let x=0;x<960;x++){
    const i=Math.floor(x/8),t=(x+.5-i*8)/8;
    const a=profiles[i],b=profiles[i+1];
    const shore=mix(points[i][1],points[i+1][1],t);
    const width=mix(a.width,b.width,t),shelf=mix(a.shelf,b.shelf,t),rock=mix(a.rockMix,b.rockMix,t);
    const dry=sand.map((v,j)=>mix(v,[151,143,125][j],rock));
    const wet=[139,119,87].map((v,j)=>mix(v,[102,99,87][j],rock));
    for(let y=Math.max(0,Math.floor(shore-Math.max(width,shelf)));y<Math.min(600,Math.ceil(shore+Math.max(width,shelf)));y++){
      const depth=(y+.5-shore)*sign;
      const p=(y*960+x)*4;
      if(depth<0){
        const opacity=(1-smooth(-depth/shelf))*mix(112,52,rock);
        data[p]=mix(128,142,rock);data[p+1]=mix(214,189,rock);data[p+2]=mix(173,164,rock);data[p+3]=opacity;
      }else{
        const u=depth/width,color=smooth(u/.38);
        for(let j=0;j<3;j++)data[p+j]=mix(wet[j],dry[j],color);
        data[p+3]=255*(1-smooth((u-.35)/.65));
      }
    }
  }
  paint.putImageData(image,0,0);
  ctx.drawImage(layer,0,0);
}

function drawCoast(ctx,l,grass){
  ctx.save();
  ctx.lineJoin='round';
  for(const {edge,points} of l.shores){
    const landward=edge?1:-1;
    const profiles=points.map(([x])=>shoreProfile(l,edge,x));
    ctx.beginPath();
    ctx.moveTo(0,edge);
    for(const [x,y] of points)ctx.lineTo(x,y);
    ctx.lineTo(960,edge);
    ctx.closePath();
    ctx.save();ctx.clip();
    ctx.fillStyle=grass||'#8aaf77';ctx.fillRect(0,0,960,600);
    ctx.fillStyle=l.tint;ctx.fillRect(0,0,960,600);
    ctx.restore();
    drawShoreBlend(ctx,l,edge,points,profiles);
    ctx.save();ctx.clip();
    // Pebbles, exposed boulders and irregular clumps of dune grass.
    for(let i=0;i<points.length;i++){
      const [x,y]=points[i],profile=profiles[i],seed=profile.seed;
      const scatter=shoreNoise(i+12,seed);
      for(let j=0;j<(profile.rocky?3:2);j++){
        const px=x+shoreNoise(i*5+j,seed)*8-4;
        const py=y+landward*(1+shoreNoise(i*8+j+70,seed)*profile.width*.85);
        const r=(profile.rocky?2.5:1.1)+shoreNoise(i*6+j+21,seed)*(profile.rocky?3:1.5);
        ctx.fillStyle='#3c44386b';ctx.beginPath();ctx.ellipse(px+1,py+1,r,r*.65,.3,0,Math.PI*2);ctx.fill();
        ctx.fillStyle=profile.rocky?['#85847b','#aca38a','#686f64'][j]:['#b39d77','#e1d0a6'][j];
        ctx.beginPath();ctx.ellipse(px,py,r,r*.58,-.35,0,Math.PI*2);ctx.fill();
      }
      if(scatter<.64){
        const px=x+(scatter-.32)*12,py=y+landward*(profile.width+3+scatter*17);
        const r=1.5+scatter*5;
        ctx.fillStyle='#153c3349';ctx.beginPath();ctx.ellipse(px+2,py+2,r+1,r*.7,0,0,Math.PI*2);ctx.fill();
        ctx.fillStyle=scatter<.28?'#466b3e':'#91a45b';ctx.beginPath();ctx.ellipse(px,py,r,r*.74,-.4,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle='#b8be7477';ctx.lineWidth=.8;
        for(let j=-1;j<=1;j++){
          ctx.beginPath();ctx.moveTo(px,py+2);ctx.quadraticCurveTo(px+j*2,py-2,px+j*4,py-5);ctx.stroke();
        }
      }
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawShoreWaves(ctx,l,seconds){
  ctx.save();
  ctx.lineCap='round';ctx.lineJoin='round';
  for(const {edge,points} of l.shores){
    const landward=edge?1:-1;
    for(let i=3;i<points.length-3;i+=4){
      const [x,y]=points[i];
      if((!edge&&l.docks.some(d=>Math.abs(d[0]-x)<46))||
        (l.lock&&Math.abs(x-480)<135))continue;
      const profile=shoreProfile(l,edge,x),seed=profile.seed;
      const strength=shoreNoise(i+45,seed);
      if(strength<.23)continue;
      const phase=(seconds/(2.6+strength*2)+shoreNoise(i,seed))%1;
      const run=Math.sin(Math.PI*phase);
      const reach=(1-phase)*(profile.rocky?19:25)-1.5;
      const width=1+Math.floor(strength*2);
      const alpha=run*(profile.rocky?.65:.48);
      ctx.strokeStyle='rgba(221,255,248,'+alpha+')';
      ctx.lineWidth=.9+strength*1.5;
      const crest=[];
      for(let j=-width;j<=width;j++){
        const [u,v]=points[i+j],curl=(1-Math.abs(j)/(width+1))*3;
        crest.push([u,v-landward*(reach+curl)]);
      }
      ctx.beginPath();ctx.moveTo(...crest[0]);
      for(let j=1;j<crest.length-1;j++){
        const [u,v]=crest[j],[nx,ny]=crest[j+1];
        ctx.quadraticCurveTo(u,v,(u+nx)/2,(v+ny)/2);
      }
      ctx.lineTo(...crest.at(-1));
      ctx.stroke();
      if(phase>.74){
        const splash=Math.sin((phase-.74)/.26*Math.PI);
        ctx.fillStyle='rgba(233,255,248,'+(.72*splash)+')';
        for(let j=0;j<4;j++){
          const dx=(shoreNoise(i*7+j,seed)-.5)*18;
          const dy=(shoreNoise(i*4+j+9,seed)-.5)*9+splash*3;
          ctx.beginPath();ctx.ellipse(x+dx,y+landward*(dy+1),1.1+strength,.8,0,0,Math.PI*2);ctx.fill();
        }
        if(profile.rocky){
          ctx.strokeStyle='rgba(240,255,251,'+(.65*splash)+')';
          ctx.lineWidth=1.2;
          for(let j=-1;j<=1;j++){
            ctx.beginPath();ctx.moveTo(x+j*4,y);
            ctx.quadraticCurveTo(x+j*6,y+landward*4*splash,x+j*9,y+landward*8*splash);
            ctx.stroke();
          }
        }
      }
    }
  }
  ctx.restore();
}

function makeCoast(docks,height,narrow=false){
  const strips=[];
  const shores=[-1,1].map(side=>{
    const edge=side<0?0:600,points=[];
    for(let x=0;x<=960;x+=8){
      let y=height(x,side);
      // A straight quay joins the natural shore at either end.
      if(side<0)for(const [dx,dy] of docks){
        const offset=Math.abs(x-dx);
        const t=Math.max(0,Math.min(1,narrow?(72-offset)/40:(96-offset)/56));
        y+=(dy-10-y)*t*t*(3-2*t);
      }
      const point=[x,Math.max(14,Math.min(586,y))];
      // Convex slices follow the same contour as the visible beach.
      if(x)strips.push([[x-8,edge],points.at(-1),point,[x,edge]]);
      points.push(point);
    }
    return {edge,points};
  });
  return {shores,strips};
}

function harborLayout(n,difficulty,rand){
  const left=[104,176+Math.floor(rand()*92)],right=[856,166+Math.floor(rand()*118)];
  const [pickup,drop]=rand()<.5?[left,right]:[right,left];
  const via=n>=11&&n%2===1?[480,112+Math.floor(rand()*20)]:null;
  const docks=via?[pickup,via,drop]:[pickup,drop];
  const phase=rand()*6.28,rocks=[],buoys=[],capes=[];
  // Each cape blocks an entire side, even after its rocks are destroyed.
  if(n>0){
    const multi=n>=3,first=multi?304+8*Math.floor(rand()*4):376+8*Math.floor(rand()*17);
    const second=640+8*Math.floor(rand()*4);
    const swap=multi&&n%4<2;
    capes.push({x:swap?second:first,side:-1});
    if(multi){
      capes.push({x:swap?first:second,side:1});
      // Leave space for the long hull between the southern cape and the quay.
      (swap?left:right)[1]=124+Math.floor(rand()*24);
    }
  }
  for(const cape of capes){
    const {x,side}=cape;
    cape.length=335+10*difficulty+Math.min(17,n)+rand()*12;
    cape.width=67+rand()*25;
    const tip=side<0?cape.length:600-cape.length;
    const dir=rand()<.5?1:-1;
    rocks.push([x,tip-side*12,18],[x+dir*31,tip-side*23,14],[x+dir*56,tip-side*17,11]);
    buoys.push([x-dir*43,tip-side*26]);
  }
  if(!n)buoys.push([344,243],[344,365],[616,265],[616,387]);
  const coast=makeCoast(docks,(x,side)=>{
    const p=phase+side*2;
    const end=Math.max(0,Math.min(1,(240-Math.min(x,960-x))/100));
    const noise=12*Math.sin(x/41+p)+6*Math.cos(x/16+p)+3*Math.sin(x*.36+p);
    let depth=55+end*60+noise;
    for(const cape of capes){
      if(cape.side!==side)continue;
      const u=(x-cape.x)/cape.width;
      const weight=Math.exp(-Math.pow(Math.abs(u),2.6));
      depth+=(cape.length-depth)*weight+weight*noise*Math.min(1,Math.abs(u)*3);
    }
    return side<0?depth:600-depth;
  });
  const tint=['#5b813a55','#29634670','#ba903954'][n%3];
  return addDifficultyObstacles({northCape:capes[0]?.x,pickup,via,drop,docks,buoys,rocks,...coast,tint,sand:n%3===1?'#d7c299':'#ffe0a2'},difficulty,n);
}
