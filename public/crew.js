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
    if(phase<12)return ['shade','stretch','point','photo'][Math.abs(Math.floor(id)+cycle)%4];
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
    if(boat?.driverManaged||boat?.visit)return false;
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
  function figure(c,size,look,activity,t,wind,id=0,waveElapsed,seated=activity==='helm'||activity==='sit'?1:0){
    const [skin,hair,shirt,shape]=look;
    const reclined=activity==='rest',kiss=activity==='kiss',walk=activity==='walk';
    const worker=activity==='repair',vest=activity==='ride'||activity==='signal'||activity==='swim';
    const style=hash(id+81),breath=Math.sin(t*2.35+id*13),stride=walk?Math.sin(t*9+id)*.34:0;
    const tr=c.getTransform(),px=Math.hypot(tr.a,tr.b)*size,close=px>=8;
    if(px<.9)return;
    const phase=(t+id*11.37)%68;
    const reach=smooth((phase-8)/.65)*smooth((12-phase)/.65);
    const glance=Math.sin(t*.68+id)*.14+Math.sin(t*1.76+id)*.05;
    const dance=activity==='dance',beat=Math.sin(t*5.2+id);
    c.save();c.scale(size,size);
    if(dance){c.translate(.08*beat,.14*Math.cos(t*2.6+id));c.rotate(.27*beat);}
    const oval=(x,y,rx,ry,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();};
    const limb=(points,color,width)=>{c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();};
    oval(-.17+.15*seated,.1,.9-.28*seated,.48,'#0e23374b');
    if(px<2.4){
      oval(-.06,0,.54,.42,vest?'#f87028':shirt);oval(.43,0,.3,.28,skin);oval(.36,0,.21,.23,hair);c.restore();return;
    }
    for(const s of [-1,1]){
      const foot=-(reclined?1.24:.84)+s*stride*(1-seated)+1.28*seated;
      limb([[-.3,s*.15],[-.61+stride*s*.54+seated*.91,s*(.19+.09*seated)],[foot,s*.2]],reclined?skin:'#33495b',.205);
      oval(foot,s*.2,.154,.103,reclined?skin:'#f3eee1');
      if(close&&!reclined)oval(foot-.05,s*.2,.069,.086,'#7d8f93');
      if(reclined)limb([[-.25,s*.15],[-.69,s*.18]],'#33495b',.235);
    }
    c.rotate(stride*.22+breath*.017);
    const top=worker?'#235667':vest?'#ff741f':shirt;
    oval(-.18,0,.42,.31*shape,'#23384a');
    oval(-.07,0,.51,.334*shape,top);oval(.15,0,.25,.38*shape,top);
    if(close){
      const cloth=c.createLinearGradient(0,-.35,0,.35);
      cloth.addColorStop(0,'#ffffff56');cloth.addColorStop(.4,'#ffffff04');cloth.addColorStop(1,'#0d213f70');
      oval(-.06,0,.5,.34*shape,cloth);
      if(vest||worker||style<.25)for(const x of [-.3,-.13])limb([[x,-.27],[x+.023,0],[x,.27]],vest?'#fff5b4':'#ffffff90',.045);
      limb([[.25,-.16],[.09,0],[.25,.16]],'#f7f4e3b0',.045);
    }
    const wave=activity==='wave'?waveMotion(t,id,waveElapsed):null;
    for(const s of [-1,1]){
      let hx=-.22-s*stride,hy=.48+.025*breath;
      if(s===1&&wave){hx+=wave.amount*(.91+.14*wave.swing);hy+=wave.amount*(.22+.16*wave.swing);}
      if(activity==='stretch'){hx+=.46*reach;hy+=.52*reach;}
      if(activity==='shade'&&s===-1){hx+=.96*reach;hy-=.36*reach;}
      if(activity==='point'&&s===1){hx+=1.17*reach;hy-=.15*reach;}
      if(activity==='photo'){hx+=.98*reach;hy-=.32*reach;}
      if(activity==='phone'&&s===1){hx=.5;hy=.3;}
      if((kiss||activity==='smoke')&&s===1){hx=.57;hy=.21;}
      if(activity==='drink'&&s===1){const sip=.5-.5*Math.cos(t*2.45);hx=.14+.46*sip;hy=.49-.25*sip;}
      if(worker){hx=.6+.19*Math.sin(t*11+s);hy=.32;}
      if(vest){hx=.64;hy=.41;}
      if(seated){hx+=((activity==='sit'?.27:.65)+.035*Math.sin(t*1.6)-hx)*seated;hy+=(.24-hy)*seated;}
      if(dance){hx=.4+.36*Math.sin(t*5.2+id+s);hy=.72+.18*s*beat;}
      if(activity==='swim'){hx=.28+.5*Math.sin(t*4+s);hy=.76+.13*Math.cos(t*4+s);}
      if(activity==='signal'&&s===1){hx=.24+.36*Math.sin(t*10);hy=.98;}
      const ex=(hx+.12)*.44,ey=s*(.49+.15*Math.max(0,hy-.5));
      limb([[.15,s*.29],[ex,ey],[hx,s*hy]],skin,.144);
      limb([[.15,s*.29],[.08+ex*.44,s*.407]],top,.19);
      oval(hx,s*hy,.105,.087,skin);
      if(worker&&s===1)limb([[hx-.05,hy+.1],[hx+.29,hy-.07]],'#adbcc5',.074);
      if(activity==='drink'&&s===1){oval(hx,hy,.123,.116,'#f4eedc');oval(hx,hy,.078,.073,'#6e442c');}
      if(activity==='phone'&&s===1){oval(hx,hy,.102,.159,'#142d40');oval(hx,hy,.068,.105,'#86ddf7');}
    }
    c.save();c.translate(.42+.015*breath-.29*seated,0);c.rotate(glance+(activity==='point'?.28*reach:0));
    oval(-.03,.024,.314,.273,'#11233665');
    oval(.07,0,.24,.221,skin);
    if(close){
      for(const s of [-1,1]){
        oval(.02,s*.218,.056,.042,skin);
        oval(.229,s*.086,.028,.03,'#302b2a');
        if(style>.71)oval(.213,s*.091,.058,.081,'#1c3446');
      }
      oval(.3,0,.052,.045,skin);
    }
    oval(-.06,0,.242,.25,hair);
    if(style>.5)oval(-.26,-.036,.14,.132,hair);
    if(close)for(let k=0;k<4;k++)oval(-.105+.029*k,-.168+.052*k,.109,.024,'#ffffff27');
    if(worker||style<.17){
      const cap=worker?'#ffc03b':'#f9f0d7';
      oval(.174,0,.14,.228,cap);oval(-.038,0,.255,.255,cap);
      oval(-.06,0,.037,.037,'#b09264');
    }
    c.restore();
    if(activity==='photo'&&reach>.1){
      c.globalAlpha*=reach;c.fillStyle='#192e42';c.fillRect(.74,-.18,.16,.36);
      oval(.84,0,.065,.09,'#6997ad');
    }
    if(activity==='smoke')smoke(c,.7,.25,t,look[3],size,wind);
    if(kiss&&Math.sin(t*4)>0){oval(.94,.1,.07,.07,'#e996a0');oval(1.12,.18,.045,.045,'#efaeb5');}
    c.restore();
  }
  // The route always runs from helm to shore. Reverse its clock on boarding
  // so both directions share the same steps, gangway and cabin doorway.
  function transferRoute(path,seat,heading,disembark,target){
    const distances=[0];
    for(let i=1;i<path.length;i++){
      distances.push(distances[i-1]+Math.hypot(path[i].x-path[i-1].x,path[i].y-path[i-1].y));
    }
    const duration=.62+Math.max(1.05,distances.at(-1)/16);
    return {path,distances,seat,heading,disembark,target,elapsed:0,duration};
  }
  function transferPose(route){
    const {path,distances,seat,heading,elapsed,duration,disembark}=route;
    const age=disembark?elapsed:duration-elapsed,total=distances.at(-1);
    const p=Math.max(0,Math.min(1,(age-.62)/(duration-.62)));
    const d=total*p,stand=smooth(age/.62);
    function point(at){
      let i=1;
      while(i<path.length-1&&distances[i]<at)i++;
      const from=path[i-1],to=path[i],f=(at-distances[i-1])/Math.max(.0001,distances[i]-distances[i-1]);
      return {x:from.x+(to.x-from.x)*f,y:from.y+(to.y-from.y)*f};
    }
    const before=point(Math.max(0,d-1.6)),after=point(Math.min(total,d+1.6));
    const angle=Math.atan2(after.y-before.y,after.x-before.x)+(disembark?0:Math.PI)-heading;
    const cross=smooth((d-distances.at(-2))/Math.max(.01,total-distances.at(-2)));
    return {...point(d),a:heading+Math.atan2(Math.sin(angle),Math.cos(angle))*stand,
      size:seat.size+(3-seat.size)*cross,seated:1-stand,step:Math.sin(Math.PI*cross),
      alpha:seat.hidden?smooth(d/Math.max(1,distances[1])):1};
  }
  function drawTransfer(c,route,t){
    const pose=transferPose(route),edge=route.path.at(-2),land=route.path.at(-1);
    c.save();
    const span=Math.hypot(edge.x-land.x,edge.y-land.y);
    if(span>5){
      c.save();c.translate(edge.x,edge.y);c.rotate(Math.atan2(land.y-edge.y,land.x-edge.x));
      c.fillStyle='#192e35a6';c.fillRect(0,-1.7,span,5);
      c.fillStyle='#c6925e';c.fillRect(0,-2.5,span,5);
      c.fillStyle='#674933';for(let i=1;i<span;i+=2)c.fillRect(i,-2.4,.22,4.8);
      c.fillStyle='#d9e3de';for(const s of [-1,1])c.fillRect(0,s*2.4-.2,span,.4);
      c.restore();
    }
    c.globalAlpha*=pose.alpha;
    c.translate(pose.x,pose.y);c.rotate(pose.a);
    figure(c,pose.size*(1+.07*pose.step),looks[3],pose.seated?'helm':'walk',t,undefined,3,undefined,pose.seated);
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
    if(length>=32&&!b.deckLayout){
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
    if(v.driverManaged&&v.deckLayout)return true;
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
    let transfer;
    function crossing(disembark){
      const seat=Hulls.driverModel(v.drawType??v.type,v.speedboat);
      const cos=Math.cos(v.a),sin=Math.sin(v.a);
      const world=(x,y)=>({x:v.x+x*cos-y*sin,y:v.y+x*sin+y*cos});
      const [x,y]=path.at(-1);
      const side=Math.sign((y-v.y)*cos-(x-v.x)*sin)||1;
      return transferRoute([world(seat.x,seat.y),world(seat.x,side*seat.width*.29),{x,y}],seat,v.a,disembark,v);
    }
    const id=Math.floor(Math.random()*looks.length),waveId=nextIdentity++*17+id;
    let nextDeparture=departure;
    function enter(next){
      stage=next;elapsed=0;
      if(stage==='board'||stage==='disembark')transfer=crossing(stage==='disembark');
    }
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
        }else if(stage==='board'&&elapsed>=transfer.duration)enter('prepare');
        else if(stage==='prepare'&&elapsed>=5)enter(nextDeparture?'ready':'stay');
        else if(stage==='stay'&&elapsed>=18+id*4)enter('dark');
        else if(stage==='arrived'&&elapsed>=5)enter('dark');
        else if(stage==='dark'&&elapsed>=2)enter('disembark');
        else if(stage==='disembark'&&elapsed>=transfer.duration)enter('leave');
        else if(stage==='leave'){
          position=Math.max(0,1-elapsed/walkTime);
          if(position<=0){nextDeparture=departure&&Math.random()<.7;enter('away');}
        }
      },
      draw(c,t){
        if(stage==='away')return;
        const onBoard=this.aboard;
        let x,y,a,size=3,seated=0,alpha=1;
        if(onBoard){
          const seat=Hulls.driverModel(v.drawType??v.type,v.speedboat);
          if(seat.hidden)return;
          x=v.x+Math.cos(v.a)*seat.x-Math.sin(v.a)*seat.y;
          y=v.y+Math.sin(v.a)*seat.x+Math.cos(v.a)*seat.y;
          a=v.a;size=seat.size;seated=1;
        }else{
          let remaining=position*total,i=0;
          while(i<distance.length-1&&remaining>distance[i]){remaining-=distance[i];i++;}
          const [sx,sy]=path[i],[ex,ey]=path[i+1],f=remaining/Math.max(.001,distance[i]);
          x=sx+(ex-sx)*f;y=sy+(ey-sy)*f;a=Math.atan2(ey-sy,ex-sx)+(stage==='leave'?Math.PI:0);
        }
        if(stage==='board'||stage==='disembark'){
          transfer.elapsed=elapsed;
          ({x,y,a,seated,alpha,size}=transferPose(transfer));
        }
        if(!Luxury.visible(x,y,12))return;
        c.save();c.translate(x,y);c.rotate(a);
        const flow=onBoard?Math.max(-4,Math.min(4,(v.v??v.speed??0)*.6)):0;
        c.globalAlpha*=alpha;
        figure(c,size,looks[id],seated?'helm':'walk',t,{x:-flow*Math.cos(v.a-a),y:-flow*Math.sin(v.a-a)},waveId,undefined,seated);
        if(v.skier&&stage!=='sailing'){
          c.translate(-9,2);figure(c,3.5,looks[(id+2)%looks.length],'look',t+.7);
        }
        c.restore();
      }
    };
  }
  // Centres of the upholstered pads, as fractions from the transom.
  const pads={pred65:.8,hawk55:.76,pershing:.81,princess:.79,yacht:.77,ocean:.83,
    grande:.78,sun100:.82,wally:.77,shadow:.76,pzero:.74,l63:.77,riva:.17};
  function deckPosition(b,index,t,id){
    const {length,width,id:model}=b.deckLayout;
    const side=index%2?1:-1,station=Math.floor(index/2);
    const pad=pads[model],forward=pad>.5;
    const size=Math.min(2.85,width*.21,length*.08);
    const moving=Math.abs(b.v||0)>.7,party=b.disco&&!moving;
    const sunbed=pad&&station===0&&length>=34;
    const phase=(t+id*3.1)%48;
    let action=activity(t,id,'deck');
    let along=-.3+station*.13,across=side*.19,angle=side*(1.12+.32*Math.sin(t*.47+id));
    if(sunbed){
      along=pad-.5;across=side*.115;
      if(!moving&&!party&&action!=='wave'&&(b.anchor||phase<24)){
        action='rest';angle=forward?Math.PI:0;
        if(b.anchor?.elapsed%94>50&&b.anchor.elapsed%94<55){
          action='kiss';angle=-side*Math.PI/2;across=side*size*.74/width;
        }
      }
    }else if(action==='rest')action='look';
    if(party){action='dance';angle=-side*.44;}
    if(moving){action='sit';angle=0;}
    return {x:b.x+Math.cos(b.a)*along*length-Math.sin(b.a)*across*width,
      y:b.y+Math.sin(b.a)*along*length+Math.cos(b.a)*across*width,a:b.a+angle,action,size};
  }
  function hasCompanions(layout){
    return !!layout&&(layout.length>=70||!!pads[layout.id]&&layout.length>=34);
  }
  function passengers(c,b,length,t){
    const transfer=b.passengerTransfer,booked=transfer?.count??b.deckPassengers??0;
    const friends=b.socialGuests?.length??0;
    const companions=!booked&&!friends&&b.deckOccupied&&hasCompanions(b.deckLayout)?2:0;
    const count=booked+companions;
    if(!identities.has(b))identities.set(b,nextIdentity++);
    const identity=identities.get(b)*37;
    for(let i=0;i<count;i++){
      const {x,y,a,action,size}=deckPosition(b,i+friends,t,identity+i);
      if(transfer){
        const phase=Math.max(0,Math.min(1,(transfer.elapsed-i*.32)/(transfer.duration-.32)));
        const f=transfer.loading?phase:1-phase;
        const sx=transfer.x+i*5,sy=transfer.y;
        guest(c,sx+(x-sx)*f,sy+(y-sy)*f,Math.atan2(y-sy,x-sx)+(transfer.loading?0:Math.PI),t,identity+i,'walk',size);
      }else guest(c,x,y,a,t,identity+i,action,size,{x:-Math.max(-4,Math.min(4,(b.v??b.speed??0)*.6)),y:0});
    }
  }
  function guest(c,x,y,a,t,id,activity='look',size=4,wind,waveElapsed){
    c.save();c.translate(x,y);c.rotate(a);
    figure(c,size,looks[Math.abs(Math.trunc(id)||0)%looks.length],activity,t,wind,id,waveElapsed);c.restore();
  }
  // Swimmers sit low in the water. Submerged legs and the jacket are
  // refracted and faded independently from the head and signalling arms.
  function swimmer(c,x,y,a,t,p,nearby){
    const phase=t+p.phase,stroke=Math.sin(phase*5.7),bob=Math.sin(phase*2.7)*.4;
    const wave=nearby&&Math.sin(phase*.91)>.34;
    c.save();c.translate(x,y+bob);c.rotate(a);
    const oval=(x,y,rx,ry,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();};
    const arm=(s,raised)=>{
      const handX=raised?4.8+1.6*stroke:.9+2.6*Math.cos(phase*4+s);
      const handY=s*(raised?5.9+1.3*Math.sin(phase*7):4.3);
      c.lineCap='round';c.lineJoin='round';
      c.strokeStyle=raised?p.skin:'#91b5aa';c.lineWidth=1.35;
      c.beginPath();c.moveTo(.3,s*1.65);c.lineTo(-.25,s*3.1);c.lineTo(handX,handY);c.stroke();
      oval(handX,handY,.78,.62,p.skin);
      if(raised){c.strokeStyle='#edffffb0';c.lineWidth=.38;c.beginPath();c.moveTo(handX-.5,handY+.7);c.lineTo(handX-1,handY+1.2);c.stroke();}
    };
    c.save();c.globalAlpha*=.26;c.strokeStyle='#102f49';c.lineWidth=2; c.lineCap='round';
    for(const s of [-1,1]){c.beginPath();c.moveTo(-2,s*.8);c.quadraticCurveTo(-4,s*1.8-stroke,-7,s*1.5+stroke);c.stroke();}
    c.restore();
    oval(-.6,.6,3.8,2.4,'#102d4070');
    oval(-.65,0,2.9,1.9,p.vest?'#cc682b':p.shirt);
    const cloth=c.createLinearGradient(0,-2,0,2);cloth.addColorStop(0,'#f8eaca77');cloth.addColorStop(.4,'#ffffff00');cloth.addColorStop(1,'#0e293d9e');
    oval(-.65,0,2.9,1.9,cloth);
    if(p.vest){for(const s of [-1,1]){oval(-.1,s*1.15,1.7,.32,'#f5deaa');oval(-.9,s*1.28,.35,.17,'#243848');}}
    for(const s of [-1,1])arm(s,wave&&s===(p.id%2?1:-1));
    oval(2.15,0,1.55,1.42,p.skin);
    oval(1.72,-.16,1.19,1.36,'#40352f');
    oval(2.84,-.43,.2,.18,'#2d3539');oval(2.84,.43,.2,.18,'#2d3539');
    oval(3.12,0,.24,.20,wave?'#503a38':p.skin);
    for(let i=0;i<3;i++){
      const radius=4.5+((phase*.63+i/3)%1)*4;
      c.strokeStyle='rgba(190,239,239,'+(.34-i*.07)+')';c.lineWidth=.56;
      c.beginPath();c.ellipse(-1,.4,radius,radius*.48,0,.2+i*1.3,1.65+i*1.3);c.stroke();
    }
    c.restore();
  }
  return {transferRoute,transferPose,drawTransfer,deckPosition,hasCompanions,passengers,activity,smoke,atAnchor,draw,drawLocal,leisure,visit,guest,waveBriefly,waveMotion,swimmer};
})();
