function lockLayout(difficulty){
  const pickup=[108,174],drop=[852,174],docks=[pickup,drop];
  const coast=makeCoast(docks,(x,side)=>{
    const distance=Math.abs(x-480);
    const blend=Math.max(0,Math.min(1,(distance-125)/118));
    const width=72+blend*(155+18*Math.sin(x/33+side));
    return 300+side*width;
  });
  return addDifficultyObstacles({...coast,pickup,drop,docks,via:null,sluice:true,
    buoys:[[270,240],[690,360]],rocks:[[222,350,28+difficulty*4],[738,238,24+difficulty*4]],
    tint:'#324c4955',sand:'#c6b796'},difficulty,115);
}

function lockOpen(lock){
  const p=lock.elapsed===null?1:Math.max(0,1-Math.min(lock.elapsed,6000-lock.elapsed)/1100);
  const right=lock.elapsed>3000?!lock.low:lock.low;
  return right?[0,p]:[p,0];
}

function lockGates(lock){
  const gates=[];
  lockOpen(lock).forEach((open,i)=>{
    const angle=open*open*(3-2*open)*Math.PI/2;
    for(const side of [-1,1]){
      const x=i?594:366,y=300+side*72;
      const dx=(i?1:-1)*Math.sin(angle),dy=-side*Math.cos(angle);
      gates.push([[0,-5],[72,-5],[72,5],[0,5]].map(([u,v])=>[x+dx*u-dy*v,y+dy*u+dx*v]));
    }
  });
  return gates;
}

function drawLockFlow(c,lock,progress,anim){
  if(progress<=0||progress>=1)return;
  c.save();
  c.translate(lock.low?366:594,300);
  const power=Math.min(1,Math.sin(progress*Math.PI)*2);
  c.lineCap='round';
  for(const port of [-37,0,37]){
    // Narrow suction on the upstream side, spreading whitewater downstream.
    for(const direction of [-1,1]){
      const length=direction>0?96:62;
      c.save();c.translate(0,port);c.scale(direction,1);
      const wash=c.createLinearGradient(0,0,length,0);
      wash.addColorStop(0,direction>0?'#99fff5':'#064960');wash.addColorStop(1,'#44d6e000');
      c.globalAlpha=.77*power;c.fillStyle=wash;
      c.beginPath();c.moveTo(0,-6);c.lineTo(length,-30);c.lineTo(length,30);c.lineTo(0,6);c.fill();
      for(let j=0;j<52;j++){
        const phase=(anim*.001*(1.1+.4*Math.sin(j))+j*.618+port+50)%1;
        const t=direction>0?phase:1-phase;
        const x=length*t,y=(5+21*t)*Math.sin(j*31)+4*t*Math.sin(anim*.009+j);
        c.globalAlpha=power*(1-t*t)*(direction>0?.76:.36);
        c.strokeStyle=j%3?'#efffff':'#68e5ed';c.lineWidth=1+j%4*.55;
        c.beginPath();c.moveTo(x,y);c.lineTo(x+(direction>0?3:10),y*1.12);c.stroke();
      }
      c.restore();
    }
  }
  c.restore();
}

