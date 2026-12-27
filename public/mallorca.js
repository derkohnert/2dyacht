// North up. The bays and harbour entrances are widened for the game's hull scale.
const Mallorca=(()=>{
  const width=4800,height=3000,offsetX=960,offsetY=600;
  const islandWidth=2880,islandHeight=1800;
  // Sparse rocks sit in open water, well away from every harbour approach.
  const reefs=[[390,620,19],[630,2030,23],[1830,2700,18],[3180,2750,21],
    [4380,2110,20],[4240,720,22],[2850,260,17],[1180,300,18]];
  const reefWalls=reefs.map(([x,y,r])=>Array.from({length:8},(_,i)=>{
    const a=i*Math.PI/4;return [x+Math.cos(a)*r,y+Math.sin(a)*r*.75];
  }));
  function drawReefs(c,overview=false){
    for(let i=0;i<reefs.length;i++){
      const [x,y,r]=reefs[i];
      c.beginPath();c.ellipse(x,y,r*1.7,r*1.25,0,0,Math.PI*2);
      c.fillStyle=overview?'#79cfc1':'#92e8d677';c.fill();
      path(c,reefWalls[i]);c.fillStyle='#777b6e';c.fill();
      c.lineWidth=2;c.strokeStyle='#e2f5e1';c.stroke();
      if(!overview){
        c.beginPath();c.ellipse(x-r*.18,y-r*.25,r*.4,r*.2,-.25,0,Math.PI*2);
        c.fillStyle='#c9c4a4';c.fill();
      }
    }
  }
  const coast=[
    [447,924],[481,862],[534,824],[601,796],[638,748],[696,736],[740,685],[800,683],
    [842,632],[910,623],[960,576],[1004,571],[1020,524],[1050,540],[1085,498],
    [1144,478],[1163,439],[1240,408],[1288,367],[1313,383],[1357,359],[1385,298],
    [1458,289],[1509,232],[1558,254],[1606,193],[1632,212],[1710,181],[1810,139],
    [1846,148],[1797,205],[1730,221],[1705,250],[1620,279],[1647,330],[1702,358],
    [1771,336],[1844,288],[1891,303],[1857,362],[1801,386],[1788,438],[1754,483],
    [1756,548],[1818,598],[1910,626],[1990,602],[2074,558],[2088,501],[2138,539],
    [2144,594],[2198,616],[2215,665],[2277,676],[2304,724],[2360,735],[2398,780],
    [2342,794],[2296,852],[2253,864],[2240,931],[2193,973],[2210,1003],[2145,1025],
    [2080,1082],[2094,1114],[2011,1164],[1979,1232],[1922,1255],[1915,1317],
    [1837,1356],[1862,1385],[1804,1410],[1766,1484],[1679,1527],[1634,1584],
    [1555,1638],[1492,1591],[1458,1602],[1442,1549],[1388,1521],[1370,1482],
    [1296,1456],[1210,1458],[1116,1432],[1060,1385],[1076,1320],[1101,1276],
    [1122,1190],[1149,1139],[1101,1091],[1043,1050],[977,1002],[937,996],[896,1024],
    [879,1078],[818,1094],[763,1131],[760,1188],[723,1241],[685,1196],[629,1201],
    [647,1142],[599,1119],[571,1060],[533,1073],[505,1038],[481,1024],[473,980],[434,965]
  ];
  const dragonera=[[335,974],[347,905],[403,842],[381,905]];
  // Quay root on the shoreline, outward bearing in degrees.
  const ports=[
    ['Palma',937,996,90],['Port d’Andratx',505,1038,145],
    ['Port de Sóller',1050,540,-117],['Port de Pollença',1620,279,9],
    ['Port d’Alcúdia',1788,438,21],['Porto Cristo',2080,1082,32],
    ['Cala d’Or',1837,1356,40],['Colònia de Sant Jordi',1442,1549,140]
  ].map(([name,x,y,angle])=>{
    const a=angle*Math.PI/180,u=Math.cos(a),v=Math.sin(a);
    const point=(d,w)=>[x+d*u-w*v,y+d*v+w*u];
    const [cx,cy]=point(84,0);
    return {name,x:cx,y:cy,point,quay:[point(-10,-7),point(42,-7),point(42,7),point(-10,7)]};
  });
  const towns=[
    ['Palma',971,927,95],['Andratx',565,953,31],['Sóller',1092,607,38],
    ['Pollença',1544,347,34],['Alcúdia',1730,410,27],['Porto Cristo',2017,1060,32],
    ['Cala d’Or',1790,1322,30],['Ses Salines',1508,1509,35],['Inca',1402,620,50],
    ['Manacor',1812,990,56],['Artà',2101,758,35],['Deià',976,653,20],
    ['Valldemossa',870,741,26],['Llucmajor',1320,1094,39],['Santanyí',1653,1371,32],
    ['Cala Ratjada',2290,760,25],['Magaluf',726,1123,26],['Can Picafort',1860,667,25]
  ];
  const lights={
    Morgen:['#ffa36530','#ffcf8330','#fff2c2'],
    Mittag:['#007cad19','#ffffdc05','#fff'],
    Abend:['#cc4e5057','#74224766','#ffcd74'],
    Nacht:['#001438c9','#051641c9','#ffdb83']
  };
  function path(c,points,closed=true){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    if(closed)c.closePath();
  }
  function label(c,text,x,y,size,color='#fff',align='center'){
    c.font='bold '+size+'px system-ui';c.textAlign=align;c.textBaseline='middle';
    c.lineJoin='round';c.lineWidth=size*.28;c.strokeStyle='#092f40ed';
    c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y);
  }
  function terrain(light){
    const map=document.createElement('canvas');map.width=islandWidth;map.height=islandHeight;
    const c=map.getContext('2d'),[,shade,glow]=lights[light];
    map.light=light;
    let seed=873;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    c.lineJoin='round';
    for(const island of [coast,dragonera]){
      path(c,island);
      for(const [w,color] of [[85,'#46ffe52f'],[40,'#68ffde55'],[15,'#f8e3ac']]){
        c.lineWidth=w;c.strokeStyle=color;c.stroke();
      }
      c.fillStyle='#a5af69';c.fill();
    }
    c.save();path(c,coast);c.clip();
    for(let i=0;i<3200;i++){
      const x=rand()*islandWidth,y=rand()*islandHeight;
      c.save();c.translate(x,y);c.rotate(Math.sin(x*.01)*.6);
      c.fillStyle=['#d5b771','#eaca87','#7e9956','#729447','#b8bd73'][i%5];
      c.fillRect(0,0,20+rand()*55,14+rand()*30);c.restore();
    }
    // Tramuntana ridge and the smaller eastern hills.
    for(let i=0;i<640;i++){
      const x=400+rand()*1850,y=x<1720?1260-x*.59+rand()*165:3100-x*1.05+rand()*128;
      const r=20+rand()*58,g=c.createRadialGradient(x-12,y-12,2,x,y,r);
      g.addColorStop(0,'#c7be98');g.addColorStop(.52,'#648454');g.addColorStop(1,'#33574300');
      c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
    }
    for(const route of [[1,16,0,12,11,2],[0,8,3,4,17,10,15],[0,9,5],[0,13,7,14,6,9,10],[2,8,9,14]]){
      path(c,route.map(i=>towns[i].slice(1)),false);c.lineWidth=4;c.strokeStyle='#f9deaa';c.stroke();
    }
    const windows=[];
    for(const [,x,y,r] of towns){
      for(let i=0;i<r*2;i++){
        const a=rand()*Math.PI*2,d=Math.sqrt(rand())*r;
        const X=x+d*Math.cos(a),Y=y+d*Math.sin(a);
        c.save();c.translate(X,Y);c.rotate(Math.sin(x)*.6);
        c.fillStyle='#70573c';c.fillRect(2,3,11,8);
        c.fillStyle='#fff0ce';c.fillRect(0,0,11,8);
        c.fillStyle=i%3?'#cd7043':'#ecaa75';c.fillRect(1,1,9,5);
        c.fillStyle='#ffcb9c';c.fillRect(1,2,9,1);
        c.restore();if(i%3===0)windows.push([X,Y]);
      }
    }
    c.restore();
    for(const {quay,point} of ports){
      path(c,quay);c.fillStyle='#b9804c';c.fill();c.strokeStyle='#654127';c.lineWidth=2;c.stroke();
      for(let i=0;i<42;i+=6){path(c,[point(i,-6),point(i,6)],false);c.stroke();}
    }
    c.save();path(c,coast);c.clip();c.fillStyle=shade;c.fillRect(0,0,islandWidth,islandHeight);c.restore();
    if(light==='Nacht'||light==='Abend'){
      c.fillStyle=glow;c.shadowBlur=7;c.shadowColor='#ffad39';
      for(const [x,y] of windows)c.fillRect(x,y,3,2);
      for(const {point} of ports)for(const d of [0,20,40])c.fillRect(...point(d,0),5,5);
    }
    return map;
  }

  function chart(c,map,overview,visited){
    const [water,shade]=lights[map.light];
    c.fillStyle=water;c.fillRect(0,0,width,height);
    c.fillStyle=shade;c.fillRect(0,0,width,height);
    c.drawImage(map,offsetX,offsetY);
    c.save();c.translate(offsetX,offsetY);
    const size=overview?34:17;
    for(const [text,x,y,angle] of [
      ['Serra de Tramuntana',1270,486,-.42],['Pla de Mallorca',1510,862,0],
      ['Llevant',2010,901,-.35],['Migjorn',1490,1260,0],['Cap de Formentor',1965,100,0],
      ['Sa Dragonera',251,805,0],['Cap de ses Salines',1690,1694,0]
    ]){
      c.save();c.translate(x,y);c.rotate(angle);
      label(c,text,0,0,size,'#ffeebc');c.restore();
    }
    if(!overview){
      for(const [name,x,y] of towns)if(name!=='Palma')label(c,name,x,y,15);
      label(c,'La Seu',979,971,16,'#ffe39e');
      label(c,'Hotel La Residencia · El Olivo',983,678,14,'#ffe39e');
      label(c,'Badia de Palma',969,1220,17,'#b3f8ff');
      label(c,'Badia d’Alcúdia',1992,474,17,'#b3f8ff');
    }else{
      label(c,'MALLORCA',1430,951,59);
      label(c,'Inca',1402,620,32);label(c,'Manacor',1812,990,32);
    }
    for(const p of ports){
      const {x,y,name}=p,done=visited?.has(p),color=done?'#71ffbd':'#ffe184';
      c.beginPath();c.arc(x,y,34,0,Math.PI*2);c.fillStyle='#06384a70';c.fill();
      c.strokeStyle=color;c.lineWidth=overview?7:3;c.stroke();
      const side=name==='Port de Sóller'||x<800?-1:x>1600||name==='Palma'?1:0;
      label(c,(done?'✓ ':'')+name,x+side*48,y+(side?0:overview?64:52),size,color,side===1?'left':side?'right':'center');
    }
    c.restore();
    drawReefs(c,overview);
  }
  // Narrow convex strips allow collision checks along the concave coast.
  const walls=ports.map(p=>p.quay);
  for(const island of [coast,dragonera])island.forEach(([x,y],i)=>{
    const [X,Y]=island[(i+1)%island.length],k=4/Math.hypot(X-x,Y-y),u=(y-Y)*k,v=(X-x)*k;
    walls.push([[x+u,y+v],[X+u,Y+v],[X-u,Y-v],[x-u,y-v]]);
  });
  function create({light,model=Marinas.fleet[0],size=1,speedboat}){
    const map=terrain(light),visited=new Set();
    // Keep the largest hulls within the island chart's harbour rings.
    const length=speedboat?.length??model[3],scale=size*(length>56?(56+(length-56)*.65)/length:1);
    const type=speedboat?['speed',speedboat.name,speedboat.category,length,speedboat.turn,speedboat.color]:[...model];
    type[3]*=scale;
    const outline=(speedboat?Speedboats.hull(speedboat):Marinas.hullFor(model)).map(([x,y])=>[x*scale,y*scale]);
    const topSpeed=3.3*Math.sqrt(type[4]/1.15);
    // Shipping routes around the island and across the Bay of Palma.
    const routes=[
      [[260,550],[760,340],[1250,220],[1850,15],[2360,310],[2600,650],[2520,1100],[2150,1530],[1740,1780],[1150,1720],[640,1470],[250,1240],[160,850]],
      [[350,1400],[760,1370],[950,1260],[1000,1390],[910,1510],[610,1540]]
    ].map(route=>route.map(([x,y])=>[x+offsetX,y+offsetY]));
    function vessel(type,route,index,fraction,speed){
      const [x,y]=route[index],[X,Y]=route[(index+1)%route.length];
      return {type,drawType:[...type.slice(0,3),Math.min(56,type[3])+.65*Math.max(0,type[3]-56),...type.slice(4)],
        route,index,x:x+(X-x)*fraction,y:y+(Y-y)*fraction,a:Math.atan2(Y-y,X-x),speed};
    }
    const traffic=[
      vessel(Marinas.fleet[5],routes[0],1,.4,58),vessel(Marinas.fleet[10],routes[0],4,.3,44),
      vessel(Marinas.fleet[4],routes[0],6,.6,36),vessel(Marinas.fleet[7],routes[0],9,.4,48),
      vessel(Marinas.fleet[6],routes[0],11,.5,52),vessel(Marinas.fleet[8],routes[1],1,.7,68),
      vessel(Marinas.fleet[2],routes[1],4,.4,37)
    ];
    function moveTraffic(dt,ship){
      for(const v of traffic){
        const [x,y]=v.route[(v.index+1)%v.route.length],dx=x-v.x,dy=y-v.y,distance=Math.hypot(dx,dy);
        const angle=Math.atan2(dy,dx),turn=Speedboats.angleDiff(angle,v.a);
        v.a+=Speedboats.clamp(turn,-dt*1.6,dt*1.6);
        if(Math.abs(turn)>.15)continue;
        const step=Math.min(distance,v.speed*dt),nx=v.x+Math.cos(angle)*step,ny=v.y+Math.sin(angle)*step;
        if([ship,...traffic.filter(b=>b!==v)].some(b=>Math.hypot(nx-b.x,ny-b.y)<60&&Math.hypot(nx-b.x,ny-b.y)<Math.hypot(v.x-b.x,v.y-b.y)))continue;
        v.x=nx;v.y=ny;
        if(distance<=step)v.index=(v.index+1)%v.route.length;
      }
    }
    let docked=null,burst=null,near=null;
    const distance=(s,p)=>Math.hypot(s.x-offsetX-p.x,s.y-offsetY-p.y);
    const find=s=>ports.find(p=>distance(s,p)<=Math.max(34,type[3]*.56));
    return {
      name:'Mallorca',traffic,originalLength:model[3],light,topSpeed,turboSpeed:topSpeed*4.8/3.3,type,speedboat,width,height,zoom:5,start:{x:948+offsetX,y:1160+offsetY},guests:0,
      exterior:{water:'#26727b',tints:lights[light].slice(0,2)},
      hull:()=>outline,
      collision(player,contact){
        const [x,y]=player[0];
        for(const reef of reefWalls){
          if(Math.abs(x-reef[0][0])>100||Math.abs(y-reef[0][1])>100)continue;
          const hit=contact(player,reef);if(hit)return hit;
        }
        const local=player.map(([px,py])=>[px-offsetX,py-offsetY]);
        for(const wall of walls){
          if(Math.abs(x-offsetX-wall[0][0])>200||Math.abs(y-offsetY-wall[0][1])>200)continue;
          const hit=contact(local,wall);if(hit)return hit;
        }
        for(const v of traffic){
          if(Math.hypot(x-v.x,y-v.y)>100)continue;
          const cos=Math.cos(v.a),sin=Math.sin(v.a);
          const poly=Marinas.hullFor(v.drawType).map(([a,b])=>[v.x+a*cos-b*sin,v.y+a*sin+b*cos]);
          const hit=contact(player,poly);if(hit)return hit;
        }
      },
      tick(dt,ship,reward){
        moveTraffic(dt,ship);
        if(burst&&(burst.age+=dt)>1.6)burst=null;
        near=find(ship);
        if(docked&&distance(ship,docked)>Math.max(65,type[3]*.75)){docked=null;reward();}
      },
      inspectBoat(x,y,padding){
        const boat=Marinas.inspectTraffic(traffic,x,y,padding);
        return boat?{type:boat.type,status:'Unterwegs'}:null;
      },
      confirm(ship){
        const p=find(ship);
        if(!p)return 'Zum Anlegen in einen Hafenring fahren.';
        if(docked)return 'Schon angelegt · Weiterfahren';
        if(Math.hypot(ship.v,ship.sway)>.5)return 'Bitte erst abbremsen.';
        ship.v=ship.sway=ship.thrust=0;
        docked=p;burst={x:p.x+offsetX,y:p.y+offsetY,age:0};
        const complete=!visited.has(p)&&visited.size===ports.length-1;
        visited.add(p);
        return complete?'Alle Häfen besucht! Du kannst weiterfahren.':'Angelegt · '+p.name;
      },
      get task(){
        return (docked?'Ablegen':near?'Anlegen · '+near.name:'Häfen in beliebiger Reihenfolge')+' · '+visited.size+'/'+ports.length;
      },
      overview(c){
        c.save();c.translate(offsetX,offsetY);
        for(const island of [coast,dragonera]){
          path(c,island);c.fillStyle='#98ad72';c.fill();
        }
        for(const port of ports){
          c.fillStyle=visited.has(port)?'#75e9ab':'#ffe184';
          c.beginPath();c.arc(port.x,port.y,32,0,Math.PI*2);c.fill();
        }
        c.restore();drawReefs(c,true);
        for(const boat of traffic){c.fillStyle='#b8e4de';c.beginPath();c.arc(boat.x,boat.y,15,0,Math.PI*2);c.fill();}
      },
      draw(c,ship,time,overview,drawWake){
        chart(c,map,overview,visited);
        c.save();
        const water=new Path2D();water.rect(0,0,width,height);
        for(const island of [coast,dragonera]){
          island.forEach(([x,y],i)=>i?water.lineTo(x+offsetX,y+offsetY):water.moveTo(x+offsetX,y+offsetY));
          water.closePath();
        }
        c.clip(water,"evenodd");
        drawWake?.();
        for(const boat of traffic){
          Luxury.updatePitch(boat,boat.type[3],boat.speed/57,time);
          Luxury.foam(c,boat,boat.drawType[3],time);
          Luxury.bowWave(c,boat,boat.drawType[3],time);
        }
        c.restore();
        for(const boat of traffic){
          if(!Luxury.visible(boat.x,boat.y,boat.drawType[3]))continue;
          c.save();
          Luxury.rock(c,boat,ship,type[3],time);
          Marinas.boat(c,boat,boat.drawType);
          c.restore();
        }
        if(overview){
          c.beginPath();c.arc(ship.x,ship.y,29,0,Math.PI*2);
          c.strokeStyle='#fff';c.lineWidth=6;c.stroke();
        }
        if(speedboat){
          c.save();c.translate(ship.x,ship.y);c.scale(scale,scale);
          Speedboats.drawBoat(c,{...ship,x:0,y:0},speedboat,ship.lift??0);
          c.restore();
        }else Marinas.boat(c,ship,type);
        if(burst)Marinas.firework(c,burst);
      }
    };
  }
  const practiceMaps=[
    {name:'Freie See',detail:'Viel freies Wasser · 2 kleine Inseln',obstacles:[[790,320,120,95],[2650,1690,125,85]]},
    {name:'Ruhige Lagune',detail:'Geschützte Bucht · weite Fahrflächen',obstacles:[[1600,-30,1430,260],[2720,510,260,170],[470,1630,180,145]]},
    {name:'Inselbogen',detail:'Drei übersichtliche Inseln zum Umfahren',obstacles:[[850,610,175,145],[1660,1000,220,155],[2390,1420,170,135]]},
    {name:'Weite Flussmündung',detail:'Breite Wasserstraße · sanfte Ufer',obstacles:[[800,-80,1040,360],[2630,40,870,285],[1650,2050,1510,300],[2600,1370,110,80]]}
  ];
  const practiceWidth=3200,practiceHeight=2000;
  function practiceChart(c,index,light,overview=false){
    const [water,shade]=lights[light];c.fillStyle=water;c.fillRect(0,0,practiceWidth,practiceHeight);
    c.fillStyle=shade;c.fillRect(0,0,practiceWidth,practiceHeight);
    for(const [x,y,rx,ry] of practiceMaps[index].obstacles){
      for(const [padding,color] of [[22,'#95c9b8'],[0,'#e3cf9d'],[-12,'#8ba873']]){
        c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx+padding,ry+padding,0,0,Math.PI*2);c.fill();
      }
      if(!overview){
        for(let i=0;i<18;i++){
          const a=i*2.39996,r=.35+.33*(i%4)/3;
          c.fillStyle=i%2?'#4c8059':'#668d52';c.beginPath();
          c.arc(x+Math.cos(a)*rx*r,y+Math.sin(a)*ry*r,Math.min(rx,ry)*(.045+i%3*.009),0,Math.PI*2);c.fill();
        }
      }
    }
  }
  function createPractice({practice,light,model=Marinas.fleet[0],size=1,speedboat}){
    const map=practiceMaps[practice],length=speedboat?.length??model[3];
    const type=speedboat?['speed',speedboat.name,speedboat.category,length,speedboat.turn,speedboat.color]:[...model];
    type[3]*=size;
    const outline=(speedboat?Speedboats.hull(speedboat):Marinas.hullFor(model)).map(([x,y])=>[x*size,y*size]);
    const walls=map.obstacles.map(([x,y,rx,ry])=>Array.from({length:36},(_,i)=>{
      const a=i*Math.PI*2/36;return [x+Math.cos(a)*rx,y+Math.sin(a)*ry];
    }));
    const topSpeed=3.3*Math.sqrt(type[4]/1.15);
    return {
      name:map.name,practice:true,light,type,speedboat,originalLength:length,topSpeed,turboSpeed:topSpeed*4.8/3.3,
      width:practiceWidth,height:practiceHeight,zoom:practiceWidth/1200,start:{x:380,y:1000},
      traffic:[],guests:0,exterior:{water:'#26727b'},hull:()=>outline,
      collision(player,contact){for(const wall of walls){const hit=contact(player,wall);if(hit)return hit;}},
      tick(){},inspectBoat(){return null;},
      confirm(){return 'Freie Übungsfahrt · Du kannst jederzeit weiterfahren.';},
      get task(){return 'Freie Übungsfahrt · Boot ausprobieren';},
      overview(c){practiceChart(c,practice,light,true);},
      draw(c,ship,time,overview,drawWake){
        practiceChart(c,practice,light,overview);
        c.save();const water=new Path2D();water.rect(0,0,practiceWidth,practiceHeight);
        for(const [x,y,rx,ry] of map.obstacles){water.moveTo(x+rx,y);water.ellipse(x,y,rx,ry,0,0,Math.PI*2);}
        c.clip(water,'evenodd');drawWake?.();c.restore();
        if(speedboat){
          c.save();c.translate(ship.x,ship.y);c.scale(size,size);
          Speedboats.drawBoat(c,{...ship,x:0,y:0},speedboat,ship.lift??0);c.restore();
        }else Marinas.boat(c,ship,type);
      }
    };
  }
  function choose(parent,onStart){
    const heading=document.createElement('h3'),button=document.createElement('button');
    heading.textContent='Länder';button.innerHTML='Mallorca<small>Spanien · 8 Häfen</small>';
    const practiceHeading=document.createElement('h3');
    practiceHeading.textContent='Einfache Karten';parent.append(practiceHeading);
    practiceMaps.forEach((map,index)=>{
      const entry=document.createElement('button');entry.textContent=map.name;
      const small=document.createElement('small');small.textContent=map.detail;entry.append(small);
      entry.onclick=()=>open(index);parent.append(entry);
    });
    parent.append(heading,button);
    const dialog=document.querySelector('#mallorca-dialog'),select=dialog.querySelector('select');
    const picker=dialog.querySelector('#mallorca-boat'),options=[];
    let fleetState={boats:[]},practice=null;
    function group(label,boats){
      const section=document.createElement('optgroup');section.label=label;
      for(const entry of boats){
        const {model,speedboat}=entry;
        const option=new Option(speedboat?.name??model[1],String(options.length));
        option.disabled=!!model?.[6];
        if(option.disabled)option.textContent+=' · 🔒 '+(model[6]==='Premium'?model[6]:'Level '+model[6]);
        section.append(option);options.push({...entry,option});
      }
      picker.append(section);
    }
    group('Hafenflotte',Marinas.orderedFleet().map(model=>({model})));
    group('Speedboote',Speedboats.boats.map(speedboat=>({speedboat})));
    function boatPreview(){
      const {model,speedboat}=options[picker.value];
      Marinas.showInertia(dialog,speedboat?0:model[3]);
      const c=dialog.querySelector('.boat-preview canvas').getContext('2d');
      const ratio=Math.min(2.6,168/(speedboat?.length??model[3]));
      c.clearRect(0,0,192,76);c.save();c.translate(96,38);c.scale(ratio,ratio);
      const pose={x:0,y:0,a:0};
      if(speedboat)Speedboats.drawBoat(c,pose,speedboat);
      else {Marinas.boat(c,pose,model);Luxury.whenReady(model,()=>{if(options[picker.value].model===model)boatPreview();});}
      c.restore();
      dialog.querySelector('.boat-preview output').textContent=speedboat?.glider?'Hydro-Gleiter · hebt ab 20,8 kn ab':
        speedboat?'Speedboot · '+speedboat.category:model[2]+' · '+(model[4]>1.3?'sehr wendig':model[4]>=1?'wendig':'träge');
    }
    picker.onchange=boatPreview;
    const preview=()=>{
      const c=dialog.querySelector(':scope > canvas').getContext('2d');
      c.setTransform(960/width,0,0,600/height,0,0);c.fillStyle='#176e84';c.fillRect(0,0,width,height);
      if(practice===null)chart(c,terrain(select.value),true);
      else {c.setTransform(960/practiceWidth,0,0,600/practiceHeight,0,0);practiceChart(c,practice,select.value,true);}
    };
    function updateShop(result,chosen){
      if(result){
        fleetState=result;
        for(const {model,option} of options){
          if(!model?.[6])continue;
          option.disabled=!Marinas.unlocked(model,fleetState);
          option.textContent=model[1]+(option.disabled?' · 🔒 '+(model[6]==='Premium'?model[6]:'Level '+model[6])+(fleetState.prices?.[model[0]]?' / '+fleetState.prices[model[0]]+' Münzen':''):'');
          if(chosen===model)picker.value=option.value;
        }
        boatPreview();
      }
      Marinas.renderShop(dialog,fleetState,updateShop);
    }
    window.addEventListener('captain-balance',()=>{if(dialog.open)updateShop(null);});
    select.onchange=preview;
    button.onclick=()=>open(null);
    async function open(index){
      practice=index;
      const title=index===null?'Mallorca':practiceMaps[index].name;
      dialog.querySelector('h2').textContent=title;
      dialog.setAttribute('aria-label',title);
      dialog.querySelector(':scope > canvas').setAttribute('aria-label',title);
      dialog.querySelector(':scope > p').textContent=index===null?'Starte vor Palma und umrunde die Insel in beliebiger Richtung. Im Hafenring abbremsen und „Anlegen“ drücken. Jede Abfahrt bringt eine Münze.':'Freie Fahrt auf einer großen, einfachen Karte. Übe das Steuern und Manövrieren oder probiere ein neues Boot aus.';

      dialog.showModal();dialog.scrollTop=0;boatPreview();preview();
      fleetState={boats:[]};dialog.querySelector('.premium-status').textContent='';updateShop(null);
      for(const {model,option} of options){
        if(model?.[6]){option.disabled=true;option.textContent=model[1]+' · 🔒 '+(model[6]==='Premium'?model[6]:'Level '+model[6]);}
      }
      if(picker.selectedOptions[0]?.disabled){picker.value='0';boatPreview();}
      try{
        const name=CaptainProfile.currentName(),result=await Marinas.api(undefined,name);
        if(name!==CaptainProfile.currentName()||!dialog.open)return;
        updateShop(result);
      }catch{/* The standard fleet and speedboats also work offline. */}
    }
    dialog.querySelector('#mallorca-start').onclick=()=>{
      const {model,speedboat}=options[picker.value];
      dialog.close();parent.close();onStart({mallorca:practice===null,practice,size:Number(dialog.querySelector("#mallorca-size").value),light:select.value,model,speedboat});
    };
  }
  return {choose,create,createPractice};
})();
