const Speedboats=(()=>{
  // Navigation coordinates are larger than the 960 × 600 playing viewport.
  const routes=[
    {name:'Blaue Passage',width:4400,height:2750,start:[310,2180],goal:[4080,570],
      obstacles:[[1050,1820,210],[2100,1370,290],[2980,850,180],[3400,1700,320],[1520,590,160]]},
    {name:'Inselrennen',width:5200,height:3250,start:[420,2600],goal:[4770,600],
      obstacles:[[1150,2230,300],[1900,1280,370],[2740,1840,260],[3600,1010,350],[4280,2120,300],[780,850,170]]},
    {name:'Riffpassage',width:6000,height:3750,start:[480,680],goal:[5540,3060],
      obstacles:[[1350,970,260],[2020,1640,360],[3000,1190,240],[3500,2590,390],[4380,2120,270],[4850,1270,340],[1850,2950,250]]}
  ];
  // Scale distances, preserving island sizes and leaving more open water.
  for(let i=1;i<routes.length;i++){
    const route=routes[i],factor=Math.sqrt(i===1?2:4);
    route.width=Math.round(route.width*factor);
    route.height=route.width*5/8;
    route.start=route.start.map(v=>v*factor);
    route.goal=route.goal.map(v=>v*factor);
    route.obstacles=route.obstacles.map(([x,y,r])=>[x*factor,y*factor,r]);
  }
  routes.push({name:'Szenario 3D',sea:true,width:32000,height:20000,start:[4600,13600],
    goal:[28200,5400],obstacles:[[5600,14000,125],[14300,6500,320],[24600,12600,210]]});
  const canyons=[
    {name:'Schlucht-Jagd',variant:0,width:9200},
    {name:'Schlucht-Jagd 2 · Schlangenfluss',variant:1,width:10000},
    {name:'Schlucht-Jagd 3 · Felsknick',variant:2,width:10400,slow:[{from:3850,to:4750,limit:.45}]},
    {name:'Schlucht-Jagd 4 · Doppelkehre',variant:3,width:11600,slow:[{from:3000,to:3800,limit:.40},{from:7200,to:8050,limit:.40}]}
  ].map(r=>({...r,height:r.width*5/8,start:[420,r.width*5/16],goal:[r.width-500,r.width*5/16],obstacles:[],chase:true}));
  routes.push(...canyons);
  routes.push({name:'Speedboot · Münzen sammeln',coinRun:true,width:24000,height:15000,
    start:[420,7500],goal:[23400,7500],obstacles:[]});
  const boats=[
    {name:'Sportboot',category:'Wendig',length:70,width:27,max:9,accel:1.55,turn:1.8,color:'#ffad55'},
    {name:'Offshore-Racer',category:'Rennboot',length:92,width:31,max:11.5,accel:1.75,turn:1.45,color:'#ec6363',offshore:true},
    {name:'Hydro-Gleiter',category:'Gleitboot',length:94,width:37,max:14.5,accel:1.85,turn:1.32,color:'#78e5db',glider:true},
    {name:'Patrouillenboot',category:'Kanone',length:78,width:29,max:7.8,accel:1.26,turn:1.42,color:'#637d79',armed:'patrol'},
    {name:'Torpedoboot',category:'Kanone und Torpedos',length:95,width:34,max:8.8,accel:1.38,turn:1.26,color:'#52676f',armed:'assault'},
    {name:'Pershing 8X',yacht:'pershing',category:'Sportfly',length:112,width:25.7,max:10.8,accel:1.04,turn:.89,color:'#afbdc7'},
    {name:'Sunseeker Predator 65',yacht:'pred65',category:'Sportyacht',length:90,width:22.4,max:8.4,accel:1.26,turn:1.12,color:'#f7f4e9'},
    ...Marinas.fleet.filter(m=>m[6]&&!['pershing','pred65'].includes(m[0])).map(m=>({...Marinas.seaModel(m),purchase:m})),
    Marinas.seaModel(Marinas.fleet[0])
  ];
  for(const type of boats){
    const [meters]=Marinas.dataFor(type);
    type.meters=meters;
    type.max=Marinas.calibratedSpeed(type,type.max);
    Object.assign(type,Marinas.scaledSport(type));
  }
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));

  function hull(type){
    const l=type.length/2,w=type.width/2;
    return [[l,0],[l*.55,w*.72],[0,w],[-l,w*.87],[-l,-w*.87],[0,-w],[l*.55,-w*.72]];
  }
  function drawBoat(c,ship,type,lift=0){
    if(type.special)return WaterSports.special(c,ship,type);
    if(type.yacht){
      const model=Marinas.fleet.find(m=>m[0]===type.yacht);
      Marinas.boat(c,ship,[...model.slice(0,3),type.length,...model.slice(4)]);
      return;
    }
    if(type.jet)return WaterSports.jet(c,ship,type);
    c.save();c.translate(ship.x,ship.y);c.rotate(ship.a);
    const l=type.length/2,w=type.width/2;
    Luxury.pitchShadow(c,ship,l,w);
    // The displaced shadow and widening gap make the raised hull readable from above.
    c.fillStyle='rgba(3,28,40,.34)';
    const hop=ship.hop??0;
    c.beginPath();c.ellipse(-3+lift*6,7+lift*17+hop*5,l*.94,w*.83,0,0,Math.PI*2);c.fill();
    if(type.glider){
      // Two submerged propulsion pods and foil supports remain behind the lifted hull.
      for(const side of [-1,1]){
        const py=side*w*.84+lift*9,px=-l*.82;
        c.strokeStyle='#435565';c.lineWidth=5;
        c.beginPath();c.moveTo(px,py);c.lineTo(px+9,-lift*12+side*w*.42);c.stroke();
        c.fillStyle='#809da8';c.fillRect(px-9,py-5,22,10);
        c.fillStyle='#173e4c';c.fillRect(px-12,py-4,5,8);
        const thrust=ship.thrust??0;
        if(thrust>.04){
          const pulse=.7+.3*Math.sin((ship.waveTime??0)*28+side);
          const length=(18+thrust*42)*pulse*(1-lift*.45);
          c.fillStyle=lift>.5?'#b8f4ff99':'#ecffffbb';
          c.beginPath();c.moveTo(px-12,py-3);c.lineTo(px-12-length,py);c.lineTo(px-12,py+3+5*(1-lift));c.fill();
        }
      }
      if(lift>.05){
        c.strokeStyle='#263e4d';c.lineWidth=4;
        for(const x of [-l*.58,l*.4]){
          c.beginPath();c.moveTo(x,-w-7);c.lineTo(x,w+7);c.stroke();
          c.fillStyle='#8faab5';c.fillRect(x-5,-w-10,10,w*2+20);
        }
      }
    }
    c.translate(0,-lift*16);
    Luxury.pitchHull(c,ship,l);
    if(type.glider&&Hulls.style!=='enthusiast'){
      c.strokeStyle='#9caeb1';c.lineWidth=3;
      c.beginPath();c.moveTo(-l*.58,-w*.5);c.lineTo(-l*.64,-w-5);
      c.moveTo(-l*.58,w*.5);c.lineTo(-l*.64,w+5);c.stroke();
      for(const side of [-1,1]){
        c.fillStyle='#e5fbef';
        c.beginPath();c.ellipse(-l*.54,side*w*.82,l*.37,4.5,0,0,Math.PI*2);c.fill();
      }
    }
    const modelId=type.armed??(type.glider?'glider':type.offshore?'offshore':type.tow?'tow':'sport');
    if(!Hulls.draw(c,ship,modelId,type.length,type.width)){
    const poly=hull(type);
    c.beginPath();poly.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
    const shell=c.createLinearGradient(0,-w,0,w);
    for(const [stop,color] of [[0,'#587780'],[.11,'#ebf5f2'],[.34,'#ffffff'],[.78,'#f3f5e9'],[1,'#78929b']])shell.addColorStop(stop,color);
    c.fillStyle=shell;c.fill();c.strokeStyle='#173e4c';c.lineWidth=1.1;c.stroke();
    c.save();c.clip();
    const deck=c.createLinearGradient(0,-w,0,w);
    deck.addColorStop(0,'#234050');deck.addColorStop(.28,type.color);
    deck.addColorStop(.65,type.color);deck.addColorStop(1,'#1b3847');
    c.fillStyle=deck;
    c.beginPath();c.moveTo(l*.84,0);c.lineTo(l*.24,w*.62);c.lineTo(-l*.85,w*.55);
    c.lineTo(-l*.85,-w*.55);c.lineTo(l*.24,-w*.62);c.closePath();c.fill();
    c.fillStyle='#173d52';c.beginPath();c.ellipse(-l*.05,0,l*.28,w*.48,0,0,Math.PI*2);c.fill();
    c.fillStyle='#b9e4e6';c.fillRect(l*.03,-w*.37,l*.14,w*.74);
    c.fillStyle='#f6eed5';c.fillRect(-l*.72,-w*.43,l*.25,w*.86);
    const glass=c.createLinearGradient(0,-w*.5,0,w*.5);
    for(const [t,col] of [[0,'#0e2031'],[.32,'#699eb0'],[.46,'#c7e9f4'],[.5,'#41647c'],[1,'#112336']])glass.addColorStop(t,col);
    c.fillStyle=glass;c.beginPath();c.ellipse(0,0,l*.28,w*.45,0,0,Math.PI*2);c.fill();
    for(const side of [-1,1]){
      c.save();c.scale(1,side);
      c.fillStyle='#fbf7ed';c.fillRect(-l*.23,1,l*.16,w*.24);
      c.fillStyle='#182e42';c.fillRect(-l*.21,1.4,l*.1,w*.15);
      c.fillStyle=type.offshore?'#ffcd58':'#eaffff';
      c.beginPath();c.moveTo(l*.87,0);c.lineTo(l*.24,w*.53);c.lineTo(-l*.82,w*.67);c.lineTo(l*.25,w*.42);c.fill();
      c.fillStyle='#19354b';c.fillRect(-l*.78,w*.09,l*.36,w*.32);
      for(let i=0;i<6;i++){
        c.fillStyle='#97adba';c.fillRect(-l*.76+i*l*.055,w*.12,.85,w*.26);
      }
      if(!type.glider){
        c.fillStyle='#1b2b36';c.fillRect(-l,w*.12,l*.17,w*.38);
        c.fillStyle='#a1b3c1';c.fillRect(-l*.96,w*.15,l*.08,w*.31);
      }
      c.restore();
    }
    const panel=(x,y,width,height,color,r=1.2)=>{
      c.fillStyle=color;c.beginPath();c.roundRect(x,y,width,height,r);c.fill();
    };
    // Fine seams, deck hardware and a different cockpit arrangement for each model.
    for(const side of [-1,1]){
      c.save();c.scale(1,side);
      c.strokeStyle='#ffffffbd';c.lineWidth=.65;c.beginPath();
      c.moveTo(l*.9,0);c.lineTo(l*.35,w*.52);c.lineTo(-l*.65,w*.82);c.stroke();
      for(const x of [-l*.86,-l*.35,l*.30]){
        panel(x,w*.72,l*.055,1.05,'#344e5d',.5);
        panel(x,w*.69,l*.053,.55,'#edf6f6',.3);
      }
      panel(-l*.50,w*.39,l*.30,w*.20,'#202f3b',1.2);
      for(let j=0;j<7;j++)panel(-l*.49+j*l*.039,w*.43,.6,w*.12,'#8ba4ac',.2);
      if(!type.offshore&&!type.glider){
        panel(-l*.39,w*.10,l*.27,w*.32,'#d7c8b3',1.6);
        panel(-l*.38,w*.12,l*.07,w*.28,'#fff6dd',1);
        panel(-l*.27,w*.12,l*.12,w*.27,'#f4f0e2',1);
        panel(-l*.08,w*.09,l*.17,w*.24,'#303f4b',1.3);
      }else{
        panel(-l*.20,w*.10,l*.37,w*.23,'#102b3c',1.8);
        const canopy=c.createLinearGradient(-l*.2,0,l*.2,w*.35);
        canopy.addColorStop(0,'#182a3b');canopy.addColorStop(.4,'#6da1b4');
        canopy.addColorStop(.54,'#b3dae6');canopy.addColorStop(.72,'#33566d');canopy.addColorStop(1,'#183544');
        panel(-l*.16,w*.11,l*.29,w*.18,canopy,1.2);
      }
      if(type.glider){
        panel(l*.32,w*.37,l*.14,w*.18,'#aedce0',.7);
        panel(-l*.82,w*.58,l*.26,w*.22,'#1b5367',.9);
      }
      c.restore();
    }
    c.fillStyle='#f1f8f7';c.fillRect(l*.36,-.45,l*.49,.9);
    panel(l*.54,-1.7,l*.14,3.4,'#e7edf1',1);
    panel(l*.57,-.8,l*.065,1.6,'#627c88',.55);
    if(type.offshore){
      panel(-l*.72,-w*.16,l*.12,w*.32,'#f4e3b2',1);
      panel(-l*.68,-w*.11,l*.045,w*.22,'#293948',.6);
      c.fillStyle='#eee';c.font='bold '+Math.max(4,w*.42)+'px system-ui';c.textAlign='center';c.textBaseline='middle';
      c.fillText('08',l*.43,0);
    }
    c.restore();
    }
    BoatCrew.drawLocal(c,type.length,type.width,Math.abs(ship.v??0)/type.max,ship.waveTime??0,ship.waveRoll??0,ship.crewOwner??ship,type.length/((type.crewScale??1)*(type.sceneScale??1)));
    if(type.glider&&lift>.1){
      c.strokeStyle='rgba(219,255,255,.82)';c.lineWidth=2;
      for(const side of [-1,1]){c.beginPath();c.moveTo(-l*.62,side*w*.9);c.lineTo(-l*1.35,side*w*1.25);c.stroke();}
    }
    c.restore();
    if(Number.isFinite(ship.waveTime)&&ship.x!==0)BoatCrew.leisure(c,ship,type.length,type.width,type.max,ship.waveTime,[],false);
  }

  const islandArt=new WeakMap();
  function island(c,obstacle){
    const [x,y,r]=obstacle;
    let layer=islandArt.get(obstacle);
    if(!layer){
      layer=document.createElement('canvas');layer.width=layer.height=r*2+4;
      const paint=layer.getContext('2d'),points=Coast.island(obstacle);
      paint.translate(r+2-x,r+2-y);
      paint.beginPath();for(const p of points)paint.lineTo(...p);paint.closePath();
      paint.clip();
      const hill=paint.createRadialGradient(x-r*.16,y-r*.12,5,x,y,r);
      hill.addColorStop(0,'#506f48');hill.addColorStop(.8,'#97a864');hill.addColorStop(1,'#c3ba7d');
      paint.fillStyle=hill;paint.fill();
      for(let i=0;i<r*1.9;i++){
        const a=i*2.39,d=r*.85*Math.sqrt(i/(r*1.9)),u=x+Math.sin(a)*d,v=y+Math.cos(a)*d;
        const s=r*(.025+.026*(1+Math.sin(i*31)));
        paint.fillStyle='#213e344c';paint.beginPath();paint.ellipse(u+2,v+3,s*1.2,s,a,0,Math.PI*2);paint.fill();
        paint.fillStyle=['#416c4d','#57824e','#638845','#789657'][i%4];
        paint.beginPath();paint.ellipse(u,v,s,s*.8,a,0,Math.PI*2);paint.fill();
        paint.fillStyle='#b9cc7166';paint.beginPath();paint.arc(u-s*.22,v-s*.3,s*.43,0,Math.PI*2);paint.fill();
      }
      Coast.paint(paint,points);islandArt.set(obstacle,layer);
    }
    c.drawImage(layer,x-r-2,y-r-2);
  }
  function marker(c,point,label,finish,radius){
    const [x,y]=point;
    c.fillStyle=finish?'#ffe28740':'#86f4b740';
    c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.fill();
    c.strokeStyle=finish?'#ffe28b':'#9af3ac';c.lineWidth=radius*.11;
    c.setLineDash(finish?[radius*.27,radius*.14]:[]);c.stroke();c.setLineDash([]);
    c.textAlign='center';c.font='bold '+Math.round(radius*.45)+'px system-ui';
    c.fillStyle=finish?'#fff1c1':'#d7ffe2';c.fillText(label,x,y-radius*1.25);
    c.beginPath();c.arc(x,y,radius*.13,0,Math.PI*2);c.fill();
  }
  function waveZones(route){
    return [[.30,.53,.20],[.59,.30,.18],[.77,.67,.15]].map(([x,y,r])=>[x*route.width,y*route.height,r*route.height]);
  }
  function waveAt(zones,x,y){
    let strength=0;
    for(const [cx,cy,r] of zones)strength=Math.max(strength,clamp((1-Math.hypot(x-cx,y-cy)/r)*3,0,1));
    return strength;
  }
  function coinChannel(route,type,difficulty,previous=null){
    const start=route.start[0],finish=route.goal[0];
    const phases=Array.from({length:3},()=>Math.random()*Math.PI*2);
    const center=x=>route.height/2+420*Math.sin(x/1350+phases[0])
      +210*Math.sin(x/620+phases[1])+65*Math.sin(x/260+phases[2]);
    const beginner=difficulty===0;
    const coinValue=beginner?2:5,kmPerCoin=beginner?2:1;
    const initial=previous?260:440;
    const half=x=>initial-(initial-[130,112,98][difficulty])*clamp((x-start)/(finish-start),0,1);
    const exits=Array.from({length:7},(_,i)=>({x:i===6?finish-(beginner?650:0):start+3300*(i+1),side:Math.random()<.5?-1:1}));
    const bank=(x,side)=>{
      const bay=exits.find(e=>e.side===side&&Math.abs(x-e.x)<440);
      return center(x)+side*(half(x)+(bay?220*Math.cos((x-bay.x)*Math.PI/880)**2:0));
    };
    const exitPoint=e=>[e.x,center(e.x)+e.side*(half(e.x)+(beginner?35:120))];
    const gateAngle=e=>beginner?-e.side*.65:0;
    const gateHalfWidth=beginner?155:110;
    const items=[];
    const groupSizes=[4,9,3],hazardChance=[.15,.15,.65];
    for(let x=start+700;x<finish-400;){
      const side=Math.random()<.5?-1:1,groupSize=groupSizes[difficulty];
      for(let j=0;j<groupSize;j++){
        const px=x+j*55;
        if(px>=finish-400||exits.some(e=>Math.abs(px-e.x)<490))continue;
        items.push({x:px,y:center(px)+side*(half(px)-55),tnt:false});
      }
      const hazardX=x+groupSize*55+75;
      if(hazardX<finish-400&&Math.random()<hazardChance[difficulty]&&!exits.some(e=>Math.abs(hazardX-e.x)<490)){
        items.push({x:hazardX,y:center(hazardX)-side*half(hazardX)*.72,tnt:true});
      }
      x+=groupSize*55+(beginner?650:350)+Math.random()*200;
    }
    function firstItemAt(x){
      let low=0,high=items.length;
      while(low<high){
        const middle=Math.floor((low+high)/2);
        if(items[middle].x<x)low=middle+1;
        else high=middle;
      }
      return low;
    }
    const particles=[];
    const minSpeed=ship=>type.max*(beginner && (previous || (ship.waveTime??0)>=6) ? .65 : .45);
    let coins=previous?.coins??0,distance=previous?.distance??0,furthest=start,paid=false;
    const eligible=ship=>ship.v>=minSpeed(ship);
    function nextExit(ship){
      return exitPoint(exits.find(e=>e.x+200>=ship.x)??exits[exits.length-1]);
    }
    function advance(ship,from,time,contact,poly){
      const events=[];
      const progress=Math.max(0,ship.x-Math.max(furthest,from.x));
      furthest=Math.max(furthest,ship.x);
      if(eligible(ship)&&progress>0){
        const previous=Math.floor(distance/(1000*kmPerCoin));
        distance+=progress*Math.hypot(ship.x-from.x,ship.y-from.y)/Math.max(progress,ship.x-from.x);
        const earned=Math.floor(distance/(1000*kmPerCoin))-previous;
        if(earned){coins+=earned;events.push({kind:'km',amount:earned});}
      }
      const reach=type.length+30;
      for(let i=firstItemAt(ship.x-reach);i<items.length&&items[i].x<=ship.x+reach;i++){
        const item=items[i];
        if(item.taken||Math.abs(item.y-ship.y)>reach)continue;
        if(!item.tnt&&!eligible(ship))continue;
        const r=item.tnt?18:13;
        if(!contact(poly,[[item.x-r,item.y-r],[item.x+r,item.y-r],[item.x+r,item.y+r],[item.x-r,item.y+r]]))continue;
        item.taken=true;
        const amount=item.tnt?Math.ceil(coins*.25):coinValue;
        coins+=item.tnt?-amount:amount;
        particles.push({...item,time,amount});
        events.push({kind:item.tnt?'tnt':'coin',amount});
      }
      const exit=exits.some(e=>{
        const [x,y]=exitPoint(e),angle=gateAngle(e);
        const cos=Math.cos(angle),sin=Math.sin(angle);
        const before=e.side*(-sin*(from.x-x)+cos*(from.y-y));
        const after=e.side*(-sin*(ship.x-x)+cos*(ship.y-y));
        if(before>=0||after<0)return false;
        const t=-before/(after-before);
        const crossX=from.x+(ship.x-from.x)*t-x,crossY=from.y+(ship.y-from.y)*t-y;
        return Math.abs(cos*crossX+sin*crossY)<gateHalfWidth;
      });
      if(exit&&!paid){paid=true;events.push({kind:'exit',amount:coins});}
      return events;
    }
    function paint(c,view,simple){
      for(const exit of exits){
        const [x,y]=exitPoint(exit);
        if(x<view.x-450||x>view.x+view.width+450)continue;
        c.save();c.translate(x,y);c.rotate(gateAngle(exit));
        c.strokeStyle='#205849';c.lineWidth=simple?32:17;c.lineCap='round';
        c.beginPath();c.moveTo(-gateHalfWidth,0);c.lineTo(gateHalfWidth,0);c.stroke();
        c.strokeStyle='#a1ffbd';c.lineWidth=simple?15:7;c.setLineDash([25,14]);c.stroke();c.setLineDash([]);
        for(const side of [-1,1]){c.fillStyle='#e7d5a5';c.beginPath();c.arc(side*gateHalfWidth,0,13,0,Math.PI*2);c.fill();c.strokeStyle='#286d50';c.lineWidth=4;c.stroke();}
        if(!simple){c.fillStyle='#e2ffe9';c.font='bold 20px system-ui';c.textAlign='center';c.fillText('AUSFAHRT',0,7);}
        c.restore();
      }
      if(simple)return;
      if(difficulty===1){
        const left=Math.max(start,view.x-50),right=Math.min(finish,view.x+view.width+50);
        c.save();c.strokeStyle='#e3fff4a8';c.lineWidth=4;c.setLineDash([25,20]);
        c.beginPath();
        for(let x=left;x<right;x+=30){if(x===left)c.moveTo(x,center(x));else c.lineTo(x,center(x));}
        c.lineTo(right,center(right));c.stroke();c.restore();
      }
      for(let i=firstItemAt(view.x-40);i<items.length&&items[i].x<=view.x+view.width+40;i++){
        const item=items[i];
        if(item.taken||item.y<view.y-40||item.y>view.y+view.height+40)continue;
        c.save();c.translate(item.x,item.y);
        if(item.tnt){
          c.fillStyle='#501e23';c.fillRect(-18,-16,38,38);
          c.fillStyle='#e2443e';c.fillRect(-18,-20,36,36);
          c.strokeStyle='#ffb39a';c.lineWidth=2;c.strokeRect(-16,-18,32,32);
          c.fillStyle='#fff0e3';c.font='900 13px system-ui';c.textAlign='center';c.fillText('TNT',0,4);
        }else{
          c.shadowColor='#ffdf62';c.shadowBlur=10;c.fillStyle='#f9b72b';
          c.beginPath();c.arc(0,0,13,0,Math.PI*2);c.fill();c.shadowBlur=0;
          c.strokeStyle='#ffed9a';c.lineWidth=2.5;c.stroke();
          c.font='900 17px system-ui';c.textAlign='center';c.fillStyle='#99610c';c.fillText(String(coinValue),0,6);c.fillStyle='#fff4ae';c.fillText(String(coinValue),-1,5);
        }
        c.restore();
      }
    }
    function effects(c,time){
      for(let i=particles.length-1;i>=0;i--){
        const p=particles[i],age=time-p.time;
        if(age>1.3){particles.splice(i,1);continue;}
        c.save();c.translate(p.x,p.y);c.globalAlpha=1-age/1.3;
        if(p.tnt){
          const radius=18+70*Math.min(1,age/.35);
          const fire=c.createRadialGradient(0,0,2,0,0,radius);
          fire.addColorStop(0,'#fff6b8');fire.addColorStop(.35,'#ffc347');
          fire.addColorStop(.7,'#e94d23');fire.addColorStop(1,'#532d2900');
          c.fillStyle=fire;c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fill();
        }
        c.strokeStyle=p.tnt?'#ff8b38':'#ffe77a';c.lineWidth=p.tnt?8:3;
        c.beginPath();c.arc(0,0,12+age*(p.tnt?135:70),0,Math.PI*2);c.stroke();
        for(let j=0;j<12;j++){
          c.save();c.rotate(j*Math.PI/6);c.fillStyle=p.tnt?(j%2?'#ffce65':'#f34430'):'#ffdf52';
          c.fillRect(15+age*(p.tnt?110:52),-3,p.tnt?19:8,p.tnt?9:5);c.restore();
        }
        c.fillStyle=p.tnt?'#ffc1a8':'#fff4ad';c.font='bold 24px system-ui';c.textAlign='center';
        c.strokeStyle='#173944';c.lineWidth=4;
        const label=(p.tnt?'−':'+')+p.amount;
        c.strokeText(label,0,-22-age*40);c.fillText(label,0,-22-age*40);c.restore();
      }
    }
    return {center,bank,paint,effects,advance,nextExit,minSpeed,eligible,
      beginnerSpeed:x=>previous?1:x<start+(finish-start)/3?.72:x<start+2*(finish-start)/3?.82:1,
      nextCoin:ship=>items.find(item=>!item.tnt&&!item.taken&&item.x>=ship.x-30),
      get coins(){return coins;},get distance(){return distance;},get points(){return coins*10;}};
  }
  function canyon(route,difficulty,normalKnots=0,collection=null){
    const finish=route.goal[0],start=route.start[0],base=route.height/2;
    const shift=(x,a,b,amount)=>{
      const t=clamp((x-a)/(b-a),0,1);
      return amount*t*t*(3-2*t);
    };
    function center(x){
      const d=x-start;
      if(collection)return collection.center(x);
      if(route.variant===1)return base+360*Math.sin(d*.0015)+135*Math.sin(d*.0032);
      if(route.variant===2)return base+160*Math.sin(d*.001)+shift(x,3850,4750,1250)-shift(x,6500,8200,820);
      if(route.variant===3)return base+180*Math.sin(d*.0012)-shift(x,3000,3800,1050)+shift(x,7200,8050,1450);
      return base+(260+difficulty*35)*Math.sin(d*.0008)+(45+difficulty*18)*Math.sin(d*.0022);
    }
    const slope=x=>(center(x+1)-center(x-1))/2;
    const zone=x=>route.slow?.find(z=>x>=z.from&&x<=z.to);
    const warning=x=>route.slow?.find(z=>x>=z.from-1400&&x<=z.to);
    function contour(x,side){
      if(collection)return collection.bank(x,side);
      const t=clamp((x-start)/(finish-start),0,1);
      const half=(450+([130,100,72][difficulty]-450)*t)*(route.variant?Math.hypot(1,slope(x)):1);
      return center(x)+side*half;
    }
    const step=16;
    const banks=[-1,1].map(side=>({edge:side<0?0:route.height,points:Array.from({length:Math.ceil(route.width/step)+1},(_,i)=>{
      const x=Math.min(route.width,i*step);return [x,contour(x,side)];
    })}));
    function bank(x,side){
      const points=banks[side<0?0:1].points;
      const i=clamp(Math.floor(x/step),0,points.length-2),a=points[i],b=points[i+1];
      return a[1]+(b[1]-a[1])*clamp((x-a[0])/(b[0]-a[0]),0,1);
    }
    function paint(c,view,simple=false){
      // Reuse the same bank coordinates for navigation and scenery.
      const left=Math.max(0,view.x-80),right=Math.min(route.width,view.x+view.width+80);
      for(const side of [-1,1]){
        const edge=side<0?0:route.height;
        const points=[];
        for(let x=Math.floor(left/step)*step;x<right;x+=step)points.push([x,bank(x,side)]);
        points.push([right,bank(right,side)]);
        const trace=(offset=0)=>{
          c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y+offset*side):c.moveTo(x,y+offset*side));
        };
        trace();c.lineTo(right,edge);c.lineTo(left,edge);c.closePath();
        c.fillStyle=simple?'#9c8d70':'#806b55';c.fill();
        if(!simple){
          for(const [offset,width,color] of [[115,180,'#a08b69'],[65,85,'#bda17c'],[25,37,'#d7c09a'],[3,7,'#e1d6b3'],[-8,10,'#7fd0bf55']]){
            trace(offset);c.lineWidth=width;c.strokeStyle=color;c.stroke();
          }
          for(let x=Math.ceil(left/74)*74;x<right;x+=74){
            const y=bank(x,side)+side*(47+Math.sin(x*.024)*15);
            c.fillStyle='#594d3d88';c.beginPath();c.ellipse(x,y,20+10*Math.sin(x),10,Math.sin(x*.01),0,Math.PI*2);c.fill();
            c.fillStyle='#d9bb8a55';c.beginPath();c.ellipse(x-4,y-side*4,15,5,0,0,Math.PI*2);c.fill();
          }
        }
      }
      if(collection){collection.paint(c,view,simple);return;}
      c.strokeStyle='#ffe184';c.lineWidth=simple?24:5;c.setLineDash(simple?[]:[12,9]);
      c.beginPath();c.moveTo(finish,bank(finish,-1));c.lineTo(finish,bank(finish,1));c.stroke();c.setLineDash([]);
      for(const z of route.slow??[]){
        const x=z.from-900,y=center(x);
        c.save();c.translate(x,y);
        c.fillStyle='#ffcf73';c.strokeStyle='#533c24';c.lineWidth=simple?12:3;
        const size=simple?65:26;
        c.beginPath();c.moveTo(0,-size);c.lineTo(size,size*.8);c.lineTo(-size,size*.8);c.closePath();c.fill();c.stroke();
        c.fillStyle='#463019';c.font='bold '+(simple?38:18)+'px system-ui';c.textAlign='center';c.fillText('!',0,size*.48);
        if(!simple){c.fillStyle='#fff0bb';c.strokeStyle='#173944';c.lineWidth=4;c.font='bold 20px system-ui';
          c.strokeText('KURVE · '+(z.limit*normalKnots).toLocaleString('de-DE',{maximumFractionDigits:1})+' kn',0,size+22);c.fillText('KURVE · '+Math.round(z.limit*100)+' %',0,size+22);}
        c.restore();
      }
    }
    function collision(poly){
      let collision=null;
      for(const [x,y] of poly)for(const side of [-1,1]){
        const depth=side*(y-bank(x,side));
        if(depth<=0||collision&&collision.depth>=depth)continue;
        const slope=(bank(x+1,side)-bank(x-1,side))/2;
        const length=Math.hypot(slope,1);
        collision={nx:side*slope/length,ny:-side/length,depth:depth/length};
      }
      return collision;
    }
    return {center,bank,banks,paint,collision,slope,zone,warning};
  }
  function paintMap(c,route,view,preview,pro=false,paintSurface){
    const {x,y,width,height}=view;
    c.fillStyle='#206c7c';c.fillRect(x,y,width,height);
    const step=170;
    c.strokeStyle='#a1e5d923';c.lineWidth=5;
    if(preview)for(let wy=Math.max(50,Math.floor(y/step)*step);wy<Math.min(route.height,y+height+step);wy+=step){
      for(let wx=Math.max(50,Math.floor(x/step)*step);wx<Math.min(route.width,x+width+step);wx+=step){
        const offset=Math.sin(wx*.013+wy*.008)*24;
        c.beginPath();c.moveTo(wx,wy+offset);c.quadraticCurveTo(wx+step*.25,wy+offset-12,wx+step*.5,wy+offset);c.stroke();
      }
    }
    if(pro)for(const [cx,cy,r] of waveZones(route)){
      if(cx+r<x||cx-r>x+width||cy+r<y||cy-r>y+height)continue;
      const gradient=c.createRadialGradient(cx,cy,r*.67,cx,cy,r);
      gradient.addColorStop(0,'#082b4a');gradient.addColorStop(1,'#082b4a00');
      c.fillStyle=gradient;c.fillRect(cx-r,cy-r,r*2,r*2);
    }
    paintSurface?.(view);
    c.fillStyle='#9baf83';
    c.fillRect(0,0,route.width,24);c.fillRect(0,route.height-24,route.width,24);
    c.fillRect(0,0,24,route.height);c.fillRect(route.width-24,0,24,route.height);
    if(preview){
      c.strokeStyle='#d6f1dc99';c.lineWidth=9;c.setLineDash([35,26]);
      c.beginPath();c.moveTo(...route.start);c.lineTo(...route.goal);c.stroke();c.setLineDash([]);
    }
    for(const obstacle of route.obstacles){
      const [ox,oy,r]=obstacle;
      if(ox+r+25>=x&&ox-r-25<=x+width&&oy+r+25>=y&&oy-r-25<=y+height)island(c,obstacle);
    }
    const radius=preview?140:100;
    if(!route.chase&&!route.coinRun){
      marker(c,route.start,'START',false,radius);
      marker(c,route.goal,'ZIEL',true,radius);
    }
  }
  function overview(canvas,route,difficulty=0){
    const c=canvas.getContext('2d'),scale=canvas.width/route.width;
    c.save();c.scale(scale,scale);
    const view={x:0,y:0,width:route.width,height:route.height};
    paintMap(c,route,view,!route.chase&&!route.coinRun);
    if(route.chase||route.coinRun)canyon(route,difficulty,0,route.coinRun?coinChannel(route,boats[0],difficulty):null).paint(c,view,true);
    c.restore();
  }
  function create(index,type,difficulty=0,timeTrial=false,previous=null){
    const route=routes[index];
    // Race courses have their own map scale, applied to rivals as well.
    const factor=route.sea?1.5:2;
    const courseModel=m=>({...m,sceneScale:factor,length:m.length*factor,width:m.width*factor});
    type=courseModel(type);
    const zones=waveZones(route);
    const collection=route.coinRun?coinChannel(route,type,difficulty,previous):null;
    const course=route.chase||collection?canyon(route,difficulty,type.glider?52:type.offshore?48:32,collection):null,obstacles=route.obstacles.map(Coast.island);
    const shores=obstacles.map((points,i)=>points.map((a,j)=>[a,points[(j+1)%points.length],route.obstacles[i].slice(0,2)]));
    const start={x:route.start[0],y:route.start[1],a:Math.atan2(route.goal[1]-route.start[1],route.goal[0]-route.start[0])};
    const rivalType={...courseModel(boats[1]),color:'#b8ee7b'};
    const leader=course&&!collection&&!timeTrial?{x:start.x+[300,380,460][difficulty],y:0,a:0,v:0,thrust:1}:null;
    const limit=[520,350,240][difficulty];
    if(course){
      start.y=course.center(start.x);start.a=Math.atan2(course.center(start.x+1)-start.y,1);
      if(leader)leader.y=course.center(leader.x);
    }
    const distance=ship=>course?Math.max(0,route.goal[0]-ship.x):Math.hypot(ship.x-route.goal[0],ship.y-route.goal[1]);
    function gap(ship){return leader&&leader.x>ship.x?Math.hypot(leader.x-ship.x,leader.y-ship.y):0;}
    let penalty=0;
    function tick(seconds,ship){
      const currentZone=course?.zone(ship?.x);
      if(timeTrial&&currentZone&&ship){
        penalty+=seconds*Math.max(0,Math.abs(ship.v)/type.max-currentZone.limit)*3;
      }
      if(!leader)return;
      // Continue measuring the rival's progress beyond the finish so waiting cannot win.
      const baseRatio=[.61,.68,.73][difficulty]-(type.glider?.04:0)-(route.variant?.05:0);
      const slow=course.zone(leader.x);
      const ratio=slow?Math.min(baseRatio,slow.limit*.85):baseRatio;
      const speed=type.max*ratio*57;
      const slope=(course.center(leader.x+1)-course.center(leader.x-1))/2;
      leader.x+=speed*seconds/Math.hypot(1,slope);
      leader.y=course.center(leader.x);
      leader.a=Math.atan2(slope,1);
      leader.v=speed/57;
    }
    return {collection,channelCenter:course?.center,route,type,start,distance,chase:!!leader,timeTrial:!!route.chase&&timeTrial,leader,limit,gap,tick,shorelines:obstacles,banks:course?.banks,shoreBank:course?.bank,
      get penalty(){return penalty;},
      slowLimit:x=>course?.zone(x)?.limit,warning:x=>course?.warning(x),
      overview(c){
        if(course){
          course.paint(c,{x:0,y:0,width:route.width,height:route.height},true);
          if(leader){c.fillStyle='#b8ee7b';c.beginPath();c.arc(Math.min(leader.x,route.width),leader.y,route.width*.009,0,Math.PI*2);c.fill();}
          return;
        }
        c.fillStyle='#98ad72';
        for(const points of obstacles){
          c.beginPath();for(const p of points)c.lineTo(...p);c.closePath();c.fill();
        }
        for(const [point,color] of [[route.start,'#75e9ab'],[route.goal,'#ffe184']]){
          c.fillStyle=color;c.beginPath();c.arc(...point,route.width*.012,0,Math.PI*2);c.fill();
        }
      },
      difficulty,waveAt:(x,y)=>course?0:difficulty===2?Math.min(1,.32+waveAt(zones,x,y)*1.2):0,
      hull:()=>hull(type),
      collision(poly,contact){
        for(const [x,y] of poly){
          if(x<24)return {nx:1,ny:0,depth:24-x};
          if(x>route.width-24)return {nx:-1,ny:0,depth:x-route.width+24};
          if(y<24)return {nx:0,ny:1,depth:24-y};
          if(y>route.height-24)return {nx:0,ny:-1,depth:y-route.height+24};
        }
        for(let i=0;i<shores.length;i++){
          const [x,y,r]=route.obstacles[i];
          if(Math.hypot(poly[0][0]-x,poly[0][1]-y)>r+type.length*1.5)continue;
          for(const triangle of shores[i]){const hit=contact(poly,triangle);if(hit)return hit;}
        }
        if(course)return course.collision(poly);
        return null;
      },
      draw(c,ship,view,drawWake,victory,drawArmament,sinking=0,lighting,paintSurface){
        const scale=960/view.width;
        const angle=view.angle??0,cos=Math.cos(angle),sin=Math.sin(angle);
        const cx=view.x+view.width/2,cy=view.y+view.height/2;
        const bounds=angle?{
          width:Math.abs(cos)*view.width+Math.abs(sin)*view.height,
          height:Math.abs(sin)*view.width+Math.abs(cos)*view.height
        }:view;
        if(angle){bounds.x=cx-bounds.width/2;bounds.y=cy-bounds.height/2;}
        c.save();c.translate(480,300);c.scale(scale,scale);c.rotate(angle);c.translate(-cx,-cy);
        if(view.heading){
          MapEdges.outside(c,view,route.width,route.height,course?{water:'#206c7c',bank:course.bank,land:'#806b55',cliff:true}:{water:'#206c7c'});
          c.save();c.beginPath();c.rect(0,0,route.width,route.height);c.clip();
        }
        paintMap(c,route,bounds,false,!course&&difficulty===2,paintSurface);
        Luxury.waterMotion(c,view,ship.waveTime??0);
        if(course){
          course.paint(c,bounds);
          if(leader&&leader.x<route.width){
            Luxury.updatePitch(leader,rivalType.length,type.max,ship.waveTime??0);
            Luxury.foam(c,leader,rivalType.length,ship.waveTime??0);
            Luxury.bowWave(c,leader,rivalType.length,ship.waveTime??0);
            drawBoat(c,leader,rivalType);
            c.fillStyle='#dfffaf';c.font='bold 18px system-ui';c.textAlign='center';c.fillText('VERFOLGTES BOOT',leader.x,leader.y-35);
          }
        }
        drawWake();
        collection?.effects(c,ship.waveTime??0);
        c.save();
        c.translate(ship.x,ship.y);c.rotate(sinking*.42);c.scale(1-sinking*.35,1-sinking*.65);c.translate(-ship.x,-ship.y);
        c.globalAlpha*=1-sinking;
        drawBoat(c,ship,type,ship.lift??0);
        BoatCrew.atAnchor(c,ship,type.length);
        drawArmament?.();
        c.restore();
        if(view.heading){c.restore();MapEdges.boundary(c,view,route.width,route.height,24);}
        if(lighting){
          if(lighting.dark<.5)Wildlife.birds(c,view,ship.waveTime??0,0);
          Daylight.shade(c,view,lighting,ship,type.length,Marinas.headlightQuality(type));
          Hulls.illuminate(c);
          if(leader&&leader.x<route.width)Daylight.boat(c,leader,rivalType.length,lighting,false,1,0,()=>drawBoat(c,leader,rivalType),hull(rivalType));
          Daylight.boat(c,ship,type.length,lighting,!!ship.anchor,1,0,()=>drawBoat(c,ship,type,ship.lift??0),hull(type),0,Marinas.headlightQuality(type));
        }
        c.restore();
        const project=(x,y)=>[480+((x-cx)*cos-(y-cy)*sin)*scale,300+((x-cx)*sin+(y-cy)*cos)*scale];
        const [sx,sy]=project(ship.x,ship.y);
        const target=collection?collection.nextExit(ship):leader&&leader.x<route.goal[0]?[leader.x,leader.y]:course?[route.goal[0],course.center(route.goal[0])]:route.goal;
        const [gx,gy]=project(...target);
        if(!victory&&(gx<58||gx>902||gy<72||gy>528)){
          // Intersect the actual screen edge with the bearing from the boat.
          const dx=gx-sx,dy=gy-sy,originX=clamp(sx,70,890),originY=clamp(sy,84,516);
          const k=Math.min(dx>0?(890-originX)/dx:dx<0?(70-originX)/dx:Infinity,
            dy>0?(516-originY)/dy:dy<0?(84-originY)/dy:Infinity);
          const px=originX+dx*k,py=originY+dy*k;
          c.save();c.translate(px,py);c.rotate(Math.atan2(dy,dx));
          c.fillStyle='#ffe28b';c.strokeStyle='#173e4c';c.lineWidth=3;
          c.beginPath();c.moveTo(20,0);c.lineTo(-13,-12);c.lineTo(-7,0);c.lineTo(-13,12);c.closePath();c.fill();c.stroke();c.restore();
          c.font='bold 14px system-ui';c.textAlign='center';c.fillStyle='#fff4c9';
          const text=collection?'AUSFAHRT':leader&&leader.x<route.goal[0]?'BOOT':'ZIEL';
          c.strokeStyle='#173e4c';c.lineWidth=4;c.strokeText(text,px,py-18);c.fillText(text,px,py-18);
        }
        if(collection&&!victory){
          const coin=collection.nextCoin(ship);
          if(coin){
            const [px,py]=project(coin.x,coin.y);
            if(px<45||px>915||py<55||py>545){
              const dx=px-480,dy=py-300,k=Math.min(430/Math.max(1,Math.abs(dx)),240/Math.max(1,Math.abs(dy)));
              c.save();c.translate(480+dx*k,300+dy*k);c.fillStyle='#ffd451';c.strokeStyle='#594013';c.lineWidth=3;
              c.beginPath();c.arc(0,0,12,0,Math.PI*2);c.fill();c.stroke();c.fillStyle='#fff7bd';c.font='bold 14px system-ui';c.textAlign='center';c.fillText('✦',0,5);c.restore();
            }
          }
          const [px,py]=project(route.goal[0]-200,course.center(route.goal[0]-200));
          if(px>0&&px<960&&py>0&&py<600){c.fillStyle='#d9ffe9';c.font='bold 32px system-ui';c.fillText('➜',px,py);}
        }
        if(victory){
          c.fillStyle='#103947e8';c.fillRect(315,258,330,84);
          c.font='bold 30px system-ui';c.textAlign='center';c.fillStyle='#ffe899';c.fillText(collection?'Münzen gesichert!':'Ziel erreicht!',480,308);
        }
      }
    };
  }
  async function raceApi(data,method='GET'){
    const url='/api/canyon-race'+(method==='GET'?'?'+new URLSearchParams(data):'');
    const res=await fetch(url,method==='GET'?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
    const result=await res.json();
    if(!res.ok)throw Error(result.error||'Bestzeiten sind gerade nicht erreichbar.');
    return result;
  }
  function showTimes(list,times){
    list.replaceChildren();
    if(!times?.length){const row=document.createElement('li');row.textContent='Noch keine Bestzeit.';list.append(row);return;}
    for(const entry of times){
      const row=document.createElement('li');
      const name=entry.name.charAt(0).toUpperCase()+entry.name.slice(1);
      row.textContent=name+' · '+(entry.millis/1000).toFixed(2).replace('.',',')+' s · '+entry.boat;
      list.append(row);
    }
  }
  function choose(parent,onStart,getDifficulty=()=>0){
    const dialog=document.querySelector('#speed-dialog'),grid=dialog.querySelector('.fleet-grid');
    let index=0,selected=0;
    function open(routeIndex,typeIndex=0,callback=onStart,trial=false){
      index=routeIndex;selected=(!routes[index].sea&&boats[typeIndex].yacht&&boats[typeIndex].yacht!=='taxi'||routes[index].coinRun&&(boats[typeIndex].armed||boats[typeIndex].yacht))?0:typeIndex;
      dialog.querySelector('h2').textContent=routes[index].name;
      const chase=routes[index].chase,collection=routes[index].coinRun;
      const mode=dialog.querySelector('#chase-mode'),ranking=dialog.querySelector('#race-ranking');
      const difficulty=dialog.querySelector('#chase-difficulty');
      difficulty.parentElement.hidden=!chase&&!collection;
      mode.parentElement.hidden=!chase;
      mode.value=trial?'time':'chase';
      difficulty.selectedIndex=getDifficulty();
      const previewMap=()=>overview(dialog.querySelector('#speed-map'),routes[index],difficulty.selectedIndex);
      const refreshRanking=async()=>{
        const timeTrial=chase&&mode.value==='time';
        ranking.hidden=!timeTrial;
        dialog.querySelector('#speed-description').textContent=collection?
          (difficulty.selectedIndex===0?'Einsteiger: Automatisches Gas, selbst lenken. Vier Münzen pro Reihe, je zwei Goldmünzen wert. Eine Goldmünze pro 2 km. Nach den ersten sechs Sekunden gilt 65 % Mindesttempo. Ab dem letzten Drittel Vollgas.':'Geübt: Lange Münzreihen und eine gestrichelte Orientierungslinie. Profi: kurze Reihen und mehr TNT. Halte mindestens 45 % Tempo. Jede Münze zählt fünf.')+' TNT kostet 25 % deines Vorrats. Fahre durch ein grünes Ausfahrtstor, um Münzen zu sichern. Jeder Kanal ist neu.':routes[index].sea?
          'Ziehe zum Drehen der Kamera. Bei „3D · Crew 1:1“ stehen zwei Personen mit 1,80 m und 1,68 m Körpergröße am Steuerstand.':timeTrial?
          'Fahre diese Schlucht ohne Gegner auf Bestzeit. Je schneller, desto mehr Goldmünzen. Zu hohes Tempo in Langsamfahrstellen kostet Strafzeit.':chase?
          'Hole das grüne Computerboot ein. Die Schlucht wird enger. Am Ziel muss der Abstand im grünen Bereich liegen.':
          'Wähle dein Boot. Nach dem Start folgt die vergrößerte Karte deinem Boot. Der gelbe Pfeil zeigt Richtung Ziel.';
        if(!timeTrial)return;
        const status=dialog.querySelector('#race-ranking-status'),list=dialog.querySelector('#race-list');
        const track=routes[index].variant,d=difficulty.selectedIndex;
        list.replaceChildren();status.textContent='Bestzeiten werden geladen …';
        try{
          const result=await raceApi({track,difficulty:d});
          if(!dialog.open||mode.value!=='time'||routes[index].variant!==track||difficulty.selectedIndex!==d)return;
          showTimes(list,result.times);status.textContent='';
        }catch(e){if(dialog.open)status.textContent=e.message;}
      };
      difficulty.onchange=()=>{previewMap();refreshRanking();if(collection)populate();};
      mode.onchange=()=>{refreshRanking();populate();};
      previewMap();
      let state={boats:[]};
      const start=dialog.querySelector('#speed-start');
      const shop=dialog.querySelector('.premium-shop');
      shop.hidden=!routes[index].sea;
      shop.open=false;
      shop.querySelector('.premium-status').textContent='';
      const locked=type=>!!type.purchase&&!Marinas.unlocked(type.purchase,state);
      function populate(){
        const beginner=collection&&difficulty.selectedIndex===0;
        const timeTrial=chase&&mode.value==='time';
        if(beginner||timeTrial&&selected>=3)selected=0;
        grid.hidden=beginner;
        const isLocked=locked(boats[selected]);
        Marinas.catalogDetails(dialog.querySelector('.catalog-selection'),boats[selected],isLocked,state);
        Marinas.catalogAction(start,boats[selected],state,isLocked,'Fahrt starten');
        grid.replaceChildren();
        if(!beginner)boats.forEach((type,i)=>{
          if(timeTrial&&i>=3||!routes[index].sea&&type.yacht&&type.yacht!=='taxi'||collection&&(type.armed||type.yacht))return;
          grid.append(Marinas.catalogCard(type,i===selected,locked(type),()=>{selected=i;populate();}));
        });
        if(routes[index].sea)Marinas.renderShop(dialog,state,updateShop,boats.filter(b=>b.purchase).map(b=>b.purchase));
      }
      function updateShop(result,model){
        if(!dialog.open||start.onclick!==session)return;
        if(result){state=result;const purchased=boats.findIndex(b=>b.yacht===model[0]);if(purchased>=0)selected=purchased;}
        populate();
      }
      populate();
      start.onclick=()=>{
        if(locked(boats[selected])){Marinas.buyCatalogBoat(dialog,boats[selected],state,updateShop);return;}
        dialog.close();if(parent.open)parent.close();callback({index,auto:index===0&&window.confirm('Mit Autopilot starten? OK = Autopilot · Abbrechen = selbst fahren'),type:boats[selected],difficulty:chase||collection?difficulty.selectedIndex:undefined,timeTrial:chase&&mode.value==='time'});
      };
      const session=start.onclick;
      dialog.showModal();dialog.scrollTop=0;refreshRanking();
      if(routes[index].sea){
        const name=CaptainProfile.currentName();
        Marinas.api(undefined,name).then(result=>{
          if(dialog.open&&start.onclick===session&&name===CaptainProfile.currentName()){state=result;populate();}
        }).catch(()=>{if(start.onclick===session)dialog.querySelector('#speed-description').textContent='Flotte offline · Kaufboote derzeit gesperrt.';});
      }
    }
    const heading=document.createElement('h3');heading.textContent='Speedboot';parent.append(heading);
    routes.forEach((route,i)=>{
      const b=document.createElement('button'),detail=document.createElement('small');
      b.textContent=route.name;detail.textContent=route.coinRun?'Zufallskanal · Münzen sammeln und in Ausfahrtbuchten sichern':route.sea?'Offenes Meer · 3D-Kameras & Drohne':route.chase?['Verfolgung oder Zeitfahrt','Kurvenreicher Fluss','Enge Kurve mit Warnschild','Zwei enge Kurven mit Warnschildern'][route.variant]:['Lange Gerade mit Inseln','Weite Inselpassage','Längste Strecke · Riffe'][i];
      if(i===0)b.insertAdjacentHTML('beforeend',' <span class="auto-badge">Demo</span>');
      if(route.sea)detail.textContent+=' · 3D mit Crew 1:1 – Liberty 25, Shadow 900 und Tecnomar 63';
      b.append(detail);b.onclick=()=>open(i);parent.append(b);
    });
    return open;
  }
  return {create,choose,boats,routes,angleDiff,clamp,hull,drawBoat,raceApi,showTimes};
})();
