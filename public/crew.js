// Passengers brace on fast small boats. All dimensions use the boat's local coordinates.
const BoatCrew=(()=>{
  function drawLocal(c,length,width,speed,t,waves=0){
    const intensity=Math.max(0,Math.min(1,(speed-.30)/.24));
    if(intensity<=0)return;
    c.save();c.globalAlpha*=intensity;
    const size=Math.max(3,Math.min(6,length*.055)),sway=Math.sin(t*5.2)*.7+Math.sin(t*8.3)*Math.min(2,Math.abs(waves)*4);
    for(let i=0;i<2;i++){
      const x=-length*.22+sway*(i?-.8:1),y=(i?1:-1)*width*.20;
      const waving=Math.sin(t*.57+i*2.7)>.79;
      c.save();c.translate(x,y);c.rotate(-.16*intensity+Math.sin(t*5+i)*.12*intensity);
      c.lineCap='round';c.lineWidth=size*.35;c.strokeStyle='#e7ae80';c.beginPath();
      c.moveTo(-size*.1,-size*.34);c.lineTo(size*.5,-size*.75);
      c.moveTo(-size*.1,size*.34);
      if(waving)c.lineTo(size*(.6+.35*Math.sin(t*12)),size*(1.1+.35*Math.cos(t*12)));
      else c.lineTo(-size*.5,size*.8);
      c.stroke();c.fillStyle=i?'#ef7155':'#e6d9a1';c.beginPath();c.ellipse(0,0,size*.58,size*.46,0,0,Math.PI*2);c.fill();
      c.fillStyle='#eec09a';c.beginPath();c.arc(size*.45,0,size*.35,0,Math.PI*2);c.fill();
      c.fillStyle=i?'#5e3a2b':'#aa8051';c.beginPath();c.arc(size*.52,-size*.07,size*.24,0,Math.PI*2);c.fill();c.restore();
    }
    c.restore();
  }
  function draw(c,boat,length,width,max,t){
    const speed=Math.hypot(boat.v??boat.speed??0,boat.sway??0)/max;
    c.save();c.translate(boat.x,boat.y);c.rotate(boat.a);drawLocal(c,length,width,speed,t,boat.waveRoll??boat.roll??0);c.restore();
  }
  const identities=new WeakMap();
  let nextIdentity=0;
  const looks=[
    ['#e9b18b','#b88b43','#e9eee8',1.03],['#bc805d','#30251e','#e66b70',.94],
    ['#f0c4a4','#983e27','#74b1bd',1.10],['#d39b78','#544032','#f1cb73',.88],
    ['#a66c50','#211c22','#e5a5bf',1.04],['#e3ad8b','#73563d','#536c9a',1]
  ];
  function figure(c,size,look,activity,t){
    const [skin,hair,shirt,shape]=look;
    const reclined=activity==='rest',wave=activity==='wave',kiss=activity==='kiss';
    c.save();c.scale(size,size);
    const oval=(x,y,rx,ry,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();};
    const limb=(points,color,width)=>{c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();};
    oval(-.22,.13,.86,.54,'#172a3655');
    for(const side of [-1,1]){
      limb([[-.30,side*.18],[-.66,side*.22],[-(reclined?1.24:.84),side*.23]],reclined?skin:'#52657a',.19);
      oval(-(reclined?1.24:.84),side*.23,.13,.11,'#e7e4db');
    }
    oval(-.08,0,.49,.32*shape,shirt);
    oval(.16,0,.24,.34*shape,shirt);
    const armY=wave?.63+.18*Math.sin(t*9):kiss?.22:.52;
    limb([[.18,-.23],[.08,-.43],[.38,-.50]],skin,.15);
    limb([[.18,.23],[wave?.36:.02,.45],[kiss?.56:wave?.67:-.26,armY]],skin,.15);
    oval(.49,0,.29,.26,hair);
    oval(.56,0,.21,.19,skin);
    oval(.64,-.08,.025,.025,'#3b302b');oval(.64,.08,.025,.025,'#3b302b');
    oval(.39,-.10,.17,.22,hair);
    if(kiss&&Math.sin(t*4)>0){oval(.94,.1,.07,.07,'#e996a0');oval(1.12,.18,.045,.045,'#efaeb5');}
    c.restore();
  }
  function leisure(c,v,length,width,max,t,neighbors=[],large=length>=70){
    if(!Number.isFinite(t)||length<27||!Number.isFinite(v.a))return;
    if(Math.hypot(v.v??v.speed??0,v.sway??0)/max>(large?.56:.35))return;
    if(!identities.has(v))identities.set(v,nextIdentity++);
    const id=identities.get(v),cycle=t+id*13.71;
    const period=large?52:67,phase=cycle%period;
    if(phase<8||phase>period*(large?.63:.36))return;
    const index=Math.floor(cycle/period)+id;
    const side=index%2?1:-1;
    let nearby=null,best=length*2+42;
    for(const other of neighbors){
      if(other===v)continue;
      const distance=Math.hypot(other.x-v.x,other.y-v.y);
      if(distance<best&&distance>length*.3){nearby=other;best=distance;}
    }
    const activity=large&&index%5===0?'rest':nearby?(index%4===0?'kiss':'wave'):(index%3===0?'wave':'look');
    const size=Math.max(2.2,Math.min(4.5,length*.052)),aft=-length*.32;
    const rail=width*.37,seat=width*.15,position=activity==='rest'?seat:side*rail;
    c.save();c.translate(v.x,v.y);c.rotate(v.a);
    c.globalAlpha*=Math.min(1,(phase-8)/1.4,(period*(large?.63:.36)-phase)/1.4);
    if(activity==='rest'){
      c.fillStyle='#efe6d2';c.beginPath();c.roundRect(aft-size*1.6,position-size*.56,size*3,size*1.12,size*.18);c.fill();
    }
    const facing=nearby&&activity!=='rest'?Math.atan2(nearby.y-v.y,nearby.x-v.x)-v.a:side*Math.PI/2;
    c.save();c.translate(aft,position);c.rotate(activity==='rest'?0:facing);
    figure(c,size,looks[index%looks.length],activity,t);c.restore();
    // A companion sometimes joins halfway through the visit.
    if(large&&index%3===1&&phase>17){
      c.save();c.translate(aft+size*2.7,-position*.65);c.rotate(-side*Math.PI/2);
      figure(c,size,looks[(index+3)%looks.length],index%2?'look':'wave',t+.7);c.restore();
    }
    c.restore();
    return true;
  }
  // A visit retains its own identity from the promenade to the boat and back.
  function visit(v,path,delay=0,departure=false){
    let stage='away',elapsed=-delay,light=0,position=0;
    const distance=path.slice(1).map((p,i)=>Math.hypot(p[0]-path[i][0],p[1]-path[i][1]));
    const total=distance.reduce((a,b)=>a+b,0);
    const walkTime=Math.max(2,total/17);
    const id=Math.floor(Math.random()*looks.length);
    let nextDeparture=departure;
    function enter(next){stage=next;elapsed=0;}
    return {
      get ready(){return stage==='ready';},
      get aboard(){return ['prepare','ready','stay','sailing','arrived','dark'].includes(stage);},
      get stage(){return stage;},
      get light(){return light;},
      depart(){enter('sailing');},
      arrive(){enter('arrived');},
      tick(dt){
        elapsed+=dt;
        const desired=['ready','stay','sailing','arrived'].includes(stage)||(stage==='prepare'&&elapsed>2);
        light+=(Number(desired)-light)*(1-Math.exp(-dt*3));
        if(stage==='away'&&elapsed>=8+id*2)enter('approach');
        else if(stage==='approach'){
          position=Math.min(1,elapsed/walkTime);
          if(position>=1)enter('board');
        }else if(stage==='board'&&elapsed>=.6)enter('prepare');
        else if(stage==='prepare'&&elapsed>=5)enter(nextDeparture?'ready':'stay');
        else if(stage==='stay'&&elapsed>=18+id*4)enter('dark');
        else if(stage==='arrived'&&elapsed>=5)enter('dark');
        else if(stage==='dark'&&elapsed>=2)enter('leave');
        else if(stage==='leave'){
          position=Math.max(0,1-elapsed/walkTime);
          if(position<=0){nextDeparture=departure&&Math.random()<.7;enter('away');}
        }
      },
      draw(c,t){
        if(stage==='away')return;
        const onBoard=this.aboard;
        if(onBoard&&v.speedboat?.jet)return;
        let x,y,a;
        if(onBoard){
          const step=Math.sin(t*.7+id)*Math.min(5,v.type[3]*.07)-v.type[3]*.18;
          x=v.x+Math.cos(v.a)*step;y=v.y+Math.sin(v.a)*step;a=v.a+Math.sin(t*.45)*.5;
        }else{
          let remaining=position*total,i=0;
          while(i<distance.length-1&&remaining>distance[i]){remaining-=distance[i];i++;}
          const [sx,sy]=path[i],[ex,ey]=path[i+1],f=remaining/Math.max(.001,distance[i]);
          x=sx+(ex-sx)*f;y=sy+(ey-sy)*f;a=Math.atan2(ey-sy,ex-sx)+(stage==='leave'?Math.PI:0);
        }
        if(!Luxury.visible(x,y,12))return;
        c.save();c.translate(x,y);c.rotate(a);
        if(!onBoard&&stage!=='board'){
          const stride=Math.sin(t*9)*1.8;c.strokeStyle='#52657a';c.lineWidth=1.5;
          c.beginPath();c.moveTo(-2,-1);c.lineTo(-4+stride,-1);c.moveTo(-2,1);c.lineTo(-4-stride,1);c.stroke();
        }
        figure(c,3.8,looks[id],onBoard&&Math.sin(t*.65+id)>.75?'wave':'look',t);
        if(v.skier&&stage!=='sailing'){
          c.translate(-9,2);figure(c,3.5,looks[(id+2)%looks.length],'look',t+.7);
        }
        c.restore();
      }
    };
  }
  return {draw,drawLocal,leisure,visit};
})();