function drawLock(c,lock,boat,anim){
  c.save();
  const elapsed=lock.elapsed??0;
  const progress=Math.max(0,Math.min(1,(elapsed-1100)/3800));
  const depth=lock.low?1-progress:progress;
  c.fillStyle='rgba(1,24,44,'+(.08+.36*depth)+')';
  c.fillRect(366,228,228,144);
  drawLockFlow(c,lock,progress,anim);
  for(const side of [-1,1]){
    c.save();c.translate(360,300+side*72);c.scale(1,-side);
    c.fillStyle='#344046';c.fillRect(0,-16,240,16+depth*10);
    for(let i=0;i<20;i++){
      c.fillStyle=i%2?'#a69981':'#bbb198';c.fillRect(i*12,-15,11,14);
      c.fillStyle='#e7c96d';c.fillRect(i*12,-3,6,2);
      if(i%3===0){c.fillStyle='#29343d';c.fillRect(i*12+3,-12,5,6);}
    }
    for(let i=0;i<6;i++){
      c.fillStyle=i%2?'#e46542':'#fff6cd';c.fillRect(114,-15+i*4,5,4);
    }
    c.fillStyle='#63eeff';c.fillRect(110,depth*10-1,13,2);
    c.restore();
  }
  for(const [a,b] of lockGates(lock)){
    c.save();c.translate(...a);c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
    c.fillStyle='#132932';c.fillRect(0,-1,72,13);
    c.fillStyle='#53747a';c.fillRect(0,1,71,8);
    c.lineWidth=1.5;c.strokeStyle='#a5c1bb';
    for(let i=0;i<4;i++){
      const x=i*18;
      c.beginPath();c.moveTo(x,1);c.lineTo(x+17,9);c.lineTo(x+17,1);c.lineTo(x,9);c.stroke();
    }
    c.fillStyle='#ffbe49';c.fillRect(0,0,72,1.6);c.fillRect(65,0,5,10);
    c.fillStyle='#243338';c.beginPath();c.arc(0,5,7,0,Math.PI*2);c.fill();
    c.fillStyle='#fad17b';c.beginPath();c.arc(0,5,3,0,Math.PI*2);c.fill();
    c.restore();
  }
  lockOpen(lock).forEach((open,i)=>{
    c.fillStyle=c.shadowColor=open===1?'#70ff98':'#ff5844';c.shadowBlur=9;
    for(const y of [216,382])c.fillRect((i?594:366)-3,y,6,6);
  });
  c.shadowBlur=0;c.fillStyle='#102b37';c.fillRect(365,181,230,29);
  c.fillStyle='#fff4c9';c.font='bold 11px system-ui';c.textAlign='center';
  const inside=Math.abs(boat.x-480)<48;
  const label=lock.elapsed!==null?(elapsed<1100?'Tor schließt':elapsed>4900?'Tor öffnet':lock.low?'Pegel steigt':'Pegel sinkt')
    :inside?'Schleusen · Anlegen oder , / .':lock.low?'Untertor offen  →':'→  In die Schleuse einfahren';
  c.fillText(label,480,196);
  c.fillStyle='#47767d';c.fillRect(374,201,212,4);
  c.fillStyle='#93e5d8';c.fillRect(374,201,212*(lock.elapsed===null?1:elapsed/6000),4);
  c.restore();
}

function resetCoastLife(l){
  l.lock=l.sluice?{low:false,elapsed:null}:null;
  const sites=[];
  for(const {edge,points} of l.shores){
    for(const [x,y] of points){
      if(x<140||x>820||l.docks.some(d=>Math.abs(x-d[0])<74)||l.lock&&Math.abs(x-480)<150)continue;
      sites.push({x,y,sign:edge?1:-1,depth:Math.abs(edge-y)});
    }
  }
  const tip=sites.sort((a,b)=>b.depth-a.depth)[0];
  l.beacon={x:tip.x,y:tip.y+tip.sign*22,kind:7};
  const streams=sites.filter(p=>p.sign===1&&Math.abs(p.x-tip.x)>100&&p.depth>40);
  l.stream=streams[(l.n*17+7)%streams.length];
  l.village=l.village.filter(p=>Math.hypot(p.x-l.beacon.x,p.y-l.beacon.y)>38&&
    !(l.stream&&p.y>300&&Math.abs(p.x-l.stream.x)<32)&&
    !(l.lock&&Math.abs(p.x-480)<150&&Math.abs(p.y-300)<155));
  l.village.push(l.beacon);
  if([5,11,15,19].includes(l.n)){
    const church=l.village.find(p=>p.y>540&&p.kind<3);
    if(church)church.kind=8;
  }
}

