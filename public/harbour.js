const Harbour=(()=>{
  const panel=document.querySelector('#vhf');
  const log=panel.querySelector('output');
  const controls={};
  for(const field of panel.querySelectorAll('input,select')){
    const name=field.id.slice(4),key='harbor.'+field.id;
    controls[name]=field;
    const property=field.type==='checkbox'?'checked':'value';
    try{
      const saved=JSON.parse(localStorage.getItem(key));
      if(saved!=null)field[property]=saved;
    }catch{}
    field.oninput=()=>{
      try{localStorage.setItem(key,JSON.stringify(field[property]));}catch{}
      if(name==='speech'&&!field.checked)window.speechSynthesis?.cancel();
    };
  }
  controls.speech.disabled=!window.speechSynthesis;
  let pending=null,chart=null,cooldown=0;
  function reset(){
    pending=chart=null;
    log.textContent='';
    cooldown=0;
  }
  function nearest(points,ship){
    const distance=p=>Math.hypot(p.x-ship.x,p.y-ship.y);
    return points.reduce((a,b)=>!a||distance(b)<distance(a)?b:a,null);
  }
  function station(map,ship){
    return map.gates?nearest(map.gates,ship).name:map.name.replace('★ ','');
  }
  function menu(map,ship){
    panel.hidden=!(map?.harbour||map?.gates)||!!map?.ski;
    if(panel.hidden)return;
    const name=station(map,ship);
    panel.querySelector('strong').textContent=name+' · Hafenmeister';
    panel.querySelector('[data-call="fuel"]').disabled=!map.fuelStations.length;
  }
  function call(map,ship,action){
    const name=station(map,ship);
    const port=map.harbour;
    const busy=map.traffic.some(v=>!map.available(v)&&Math.hypot(v.x-ship.x,v.y-ship.y)<180);
    let response;
    if(action==='leave'){
      pending=null;
      port?.release();
      for(const pump of map.fuelStations)pump.reservedFor=0;
      map.radioTarget=null;
      response=busy?'Bitte auslaufenden Verkehr passieren lassen. Dann gute Fahrt!':'Abmeldung bestätigt. Gute Fahrt!';
    }else if(action==='arrival'){
      response=busy?'Anmeldung bestätigt. Verkehr im Fahrwasser, bitte Abstand halten.':'Willkommen! Bitte mit langsamer Fahrt einlaufen.';
    }else if(action==='fuel'){
      const pump=nearest(map.fuelStations.filter(s=>!s.busy&&(!map.gates||s.name===name)),ship);
      if(!pump)return name+' · Tanksteg belegt, bitte auf Abstand warten.';
      for(const other of map.fuelStations)other.reservedFor=0;
      pump.reservedFor=120;
      map.radioTarget={x:pump.stopX,y:pump.stopY,label:'Tanksteg'};
      response='Tankstopp vorgemerkt. Bitte am markierten Tanksteg aufstoppen.';
    }else if(port){
      map.radioTarget=null;
      response=port.allocate(ship);
    }else{
      pending=name;
      map.radioTarget={...map.gates.find(g=>g.name===name),label:name};
      response='Anfrage für '+Marinas.dataFor(map.speedboat??map.type)[0]+' Meter aufgenommen. Platzzuweisung bei der Einfahrt.';
    }
    return name+' · '+response;
  }
  function transmit(text,other,audio){
    const volume=other?Number(controls.volume.value)/100:1;
    if(!volume)return;
    log.textContent=text;
    cooldown=16+Math.random()*22;
    const level=audio(text,volume,controls.noise.checked);
    if(controls.speech.checked&&window.speechSynthesis&&level>0){
      if(other&&speechSynthesis.speaking)return;
      speechSynthesis.cancel();
      const line=new SpeechSynthesisUtterance(text);
      line.lang='de-DE';line.volume=volume*level;line.rate=1.04;
      speechSynthesis.speak(line);
    }
  }
  function tick(map,ship,dt,audio){
    if(chart!==map){
      chart=map;
      if(pending&&map.harbour){
        if(pending===station(map,ship))transmit(call(map,ship,'berth'),false,audio);
        pending=null;
      }
    }
    if(map.radioTarget?.label==='Tanksteg'&&Math.hypot(ship.x-map.radioTarget.x,ship.y-map.radioTarget.y)<36)map.radioTarget=null;
    cooldown-=dt;
    const events=map.harbour?.events;
    while(events?.length){
      const {text,other}=events.shift();
      if(!other||cooldown<=0)transmit(text,other,audio);
    }
    if(map.gates&&cooldown<=0&&Number(controls.density.value)){
      cooldown=25;
      const boat=nearest(map.traffic.filter(v=>v.route),ship);
      if(boat)transmit(boat.type[1]+' an '+station(map,boat)+', passieren die Küste. — Verstanden, gute Weiterfahrt.',true,audio);
    }
  }
  function demand(map,light){
    return Number(controls.density.value)*(1-.62*light.dark)*(1-.56*(map.weather?.sea??0));
  }
  function target(map){return map.radioTarget??map.harbour?.target;}
  function lights(map){
    const points=[];
    for(const gate of map.gates??[]){
      for(const side of [-1,1]){
        const c=Math.cos(gate.a),s=Math.sin(gate.a);
        points.push([gate.x+23*c-side*60*s,gate.y+23*s+side*60*c,side===1?'#ff433a':'#28ff92',12]);
      }
    }
    if(map.harbour){
      const [north,south]=map.harbour.entryBanks;
      points.push([54,north,'#ff433a',13],[54,south,'#28ff92',13]);
      map.harbour.pontoons.forEach(([x,y,w,h],i)=>{
        if(i%3===0)points.push([x+w/2,y<map.height/2?y+h:y,'#ffdb93',6]);
      });
      for(const s of map.harbour.slots)if(s.i%3===0)points.push([s.x,s.edge,'#ffda9a',15]);
    }
    for(const p of map.fuelStations??[])points.push([p.x,p.y,'#f3e7d2',14,'fuel',p.stopX,p.stopY]);
    return points;
  }
  // Keep the simulated berth fixed while a subset of moored boats moves gently
  // within the slack of its lines. The same pose is used by every renderer.
  function mooredPose(v,t,parked){
    if(!parked||!v.slot||v.fueling||!Number.isFinite(t))return v;
    const seed=Math.abs(Math.sin(v.slot.x*.067+v.slot.edge*.031));
    if(seed<.38)return v;
    const phase=t*(.35+seed*.12)+seed*19;
    const along=.55*Math.sin(phase),across=.38*Math.sin(phase*.73+1.4);
    const c=Math.cos(v.a),s=Math.sin(v.a);
    return {...v,x:v.x+c*along-s*across,y:v.y+s*along+c*across,
      a:v.a+.012*Math.sin(phase*.8),crewOwner:v};
  }
  const lineStates=new WeakMap();
  function beginMooring(v,t){lineStates.set(v,{amount:0,t,slot:v.shoreMooring});}
  function fittings(v,length,beam,parked,slot,emit,hull,drawTransform,t){
    const c=Math.cos(v.a),s=Math.sin(v.a);
    if(v.shoreMooring){parked=true;slot=v.shoreMooring;}
    if(v.fueling){parked=true;slot=v.fueling;}
    const point=drawTransform
      ?(u,w)=>[drawTransform.a*u+drawTransform.c*w+drawTransform.e,drawTransform.b*u+drawTransform.d*w+drawTransform.f]
      :(u,w)=>[v.x+u*c-w*s,v.y+u*s+w*c];
    const angle=drawTransform?Math.atan2(drawTransform.b,drawTransform.a):v.a;
    const owner=v.crewOwner??v;
    let state=lineStates.get(owner);
    if(Number.isFinite(t)){
      const attached=!!(parked&&slot&&!v.anchor&&(v.fueling||!Number.isFinite(v.v)||Math.hypot(v.v,v.sway??0)<.12));
      if(!state||t<state.t)state={amount:attached?1:0,t,slot};
      const dt=Math.max(0,Math.min(.2,t-state.t));
      state.amount=Math.max(0,Math.min(1,state.amount+(attached?1:-1)*dt/1.35));
      if(attached)state.slot=slot;
      state.t=t;lineStates.set(owner,state);
    }
    const amount=state?.amount??(parked?1:0);
    const lineSlot=slot??state?.slot;
    if(v.anchor){emit('light',...point(0,0),'#ffffff',length*.32);return;}
    if(amount>.001&&lineSlot){
      slot=lineSlot;
      const eased=amount*amount*(3-2*amount);
       for(const side of [-1,1]){
        const stern=Math.cos(v.a-slot.a)>0?-1:1;
        const anchorDistance=Math.min((slot.gap??beam*2)*.45,beam*.91);
        const dockX=slot.x-side*Math.sin(slot.a)*anchorDistance;
        const dockY=slot.edge+side*Math.cos(slot.a)*anchorDistance;
        const line=slot.lines?.[side<0?0:1];
        const [ropeX,ropeY]=point(line?.along??stern*length*.39,line?.across??side*beam*.32);
        const delay=side<0?.08:.28;
        const lineProgress=Math.max(0,Math.min(1,(eased-delay)/(1-delay)));
        const far=Math.hypot((line?.x??dockX)-ropeX,(line?.y??dockY)-ropeY);
        if(lineProgress>.005&&(parked||far<length*1.25+25))emit('rope',ropeX,ropeY,side<0?'#766957':'#515d60',length*.08,
          ropeX+((line?.x??dockX)-ropeX)*lineProgress,ropeY+((line?.y??dockY)-ropeY)*lineProgress,
          {progress:lineProgress,shore:!!line});
        if(slot.lines&&slot.side&&slot.side!==side)continue;
        for(const u of [-.22,.19]){
          const along=u*length,edge=Daylight.hullEdge(hull,along,beam*.5);
          const seed=Math.abs(Math.sin(slot.x*.317+slot.edge*.097+side*7+u*13));
          const variant=Math.floor(seed*11)%4;
          const radius=Math.max(.56,Math.min(2.35,length*.019))*(.94+.10*seed);
          const f=Math.max(0,Math.min(1,(eased-seed*.13)/.87));
          const swing=Math.sin((t||0)*2.1+seed*19)*.12*f;
          emit('fender',...point(along,side*edge),['#e1e4dc','#c7d7de','#e9dfc5','#a5b8c8'][variant],
            length*.085,angle,side,{length,amount:eased,f,radius,variant,swing});
        }
      }
      if(parked)return;
    }
    if(parked)return;
    const lightX=length*.14;
    const edge=Daylight.hullEdge(hull,lightX,beam*.5);
    for(const side of [-1,1])emit('hullLight',...point(lightX,side*edge),side<0?'#ff3535':'#19ff88',length*.085,v.a+side*Math.PI/2);
    const stern=hull?Math.min(...hull.map(p=>p[0])):-length*.5;
    emit('sternLight',...point(stern,0),'#fff9de',length*.085,v.a+Math.PI);
    if(length>=38)emit('light',...point(.04*length,0),'#fffce6',length*(v.type?.[0]==='sail'?1.13:.29));
  }
  function draw(ctx,map,ship,light,t,quality){
    const strength=light.lamps,sea=map.weather?.sea??.12;
    ctx.save();
    function emit(kind,x,y,color,height,endX,endY,detail){
      if(kind==='rope'){
        const dx=endX-x,dy=endY-y,distance=Math.hypot(dx,dy);
        const slack=1-(detail?.progress??1),sag=Math.min(4.3,distance*(.045+slack*.19));
        const nx=distance?-dy/distance:0,ny=distance?dx/distance:0;
        const cx=(x+endX)*.5+nx*sag,cy=(y+endY)*.5+ny*sag;
        const gauge=Math.max(.24,Math.min(.62,height*.06));
        ctx.save();ctx.lineCap='round';
        const line=(ox=0,oy=0)=>{ctx.beginPath();ctx.moveTo(x+ox,y+oy);ctx.quadraticCurveTo(cx+ox,cy+oy,endX+ox,endY+oy);ctx.stroke();};
        ctx.strokeStyle='#071d285c';ctx.lineWidth=3.3*gauge;line(.65,1.3);
        ctx.strokeStyle='#242b2a';ctx.lineWidth=2.8*gauge;line();
        ctx.strokeStyle=color;ctx.lineWidth=2.12*gauge;line();
        ctx.strokeStyle='#bbc0ae75';ctx.lineWidth=.47*gauge;line(-.38*gauge,-.52*gauge);
        const matrix=ctx.getTransform(),projectedGauge=gauge*Math.hypot(matrix.a,matrix.b);
        if(quality<2&&projectedGauge>.45){
          const count=Math.min(100,Math.floor(distance/(1.35*gauge)));
          ctx.lineWidth=.43*gauge;
          for(let i=0;i<count;i++){
            const t=(i+.5)/count,p=1-t;
            const X=p*p*x+2*p*t*cx+t*t*endX,Y=p*p*y+2*p*t*cy+t*t*endY;
            const a=Math.atan2(2*(p*(cy-y)+t*(endY-cy)),2*(p*(cx-x)+t*(endX-cx)));
            ctx.save();ctx.translate(X,Y);ctx.rotate(a);
            ctx.strokeStyle=i%3===0?'#d8cbb187':'#242924ac';
            ctx.beginPath();ctx.moveTo(-.64*gauge,-.84*gauge);ctx.lineTo(.64*gauge,.84*gauge);ctx.stroke();ctx.restore();
          }
        }
        if(detail?.shore&&detail.progress>.97){
          ctx.fillStyle='#263338';ctx.beginPath();ctx.arc(endX,endY,1.35*gauge,0,Math.PI*2);ctx.fill();
          ctx.strokeStyle='#a1a39a';ctx.lineWidth=.5*gauge;ctx.stroke();
        }
        ctx.restore();return;
      }
      if(kind==='fender'){
        const {radius,f,variant,swing}=detail;
        if(f<=.001)return;
        ctx.save();ctx.translate(x,y);ctx.rotate(endX);
        ctx.scale(radius,endY*radius);
        ctx.globalAlpha*=Math.min(1,f*4);
        const lift=Math.sin(f*Math.PI),cx=.78*(1-f)+swing,cy=-1.42+2.55*f+.82*lift;
        ctx.lineCap='round';
        ctx.beginPath();ctx.moveTo(-.55,-.84);ctx.quadraticCurveTo(cx-.72,-.26,cx-.76,cy);
        ctx.lineWidth=.25;ctx.strokeStyle='#263843';ctx.stroke();
        ctx.lineWidth=.14;ctx.strokeStyle='#8c8a78';ctx.stroke();
        ctx.translate(cx,cy);ctx.rotate((1-f)*1.12+swing*.67);
        ctx.fillStyle='#102b3c70';ctx.beginPath();ctx.roundRect(-1.22,.04,2.77,1.48,.71);ctx.fill();
        const g=ctx.createLinearGradient(0,-.8,0,.8);
        for(const [a,tint] of [[0,'#506270'],[.18,color],[.37,'#fafbf3'],[.62,color],[1,'#607582']])g.addColorStop(a,tint);
        ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(-1.52,-.8,3.04,1.6,.72);ctx.fill();
        for(const s of [-1,1]){
          ctx.fillStyle='#1f4058';ctx.beginPath();ctx.roundRect(s*1.35-.34,-.53,.68,1.06,.31);ctx.fill();
          ctx.fillStyle='#96aabb';ctx.beginPath();ctx.arc(s*1.45,-.08,.16,0,7);ctx.fill();
          ctx.fillStyle='#102636';ctx.beginPath();ctx.arc(s*1.45,-.08,.09,0,7);ctx.fill();
        }
        if(quality<2){
          ctx.strokeStyle='#62788332';ctx.lineWidth=.055;
          for(let j=-2;j<=2;j++){ctx.beginPath();ctx.moveTo(-.95,j*.24);ctx.lineTo(.95,j*.24);ctx.stroke();}
          if(variant!==0){
            ctx.translate((variant-2)*.35,.04);ctx.rotate(variant*.76);
            ctx.strokeStyle='#43556575';ctx.lineWidth=.067;ctx.beginPath();ctx.moveTo(-.27,-.11);ctx.lineTo(.2,.06);ctx.lineTo(.32,.02);ctx.stroke();
          }
        }
        ctx.restore();return;
      }
      if(strength<.1)return;
      if(kind==='sternLight')return; // The boat renderer already draws the stern lamp.
      if(kind==='hullLight'){
        Daylight.outsideLamp(ctx,x,y,endX,strength,color,4);
        return;
      }
      if(kind==='light'){
        ctx.save();ctx.globalAlpha*=strength;ctx.fillStyle=color;
        ctx.beginPath();ctx.arc(x,y,.75,0,Math.PI*2);ctx.fill();ctx.restore();return;
      }
      if(kind==='fuel'){
        const angle=Math.atan2(endY-y,endX-x),distance=Math.hypot(endX-x,endY-y);
        Daylight.groundLight(ctx,x,y,angle,distance+54,56,strength*.90);
        Daylight.groundLight(ctx,x,y,angle+Math.PI,54,46,strength*.64);
        Daylight.lamp(ctx,x,y,10,strength*.65,color);return;
      }
      Daylight.lamp(ctx,x,y,12,strength*.8,color);
      ctx.fillStyle=color;
      for(let j=1;j<=(quality>=2?2:5);j++){
        const phase=t*3+x+y+j*2;
        ctx.globalAlpha=strength*.32/j;
        ctx.fillRect(x-2+Math.sin(phase)*(1+sea*4),y+j*(2+sea*2),4+Math.sin(phase)*2,1.3);
      }
      ctx.globalAlpha=1;
    }
    if(strength>.1){
      map.portLights??=lights(map);
      for(const [x,y,color,h,kind='shore',endX,endY] of map.portLights)if(Luxury.visible(x,y,kind==='fuel'?100:24))emit(kind,x,y,color,h,endX,endY);
    }
    function equip(v,type,parked,slot){
      if(!Luxury.visible(v.x,v.y,type[3]))return;
      const beam=v===ship?2*Math.max(...map.hull().map(p=>Math.abs(p[1]))):v.portBeam;
      if(!beam)return;
      const hull=v===ship?map.hull():v.speedboat?Speedboats.hull(v.speedboat):Marinas.hullFor(type);
      const pose=v===ship?v:mooredPose(v,t,parked);
      let transform;
      if(parked||v.fueling){
        const outer=ctx.getTransform();
        ctx.save();ctx.translate(pose.x,pose.y);ctx.rotate(pose.a);
        Luxury.pitchHull(ctx,pose,type[3]/2);
        transform=outer.inverse().multiply(ctx.getTransform());
        ctx.restore();
      }
      fittings(pose,type[3],beam,parked,slot,emit,hull,transform,t);
    }
    for(const v of map.traffic)equip(v,v.drawType??v.type,map.available?.(v),v.slot);
    equip(ship,map.type,!!(ship.deckMoored||ship.anchor||map.mooring),map.mooring);
    const mark=target(map);
    if(map.radioTarget||map.harbour?.waiting){
      ctx.strokeStyle='#ffdb68';ctx.lineWidth=3;ctx.beginPath();ctx.arc(mark.x,mark.y,24,0,Math.PI*2);ctx.stroke();
      ctx.fillStyle='#ffed9f';ctx.font='bold 16px system-ui';ctx.textAlign='center';ctx.fillText(mark.label,mark.x,mark.y-32);
    }
    ctx.restore();
  }
  return {reset,menu,call,transmit,tick,demand,target,lights,fittings,draw,mooredPose,beginMooring};
})();
