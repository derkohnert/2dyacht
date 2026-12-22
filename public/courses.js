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
  return {course,difficulty,n:0,name:title+' · '+difficultyName,count:2,
    mines:[240,720].map((x,i)=>[x,route(x)+(i?1:-1)*73]),start:[96,route(96)],pickup,via,drop,docks,buoys,rocks,...coast,tint,sand,
    enemies:[],bases:[],currents:course%2?-1:0,text:'Am Steg A anlegen und durch die Engstellen über B nach C fahren.'};
}

function drawCoast(ctx,l,grass,anim){
  ctx.save();
  ctx.lineJoin='round';
  for(const {edge,points} of l.shores){
    ctx.beginPath();
    ctx.moveTo(0,edge);
    for(const [x,y] of points)ctx.lineTo(x,y);
    ctx.lineTo(960,edge);
    ctx.closePath();
    for(const [width,color] of [[32,'#81eed536'],[16,'#a9ffdb55'],[3,'#285859']]){
      ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
    }
    ctx.save();
    ctx.setLineDash([14,6,3,11]);ctx.lineDashOffset=-anim*.005;
    ctx.strokeStyle='#edfff1ac';ctx.lineWidth=5;ctx.stroke();
    ctx.restore();
    ctx.save();ctx.clip();
    ctx.fillStyle=grass||'#8aaf77';ctx.fill();
    ctx.fillStyle=l.tint;ctx.fill();
    ctx.lineWidth=24;ctx.strokeStyle='#34432255';ctx.stroke();
    ctx.lineWidth=15;ctx.strokeStyle=l.sand;ctx.stroke();
    for(const [x,y] of points){
      const cy=y+Math.sign(edge-y)*(21+13*(1+Math.sin(x*.073)));
      const r=3+2*Math.cos(x*.21);
      ctx.fillStyle='#153c3366';ctx.beginPath();ctx.arc(x,cy+2,r+1,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=x%24?'#466b3e':'#8caa58';ctx.beginPath();ctx.arc(x,cy,r,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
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
  return {northCape:capes[0]?.x,pickup,via,drop,docks,buoys,rocks,...coast,tint,sand:n%3===1?'#d7c299':'#ffe0a2'};
}
