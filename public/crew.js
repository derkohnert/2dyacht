// Passengers brace on fast small boats. All dimensions use the boat's local coordinates.
const BoatCrew=(()=>{
  const fastStates=new WeakMap();
  const hash=n=>{const value=Math.sin(n*12.9898+78.233)*43758.5453;return value-Math.floor(value);};
  const smooth=value=>{const f=Math.max(0,Math.min(1,value));return f*f*(3-2*f);};
  function waveMotion(t,id,triggeredElapsed){
    const period=39+hash(id+1)*32,offset=hash(id+7)*period;
    const clock=t+offset,cycle=Math.floor(clock/period);
    const start=4+hash(id+cycle*19+3)*12;
    const duration=2.8+hash(id+cycle*11+19)*2.1;
    const elapsed=triggeredElapsed===undefined?clock-cycle*period-start:triggeredElapsed-hash(id+23)*.45;
    const amount=smooth(elapsed/.55)*smooth((duration-elapsed)/.7);
    const speed=6.5+hash(id+cycle*23+31)*4.3;
    const swing=Math.sin(elapsed*speed+hash(id+43)*1.6)+.13*Math.sin(elapsed*speed*.57);
    return {amount,swing};
  }
  function activity(t,id,setting='land'){
    if(waveMotion(t,id).amount>.001)return 'wave';
    const period=68,clock=t+id*11.37,cycle=Math.floor(clock/period),phase=clock-cycle*period;
    if(phase<8||phase>48)return 'look';
    const choice=((cycle+Math.floor(Math.abs(id)*3))%5+5)%5;
    if(choice===0)return 'look';
    if(choice===1)return phase>15&&phase<36?'smoke':'look';
    if(choice===2)return phase>16&&phase<24?'phone':'look';
    if(choice===3)return phase>19&&phase<27?'drink':'look';
    return setting==='deck'&&phase>12&&phase<44?'rest':'look';
  }
  const waveBriefly=(t,id)=>waveMotion(t,id).amount>.001;
  function smoke(c,x,y,t,id=0,figureSize=1,wind={x:0,y:0}){
    const tr=c.getTransform(),zoom=Math.hypot(tr.a,tr.b)/(c.canvas.width/960)/figureSize;
    if(zoom<2.1)return;
    c.save();c.lineCap='round';
    c.strokeStyle='#f6ead2';c.lineWidth=.11;c.beginPath();c.moveTo(x,y);c.lineTo(x+.34,y-.09);c.stroke();
    c.fillStyle='#ff713b';c.beginPath();c.arc(x+.34,y-.09,.06,0,Math.PI*2);c.fill();
    const flowX=wind.x*.8,flowY=wind.y*.8;
    for(let i=0;i<3;i++){
      const age=(t*.27+i/3+id*.17)%1,spread=.14+i*.05;
      const x0=x+.34+flowX*age,y0=y-.09+(flowY-.7)*age;
      c.globalAlpha=.18*(1-age);c.strokeStyle='#e7e6dc';c.lineWidth=spread*(.5+age);
      c.beginPath();c.moveTo(x0,y0);c.bezierCurveTo(x0+flowX*.18+Math.sin(t+id+i)*.12,y0-.15,x0+flowX*.38-.1,y0-.4,x0+flowX*.6,y0-.65);c.stroke();
    }
    c.restore();
  }
  function drawLocal(c,length,width,speed,t,waves=0,boat,figureLength=length){
    const target=Math.max(0,Math.min(1,(speed-.30)/.24));
    const state=boat?(fastStates.get(boat)??{t,amount:0}):null;
    if(state){const dt=Math.max(0,Math.min(.2,t-state.t));state.amount+=(target-state.amount)*(1-Math.exp(-dt*2));state.t=t;fastStates.set(boat,state);}
    const intensity=state?state.amount:target;
    if(intensity<.01)return false;
    c.save();c.globalAlpha*=intensity;
    const size=Math.max(3,Math.min(6,figureLength*.055)),sway=Math.sin(t*5.2)*.7+Math.sin(t*8.3)*Math.min(2,Math.abs(waves)*4);
    for(let i=0;i<2;i++){
      const x=-length*(.05+.17*intensity)+sway*(i?-.8:1),y=(i?1:-1)*width*.20*intensity;
      if(boat&&!identities.has(boat))identities.set(boat,nextIdentity++);
      const id=(boat?identities.get(boat)*13:0)+i;
      const waving=waveBriefly(t,id);
      c.save();c.translate(x,y);c.rotate(-.16*intensity+Math.sin(t*5+i)*.12*intensity);
      figure(c,size,looks[i],waving?'wave':'look',t,undefined,id);c.restore();
    }
    c.restore();return true;
  }
  function draw(c,boat,length,width,max,t,figureLength=length){
    const speed=Math.hypot(boat.v??boat.speed??0,boat.sway??0)/max;
    c.save();c.translate(boat.x,boat.y);c.rotate(boat.a);const visible=drawLocal(c,length,width,speed,t,boat.waveRoll??boat.roll??0,boat,figureLength);c.restore();return visible;
  }
  const identities=new WeakMap(),leisureStates=new WeakMap();
  let nextIdentity=0;
  const looks=[
    ['#e9b18b','#b88b43','#e9eee8',1.03],['#bc805d','#30251e','#e66b70',.94],
    ['#f0c4a4','#983e27','#74b1bd',1.10],['#d39b78','#544032','#f1cb73',.88],
    ['#a66c50','#211c22','#e5a5bf',1.04],['#e3ad8b','#73563d','#536c9a',1]
  ];
  function figure(c,size,look,activity,t,wind,id=0,waveElapsed){
    const [skin,hair,shirt,shape]=look;
    const reclined=activity==='rest',wave=activity==='wave',kiss=activity==='kiss';
    c.save();c.scale(size,size);
    const oval=(x,y,rx,ry,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();};
    const limb=(points,color,width)=>{c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();};
    oval(-.22,.13,.86,.54,'#172a3655');
    for(const side of [-1,1]){
      const foot=-(reclined?1.24:.84)+(activity==='walk'?side*.22*Math.sin(t*9):0);
      limb([[-.30,side*.18],[-.66,side*.22],[foot,side*.23]],reclined?skin:'#52657a',.19);
      oval(foot,side*.23,.13,.11,'#e7e4db');
    }
    oval(-.08,0,.49,.32*shape,shirt);
    oval(.16,0,.24,.34*shape,shirt);
    const gesture=wave?waveMotion(t,id,waveElapsed):{amount:0,swing:0};
    const raise=gesture.amount,restY=kiss?.22:activity==='smoke'?.25:.52;
    const elbowX=.02+.34*raise,elbowY=.45+.04*raise;
    const handX=(kiss?.56:-.26)*(1-raise)+(.68+.10*gesture.swing)*raise;
    const handY=restY+( .64+.15*gesture.swing-restY)*raise;
    limb([[.18,-.23],[.08,-.43],[.38,-.50]],skin,.15);
    limb([[.18,.23],[elbowX,elbowY],[handX,handY]],skin,.15);
    oval(.49,0,.29,.26,hair);
    oval(.56,0,.21,.19,skin);
    oval(.64,-.08,.025,.025,'#3b302b');oval(.64,.08,.025,.025,'#3b302b');
    oval(.39,-.10,.17,.22,hair);
    if(activity==='smoke')smoke(c,.7,.25,t,look[3],size,wind);
    if(activity==='phone'){oval(.45,.5,.13,.19,'#193d4a');oval(.48,.49,.07,.11,'#8dc6cf');}
    if(activity==='drink'){oval(-.26,.51,.14,.12,'#f2e7d2');oval(-.26,.51,.08,.07,'#7c5035');}
    if(kiss&&Math.sin(t*4)>0){oval(.94,.1,.07,.07,'#e996a0');oval(1.12,.18,.045,.045,'#efaeb5');}
    c.restore();
  }
  function atAnchor(c,b,length){
    if(!b.anchor)return;
    const {elapsed,depth}=b.anchor;
    c.save();c.translate(b.x,b.y);c.rotate(b.a);
    const x=b.anchor.localX,edge=b.anchor.edge,reach=edge+(b.anchor.reach-edge)*depth;
    c.strokeStyle='#c9d8db';c.lineWidth=1.3;c.setLineDash([2,1]);
    c.beginPath();c.moveTo(x,edge);c.lineTo(x,reach);c.stroke();
    c.globalAlpha=1-depth*.48;c.font='12px system-ui';c.textAlign='center';
    c.fillText('⚓',x,reach+4);c.globalAlpha=1;
    if(length>=32){
      const size=Math.min(5,length*.062);
      const kiss=elapsed%94>50&&elapsed%94<55;
      c.translate(length*.24,0);
      for(const side of [-1,1]){
        c.save();c.translate(0,side*size*(kiss?.74:.64));
        c.rotate(kiss?-side*Math.PI/2:Math.PI);
        figure(c,size,looks[side>0?1:4],kiss?'kiss':'rest',elapsed);
        c.restore();
      }
    }
    c.restore();
  }
  function leisure(c,v,length,width,max,t,neighbors=[],large=length>=70){
    if(v.anchor)return true;
    if(!Number.isFinite(t)||length<27||!Number.isFinite(v.a))return;
    const speed=Math.hypot(v.v??v.speed??0,v.sway??0)/max;
    if(!identities.has(v))identities.set(v,nextIdentity++);
    const id=identities.get(v),cycle=t+id*13.71;
    const period=large?52:67,phase=cycle%period;
    const start=large?5:8,end=period*(large?.90:.36);
    const target=phase>=start&&phase<=end&&speed<=(large?.85:.35)?Math.max(0,Math.min(1,(phase-start)/2.5,(end-phase)/2.5)):0;
    const state=leisureStates.get(v)??{t,progress:0};
    state.progress+=(target-state.progress)*(1-Math.exp(-Math.max(0,Math.min(.2,t-state.t))*2));state.t=t;leisureStates.set(v,state);
    const progress=state.progress;if(progress<.01)return;
    const index=Math.floor(cycle/period)+id;
    const side=index%2?1:-1;
    let nearby=null,best=length*2+42;
    for(const other of neighbors){
      if(other===v)continue;
      const distance=Math.hypot(other.x-v.x,other.y-v.y);
      if(distance<best&&distance>length*.3){nearby=other;best=distance;}
    }
    const moment=phase-start;
    const waveId=id*31+5;
    const scheduled=activity(t,waveId,'deck');
    const action=progress<.98?'look':scheduled==='wave'&&!nearby?'look':scheduled;
    const size=large?3.6:Math.max(2.2,Math.min(4.5,length*.052)),aft=-length*.32;
    const rail=width*.37,seat=width*.15,position=action==='rest'?seat:side*rail;
    c.save();c.translate(v.x,v.y);c.rotate(v.a);
    c.globalAlpha*=Math.min(1,progress*3);
    if(action==='rest'){
      c.fillStyle='#efe6d2';c.beginPath();c.roundRect(aft-size*1.6,position-size*.56,size*3,size*1.12,size*.18);c.fill();
    }
    const facing=nearby&&action!=='rest'?Math.atan2(nearby.y-v.y,nearby.x-v.x)-v.a:side*Math.PI/2;
    c.save();c.translate(aft*progress,position*progress);c.rotate(progress<.98?(moment<2.5?Math.PI:0):action==='rest'?0:facing);
    const angle=progress<.98?(moment<2.5?Math.PI:0):action==='rest'?0:facing;
    const speedWind=Math.max(-4,Math.min(4,(v.v??v.speed??0)*.6));
    const wind={x:-speedWind*Math.cos(angle),y:speedWind*Math.sin(angle)};
    figure(c,size,looks[index%looks.length],action,t,wind,waveId);c.restore();
    // A companion sometimes joins halfway through the visit.
    if(large)for(let j=0;j<(length>=120?5:3);j++){
      const join=Math.max(0,Math.min(1,(phase-8-j*2)/2.5,progress));
      if(!join)continue;
      const x=-length*.33+(j+1)*length*.095,y=(j%2?1:-1)*width*.36;
      c.save();c.translate(x,y);c.globalAlpha*=Math.min(1,join*3);c.rotate((j%2?1:-1)*Math.PI/2);
      const guestAngle=(j%2?1:-1)*Math.PI/2;
      figure(c,size,looks[(index+j+3)%looks.length],activity(t+.7,waveId+19+j,'deck'),t+.7,{x:-speedWind*Math.cos(guestAngle),y:speedWind*Math.sin(guestAngle)},waveId+19+j);c.restore();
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
    const id=Math.floor(Math.random()*looks.length),waveId=nextIdentity++*17+id;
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
        }else if(stage==='board'&&elapsed>=.9)enter('prepare');
        else if(stage==='prepare'&&elapsed>=5)enter(nextDeparture?'ready':'stay');
        else if(stage==='stay'&&elapsed>=18+id*4)enter('dark');
        else if(stage==='arrived'&&elapsed>=5)enter('dark');
        else if(stage==='dark'&&elapsed>=2)enter('disembark');
        else if(stage==='disembark'&&elapsed>=.9)enter('leave');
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
          const step=-v.type[3]*.18;
          x=v.x+Math.cos(v.a)*step;y=v.y+Math.sin(v.a)*step;a=v.a;
        }else{
          let remaining=position*total,i=0;
          while(i<distance.length-1&&remaining>distance[i]){remaining-=distance[i];i++;}
          const [sx,sy]=path[i],[ex,ey]=path[i+1],f=remaining/Math.max(.001,distance[i]);
          x=sx+(ex-sx)*f;y=sy+(ey-sy)*f;a=Math.atan2(ey-sy,ex-sx)+(stage==='leave'?Math.PI:0);
        }
        if(stage==='board'||stage==='disembark'){
          const [sx,sy]=path.at(-1),bx=v.x-Math.cos(v.a)*v.type[3]*.18,by=v.y-Math.sin(v.a)*v.type[3]*.18;
          const p=Math.min(1,elapsed/.9),f=stage==='board'?p:1-p;
          x=sx+(bx-sx)*f;y=sy+(by-sy)*f;a=Math.atan2(by-sy,bx-sx)+(stage==='board'?0:Math.PI);
        }
        if(!Luxury.visible(x,y,12))return;
        c.save();c.translate(x,y);c.rotate(a);
        if(!onBoard&&stage!=='board'){
          const stride=Math.sin(t*9)*1.8;c.strokeStyle='#52657a';c.lineWidth=1.5;
          c.beginPath();c.moveTo(-2,-1);c.lineTo(-4+stride,-1);c.moveTo(-2,1);c.lineTo(-4-stride,1);c.stroke();
        }
        const flow=onBoard?Math.max(-4,Math.min(4,(v.v??v.speed??0)*.6)):0;
        figure(c,3.8,looks[id],onBoard?activity(t,waveId,'deck'):'walk',t,{x:-flow*Math.cos(v.a-a),y:-flow*Math.sin(v.a-a)},waveId);
        if(v.skier&&stage!=='sailing'){
          c.translate(-9,2);figure(c,3.5,looks[(id+2)%looks.length],'look',t+.7);
        }
        c.restore();
      }
    };
  }
  function passengers(c,b,length,t){
    const transfer=b.passengerTransfer,count=transfer?.count??b.deckPassengers??0;
    const party=length>=70&&!transfer&&count>0&&(Math.floor(t/48)%5===2);
    if(party){
      c.save();c.translate(b.x,b.y);c.rotate(b.a);c.globalCompositeOperation='lighter';
      for(let i=0;i<3;i++){c.globalAlpha=.22;c.fillStyle=['#ff578d','#55dfff','#d9ff63'][(i+Math.floor(t*4))%3];c.beginPath();c.arc(-length*.12+i*length*.12,Math.sin(t*3+i)*length*.07,length*.08,0,Math.PI*2);c.fill();}
      for(let i=0;i<48;i++){const x=-length*.4+(i%12)*length*.065,y=((Math.floor(i/12)-1.5)*length*.045);c.globalAlpha=.45+.45*Math.sin(t*5+i*2)**2;c.fillStyle=['#ff648b','#6fe9ff','#ffe66c','#bc8cff'][i%4];c.beginPath();c.arc(x,y,Math.max(.7,length*.009),0,Math.PI*2);c.fill();}c.restore();
    }
    if(!identities.has(b))identities.set(b,nextIdentity++);
    const identity=identities.get(b)*37;
    for(let i=0;i<count;i++){
      const along=-length*.16+i*length*.14;
      const x=b.x+Math.cos(b.a)*along,y=b.y+Math.sin(b.a)*along;
      if(transfer){
        const phase=Math.max(0,Math.min(1,(transfer.elapsed-i*.32)/(transfer.duration-.32)));
        const f=transfer.loading?phase:1-phase;
        const sx=transfer.x+i*5,sy=transfer.y;
        guest(c,sx+(x-sx)*f,sy+(y-sy)*f,Math.atan2(y-sy,x-sx)+(transfer.loading?0:Math.PI),t,i,'walk',3.6);
      }else if(length>=45)guest(c,x,y,b.a+(party?Math.sin(t*5+i)*.45:0),t,identity+i,activity(t,identity+i,'deck'),3.6,{x:-Math.max(-4,Math.min(4,(b.v??b.speed??0)*.6)),y:0});
    }
  }
  function guest(c,x,y,a,t,id,activity='look',size=4,wind,waveElapsed){
    c.save();c.translate(x,y);c.rotate(a);
    figure(c,size,looks[Math.abs(Math.trunc(id)||0)%looks.length],activity,t,wind,id,waveElapsed);c.restore();
  }
  return {passengers,activity,smoke,atAnchor,draw,drawLocal,leisure,visit,guest,waveBriefly,waveMotion};
})();
