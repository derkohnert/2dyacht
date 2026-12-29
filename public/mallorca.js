// North up. The bays and harbour entrances are widened for the game's hull scale.
const Mallorca=(()=>{
  const simpleWaterWidth=1600;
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
    [1771,364],[1864,332],[1930,310],[1874,387],[1824,406],[1788,438],[1754,483],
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
  ].map(([name,x,y,angle],i)=>{
    const a=angle*Math.PI/180,u=Math.cos(a),v=Math.sin(a);
    const point=(d,w)=>[x+d*u-w*v,y+d*v+w*u];
    const [cx,cy]=point(84,0);
    // Each fictional passage has its own coastal site, clear of the docking basin.
    const [sx,sy,bearing]=[
      [1149,1139,160],[629,1201,130],[910,623,-125],[1509,232,-100],
      [1818,598,-55],[2240,931,0],[1922,1255,25],[1296,1456,100]
    ][i];
    const direction=bearing*Math.PI/180;
    const gx=sx+110*Math.cos(direction),gy=sy+110*Math.sin(direction);
    const gate={x:gx+offsetX,y:gy+offsetY,a:direction,name};
    return {gate,name,x:cx,y:cy,point,quay:[point(-10,-7),point(42,-7),point(42,7),point(-10,7)]};
  });
  const gates=ports.map(p=>p.gate);
  const gatePiers=gates.flatMap(({x,y,a})=>[-1,1].map(side=>
    [[-110,49],[-24,47],[20,47],[20,78],[-110,78]].map(([d,w])=>
      [x+d*Math.cos(a)-side*w*Math.sin(a),y+d*Math.sin(a)+side*w*Math.cos(a)])));
  function crossing(from,to){
    return gates.find(({x,y,a})=>{
      const u=Math.cos(a),v=Math.sin(a);
      const before=(from.x-x)*u+(from.y-y)*v,after=(to.x-x)*u+(to.y-y)*v;
      if(before<=0||after>0)return false;
      const t=before/(before-after);
      return Math.abs((from.y-y+t*(to.y-from.y))*u-(from.x-x+t*(to.x-from.x))*v)<47;
    });
  }
  // Paint a single architectural sprite, reused at every coastal passage.
  const gateSprites=new Map();
  function gateSprite(night){
    if(gateSprites.has(night))return gateSprites.get(night);
    const canvas=document.createElement('canvas');
    canvas.width=440;canvas.height=440;
    const c=canvas.getContext('2d');c.translate(272,220);c.scale(2,2);
    const stone=night?'#8b8072':'#c6af8b';
    function shape(points,color,stroke,width=1){
      path(c,points);c.fillStyle=color;c.fill();
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
    }
    for(const side of [-1,1]){
      c.save();c.scale(1,side);
      // Rounded rubble embankment with a continuous dressed-stone parapet.
      c.beginPath();c.moveTo(-137,24);c.bezierCurveTo(-98,33,-92,48,-62,48);
      c.lineTo(12,48);c.quadraticCurveTo(32,52,29,79);
      c.bezierCurveTo(-18,92,-82,76,-137,58);c.closePath();
      c.lineWidth=9;c.strokeStyle='#76d4cb70';c.stroke();
      c.fillStyle=stone;c.fill();c.strokeStyle='#726756';c.lineWidth=2;c.stroke();
      c.save();c.clip();
      for(let j=0;j<8;j++)for(let i=0;i<19;i++){
        const x=-137+i*9+(j%2)*4,y=27+j*7;
        c.fillStyle=['#a79277','#d7c3a2','#bca589','#95836b'][(i*7+j*3)%4];
        c.fillRect(x+1,y+1,8,6);
      }
      c.restore();
      c.beginPath();c.moveTo(-130,36);c.bezierCurveTo(-90,39,-78,58,-32,58);c.lineTo(22,58);
      c.strokeStyle='#6c5e4d';c.lineWidth=8;c.stroke();c.strokeStyle='#e2cba8';c.lineWidth=5;c.stroke();
      // Architectural pedestal and continuous pilaster moldings.
      shape([[-18,47],[23,47],[32,53],[32,77],[-18,77]],'#87725a','#53483c');
      shape([[-20,47],[22,47],[25,51],[25,69],[-20,69]],stone,'#655746');
      for(const y of [48,65]){
        c.fillStyle='#e0cba6';c.fillRect(-22,y,48,3);
      }
      c.fillStyle='#85725b';c.fillRect(-12,53,28,2);c.fillRect(-12,61,28,2);
      c.restore();
    }
    // Rounded vault with a single silhouette, depth, inset molding and fine mortar.
    // Draw the two outlines as a closed curved ribbon.
    function vault(outer,inner,depth,inside,offset){
      c.beginPath();
      c.ellipse(8+offset,0,depth,outer,0,Math.PI/2,Math.PI*1.5);
      c.ellipse(8+offset,0,inside,inner,0,Math.PI*1.5,Math.PI/2,true);
      c.closePath();
    }
    vault(76,48,58,34,-8);c.fillStyle='#6c6050';c.fill();
    vault(76,48,58,34,0);
    const gradient=c.createLinearGradient(-55,-65,15,65);
    gradient.addColorStop(0,night?'#b8aa91':'#f3e0bb');
    gradient.addColorStop(.55,stone);gradient.addColorStop(1,'#9b8162');
    c.fillStyle=gradient;c.fill();c.strokeStyle='#635747';c.lineWidth=1.6;c.stroke();
    c.save();c.clip();
    for(let i=1;i<13;i++){
      const b=-Math.PI/2+i*Math.PI/13;
      c.beginPath();c.moveTo(8-34*Math.cos(b),48*Math.sin(b));
      c.lineTo(8-58*Math.cos(b),76*Math.sin(b));
      c.strokeStyle='#887458';c.lineWidth=.85;c.stroke();
    }
    c.restore();
    for(const [r,d,color,w] of [[74,56,'#e7d4b1',3],[50,36,'#806c55',2],[53,39,'#f0dcb8',2]]){
      c.beginPath();c.ellipse(8,0,d,r,0,Math.PI/2,Math.PI*1.5);
      c.lineWidth=w;c.strokeStyle=color;c.stroke();
    }
    shape([[-53,-7],[-34,-5],[-34,5],[-53,7]],'#ead3a9','#897254');
    gateSprites.set(night,canvas);return canvas;
  }
  function drawGates(c,t,overview,light='Mittag',quality=0){
    const sprite=gateSprite(light==='Nacht'||light==='Abend');
    for(const {x,y,a} of gates){
      if(t>0&&!Luxury.visible(x,y,180))continue;
      c.save();c.translate(x,y);c.rotate(a);
      c.drawImage(sprite,-136,-110,220,220);
      c.restore();
      if(quality<2)for(const side of [-1,1]){
        const px=x+23*Math.cos(a)-side*60*Math.sin(a);
        const py=y+23*Math.sin(a)+side*60*Math.cos(a);
        Daylight.lantern(c,px,py,0,1.35);
      }
    }
  }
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
  let labelCull=false,labelShip;
  function label(c,text,x,y,size,color='#fff',align='center',worldX=x,worldY=y){
    if(labelCull&&!Luxury.visible(worldX+offsetX,worldY+offsetY,130))return;
    const transform=c.getTransform(),scale=Math.hypot(transform.a,transform.b)/(c.canvas.width/960);
    size/=Math.max(1,scale);
    c.font='bold '+size+'px system-ui';c.textAlign=align;c.textBaseline='middle';
    c.lineJoin='round';c.lineWidth=size*.28;c.strokeStyle='#092f40ed';
    if(labelShip){
      const dx=worldX+offsetX-labelShip.x,dy=worldY+offsetY-labelShip.y;
      const limit=labelShip.radius+size*.7;
      if(Math.abs(dy)<limit&&Math.abs(dx)<limit+c.measureText(text).width*(align==='center'?.5:1)){
        y+=(dy<0?-limit:limit)-dy;
      }
    }
    c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y);
  }
  let daytimeTerrain;
  function terrain(light){
    if(light==='Mittag'&&daytimeTerrain)return daytimeTerrain;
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
    const hills=[];
    for(let i=0;i<640;i++){
      const x=400+rand()*1850,y=x<1720?1260-x*.59+rand()*165:3100-x*1.05+rand()*128;
      const r=20+rand()*58,g=c.createRadialGradient(x-12,y-12,2,x,y,r);
      hills.push([x+offsetX,y+offsetY,r]);
      g.addColorStop(0,'#c7be98');g.addColorStop(.52,'#648454');g.addColorStop(1,'#33574300');
      c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
    }
    for(const route of [[1,16,0,12,11,2],[0,8,3,4,17,10,15],[0,9,5],[0,13,7,14,6,9,10],[2,8,9,14]]){
      path(c,route.map(i=>towns[i].slice(1)),false);c.lineWidth=4;c.strokeStyle='#f9deaa';c.stroke();
    }
    const windows=[],buildings=[];
    for(const [,x,y,r] of towns){
      for(let i=0;i<r*2;i++){
        const a=rand()*Math.PI*2,d=Math.sqrt(rand())*r;
        const X=x+d*Math.cos(a),Y=y+d*Math.sin(a);
        c.save();c.translate(X,Y);c.rotate(Math.sin(x)*.6);
        c.fillStyle='#70573c';c.fillRect(2,3,11,8);
        c.fillStyle='#fff0ce';c.fillRect(0,0,11,8);
        c.fillStyle=i%3?'#cd7043':'#ecaa75';c.fillRect(1,1,9,5);
        c.fillStyle='#ffcb9c';c.fillRect(1,2,9,1);
        c.restore();
        const angle=Math.sin(x)*.6,cos=Math.cos(angle),sin=Math.sin(angle);
        buildings.push([[0,0],[11,0],[11,8],[0,8]].map(([u,v])=>[X+u*cos-v*sin,Y+u*sin+v*cos]));
        if(i%3===0)windows.push([X,Y]);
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
    map.windows=windows;map.buildings=buildings;map.hills=hills;
    if(light==='Mittag')daytimeTerrain=map;
    return map;
  }

  function chart(c,map,overview,visited,quality=0,deferLabels=false){
    const [water,shade]=lights[map.light];
    if(!map.waterColor){
      const pixel=document.createElement('canvas');pixel.width=pixel.height=1;
      const paint=pixel.getContext('2d');
      for(const color of ['#26727b',water,shade]){
        paint.fillStyle=color;paint.fillRect(0,0,1,1);
      }
      const [r,g,b]=paint.getImageData(0,0,1,1).data;
      map.waterColor=`rgb(${r},${g},${b})`;
    }
    // Replace the previous frame with an opaque water color before drawing the chart.
    c.fillStyle=map.waterColor;c.fillRect(-width,-height,width*3,height*3);
    if(quality>=2&&!map.compact){
      const compact=map.compact=document.createElement('canvas');
      compact.width=islandWidth/2;compact.height=islandHeight/2;
      compact.getContext('2d').drawImage(map,0,0,compact.width,compact.height);
    }
    c.drawImage(quality>=2?map.compact:map,offsetX,offsetY,islandWidth,islandHeight);
    if(!deferLabels)drawLabels(c,overview,visited,quality);
    drawReefs(c,overview);
  }
  function drawLabels(c,overview,visited,quality){
    labelCull=!!visited;
    c.save();c.translate(offsetX,offsetY);chartLabels(c,overview,visited,quality);c.restore();
    labelCull=false;
  }
  function chartLabels(c,overview,visited,quality=0){
    const size=overview?34:17;
    if(quality<2)for(const [text,x,y,angle] of [
      ['Serra de Tramuntana',1270,486,-.42],['Pla de Mallorca',1510,862,0],
      ['Llevant',2010,901,-.35],['Migjorn',1490,1260,0],['Cap de Formentor',1965,100,0],
      ['Sa Dragonera',251,805,0],['Cap de ses Salines',1690,1694,0]
    ]){
      c.save();c.translate(x,y);c.rotate(angle);
      label(c,text,0,0,size,'#ffeebc','center',x,y);c.restore();
    }
    if(!overview&&quality<2){
      for(const [name,x,y] of towns)if(name!=='Palma')label(c,name,x,y,15);
      label(c,'La Seu',979,971,16,'#ffe39e');
      label(c,'Hotel La Residencia · El Olivo',983,678,14,'#ffe39e');
      label(c,'Badia de Palma',969,1220,17,'#b3f8ff');
      label(c,'Badia d’Alcúdia',1992,474,17,'#b3f8ff');
    }else if(overview){
      label(c,'MALLORCA',1430,951,59);
      label(c,'Inca',1402,620,32);label(c,'Manacor',1812,990,32);
    }
    for(const p of ports){
      const {x,y,name}=p;
      if(visited&&!Luxury.visible(x+offsetX,y+offsetY,160))continue;
      const done=visited?.has(p),color=done?'#71ffbd':'#ffe184';
      c.beginPath();c.arc(x,y,34,0,Math.PI*2);c.fillStyle='#06384a70';c.fill();
      c.strokeStyle=color;c.lineWidth=overview?7:3;c.stroke();
      const side=x<800||name==='Port de Sóller'||name==='Port de Pollença'?-1:x>1600||name==='Palma'?1:0;
      const dy=name==='Port de Pollença'?-48:name==='Port d’Alcúdia'?-62:
        name==='Colònia de Sant Jordi'?-62:name==='Cala d’Or'||name==='Porto Cristo'?-46:0;
      label(c,(done?'✓ ':'')+name,x+side*48,y+dy,size,color,side===1?'left':side?'right':'center');
    }
  }
  // Narrow convex strips allow collision checks along the concave coast.
  const walls=ports.map(p=>p.quay);
  for(const island of [coast,dragonera])island.forEach(([x,y],i)=>{
    const [X,Y]=island[(i+1)%island.length],k=4/Math.hypot(X-x,Y-y),u=(y-Y)*k,v=(X-x)*k;
    walls.push([[x+u,y+v],[X+u,Y+v],[X-u,Y-v],[x-u,y-v]]);
  });
  let weatherExposure;
  function drawSwells(c,weather,view,boost,quality){
    if(weather.sea<.01)return;
    const detail=MallorcaWeather.waveDetail(quality);
    const centerX=view.x+view.width/2,centerY=view.y+view.height/2;
    const extent=Math.hypot(view.width,view.height)/2+70;
    c.save();c.lineCap='round';c.strokeStyle='#d9fbff';
    for(const {field,weight} of weather.layers){
      if(weight<.025)continue;
      for(const wave of field.waves){
        if(!detail.secondary&&wave.amplitude<.5)continue;
        const strength=Math.min(1,field.sea*boost)*weight*wave.amplitude;
        if(strength<.025)continue;
        const spacing=wave.wavelength*Math.max(detail.spacing,Math.ceil(2*extent/(detail.lines*wave.wavelength)));
        const projection=centerX*wave.x+centerY*wave.y;
        const travel=weather.time*wave.wavelength/wave.period;
        const first=Math.round((projection-travel)/spacing)*spacing+travel-projection;
        const tangentX=-wave.y,tangentY=wave.x;
        const segment=Math.max(90+quality*45,2*extent/detail.segments),along=centerX*tangentX+centerY*tangentY;
        const startAlong=Math.floor((along-extent)/segment)*segment-along;
        const weak=new Path2D(),strong=new Path2D();
        for(let d=first-Math.ceil(extent/spacing)*spacing;d<=extent;d+=spacing){
          for(let offset=startAlong;offset<=extent;offset+=segment){
            const x=centerX+wave.x*d+tangentX*offset,y=centerY+wave.y*d+tangentY*offset;
            if(!Luxury.visible(x,y,55))continue;
            const exposure=weatherExposure(x,y);
            if(exposure<.12)continue;
            const span=segment*(.22+.16*(.5+.5*Math.sin((x+y)*.017)));
            const path=exposure<.48?weak:strong;
            path.moveTo(x-tangentX*span,y-tangentY*span);
            if(quality<3)path.quadraticCurveTo(x+wave.x*span*.10,y+wave.y*span*.10,x+tangentX*span,y+tangentY*span);
            else path.lineTo(x+tangentX*span,y+tangentY*span);
          }
        }
        c.lineWidth=1.5+strength*2;
        c.globalAlpha=strength*.24;c.stroke(weak);
        c.globalAlpha=strength*.70;c.stroke(strong);
      }
    }
    c.restore();
  }
  function create({light,model=Marinas.fleet[0],size=1,speedboat,visited=new Set(),difficulty=0,weather=MallorcaWeather.create()}){
    const map=terrain('Mittag');
    const waterPath=new Path2D();waterPath.rect(-width,-height,width*3,height*3);
    for(const island of [coast,dragonera]){
      island.forEach(([x,y],i)=>i?waterPath.lineTo(x+offsetX,y+offsetY):waterPath.moveTo(x+offsetX,y+offsetY));
      waterPath.closePath();
    }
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
    const traffic=[];
    const world=poly=>poly.map(([x,y])=>[x+offsetX,y+offsetY]);
    const ground=[world(coast),world(dragonera),...ports.map(p=>world(p.quay))];
    weatherExposure??=MallorcaWeather.createExposure(width,height,ground.slice(0,2),ports.map(p=>({x:p.x+offsetX,y:p.y+offsetY})));
    const weatherBoost=difficulty===2?1.22:1;
    const walkingObstacles=map.buildings.map(world),buildingCells=new Map(),cellSize=64;
    for(const poly of walkingObstacles){
      const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]);
      for(let i=Math.floor(Math.min(...xs)/cellSize);i<=Math.floor(Math.max(...xs)/cellSize);i++){
        for(let j=Math.floor(Math.min(...ys)/cellSize);j<=Math.floor(Math.max(...ys)/cellSize);j++){
          const key=i+','+j;
          if(!buildingCells.has(key))buildingCells.set(key,[]);
          buildingCells.get(key).push(poly);
        }
      }
    }
    const piers=[],guestPaths=[],fuelStations=[];
    ports.forEach((p,i)=>{
      const point=(d,w)=>p.point(d,i===0?-w:w);
      const end=i===3?39:i===0?70:100;
      for(const d of [8,20]){const [x,y]=point(d,0);const [sx,sy]=point(d,-28);fuelStations.push({x:x+offsetX,y:y+offsetY,stopX:sx+offsetX,stopY:sy+offsetY,name:p.name,attended:Math.random()>.3});}
      const pier=world([point(26,5),point(34,5),point(34,end),point(26,end)]);
      piers.push(pier);ground.push(pier);
      guestPaths.push(world([point(26,5),point(26,end)]).flat());
      for(let j=0;j<(i===3?1:3);j++){
        const type=Marinas.localBoats[(i+j)%3],w=i===3?29:i===0?23+j*20:34+j*29;
        const [x,y]=point(39+type[3]/2,w),[X,Y]=point(80,w);
        const v={x:x+offsetX,y:y+offsetY,a:Math.atan2(Y-y,X-x),type,drawType:type,speed:0};
        if((i+j)%3===0){
          v.visit=BoatCrew.visit(v,world([point(10,5),point(30,5),point(30,w),point(39+type[3]/2,w)]),i*4+j*9,false);
        }
        traffic.push(v);
      }
    });
    const routeObstacles=[...ground,...gatePiers,...reefWalls].map(poly=>({
      poly,left:Math.min(...poly.map(p=>p[0])),right:Math.max(...poly.map(p=>p[0])),
      top:Math.min(...poly.map(p=>p[1])),bottom:Math.max(...poly.map(p=>p[1]))
    }));
    function routeClear(route,radius){
      for(let i=0;i<route.length;i++){
        const [x,y]=route[i],[X,Y]=route[(i+1)%route.length];
        const steps=Math.max(1,Math.ceil(Math.hypot(X-x,Y-y)/23));
        for(let j=0;j<=steps;j++){
          const px=x+(X-x)*j/steps,py=y+(Y-y)*j/steps;
          if(px<radius||px>width-radius||py<radius||py>height-radius)return false;
          for(const {poly,left,right,top,bottom} of routeObstacles){
            if(px<left-radius||px>right+radius||py<top-radius||py>bottom+radius)continue;
            let inside=false;
            for(let k=0,l=poly.length-1;k<poly.length;l=k++){
              const [ax,ay]=poly[l],[bx,by]=poly[k],dx=bx-ax,dy=by-ay;
              if((ay>py)!==(by>py)&&px<ax+(py-ay)*dx/dy)inside=!inside;
              const t=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy||1)));
              if(Math.hypot(px-ax-t*dx,py-ay-t*dy)<radius)return false;
            }
            if(inside)return false;
          }
        }
      }
      return true;
    }
    function laneRoute(route,bias){
      const shifted=route.map(([x,y],i)=>{
        const [ax,ay]=route[(i+route.length-1)%route.length],[bx,by]=route[(i+1)%route.length];
        const dx=bx-ax,dy=by-ay,length=Math.hypot(dx,dy)||1;
        return [x-dy/length*bias,y+dx/length*bias];
      });
      return Luxury.roundedRoute([...shifted,shifted[0]],90).slice(0,-1);
    }
    function vessel(model,route,index,fraction,speed,reverse){
      const drawType=[...model.slice(0,3),Math.min(56,model[3])+.65*Math.max(0,model[3]-56),...model.slice(4)];
      const radius=drawType[3]*.27+12;
      const outerRoute=route===routes[0];
      // Offset the traffic corridor away from the coastal obstacles first.
      // Opposite directions have separate, randomly staggered tracks within it.
      const center=outerRoute?(reverse?-245:-145):(reverse?65:135);
      const prefer=center+(Math.random()-.5)*68;
      const offsets=[prefer,center,center-30,center+30,outerRoute?-200:100,outerRoute?-280:165,outerRoute?-110:45];
      let points;
      const ordered=[...route.slice(index),...route.slice(0,index)];
      for(const bias of offsets){
        const lane=laneRoute(ordered,bias);
        if(routeClear(lane,radius)){points=lane;break;}
      }
      if(!points){
        // Keep a safe wide route available even when a chart's bay is congested.
        const outer=[[250,250],[width-250,250],[width-250,height-250],[250,height-250]];
        points=laneRoute(outer,(index%3-1)*32);
      }
      if(reverse)points=[points[0],...points.slice(1).reverse()];
      const [x,y]=points[0],[X,Y]=points[1];
      return {type:model,drawType,route:points,index:0,speedFactor:.8+Math.random()*.4,
        x:x+(X-x)*fraction,y:y+(Y-y)*fraction,a:Math.atan2(Y-y,X-x),speed};
    }
    const direction=Math.random()<.5;
    traffic.unshift(
      vessel(Marinas.fleet[5],routes[0],1,.4,58,direction),
      vessel(Marinas.fleet[10],routes[0],4,.3,44,!direction),
      vessel(Marinas.fleet[4],routes[0],6,.6,36,direction),
      vessel(Marinas.fleet[7],routes[0],9,.4,48,!direction),
      vessel(Marinas.fleet[6],routes[0],11,.5,52,direction),
      vessel(Marinas.fleet[8],routes[1],1,.7,68,direction),
      vessel(Marinas.fleet[2],routes[1],4,.4,37,!direction)
    );
    function moveTraffic(dt,ship,resolveTraffic){
      for(const v of traffic){
        v.visit?.tick(dt);
        if(!v.route)continue;
        const [x,y]=v.route[(v.index+1)%v.route.length];
        const next=Luxury.steerTraffic(v,x,y,dt,v.speed*v.speedFactor);
        if(resolveTraffic&&!resolveTraffic(v,next,dt))continue;
        v.x=next.x;v.y=next.y;
        const [previousX,previousY]=v.route[v.index];
        const passed=(v.x-x)*(x-previousX)+(v.y-y)*(y-previousY)>0;
        if(next.reached||passed&&Math.hypot(v.x-x,v.y-y)<Math.max(28,v.drawType[3]*.8))v.index=(v.index+1)%v.route.length;
      }
    }
    let docked=null,burst=null,near=null;
    let fullChart=null;
    function paintPiers(c){
      c.save();c.fillStyle='#be9364';c.strokeStyle='#694831';c.lineWidth=1.5;
      for(const pier of piers){if(!Luxury.visible(pier[0][0],pier[0][1],180))continue;path(c,pier);c.fill();c.stroke();}
      c.restore();
    }
    function paintChart(c,overview,view,quality,deferLabels){
      if(quality<2||!view||view.angle||view.x!==0||view.y!==0||view.width!==width||view.height!==height){
        chart(c,map,overview,visited,quality,deferLabels);paintPiers(c);return;
      }
      const key=visited.size+':'+overview+':'+deferLabels;
      if(fullChart?.key!==key){
        const layer=document.createElement('canvas');layer.width=960;layer.height=600;
        const paint=layer.getContext('2d');paint.scale(layer.width/width,layer.height/height);
        chart(paint,map,overview,visited,quality,deferLabels);paintPiers(paint);
        fullChart={key,layer};
      }
      c.drawImage(fullChart.layer,0,0,width,height);
    }
    const trafficSprites=new WeakMap();
    function paintTrafficBoat(c,boat,quality){
      const type=boat.drawType;
      if(!quality){Marinas.boat(c,boat,type);return;}
      let sprite=trafficSprites.get(type);
      if(!sprite){
        const length=type[3],extent=Math.ceil(length*.7+8);
        const image=document.createElement('canvas');image.width=image.height=extent*4;
        const paint=image.getContext('2d');paint.translate(extent*2,extent*2);paint.scale(2,2);
        Marinas.boat(paint,{x:0,y:0,a:0},type);
        sprite={image,extent};trafficSprites.set(type,sprite);
        Luxury.whenReady(type,()=>trafficSprites.delete(type));
      }
      const {image,extent}=sprite;
      c.save();c.translate(boat.x,boat.y);c.rotate(boat.a);Luxury.pitchHull(c,boat,type[3]/2);
      c.drawImage(image,-extent,-extent,extent*2,extent*2);c.restore();
    }
    const distance=(s,p)=>Math.hypot(s.x-offsetX-p.x,s.y-offsetY-p.y);
    let activeType=type;
    const find=s=>ports.find(p=>distance(s,p)<=Math.max(34,activeType[3]*.56));
    return {
      name:'Mallorca',endless:true,guestPaths,fuelStations,simpleWaterWidth,hills:map.hills,
      weather,weatherBoost,weatherExposure,waveAt:(x,y)=>Math.min(1,weather.sea*weatherExposure(x,y)*weatherBoost),
      visited,gates,traffic,shorelines:[...([coast,dragonera].map(points=>points.map(([x,y])=>[x+offsetX,y+offsetY]))),...reefWalls],originalLength:length,light,topSpeed,turboSpeed:topSpeed*4.8/3.3,type,speedboat,width,height,zoom:5,start:{x:948+offsetX,y:1160+offsetY},guests:0,
      exterior:{water:'#26727b'},
      ground,zoomGround:[...ports.map(p=>world(p.quay)),...piers],walkingObstacles,
      walkingObstaclesAt:(x,y)=>buildingCells.get(Math.floor(x/cellSize)+','+Math.floor(y/cellSize))??[],
      paintTrafficBoat,atPort:s=>!!find(s),portAt:s=>find(s)?.name,
      portDistance:s=>Math.min(...ports.map(p=>distance(s,p))),
      isDocked:()=>!!docked,
      portPosition:name=>{const p=ports.find(port=>port.name===name);return p?{x:p.x+offsetX,y:p.y+offsetY}:null;},
      available:v=>!v.route,
      board(v){
        this.type=activeType=v.type;this.speedboat=v.speedboat;
        this.originalLength=v.originalLength??v.type[3];
        this.topSpeed=3.3*Math.sqrt(v.type[4]/1.15);this.turboSpeed=this.topSpeed*4.8/3.3;
        docked=null;near=find(v);
      },
      hull(){return this.type===type?outline:Marinas.hullFor(this.type);},
      collision(player,contact,ignore,terrainOnly=false){
        const [x,y]=player[0];
        for(const pier of [...piers,...gatePiers]){const hit=contact(player,pier);if(hit)return hit;}
        for(const reef of reefWalls){
          if(Math.abs(x-reef[0][0])>100||Math.abs(y-reef[0][1])>100)continue;
          const hit=contact(player,reef);if(hit)return hit;
        }
        const local=player.map(([px,py])=>[px-offsetX,py-offsetY]);
        for(const wall of walls){
          if(Math.abs(x-offsetX-wall[0][0])>200||Math.abs(y-offsetY-wall[0][1])>200)continue;
          const hit=contact(local,wall);if(hit)return hit;
        }
        if(terrainOnly)return null;
        for(const v of traffic){
          if(v===ignore)continue;
          if(Math.hypot(x-v.x,y-v.y)>100)continue;
          const cos=Math.cos(v.a),sin=Math.sin(v.a);
          const poly=Marinas.hullFor(v.drawType).map(([a,b])=>[v.x+a*cos-b*sin,v.y+a*sin+b*cos]);
          const hit=contact(player,poly);if(hit)return {...hit,other:v};
        }
      },
      tick(dt,ship,reward,pedestrian,resolveTraffic){
        moveTraffic(dt,ship,resolveTraffic);
        if(burst&&(burst.age+=dt)>1.6)burst=null;
        near=find(ship);
        if(docked&&distance(ship,docked)>Math.max(65,activeType[3]*.75)){docked=null;reward();}
      },
      inspectBoat(x,y,padding){
        const boat=Marinas.inspectTraffic(traffic,x,y,padding);
        return boat?{type:boat.type,status:boat.route?'Unterwegs':'Am Liegeplatz'}:null;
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
        return (docked?'Ablegen':near?'Anlegen · '+near.name:'Pfeile zum Hafen · Ring zum Anlegen')+' · '+visited.size+'/'+ports.length;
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
      drawLighting(c,time,light,overview,quality=0){
        const strength=light.lamps;
        if(light.dark>.02||light.warm>.02){
          c.save();c.translate(offsetX,offsetY);
          c.globalAlpha=Math.min(1,light.dark*1.7+light.warm);
          for(const p of ports){
            c.beginPath();c.arc(p.x,p.y,34,0,Math.PI*2);
            c.strokeStyle=visited.has(p)?'#81efbd':'#ffe49c';c.lineWidth=overview?5:2;c.stroke();
          }
          c.restore();
        }
        if(strength>.005){
          if(quality){
            if(!map.windowLayer){
              const layer=map.windowLayer=document.createElement('canvas');layer.width=islandWidth/2;layer.height=islandHeight/2;
              const paint=layer.getContext('2d');paint.scale(.5,.5);
              for(const [x,y] of map.windows)Daylight.lamp(paint,x,y,7,.8);
            }
            c.save();c.globalAlpha=strength;c.drawImage(map.windowLayer,offsetX,offsetY,islandWidth,islandHeight);c.restore();
          }else for(const [x,y] of map.windows){
            const X=x+offsetX,Y=y+offsetY;
            if(Luxury.visible(X,Y,12))Daylight.lamp(c,X,Y,7,strength*(.65+.35*Math.sin(x*5+y)**2));
          }
        }
        for(const p of ports){
          for(const d of [5,17]){
            const [x,y]=p.point(d,0);
            if(!Luxury.visible(x+offsetX,y+offsetY,88))continue;
            if(quality>=3)Daylight.lamp(c,x+offsetX,y+offsetY,9,strength*.76);
            else Daylight.streetLamp(c,x+offsetX,y+offsetY,p.gate.a+(d===5?Math.PI:0),strength*.76,.75);
          }
          const g=p.gate;
          for(const side of [-1,1]){
            const x=g.x+23*Math.cos(g.a)-side*60*Math.sin(g.a);
            const y=g.y+23*Math.sin(g.a)+side*60*Math.cos(g.a);
            if(!Luxury.visible(x,y,140))continue;
            if(quality>=3)Daylight.lamp(c,x,y,12,strength*.7);
            else Daylight.streetLamp(c,x,y,g.a+side*Math.PI/2,strength*.7,1.15);
          }
        }
        // Coastal lights at the capes and headlands of the stylized island.
        const beacons=[[1020,524],[1833,156],[2385,779],[1556,1612],[452,943],[373,863],[2142,1016]];
        for(let i=0;i<beacons.length;i++){
          const [x,y]=beacons[i],X=x+offsetX,Y=y+offsetY;
          if(Luxury.visible(X,Y,200))Daylight.lighthouse(c,X,Y,.8,time,light,i*1.7,quality);
        }
      },
      draw(c,ship,time,overview,drawWake,view,quality=0,opacity=1,drawModels,weatherQuality=quality){
        const distant=view.width>=simpleWaterWidth;
        paintChart(c,overview,view,quality,!!drawModels);
        c.save();
        c.clip(waterPath,'evenodd');
        if(!distant&&!quality)Luxury.waterMotion(c,{x:ship.x-600,y:ship.y-450,width:1200,height:900},time);
        this.weatherPaintMs=0;
        if(!distant&&weather.sea>=.01){
          const begin=performance.now();
          drawSwells(c,weather,view,weatherBoost,weatherQuality);
          this.weatherPaintMs=performance.now()-begin;
        }
        drawWake?.(distant);
        if(!distant)for(const boat of traffic){
          if(!Luxury.visible(boat.x,boat.y,boat.drawType[3]+120))continue;
          const sample=weather.pose(boat,Marinas.dataFor(boat.type)[0],boat.drawType[3],weatherExposure(boat.x,boat.y),weatherBoost);
          Luxury.updatePitch(boat,boat.type[3],boat.speed/57,time,sample.rough,sample.phase);
          if(!boat.route)continue;
          if(quality<3)Luxury.foam(c,boat,boat.drawType[3],time,true);
          if(quality<2)Luxury.bowWave(c,boat,boat.drawType[3],time);
        }
        c.restore();
        const spatial=drawModels?.();
        if(drawModels){
          // Keep the text above rooftops without painting labels over the helm.
          labelShip={x:ship.x,y:ship.y,radius:this.type[3]*.58};
          drawLabels(c,overview,visited,quality);
          labelShip=null;
        }
        if(!spatial)for(const boat of traffic){
          if(!Luxury.visible(boat.x,boat.y,boat.drawType[3]))continue;
          c.save();
          Luxury.rock(c,boat,ship,this.type[3],time);
          if(boat.speedboat){drawFast(c,boat);if(quality<2)BoatCrew.leisure(c,boat,boat.drawType[3],boat.drawType[3]*.35,boat.speedboat.max,time,[ship,...traffic],false);}else {paintTrafficBoat(c,boat,quality);if(boat.route&&quality<2)BoatCrew.leisure(c,boat,boat.drawType[3],boat.drawType[3]*.26,68,time,[ship,...traffic],boat.type[3]>=70);}
          c.restore();
        }
        if(overview){
          c.beginPath();c.arc(ship.x,ship.y,29,0,Math.PI*2);
          c.strokeStyle='#fff';c.lineWidth=6;c.stroke();
        }
        function drawFast(c,ship){
          c.save();c.translate(ship.x,ship.y);c.scale(scale,scale);
          Speedboats.drawBoat(c,{...ship,x:0,y:0,crewOwner:ship},speedboat,ship.lift??0);
          c.restore();
        }
        if(spatial){
          if(burst)Marinas.firework(c,burst);
          return;
        }
        c.save();c.globalAlpha*=opacity;
        if(this.speedboat){drawFast(c,ship);BoatCrew.leisure(c,ship,this.type[3],this.type[3]*.35,this.speedboat.max,time,traffic,false);}else {
          Marinas.boat(c,ship,this.type);
          BoatCrew.leisure(c,ship,this.type[3],this.type[3]*.26,this.topSpeed,time,traffic,this.originalLength>=70);
          if(this.type[3]<90)BoatCrew.draw(c,ship,this.type[3],this.type[3]*.35,this.topSpeed,time,this.type[3]/Marinas.largeVesselScale(this.type));
        }
        c.restore();
        drawGates(c,time,overview,'Mittag',quality);
        if(burst)Marinas.firework(c,burst);
      }
    };
  }
  const practiceMaps=[
    {name:'Freie See',endless:true,detail:'Endlos · viel freies Wasser · 2 kleine Inseln',obstacles:[[790,320,120,95],[2650,1690,125,85]]},
    {name:'Ruhige Lagune',detail:'Geschützte Bucht · weite Fahrflächen',obstacles:[[1600,-30,1430,260],[2720,510,260,170],[470,1630,180,145]]},
    {name:'Inselbogen',endless:true,detail:'Endlos · große Fläche · Deutschlandboje',width:6400,height:4000,flag:true,obstacles:[[1700,1220,175,145],[2650,1700,220,155],[4780,2840,170,135]]},
    {name:'Weite Flussmündung',detail:'Vierfache Fläche · Deutschlandboje',width:6400,height:4000,flag:true,obstacles:[[1600,-80,2080,360],[5260,40,1740,285],[3300,4050,3020,300],[5200,2740,110,80]]},
    {name:'Endloses Inselmeer',endless:true,detail:'Endlos · viele Inseln und breite Wasserwege',width:6400,height:4000,obstacles:[[1100,850,210,155],[2350,1900,260,180],[3900,1000,190,145],[5100,2400,280,185],[1250,3100,160,130],[3600,3200,210,160]]},
    {name:'Endlose Weite',endless:true,detail:'Endlos · viel Platz für schnelle Boote',width:6400,height:4000,obstacles:[[1400,950,110,95],[4800,3000,140,110]]},
    {name:'Endloser Archipel',endless:true,detail:'Endlos · kleinere Inselgruppen zum Manövrieren',obstacles:[[700,450,125,100],[1050,750,95,115],[1550,380,145,100],[2180,1050,160,125],[2600,1420,110,90],[1250,1500,125,95]]}
  ];
  const practiceWidth=3200,practiceHeight=2000;
  // Irregular, deterministic shorelines shared by the artwork, collision strips and surf audio.
  const practiceCoasts=practiceMaps.map((map,index)=>map.obstacles.map(([x,y,rx,ry],j)=>{
    const phase=index*2.7+j*1.9;
    const points=Array.from({length:72},(_,i)=>{
      const a=i/72*Math.PI*2;
      const r=1+.09*Math.sin(3*a+phase)+.055*Math.cos(5*a-phase)
        +.025*Math.sin(9*a+phase*2)+.012*Math.cos(17*a+phase);
      return [x+Math.cos(a)*rx*r,y+Math.sin(a)*ry*r];
    });
    return {x,y,rx,ry,phase,points};
  }));
  function practiceChart(c,index,light,overview=false){
    const map=practiceMaps[index];
    const [water,shade,glow]=lights[light],w=map.width??practiceWidth,h=map.height??practiceHeight;
    c.fillStyle='#26727b';c.fillRect(0,0,w,h);
    c.fillStyle=water;c.fillRect(0,0,w,h);
    let seed=1271+index*877;
    const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    if(!overview){
      // Keep opposite water edges the same shade.
      const depths=map.endless?c.createRadialGradient(w/2,h/2,0,w/2,h/2,h/2):c.createLinearGradient(0,0,w,h);
      depths.addColorStop(0,'#1b4e7424');depths.addColorStop(.46,'#71cec815');
      depths.addColorStop(1,'#0c496b26');c.fillStyle=depths;c.fillRect(0,0,w,h);
      for(let i=0;i<32;i++){
        const edge=map.endless?560:0;
        const x=edge+rand()*(w-2*edge),y=edge+rand()*(h-2*edge),r=180+rand()*380;
        const gradient=c.createRadialGradient(x,y,0,x,y,r);
        gradient.addColorStop(0,i%3?'#3aa5b517':'#82d9c31d');
        gradient.addColorStop(1,'#2a899600');
        c.fillStyle=gradient;c.fillRect(x-r,y-r,r*2,r*2);
      }
    }
    for(const coast of practiceCoasts[index]){
      const {x,y,rx,ry,points,phase}=coast;
      c.save();c.lineJoin='round';path(c,points);
      // Layered translucent shallows, pale wet sand and the dry beach.
      for(let width=148;width>=24;width-=9){
        const alpha=.012+.027*(1-width/148);
        c.strokeStyle='rgba(113,225,199,'+alpha+')';c.lineWidth=width;c.stroke();
      }
      c.lineWidth=14;c.strokeStyle='#dcdfb9aa';c.stroke();
      c.lineWidth=5;c.strokeStyle='#fff0c8';c.stroke();
      const soil=c.createLinearGradient(x-rx,y-ry,x+rx,y+ry);
      for(const [stop,color] of [[0,'#677f51'],[.28,'#a0af72'],[.59,'#b3b77b'],[1,'#768d55']])soil.addColorStop(stop,color);
      c.fillStyle=soil;c.fill();
      if(!overview){
        // Dry coastal sand with naturally varying width and occasional exposed stone ledges.
        for(let i=0;i<points.length;i++){
          const a=points[i],b=points[(i+1)%points.length];
          const sandy=.5+.5*Math.sin(i*.27+phase);
          path(c,[a,b],false);c.lineCap='round';
          c.strokeStyle=sandy>.32?'#e6d2a3':'#9b9b84';c.lineWidth=9+12*sandy;c.stroke();
          c.strokeStyle=sandy>.32?'#fbf0c69e':'#c6c3a48a';c.lineWidth=2;c.stroke();
        }
        c.save();path(c,points);c.clip();
        // Dunes, scrub, pine woodland and texture variation painted once into the map.
        const area=rx*ry;
        for(let i=0;i<Math.min(380,Math.ceil(area/600));i++){
          const X=x+(rand()*2-1)*rx,Y=y+(rand()*2-1)*ry,r=7+rand()*43;
          const g=c.createRadialGradient(X-3,Y-3,1,X,Y,r);
          g.addColorStop(0,['#e2cb8c66','#426a4788','#c4c58c80','#5c844e90'][i%4]);
          g.addColorStop(1,'#718b5b00');c.fillStyle=g;c.fillRect(X-r,Y-r,r*2,r*2);
        }
        const trees=Math.min(620,Math.max(55,Math.round(area/310)));
        for(let i=0;i<trees;i++){
          const a=rand()*Math.PI*2,r=.12+.77*Math.sqrt(rand());
          const X=x+rx*Math.cos(a)*r,Y=y+ry*Math.sin(a)*r;
          const size=3+rand()*7;
          if(Math.sin(X*.022+phase)+Math.cos(Y*.027)>-.05){
            c.fillStyle='#243f3455';c.beginPath();c.ellipse(X+3,Y+4,size*1.2,size*.9,.4,0,Math.PI*2);c.fill();
            c.fillStyle=['#486e48','#5e854f','#789950','#396447'][i%4];
            c.beginPath();c.arc(X,Y,size,0,Math.PI*2);c.fill();
            c.fillStyle='#b9cc9b55';c.beginPath();c.arc(X-size*.26,Y-size*.3,size*.54,0,Math.PI*2);c.fill();
          }else{
            c.fillStyle='#899c57';c.beginPath();c.ellipse(X,Y,3+size*.4,2+size*.2,a,0,Math.PI*2);c.fill();
          }
        }
        // Fine ground texture gives the meadows, dry scrub and dunes subtle relief.
        for(let i=0;i<Math.min(1900,Math.ceil(area/80));i++){
          const X=x+(rand()*2-1)*rx,Y=y+(rand()*2-1)*ry;
          c.fillStyle=['#e6d7a353','#56774a48','#c3bc8450','#8c9c5d66'][i%4];
          c.beginPath();c.ellipse(X,Y,1.3+rand()*3,.6+rand()*1.8,rand()*Math.PI,0,Math.PI*2);c.fill();
        }
        // A winding footpath and small coastal buildings give the islands a human scale.
        c.beginPath();c.moveTo(x-rx*.63,y+ry*.19);
        c.bezierCurveTo(x-rx*.27,y-ry*.42,x+rx*.21,y+ry*.44,x+rx*.60,y-ry*.15);
        c.strokeStyle='#b8ad7b';c.lineWidth=5;c.stroke();
        c.strokeStyle='#f0dfa9';c.lineWidth=2.5;c.stroke();
        for(let i=0;i<(rx>300?12:3);i++){
          const X=x+rx*(.13+.28*(rand()-.5)),Y=y+ry*(.05+.28*(rand()-.5));
          c.save();c.translate(X,Y);c.rotate(.3+rand()*.6);
          c.fillStyle='#4b4c3866';c.fillRect(2,3,14,10);
          c.fillStyle='#f5ecd4';c.fillRect(0,0,13,9);
          c.fillStyle=i%2?'#b76849':'#cf895b';c.fillRect(1,1,11,7);
          c.fillStyle='#edb78b';c.fillRect(1,1,11,2);c.restore();
        }
        c.restore();
        // Rock shelves and scattered stones inside the visible coastline.
        for(let i=0;i<points.length;i+=3){
          if(Math.sin(i*.27+phase)>.15)continue;
          const [X,Y]=points[i],a=Math.atan2(Y-y,X-x);
          const R=4+rand()*10;
          c.save();c.translate(X-Math.cos(a)*R,Y-Math.sin(a)*R);
          c.rotate(a);
          c.fillStyle='#777e70';c.beginPath();c.ellipse(0,0,R,R*.58,0,0,Math.PI*2);c.fill();
          c.fillStyle='#d5d0b6';c.beginPath();c.ellipse(-R*.22,-R*.16,R*.66,R*.36,0,0,Math.PI*2);c.fill();c.restore();
        }
        if(rx<300&&index!==1){
          const X=x+rx*.43,Y=y-ry*.36;
          c.fillStyle='#344c4055';c.beginPath();c.ellipse(X+8,Y+5,16,6,.45,0,Math.PI*2);c.fill();
          c.fillStyle='#f1eddd';c.beginPath();c.arc(X,Y,10,0,Math.PI*2);c.fill();
          c.fillStyle='#b34f41';c.beginPath();c.arc(X,Y,6,0,Math.PI*2);c.fill();
          c.fillStyle=glow;c.beginPath();c.arc(X,Y,2.4,0,Math.PI*2);c.fill();
        }
      }
      c.restore();
    }
    if(!overview){
      c.save();c.lineCap='round';
      for(let i=0;i<850;i++){
        const x=rand()*w,y=rand()*h;
        c.strokeStyle=i%3?'#d9fff40d':'#b0e8ef18';c.lineWidth=.6+rand()*1.1;
        c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+7,y-1.6,x+12+rand()*16,y+.8);c.stroke();
      }
      c.restore();
    }
    c.fillStyle=shade;c.fillRect(0,0,w,h);
  }
  function practiceLayer(index,light){
    const map=practiceMaps[index],w=map.width??practiceWidth,h=map.height??practiceHeight;
    // Keep the expanded maps' cached terrain at the same pixel budget.
    const layer=document.createElement('canvas');layer.width=practiceWidth;layer.height=practiceHeight;
    const c=layer.getContext('2d');c.scale(layer.width/w,layer.height/h);
    practiceChart(c,index,light);return layer;
  }
  function practiceFlag(c,map,time=0,overview=false){
    if(!map.flag)return;
    const x=map.width/2,y=map.height/2,k=overview?2.8:1;
    c.save();c.translate(x,y);c.scale(k,k);
    if(!overview){
      c.strokeStyle='#c9fff0a0';c.lineWidth=1.5;
      c.beginPath();c.ellipse(0,0,17+2*Math.sin(time*2),12+Math.sin(time*2),0,0,Math.PI*2);c.stroke();
    }
    c.fillStyle='#622e29';c.beginPath();c.ellipse(1,3,11,8,0,0,Math.PI*2);c.fill();
    c.fillStyle='#e65d42';c.beginPath();c.ellipse(0,0,10,7,0,0,Math.PI*2);c.fill();
    c.fillStyle='#f9e6d0';c.fillRect(-8,-2,16,3);
    c.strokeStyle='#e7e7db';c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.lineTo(0,-29);c.stroke();
    const wave=overview?0:Math.sin(time*3)*2;
    ['#171717','#d82d35','#ffce42'].forEach((color,i)=>{
      const y=-29+i*6;
      c.fillStyle=color;c.beginPath();c.moveTo(1,y);c.quadraticCurveTo(13,y-2,25,y+wave);
      c.lineTo(25,y+6+wave);c.quadraticCurveTo(13,y+4,1,y+6);c.closePath();c.fill();
    });
    c.restore();
  }
  function practiceSurf(c,index,time,dx=0,dy=0){
    c.save();c.lineCap='round';
    for(const coast of practiceCoasts[index]){
      const {x,y,points,phase}=coast;
      for(let i=0;i<points.length;i+=3){
        if(Math.sin(i*.27+phase)<-.4)continue;
        const a=points[i],b=points[(i+2)%points.length];
        if(!Luxury.visibleSegment(a[0]+dx,a[1]+dy,b[0]+dx,b[1]+dy,48))continue;
        const pulse=(time*.48+i*.13)%1,spread=3+18*pulse;
        const offset=p=>{
          const dx=p[0]-x,dy=p[1]-y,d=Math.max(1,Math.hypot(dx,dy));
          return [p[0]+dx/d*spread,p[1]+dy/d*spread];
        };
        const A=offset(a),B=offset(b);
        c.strokeStyle='rgba(232,255,248,'+(.34*Math.sin(Math.PI*pulse))+')';
        c.lineWidth=1.5+2*pulse;
        c.beginPath();c.moveTo(...A);c.lineTo(...B);c.stroke();
      }
    }
    c.restore();
  }
  function createPractice({practice,light,model=Marinas.fleet[0],size=1,speedboat}){
    const map=practiceMaps[practice],length=speedboat?.length??model[3];
    const w=map.width??practiceWidth,h=map.height??practiceHeight;
    const type=speedboat?['speed',speedboat.name,speedboat.category,length,speedboat.turn,speedboat.color]:[...model];
    type[3]*=size;
    const outline=(speedboat?Speedboats.hull(speedboat):Marinas.hullFor(model)).map(([x,y])=>[x*size,y*size]);
    const shorelines=practiceCoasts[practice].map(coast=>coast.points);
    const walls=shorelines.flatMap(points=>points.map(([x,y],i)=>{
      const [X,Y]=points[(i+1)%points.length],k=5/Math.max(1,Math.hypot(X-x,Y-y)),u=(y-Y)*k,v=(X-x)*k;
      return {x,y,X,Y,poly:[[x+u,y+v],[X+u,Y+v],[X-u,Y-v],[x-u,y-v]]};
    }));
    const terrain=practiceLayer(practice,'Mittag');
    const water=new Path2D();water.rect(0,0,w,h);
    for(const points of shorelines){points.forEach(([x,y],i)=>i?water.lineTo(x,y):water.moveTo(x,y));water.closePath();}
    const topSpeed=3.3*Math.sqrt(type[4]/1.15);
    return {
      name:map.name,endless:!!map.endless,practice:true,light,type,speedboat,originalLength:length,topSpeed,turboSpeed:topSpeed*4.8/3.3,
      width:w,height:h,zoom:w/1200,start:{x:380,y:h/2},
      traffic:[],shorelines,guests:0,exterior:{water:'#26727b'},hull:()=>outline,
      collision(player,contact){
        const [px,py]=player[0],margin=type[3]+12;
        if(map.flag&&Math.hypot(px-w/2,py-h/2)<margin+12){
          const buoy=Array.from({length:12},(_,i)=>[w/2+10*Math.cos(i*Math.PI/6),h/2+10*Math.sin(i*Math.PI/6)]);
          const hit=contact(player,buoy);if(hit)return hit;
        }
        for(const wall of walls){
          if(Math.min(wall.x,wall.X)>px+margin||Math.max(wall.x,wall.X)<px-margin||
             Math.min(wall.y,wall.Y)>py+margin||Math.max(wall.y,wall.Y)<py-margin)continue;
          const hit=contact(player,wall.poly);if(hit)return hit;
        }
      },
      tick(){},inspectBoat(){return null;},
      confirm(){return 'Freie Übungsfahrt · Du kannst jederzeit weiterfahren.';},
      get task(){return 'Freie Übungsfahrt · Boot ausprobieren';},
      overview(c){practiceChart(c,practice,light,true);practiceFlag(c,map,0,true);},
      draw(c,ship,time,overview,drawWake,view,quality=0){
        const {x,y,width,height,angle=0}=view;
        const cs=Math.abs(Math.cos(angle)),sn=Math.abs(Math.sin(angle));
        const rx=(width*cs+height*sn)/2,ry=(width*sn+height*cs)/2;
        const cx=x+width/2,cy=y+height/2;
        const tiles=new Path2D();
        for(let i=map.endless?Math.floor((cx-rx)/w):0;i<=(map.endless?Math.floor((cx+rx)/w):0);i++){
          for(let j=map.endless?Math.floor((cy-ry)/h):0;j<=(map.endless?Math.floor((cy+ry)/h):0);j++){
            const dx=i*w,dy=j*h;
            c.save();c.translate(dx,dy);c.drawImage(terrain,0,0,w,h);
            if(quality<2){c.save();c.clip(water,'evenodd');practiceSurf(c,practice,time,dx,dy);c.restore();}
            practiceFlag(c,map,time,overview);c.restore();
            tiles.addPath(water,new DOMMatrix().translate(dx,dy));
          }
        }
        c.save();c.clip(tiles,'evenodd');
        if(!quality)Luxury.waterMotion(c,{...view,period:map.endless?[w,h]:null},time);drawWake?.();c.restore();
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
    group('Speedboote',Speedboats.boats.filter(speedboat=>!speedboat.armed&&!speedboat.yacht).map(speedboat=>({speedboat})));
    function boatPreview(){
      const {model,speedboat}=options[picker.value];
      Marinas.showInertia(dialog,speedboat?0:model[3]);
      const selected=options[picker.value];
      Marinas.catalogDetails(dialog.querySelector('.catalog-selection'),speedboat??model,selected.option.disabled,fleetState);
      Marinas.catalogAction(dialog.querySelector('#mallorca-start'),speedboat??model,fleetState,selected.option.disabled,'Ablegen');
      const grid=dialog.querySelector('.catalog-grid');grid.replaceChildren();
      for(const entry of options){
        grid.append(Marinas.catalogCard(entry.speedboat??entry.model,entry===selected,entry.option.disabled,()=>{picker.value=entry.option.value;boatPreview();}));
      }
    }
    picker.onchange=boatPreview;
    const preview=()=>{
      const c=dialog.querySelector(':scope > canvas').getContext('2d');
      c.setTransform(960/width,0,0,600/height,0,0);c.fillStyle='#176e84';c.fillRect(0,0,width,height);
      if(practice===null){chart(c,terrain(select.value),true);drawGates(c,0,true,select.value);}
      else {const map=practiceMaps[practice];c.setTransform(960/(map.width??practiceWidth),0,0,600/(map.height??practiceHeight),0,0);practiceChart(c,practice,select.value,false);practiceFlag(c,map,0,true);}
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
      }
      boatPreview();Marinas.renderShop(dialog,fleetState,updateShop);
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
      dialog.querySelector(':scope > p').textContent=index===null?'Folge den türkisen Pfeilen zwischen den Lichtern in den Detailhafen. Links geht es wieder aufs Meer. Zum Anlegen im gelben Ring abbremsen und „Anlegen“ drücken.':'Freie Fahrt auf einer großen, einfachen Karte. Übe das Steuern und Manövrieren oder probiere ein neues Boot aus.';
      for(const row of dialog.querySelectorAll('.mallorca-weather-setting'))row.hidden=index!==null;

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
      if(options[picker.value].option.disabled){Marinas.buyCatalogBoat(dialog,options[picker.value].model,fleetState,updateShop);return;}
      const {model,speedboat}=options[picker.value];
      dialog.close();parent.close();onStart({mallorca:practice===null,practice,size:Number(dialog.querySelector("#mallorca-size").value),light:select.value,model,speedboat});
    };
  }
  return {choose,create,createPractice,crossing};
})();
