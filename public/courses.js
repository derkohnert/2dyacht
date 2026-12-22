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
  const strips=[];
  const shores=[-1,1].map(side=>{
    const edge=side<0?0:600,points=[];
    for(let x=0;x<=960;x+=8){
      const phase=course*4+side*2;
      const relief=23*Math.sin(x/54+phase)+11*Math.cos(x/19+phase)+4*Math.sin(x*.32+phase);
      let y=route(x)+side*Math.max(92,width+relief);
      if(side<0)for(const [dx,dy] of docks){
        const weight=Math.max(0,Math.min(1,(80-Math.abs(x-dx))/52));
        y+=(dy-10+2*Math.sin(x/9)-y)*weight;
      }
      const point=[x,Math.max(14,Math.min(586,y))];
      // Convex slices follow the same contour as the visible beach.
      if(x)strips.push([[x-8,edge],points.at(-1),point,[x,edge]]);
      points.push(point);
    }
    return {edge,points};
  });
  return {course,difficulty,n:0,name:title+' · '+difficultyName,count:2,
    mines:[240,720].map((x,i)=>[x,route(x)+(i?1:-1)*73]),start:[96,route(96)],pickup,via,drop,docks,buoys,rocks,shores,strips,tint,sand,
    landings:[],enemies:[],bases:[],currents:[],text:'Am Steg A anlegen und durch die Engstellen über B nach C fahren.'};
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
