const WaterSports=(()=>{
  function choices(){
    return [...Speedboats.boats.slice(0,3),
      {name:'Jetski',jet:true,length:30,width:13,max:8.6,accel:3.4,turn:2.6,color:'#ff6842'},
      ...['Zugboot','Skifahrer'].map((role,i)=>({...Speedboats.boats[0],name:'Wasserski · '+role,
        tow:true,skier:!!i,max:5.4,accel:2.3,color:'#ffba36'}))];
  }

  function jet(c,b){
    c.save();c.translate(b.x,b.y);c.rotate(b.a);
    Luxury.pitchHull(c,b,15);
    function oval(x,y,w,h,color){
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fill();
    }
    oval(0,0,15,6.5,'#132f41');oval(1,0,13,5.7,'#ff632b');
    oval(-3,0,9,3.8,'#172a39');oval(8,0,4,3,'#ffdd61');
    c.fillStyle='#132838';c.fillRect(4,-5,1.5,10);
    if(b.empty){c.restore();return;}
    for(const side of [-1,1]){
      c.strokeStyle='#ffcc99';c.lineWidth=1.5;c.beginPath();c.moveTo(-2,side*2);c.lineTo(5,side*4);c.stroke();
    }
    oval(-2,0,4,3,'#0eb9c4');oval(1,0,2.7,2.5,'white');oval(2,0,1.3,2,'#16314b');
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
        line('#ffc399',2,0,s*2,ready>0&&s===1?Math.sin(t*12)*4:7,s*(ready>0?11:4));
      }
      c.fillStyle='#ef5036';c.fillRect(-5,-3,8,6);
      c.fillStyle='#fff0cd';c.beginPath();c.arc(3*upright-4*(1-upright),0,3,0,7);c.fill();
      c.restore();
    }
    return {start,control,draw,instruction};
  }
  return {choices,jet,session};
})();
