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
  const mooredSeeds=new WeakMap();
  function mooredLevel(v,t,light){
    if(light.lamps<.3||!Number.isFinite(t))return 0;
    if(!mooredSeeds.has(v)){
      const seed=Math.abs(Math.sin(v.x*12.9898+v.y*78.233+(v.type?.[3]??0)*.37)*43758.5453);
      mooredSeeds.set(v,seed-Math.floor(seed));
    }
    const seed=mooredSeeds.get(v);
    if(seed>.24)return 0;
    const phase=(t+seed*270)%92;
    return Math.max(0,Math.min(1,(phase-12)/2,(42-phase)/3))*Math.min(1,(light.lamps-.3)/.35);
  }
  function moored(c,v,length,t,level){
    if(level<=.01)return;
    const seed=mooredSeeds.get(v),index=Math.floor(seed*1000)%looks.length;
    const size=Math.max(2.2,Math.min(4.5,length*.052));
    c.save();c.globalAlpha*=level;c.translate(v.x,v.y);c.rotate(v.a);
    c.translate(-length*.22+Math.sin(t*.65+seed*20)*length*.035,0);
    c.rotate(Math.sin(t*.42+seed*9)*.3);
    figure(c,size,looks[index],'look',t);
    if(seed<.09){c.translate(size*2.7,size*.5);figure(c,size,looks[(index+2)%looks.length],'wave',t);}
    c.restore();
  }
  return {draw,drawLocal,leisure,mooredLevel,moored};
})();
