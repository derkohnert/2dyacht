const WaterSports=(()=>{
  function choices(){
    return [...Speedboats.boats.slice(0,3),
      {name:'Jetski',jet:true,length:30,width:13,max:8.6,accel:3.4,turn:2.6,color:'#ff6842'},
      {name:'Hovercraft',special:'hovercraft',length:36,width:24,max:6.8,accel:2.3,turn:1.55,color:'#f7c74d',specs:[4.2,'Luftschraube · Luftkissen',32,.65,false],facts:{beam:2.7,fuel:35,people:'3 Personen'}},
      {name:'Stand-up Jetski',special:'standup',length:25,width:10,max:8.2,accel:3.8,turn:2.9,color:'#79ce42',specs:[2.4,'Wasserstrahl',40,.18,false],facts:{beam:.9,fuel:18,people:'1 Person'}},
      {name:'Mini Jetboot',special:'minijet',length:33,width:18,max:7.6,accel:3.1,turn:2.5,color:'#ef6256',specs:[3.1,'Wasserstrahl',36,.42,false],facts:{beam:1.7,fuel:30,people:'2 Personen'}},
      {name:'Elektro-Wasserbike',special:'waterbike',length:27,width:15,max:3.8,accel:1.6,turn:2.1,color:'#49c9da',specs:[2.8,'Elektroantrieb',14,.12,false],facts:{beam:1.5,people:'1 Person'}},
      ...['Zugboot','Skifahrer'].map((role,i)=>({...Speedboats.boats[0],name:'Wasserski · '+role,
        tow:true,skier:!!i,max:5.4,accel:2.3,color:'#ffba36'}))].map(type=>Marinas.scaledSport({...type,rental:true}));
  }

  function drivePlume(c,b,type,length,t){
    const jet=type?.jet||['standup','minijet'].includes(type?.special);
    const air=type?.special==='hovercraft';
    const outboard=type&&!type.armed&&!type.glider&&!type.special&&(!type.yacht||['shadow','wally','sport','rib','mini'].includes(type.yacht));
    if(!jet&&!air&&!outboard)return;
    const load=Math.max(0,Math.min(1,b.thrust??0)),power=air?.18+.82*load:load;
    if(power<.04)return;
    c.save();c.translate(b.x,b.y);c.rotate(b.a+(b.v<-.05?Math.PI:0));
    for(let i=0;i<36;i++){
      const age=(t*(1.2+power*2)+i*.618034)%1,jitter=Math.sin(i*12.98);
      const x=-length*.48-age*length*(.22+power*1.6);
      const y=jitter*length*(.025+age*(jet?.08:.23)*power);
      const lift=jet?Math.sin(age*Math.PI)*length*.3*power:0;
      c.globalAlpha=(1-age)*Math.sqrt(power)*(air?.22:.8);
      c.fillStyle='#edffff';c.beginPath();
      c.ellipse(x,y-lift,.7+age*2.5,.4+age*(air?1:1.8),0,0,Math.PI*2);c.fill();
    }
    c.restore();
  }
  function special(c,b,type){
    c.save();c.translate(b.x,b.y);c.rotate(b.a);c.scale(type.length/36,type.width/24);
    Luxury.pitchHull(c,b,18);
    const color=type.color,t=b.waveTime??0;
    function oval(x,y,rx,ry,fill){c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
    function panel(x,y,w,h,r,fill){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
    function line(x,y,X,Y,stroke,width=1){c.strokeStyle=stroke;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();}
    const painted=Hulls.draw(c,b,type.special,36,24,b.a,false,type.length);
    if(type.special==='hovercraft'){
      if(!painted){
      oval(-1,2,18,11,'#102d3770');panel(-18,-11,36,22,10,'#202b30');
      for(let x=-13;x<15;x+=3)for(const y of [-10,10])line(x,y-1,x,y+1,'#68767b');
      panel(-15,-8.5,30,17,7,color);panel(-10,-6,19,12,4,'#e7e4d6');
      panel(-15,-8,9,16,5,'#364c58');oval(-10,0,4,7,'#162c35');
      for(let y=-5;y<=5;y+=2)line(-13,y,-7,y,'#b8c5c6',.7);
      line(-10,-6,-10,6,'#ebc74b',1.8);line(-3,-8,-3,8,'#465b61',1.5);
      panel(1,-5,7,10,2,'#45697e');panel(8,-5,3,10,1,'#bfe4e9');
      }
      if(Math.abs(b.v??0)>.05){c.strokeStyle='#e7ffff88';c.lineWidth=1;for(let i=0;i<5;i++){const a=(t*4+i/5)%1;c.beginPath();c.ellipse(-a*9,0,18+a*9,11+a*5,0,.7,Math.PI*2-.7);c.stroke();}}
    }else if(!painted&&type.special==='standup'){
      oval(0,0,17,10,'#263944');oval(2,0,14,8,color);panel(-15,-6,15,12,3,'#263036');
      for(let x=-13;x<-1;x+=3)line(x,-5,x,5,'#54686b');
      panel(5,-5,8,10,2,'#f1f5e9');line(8,0,0,0,'#1b2b31',2);line(0,-7,0,7,'#152631',2);
    }else if(!painted&&type.special==='minijet'){
      oval(0,0,18,11,'#263a48');oval(1,0,16,9,color);panel(-10,-7,19,14,4,'#e9eee6');
      panel(-8,-6,7,12,2,'#233c49');panel(4,-7,3,14,1,'#68a5ba');oval(2,-3,2.4,2.4,'#243740');
      for(const y of [-6,6])line(-14,y,-8,y,'#e8ebdc',1.2);
      panel(-18,-3,4,6,1,'#526976');
    }else if(!painted){
      for(const y of [-8,8]){oval(0,y,17,4,'#183b4e');oval(1,y,15,3,color);line(-8,y+1,9,y+1,'#e5ffff',1);}
      for(const x of [-9,7])line(x,-8,x,8,'#b9d1d1',2);
      line(-8,0,11,0,'#e4f2e7',2);panel(-6,-3,6,6,2,'#253944');line(8,-5,8,5,'#263644',2);oval(2,0,2,2,'#d7e7e8');
    }
    if(!b.empty&&!b.visit&&!(b.crewOwner??b).driverManaged){const x=type.special==='hovercraft'?0:type.special==='minijet'?-4:-3;BoatCrew.guest(c,x,0,0,t,3,'ride',4.4);}
    c.restore();
  }

  function jet(c,b,type){
    c.save();c.translate(b.x,b.y);c.rotate(b.a);c.scale(type.length/30,type.width/13);
    Luxury.pitchHull(c,b,15);
    function oval(x,y,w,h,color){
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fill();
    }
    if(!Hulls.draw(c,b,'jet',30,13,b.a,false,type.length)){
    oval(0,0,15,6.5,'#132f41');oval(1,0,13,5.7,'#ff632b');
    oval(-3,0,9,3.8,'#172a39');oval(8,0,4,3,'#ffdd61');
    c.fillStyle='#132838';c.fillRect(4,-5,1.5,10);
    }
    if(b.empty||b.visit||(b.crewOwner??b).driverManaged){c.restore();return;}
    BoatCrew.guest(c,-1,0,0,b.waveTime??0,4,'ride',4.5);
    c.restore();
  }

  function session(type){
    const auto=type.skier;
    let offset=0,strain=0,stopped=0,down=false,ready=0,angle=0;
    const start=auto?{x:920,y:395}:{x:310,y:590};
    const rider={x:start.x-99,y:start.y};
    function instruction(){
      if(down)return stopped>0?'Warten · Skifahrer richtet sich auf':'Sturz! Gas loslassen und anhalten';
      if(ready>0)return 'Arm oben · Bereit! Jetzt Gas geben';
      if(strain>.33)return 'Achtung · Zug am Seil verringern';
      return auto?'Vorwärts zum Start · links und rechts Ski steuern':'Zugboot fahren · Kurven bei hohem Tempo weit nehmen';
    }
    let running=false,fallX=0,fallY=0;
    function control(b,dt,input,gas,brake,notify){
      const speed=Math.abs(b.v);
      if(down){
        b.v*=Math.exp(-dt*4);b.sway=0;b.thrust=0;
        stopped=speed<.1&&gas<=.05?stopped+dt:0;
        if(stopped>=2){
          down=false;ready=3;strain=0;offset=0;b.v=0;
          notify('Bereit! ✋ · Wieder anfahren',true);
        }
        return {gas:0,turn:0};
      }
      if(gas>.1&&!brake){running=true;ready=0;}
      if(brake){running=false;gas=0;}
      ready=Math.max(0,ready-dt);
      const turn=auto?0:input;
      const target=auto?input*.98:-turn*.68;
      offset+=(target-offset)*(1-Math.exp(-dt*3));
      const load=(auto?Math.abs(offset):Math.abs(turn))*Math.min(1,speed/(type.max*.52));
      strain=Math.max(0,strain+dt*(load>.72?1:-1.6));
      if(strain>.78){
        fallX=rider.x;fallY=rider.y;down=true;running=false;stopped=0;
        notify('Sturz! Gas loslassen und zwei Sekunden anhalten');
        return {gas:0,turn:0};
      }
      if(auto){
        // Boats taken over at the Palma sports quay first leave their berth.
        if(b.y>810){
          const heading=-Math.PI/2;
          return {gas:running?.45:0,turn:Speedboats.clamp(Speedboats.angleDiff(heading,b.a)*3/type.turn,-1,1)};
        }
        const radial=Math.atan2(b.y-575,b.x-920);
        const error=Math.hypot(b.x-920,b.y-575)-180;
        const heading=radial+Math.PI/2+Math.atan(error/65);
        return {gas:running?1:0,turn:Speedboats.clamp((Speedboats.angleDiff(heading,b.a)*3+speed*57/180)/type.turn,-1,1)};
      }
      return {gas:Math.max(0,gas),turn};
    }
    function draw(c,b,t){
      const x=b.x-34*Math.cos(b.a),y=b.y-34*Math.sin(b.a);
      if(!down){
        angle=b.a+offset;
        rider.x=x-65*Math.cos(angle);rider.y=y-65*Math.sin(angle);
      }
      else if(stopped>0){
        const progress=Math.min(1,stopped/2);
        rider.x=fallX+(x-65*Math.cos(b.a)-fallX)*progress;
        rider.y=fallY+(y-65*Math.sin(b.a)-fallY)*progress;
      }
      c.save();c.lineCap='round';
      function line(color,width,x1,y1,x2,y2){
        c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
      }
      if(!down)line(strain>.33?'#ff672e':'#ffed91',1.3,x,y,rider.x,rider.y);
      c.translate(rider.x,rider.y);c.rotate(angle);
      if(down||ready>0){
        c.strokeStyle=down?'#ff9944':'#81ffbc';c.lineWidth=2;
        c.beginPath();c.arc(0,0,15+2*Math.sin(t*7),0,7);c.stroke();
      }
      const upright=down?Math.min(1,stopped/2):1;
      for(const s of [-1,1]){
        const spread=s*(3+5*(1-upright));
        if(!down&&b.v>1)line('#c9ffff99',2,-4,spread,-10-b.v*4,spread*3);
        line('#142e43',3,-9,spread,10,spread);
        line('#ffcc32',1.7,-8,spread,10,spread);
      }
      BoatCrew.guest(c,-2*(1-upright),0,0,t,2,ready>0?'signal':down?'swim':'ride',5.4);
      c.restore();
    }
    return {start,control,draw,instruction};
  }
  return {choices,jet,special,session,drivePlume};
})();
