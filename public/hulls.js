// The atlas contains 32, 64 and 192 px waterlines plus emissive glazing.
// A bounded set of 1024 px orthographic renders handles the close views.
const Hulls=(()=>{
  const large=new Map(),paths=new Map(),previews=new WeakMap();
  const shade=document.createElement('canvas'),lit=[];
  const choices=document.querySelectorAll('input[name="hull-style"]');
  const styles=['enthusiast','harbor','hulls'];
  let atlas,active,pending;
  function choose(style){
    for(const input of choices)input.checked=input.value===style;
    pending=null;
    if(active===style)return;
    const next=pending=new Image();
    next.onload=()=>{
      if(pending!==next)return;
      active=style;atlas=next;pending=null;
      large.clear();paths.clear();lit.length=0;
      shade.width=atlas.width;shade.height=atlas.height;
      const c=shade.getContext('2d');
      c.drawImage(atlas,0,0);c.globalCompositeOperation='source-in';
      c.fillStyle='#021e33';c.fillRect(0,0,shade.width,shade.height);
      for(const canvas of document.querySelectorAll('.catalog-card canvas'))previews.get(canvas)?.();
    };
    next.onerror=()=>{
      if(pending!==next)return;
      pending=null;
      const fallback=active??styles[styles.indexOf(style)+1];
      if(fallback)choose(fallback);
    };
    next.src='./assets/'+style+'/fleet.webp?v=1';
  }
  let initial=styles[0];
  try{
    const saved=localStorage.getItem('harbor.hullStyle');
    if(styles.includes(saved))initial=saved;
  }catch{}
  for(const input of choices)input.addEventListener('change',()=>{
    choose(input.value);
    try{localStorage.setItem('harbor.hullStyle',input.value);}catch{}
  });
  choose(initial);
  // Coordinates from the illustrated decks, measured from stern to bow and
  // from port to starboard. Closed wheelhouses have a door but conceal the driver.
  const seats={
    taxi:[.35,.49,true],pilot:[.52,.46,true],torpedo:[.42,.48,true],
    rib:[.49,.60],launch:[.52,.59],tug:[.49,.54,true],sail:[.16,.43],
    ferry:[.48,.46,true],yacht:[.29,.50,true],liner:[.50,.46,true],
    riva:[.49,.59],ocean:[.57,.29,true],grande:[.56,.29,true],cruise:[.62,.35,true],
    sun100:[.58,.59],pred65:[.45,.53,true],hawk55:[.43,.57],pershing:[.42,.50,true],
    princess:[.54,.50,true],wally:[.50,.54,true],marauder:[.47,.60],shadow:[.49,.54,true],
    liberty:[.52,.59],pzero:[.50,.59],l63:[.56,.50,true],aurora:[.56,.47,true],
    patrol:[.33,.50,true],assault:[.33,.50,true],mini:[.46,.43],skiff:[.39,.50,true],
    classic:[.50,.59],sport:[.43,.59],offshore:[.43,.58],glider:[.42,.57],
    jet:[.34,.40],hovercraft:[.50,.46,true],standup:[.38,.42],minijet:[.55,.59],
    waterbike:[.34,.46],tow:[.46,.59],ski:[.40,.59],canoe:[.25,.5],
    enemy0:[.43,.5,true],enemy1:[.45,.5,true],enemy2:[.45,.5,true]
  };
  // Open helms on the new decks, including the upper controls on sportflys.
  const enthusiastSeats={
    taxi:[.51,.58,true],pilot:[.49,.55,true],torpedo:[.49,.54,true],
    tug:[.61,.56,true],skiff:[.55,.55,true],ferry:[.73,.46,true],
    yacht:[.56,.52,true],liner:[.72,.47,true],cruise:[.81,.48,true],
    grande:[.52,.5,true],aurora:[.64,.5,true],pershing:[.54,.54,true],
    princess:[.47,.53,true],patrol:[.5,.51,true],assault:[.51,.5,true],
    hovercraft:[.55,.5,true],ski:[.42,.63],
    rib:[.38,.38],launch:[.42,.45],sail:[.19,.5],riva:[.46,.42],
    ocean:[.51,.41],sun100:[.46,.42],pred65:[.32,.56],hawk55:[.44,.5],
    wally:[.47,.56],shadow:[.45,.59],pzero:[.38,.5],l63:[.35,.56],
    marauder:[.25,.67],liberty:[.37,.41],mini:[.53,.5],classic:[.43,.62],
    sport:[.43,.64],offshore:[.34,.66],glider:[.46,.5],tow:[.43,.62],
    jet:[.48,.5],standup:[.43,.5],minijet:[.35,.36],waterbike:[.35,.5]
  };
  function seat(id){
    const p=(active==='enthusiast'&&enthusiastSeats[id])||seats[id]||[.43,.48,true];
    if(active==='hulls'&&HarborProfiles[id]){
      if(['sport','tow','offshore','glider','ski','rib','launch','riva','classic','liberty','marauder','pzero'].includes(id))return [-.12,.15,false];
      if(['jet','standup','waterbike','minijet'].includes(id))return [-.14,0,false];
      if(id==='mini'||id==='sail')return [-.25,0,false];
    }
    return [p[0]-.5,p[1]-.5,!!p[2]];
  }
  function driverModel(type,sport){
    const id=sport?.special??sport?.yacht??sport?.armed??(sport?(sport.jet?'jet':sport.glider?'glider':sport.offshore?'offshore':sport.tow?'tow':'sport'):type[0]);
    const model=sport?.yacht?Marinas.fleet.find(m=>m[0]===id):type;
    const length=type[3];
    const width=sport&&!sport.yacht?length*sport.width/sport.length:
      length*2*(model[7]?.beam??(id==='cruise'?10:['yacht','grande','ocean','aurora'].includes(id)?13:17))/100;
    const [x,y,hidden]=seat(id);
    return {x:x*length,y:y*width,hidden,id,width,length,size:driverSize(length)};
  }
  function driverSize(length){return Math.min(2.55,length*.145);}
  let screen,player,css=1,quality=0,light={},clock=0,now=0;
  const smooth=(x,a,b)=>{
    const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
    return t*t*(3-2*t);
  };
  function frame(canvas,state,performanceLevel,t,ship){
    player=ship;
    lit.length=0;screen=canvas;
    css=Math.min((canvas.clientWidth||canvas.width)/canvas.width,(canvas.clientHeight||canvas.height)/canvas.height);
    quality=performanceLevel;light=state;clock=t;now=performance.now();
  }
  function high(id){
    let item=large.get(id);
    if(!item){
      const limit=quality>=2?4:12;
      while(large.size>=limit){
        const [key,old]=large.entries().next().value;
        if(now-old.used<250)return;
        large.delete(key);
      }
      const image=new Image();
      item={image,ready:Infinity};
      image.decoding='async';
      image.onload=()=>{
        if(large.get(id)!==item)return;
        const mid=document.createElement('canvas');
        mid.width=448;mid.height=168;
        const paint=mid.getContext('2d');
        paint.imageSmoothingQuality='high';
        paint.drawImage(image,0,0,448,168);
        item.mid=mid;item.ready=performance.now();
      };
      const folder=active==='harbor'&&!HarborProfiles[id]?'hulls':active;
      image.src='./assets/'+folder+'/'+id+'.webp?v=1';
    }
    item.used=now;large.delete(id);large.set(id,item);
    return item;
  }
  function shape(id,widths){
    if(paths.has(id))return paths.get(id);
    const hull=new Path2D(),sides=[];
    for(const s of [-1,1]){
      const rim=new Path2D();
      for(let j=0;j<=20;j++){
        const i=s===1?20-j:j,x=i*5-50,y=s*widths[i]*.01;
        hull.lineTo(x,y);rim.lineTo(x,y);
      }
      sides.push(rim);
    }
    hull.closePath();
    const result={hull,sides};paths.set(id,result);return result;
  }
  // Use the sprite alpha as the light mask, including gaps between floats.
  const reflection=document.createElement('canvas');
  reflection.width=384;reflection.height=144;
  function deckLights(c,x,y,w,alpha,owner){
    const paint=reflection.getContext('2d');
    paint.clearRect(0,0,384,144);
    paint.save();
    if(owner.polish){
      const u=(clock*.22%1)*580-100;
      const shine=paint.createLinearGradient(u-48,30,u+34,75);
      shine.addColorStop(0,'#defaff00');shine.addColorStop(.4,'#defaff35');
      shine.addColorStop(.51,'#ffffff97');shine.addColorStop(.62,'#efffff3b');shine.addColorStop(1,'#ffffff00');
      paint.globalAlpha=owner.polish;paint.fillStyle=shine;paint.fillRect(0,0,384,144);
      for(let i=0;i<8;i++){
        const px=38+i*42,py=i%2?34:108;
        paint.globalAlpha=owner.polish*Math.max(0,1-Math.abs(u-px)/46);
        const glint=paint.createRadialGradient(px,py,0,px,py,10);
        glint.addColorStop(0,'white');glint.addColorStop(1,'#ceffff00');
        paint.fillStyle=glint;paint.fillRect(px-10,py-10,20,20);
      }
    }
    if(owner.disco){
      paint.globalAlpha=.65;
      for(let i=0;i<4;i++){
        const phase=clock*1.35+i*Math.PI*.5;
        const u=155+Math.cos(phase)*117,v=72+Math.sin(phase*2+i)*36;
        const spot=paint.createRadialGradient(u,v,0,u,v,55);
        spot.addColorStop(0,['#f83d97','#38e6ff','#b98aff','#ffb54f'][i]);
        spot.addColorStop(1,'transparent');paint.fillStyle=spot;paint.fillRect(u-55,v-55,110,110);
      }
      for(const side of [-1,1])for(let i=0;i<13;i++){
        paint.fillStyle='hsl('+((clock*52+i*22)%360)+' 100% 72%)';
        paint.beginPath();paint.arc(36+i*19,72+side*37,2.4,0,7);paint.fill();
      }
    }
    paint.globalAlpha=1;paint.globalCompositeOperation='destination-in';
    paint.drawImage(atlas,x,y,192,72,0,0,384,144);
    paint.restore();
    c.save();c.globalAlpha=alpha;c.globalCompositeOperation='screen';
    c.drawImage(reflection,-50,-w,100,w*2);c.restore();
  }
  function draw(c,b,id,length,width,angle=b.a,submerged=false,worldLength=length){
    const data=HullData[id];
    if(!data||!atlas)return false;
    const [x,y,original]=data,m=c.getTransform(),world=c.canvas===screen;
    const widths=active==='enthusiast'?EnthusiastProfiles[id]:
      active==='harbor'?(HarborProfiles[id]??original):original;
    const projected=length*Math.hypot(m.a,m.b),px=projected*(world?css:1);
    const radius=.68*(projected+width*Math.hypot(m.c,m.d));
    if(m.e+radius<0||m.f+radius<0||m.e-radius>c.canvas.width||m.f-radius>c.canvas.height)return true;
    const alpha=c.globalAlpha,w=width*50/length;
    const {hull,sides}=px>117?shape(id,widths):{};
    const theta=.896-(angle||0),sx=Math.cos(theta),sy=Math.sin(theta);
    const daylight=world?1-(light.dark||0):1,lamps=world?light.lamps||0:0;
    const fine=smooth(px,57,85),close=smooth(px,117,166),micro=smooth(px,240,318);
    c.save();c.scale(length/100,length/100);
    if(world&&!submerged){
      const rise=1+(b.pitchRise||0)+(light.warm||0)*2;
      if(shade.width===atlas.width){
        c.globalAlpha=alpha*.48;
        c.drawImage(shade,x,y,192,72,-50+sx*1.45*rise,-w+sy*1.45*rise,100,2*w);
      }
      if(close&&quality===0){
        const v=b.v??(b.speed||0)/30;
        const motion=Math.min(1,Math.abs(v)/3.3),wash=Math.min(1,(b.thrust||0)*.55+motion*.65);
        const phase=clock*2+(b.x||0)*.027;
        c.save();c.scale(1,w);
        for(let i=0;i<2;i++){
          const side=i?1:-1;
          if(active!=='enthusiast'){
            c.globalAlpha=alpha*close*(.13+.065*Math.sin(phase+side));
            c.strokeStyle=daylight<.6?'#86b4c6':'#bde7e8';c.lineWidth=.13;
            c.setLineDash([3.5,1.8,1.4,2.1]);c.lineDashOffset=side*phase;
            c.stroke(sides[i]);
          }
          if(wash>.03){
            c.globalAlpha=alpha*close*wash*.48;
            c.strokeStyle='#e3ffff';c.lineWidth=.032+.067*motion;
            c.lineDashOffset=side*clock*(v<0?-14:14);
            c.setLineDash([6,1,1.3,1.6]);c.stroke(sides[i]);
          }
        }
        c.restore();
      }
    }
    const sprite=(u,v,size,opacity)=>{
      if(opacity<=0)return;
      c.globalAlpha=alpha*opacity;
      c.drawImage(atlas,u,v,size,size*.375,-50,-w,100,w*2);
    };
    const middle=smooth(px,24,36);
    const item=world&&px>108&&quality<4?high(id):null;
    const detail=item?.mid?close*smooth(now-item.ready,0,180):0;
    if(middle<1)sprite(x+136,y+76,32,1);
    if(fine<1)sprite(x+68,y+76,64,middle);
    if(detail<1)sprite(x,y,192,fine);
    if(detail){
      if(micro<1){c.globalAlpha=alpha*detail;c.drawImage(item.mid,-50,-w,100,w*2);}
      if(micro){c.globalAlpha=alpha*detail*micro;c.drawImage(item.image,-50,-w,100,w*2);}
    }
    if(close&&world&&quality<3&&id!=='waterbike'&&active!=='enthusiast'){
      c.save();c.scale(1,w);
      c.globalAlpha=alpha*close*daylight*.39;
      c.strokeStyle=light.warm>.08?'#ffd19d':'#edffff';
      c.lineWidth=.038;
      c.globalAlpha*=Math.abs(sy);
      c.stroke(sides[sy>0?0:1]);
      c.restore();
      if(quality===0){
        c.save();c.scale(1,w);c.clip(hull);c.scale(1,1/w);
        const gloss=c.createLinearGradient(-sx*34,-sy*34,sx*34,sy*34);
        const peak=.46+.22*Math.sin(theta)+.015*Math.sin(clock*1.8);
        gloss.addColorStop(0,'#ffe5bf00');gloss.addColorStop(peak-.1,'#ffffff00');
        gloss.addColorStop(peak,light.warm>.08?'#ffcd85':'#e9ffff');
        gloss.addColorStop(peak+.05,'#ffffff00');gloss.addColorStop(1,'#142d42');
        c.globalAlpha=alpha*close*daylight*(.12+.05*micro);
        c.fillStyle=gloss;c.fillRect(-50,-w,100,2*w);c.restore();
      }
    }
    c.globalAlpha=alpha;
    const owner=b.crewOwner??b;
    if(world&&!submerged&&px>30&&(owner.polish||owner===player&&owner.disco)){
      deckLights(c,x,y,w,alpha,owner);
    }
    if(world&&(b.crewOwner??b)===player&&player.driverPresent&&!submerged){
      const [x,y,hidden]=seat(id);
      if(!hidden)BoatCrew.guest(c,x*100,y*w*2,0,clock,3,id==='standup'?'ride':'helm',100*driverSize(worldLength)/worldLength);
    }
    if(world&&!submerged&&px>27)Marine.decorate(c,b,id,w,px,clock,quality,(b.crewOwner??b)===player,widths,active==='enthusiast');
    if(world&&lamps>.02&&b.deckOccupied!==false&&!submerged&&px>24){
      lit.push({m,x,y,length,width,alpha:alpha*lamps,fine,nav:!b.deckMoored&&id!=='canoe',edge:widths[11]*.0045});
    }
    c.restore();return true;
  }
  // Composite emissive glass after the global dusk filter, using the exact
  // animated pose (including recoil, heave, pitch and any camera rotation).
  function illuminate(c){
    if(c.canvas!==screen||!lit.length)return;
    c.save();
    for(const {m,x,y,length,width,alpha,fine,nav,edge} of lit){
      c.setTransform(m);
      c.globalAlpha=alpha*(.42+.32*fine);
      c.drawImage(atlas,x,y+76,64,24,-length/2,-width/2,length,width);
      if(!fine)continue;
      c.globalAlpha=alpha*fine;c.fillStyle='#ffde9e';
      c.fillRect(-length*.003,-width*.017,length*.006,width*.034);
      if(nav)for(const s of [-1,1]){
        const col=s<0?'#ff5442':'#41ffac';
        c.fillStyle=col;c.beginPath();c.arc(length*.05,s*width*edge,length*.0055,0,7);c.fill();
        if(quality<2)Daylight.lamp(c,length*.05,s*width*edge,length*.043,alpha*fine*.53,col);
      }
    }
    lit.length=0;c.restore();
  }
  function preview(canvas,paint){
    previews.set(canvas,paint);
    paint();
  }
  return {draw,frame,illuminate,preview,driverModel,get style(){return active;}};
})();