function promenadePoint(l,edge,x,y){
  if(l.lock&&Math.abs(x-480)<145)return null;
  const sign=edge?1:-1;
  const nearDock=!edge&&l.docks.some(d=>Math.abs(d[0]-x)<112);
  const nearTown=l.village.some(p=>p.kind<7&&p.kind!==4&&Math.abs(p.x-x)<48&&
    sign*(p.y-y)>4&&sign*(p.y-y)<65);
  if(!nearDock&&!nearTown)return null;
  const shift=24+7*Math.sin(x*.023+edge)+5*Math.cos(x*.011);
  return [x,Math.max(7,Math.min(593,y+sign*shift))];
}

function drawPromenade(c,l){
  c.save();
  for(const {edge,points} of l.shores){
    const sign=edge?1:-1;
    c.beginPath();
    let walking=false;
    for(const [x,y] of points){
      const p=promenadePoint(l,edge,x,y);
      if(!p){walking=false;continue;}
      if(walking)c.lineTo(...p);else c.moveTo(...p);
      walking=true;
    }
    c.lineCap='round';c.lineJoin='round';
    for(const [width,color] of [[7,'#826e55'],[5,'#c7b293']]){
      c.lineWidth=width;c.strokeStyle=color;c.stroke();
    }
    for(const [x,y] of points){
      if(x%40||l.docks.some(d=>!edge&&Math.abs(d[0]-x)<46))continue;
      const p=promenadePoint(l,edge,x,y);
      if(!p)continue;
      const v=p[1]+sign*6;
      c.fillStyle='#553b2f';c.fillRect(x-4,v,9,3);
      c.fillStyle='#c38652';c.fillRect(x-4,v,9,1);
      c.fillStyle='#344534';c.fillRect(x+7,v-4,2,6);
      c.fillStyle='#fff0bb';c.fillRect(x+6,v-5,4,3);
      if(x%120===0){
        c.fillStyle='#ffefc9';c.fillRect(x-14,y+sign*6,8,3);
        c.fillStyle='#cf5641';c.fillRect(x-12,y+sign*6,3,3);
      }
    }
  }
  const stream=l.stream;
  if(stream){
    const {x,y}=stream,canal=l.n%3===0;
    if(!canal&&y<490){
      for(const [dx,h] of [[-23,60],[28,50],[0,85]]){
        c.save();c.translate(x+dx,y+100);
        for(const s of [-1,1]){
          c.fillStyle=s<0?'#697968':'#394e4b';c.beginPath();c.moveTo(0,-h);c.lineTo(s*37,0);c.lineTo(0,-7);c.fill();
          c.fillStyle=s<0?'#e4ebdc':'#afc9c4';c.beginPath();c.moveTo(0,-h);c.lineTo(s*12,-h*.67);c.lineTo(0,-h*.78);c.fill();
        }
        c.restore();
      }
    }
    c.beginPath();c.moveTo(x,y-2);
    if(canal)c.lineTo(x,600);
    else c.bezierCurveTo(x-25,y+36,x+28,y+62,x,600);
    for(const [width,color] of [[canal?17:12,canal?'#5c544a':'#506c55'],[canal?12:7,'#428994'],[2,'#90d7ce']]){
      c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
    c.fillStyle='#644c35';c.fillRect(x-18,y+9,29,8);
    for(let i=-17;i<11;i+=3){c.fillStyle='#c9a475';c.fillRect(x+i,y+10,2,6);}
  }
  c.restore();
}

function drawCoastLife(c,l,light,time,anim){
  const night=light!=='day';
  c.save();
  function lamp(x,y,r,color){
    c.shadowBlur=r;c.fillStyle=c.shadowColor=color;
    c.fillRect(x-1,y-1,2,2);c.shadowBlur=0;
  }
  if(night){
    for(const {edge,points} of l.shores){
      for(const [x,y] of points){
        if(x%40||l.docks.some(d=>!edge&&Math.abs(d[0]-x)<46))continue;
        const p=promenadePoint(l,edge,x,y);
        if(p)lamp(x+8,p[1]+(edge?6:-6)-4,6,'#ffe095');
      }
    }
  }
  if(l.stream){
    const {x,y}=l.stream;
    c.strokeStyle='#d5fff4ae';c.lineWidth=1.3;
    for(let i=0;i<9;i++){
      const p=(anim*.0008+i/9)%1;
      c.beginPath();c.ellipse(x+Math.sin(i*8)*5,y-p*10,1+3*p,1,0,0,Math.PI);c.stroke();
    }
    if(y<490&&l.n%3!==0){
      c.fillStyle='#336973';c.fillRect(x-8,y+22,16,50);
      for(let i=0;i<18;i++){
        c.fillStyle=i%2?'#c3f5ef':'#72c6cd';
        c.fillRect(x-8+i%16,y+22+(i*17+anim*.05)%38,1.6,12);
        c.beginPath();c.arc(x+Math.sin(i*7)*9,y+22+Math.cos(i+anim*.004)*2,2,0,Math.PI*2);c.fill();
      }
    }
  }
  for(const p of l.village){
    if(p.damage>=1||p.kind<7)continue;
    c.save();c.translate(p.x,p.y);
    if(p.kind===8){
      c.fillStyle='#554b45';c.fillRect(-28,-19,56,35);
      c.fillStyle='#bbab92';c.fillRect(-27,-15,54,30);
      c.fillStyle='#42605b';c.fillRect(-28,-22,56,11);
      for(let x=-15;x<=15;x+=6){
        c.fillStyle=night?'#ffcd76':'#415765';c.fillRect(x-1,1,3,10);
        if(night)lamp(x,4,5,'#ffcb71');
      }
      for(const x of [-23,23]){
        c.fillStyle='#d4c199';c.fillRect(x-6,-30,12,45);
        c.fillStyle='#355454';c.beginPath();c.moveTo(x-8,-28);c.lineTo(x,-54);c.lineTo(x+8,-28);c.fill();
        c.fillStyle='#96764c';c.fillRect(x-1,-59,2,9);c.fillRect(x-4,-56,8,1);
        c.fillStyle='#3d4146';c.fillRect(x-2,-23,4,10);
      }
      c.fillStyle='#774d38';c.fillRect(-4,3,8,12);
      for(let i=0;i<8;i++)lamp(5*Math.cos(i*.785),-5+5*Math.sin(i*.785),3,i%2?'#e98b65':'#83c9e6');
    }else{
      c.fillStyle='#41464199';c.beginPath();c.ellipse(6,2,16,6,.22,0,Math.PI*2);c.fill();
      for(let i=0;i<5;i++){
        const w=10-i;
        c.fillStyle=i%2?'#b5382c':'#f3edcf';c.fillRect(-w,-i*6-6,2*w,7);
        c.fillStyle='#19323a48';c.fillRect(w-4,-i*6-6,4,7);
        c.fillStyle='#233940';c.fillRect(-2,-i*6-5,3,4);
      }
      c.fillStyle='#243b43';c.fillRect(-10,-32,20,3);c.fillRect(-6,-41,12,9);
      c.fillStyle='#b34031';c.beginPath();c.moveTo(-9,-41);c.lineTo(0,-49);c.lineTo(9,-41);c.fill();
      c.translate(0,-36);
      c.rotate(anim*.00085);
      const length=night?305:134;
      const beam=c.createLinearGradient(0,0,length,0);
      beam.addColorStop(0,night?'#fff5b9df':'#fffed676');beam.addColorStop(1,'#fffae000');
      c.fillStyle=beam;c.beginPath();c.moveTo(0,0);c.lineTo(length,-length*.14);c.lineTo(length,length*.14);c.fill();
      c.shadowBlur=night?17:5;c.shadowColor=c.fillStyle='#fff6b8';c.fillRect(-4,-3,8,6);
    }
    c.restore();
  }
  c.restore();
}
