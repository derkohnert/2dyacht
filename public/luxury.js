const Luxury=(()=>{
  // Deck coordinates in hundredths of hull length, positive x towards the bow.
  const models=[
    ['sun100','Sunseeker 100 Yacht','30 m · Doppelwelle',100,.72,'#eedfc5',20,
      {beam:11.8,ports:[-6,6],spread:.18,jet:25,swirl:4,life:2100,crop:[280,90,2320,550]}],
    ['pred65','Sunseeker Predator 65 Sportfly','20 m · Doppelpod',67,1.14,'#24b7cd',15,
      {beam:12.5,ports:[-4.6,4.6],spread:.09,jet:38,swirl:2.6,life:1550,crop:[260,40,2676,669],
       mask:'M260 345 L300 345 Q580 46 1280 42 L2640 42 L2680 57 L2884 57 Q2990 375 2884 690 L2680 690 L2640 706 L1280 706 Q580 699 300 402 L260 402Z'}],
    ['hawk55','Sunseeker Superhawk 55','17 m · Sportpods',57,1.45,'#becbd3',12,
      {beam:14.3,ports:[-7,7],spread:.28,jet:33,swirl:2,life:1250,crop:[92,4,830,237],
       mask:'M93 116 Q220 5 530 5 L829 5 L908 26 Q934 119 910 215 L830 240 L530 240 Q220 240 93 129Z'}],
    ['pershing','Pershing 8X','26 m · Oberflächenantrieb',86,.98,'#95abc1',19,
      {beam:11.4,ports:[-5.8,5.8],spread:.055,jet:54,swirl:3,life:1850}],
    ['princess','Princess V50','16 m · IPS',54,1.24,'#163955','Premium',
      {beam:13,ports:[-3.7,3.7],spread:.22,jet:22,swirl:3.6,life:1650}],
    ['wally','Wallytender48X','15 m · 4 Außenborder',50,1.57,'#468e89','Premium',
      {beam:14,ports:[-9,-3,3,9],spread:.15,jet:42,swirl:1.55,life:1350}]
  ];
  const images=new Map();
  function whenReady(type,paint){
    const img=images.get(type[0]);
    if(img&&!img.complete)img.addEventListener('load',paint,{once:true});
  }
  function hull(type){
    const w=type[7].beam,k=type[3]/100;
    return [[50,0],[39,w*.56],[19,w*.94],[-26,w],[-50,w*.89],
      [-50,-w*.89],[-26,-w],[19,-w*.94],[39,-w*.56]].map(([x,y])=>[x*k,y*k]);
  }
  function draw(c,type){
    const [id,,,,,paint,,p]=type,w=p.beam;
    const rect=(x,y,a,b,color,r=.6)=>{
      c.fillStyle=color;c.beginPath();c.roundRect(x,y,a,b,r);c.fill();
    };
    const path=(d,color)=>{c.fillStyle=color;c.fill(new Path2D(d));};
    if(p.crop){
      if(!images.has(id)){
        const img=new Image();images.set(id,img);img.src='./assets/'+id+'.png';
      }
      const img=images.get(id);
      if(img.naturalWidth){
        const [x,y,a,b]=p.crop;
        c.save();c.scale(-100/a,-2*w/b);c.translate(-x-a/2,-y-b/2);
        if(p.mask)c.clip(new Path2D(p.mask));
        c.drawImage(img,0,0);c.restore();
      }
    }else{
      const open=id==='wally',fast=id==='pershing',aft=open?-42:-50;
      const glass=c.createLinearGradient(0,-9,4,9);
      ['#081422','#537384','#182735','#080e18'].forEach((v,i)=>glass.addColorStop(i/3,v));
      const shape=new Path2D(`M${aft} ${-w*.86} Q25 ${-w*1.35} 50 0 Q25 ${w*1.35} ${aft} ${w*.86}Z`);
      c.fillStyle=paint;c.fill(shape);
      c.save();c.clip(shape);
      c.strokeStyle='#e3eef1';c.lineWidth=1;c.stroke(shape);
      c.save();c.scale(.95,.86);c.fillStyle=fast?'#b79b80':'#d7ad81';c.fill(shape);c.restore();
      for(let y=-10;y<=10;y+=.85)rect(aft+3,y,87,.09,'#623d285e');
      for(const s of [-1,1]){
        for(let x=-38;x<=20;x+=14)rect(x,s*(w-1)-.25,2.6,.5,'#fff');
        for(let j=0;j<5;j++)rect(-43+j,7*s-1,.72,2,'#efe0c8');
      }
      const pads=(x,n,len,color)=>{
        for(let i=0;i<n;i++){
          const y=-6+i*12/n;
          rect(x,y,len,12/n-.24,color,1);
          rect(x+1,y+.3,2,12/n-.88,'#ffffff8c');
        }
      };
      pads(21,3,12,open?'#99563b':'#f3e7d6');
      pads(-38,3,10,fast?'#514c4c':'#f5eee2');
      rect(36,-.65,7,1.3,'#ecf2f4');
      if(open){
        rect(-24,-8,5,16,'#a66647',1.7);
        rect(-18,-3,6,6,'#ffe4b9',1.4);
        pads(-9,3,5,'#824536');
        path('M-3 -8 L10 -7 L15 0 L10 7 L-3 8Z',glass);
        rect(-7,-6,15,12,'#233c42',1.6);
        for(let y=-4;y<=4;y+=2)rect(-6,y,12,.28,'#739196');
      }else{
        path('M-27 -9 L8 -9 Q28 0 8 9 L-27 9 L-19 6 L-19 -6Z',glass);
        path('M-23 -7 L5 -6 Q16 0 5 6 L-23 7 L-15 0Z',fast?'#cad5de':'#fff');
        rect(-10,-5,fast?16:11,10,glass,2);
        if(fast){
          for(let x=-17;x<-11;x+=1.3)rect(x,-4,.7,8,'#465b6c');
          for(const s of [-1,1])path(`M-38 ${8*s} L6 ${9*s} L-20 ${10*s}Z`,'#eaf6ff');
        }else{
          rect(-26,-6,6,12,'#fcf3df',1.6);rect(-24,-4,5,8,'#aa7853');
          rect(-15,-8,2,16,'#e0e9ed');
          for(const y of [-5,5])rect(-16,y-1.6,3.2,3.2,'#fff',1.6);
        }
      }
      c.restore();
    }
    const size={sun100:3.4,pred65:4.2,hawk55:3,pershing:5,princess:3.7,wally:9}[id];
    for(const y of p.ports){
      c.save();c.translate(-50,y);
      if(id==='pred65'||id==='princess')c.rotate(Math.sign(y)*.12);
      if(id==='pershing')rect(2,-.8,5,1.6,'#a4bbc8');
      if(id==='sun100')rect(-.3,-2,4.2,4,'#c6a575',1.8);
      c.translate(50,-y);
      rect(-50,y-1.65,size,3.3,'#263744',1);
      rect(-50,y-1.25,1.3,2.5,'#98b1c2');
      rect(-50,y-.85,.85,1.7,'#091625');
      rect(-48.3,y-.85,size*.56,.52,'#d7edf7');
      if(id==='hawk55')rect(-49.6,y-1.6,2.2,.46,'#ff835b');
      c.restore();
    }
  }
  // Store each outlet in world space so the wake follows earlier turns.
  function update(trail,b,type,dt){
    const p=type[7],k=type[3]/100;
    for(const point of trail)point.age+=dt;
    while(trail.length&&trail[0].age>=p.life)trail.shift();
    if(trail.length&&trail.at(-1).age<24)return;
    const cos=Math.cos(b.a),sin=Math.sin(b.a);
    function emit(key,x,y,vx,vy,power,spin){
      trail.push({key,x:b.x+k*(x*cos-y*sin),y:b.y+k*(x*sin+y*cos),
        dx:vx*cos-vy*sin,dy:vx*sin+vy*cos,age:0,life:p.life,power,spin,r:p.swirl*k});
    }
    const power=Math.min(1,Math.abs(b.v)/1.8);
    if(power>.045)for(const y of p.ports){
      const thrust=p.jet*power,sign=Math.sign(y);
      emit(y,-50,y,-Math.sign(b.v)*thrust,thrust*(p.spread*y/6+.35*b.turn),power,sign);
    }
    for(const x of [-38,33]){
      const force=(b.sideJet||0)+(x<0?b.sternJet:b.bowJet);
      if(Math.abs(force)>.07)emit(x,x,-Math.sign(force)*p.beam*.9,0,-28*force,Math.abs(force),Math.sign(force));
    }
  }
  function water(c,trail){
    c.save();c.lineCap='round';
    const last=new Map();
    for(const q of trail){
      const t=q.age/q.life,fade=1-t,d=t*(2-t),r=q.r*(.45+1.6*t);
      const phase=t*15*q.spin,drift=Math.sin(phase)*t;
      const x=q.x+q.dx*d-q.dy*.08*drift,y=q.y+q.dy*d+q.dx*.08*drift;
      const prev=last.get(q.key);
      last.set(q.key,{x,y,age:q.age});
      if(!prev||prev.age-q.age>80)continue;
      c.beginPath();c.moveTo(prev.x,prev.y);c.lineTo(x,y);
      c.globalAlpha=fade*(.2+.65*q.power);
      c.strokeStyle='rgba(99,230,224,.36)';c.lineWidth=r*2.6;c.stroke();
      c.strokeStyle='#edffff';c.lineWidth=.4+fade*q.r*.6;c.stroke();
      if(Math.floor(q.age/32)%4===0){
        c.beginPath();c.ellipse(x,y,r*1.35,r*.77,phase,0,4.7);
        c.lineWidth=.7;c.stroke();
      }
    }
    c.restore();
  }
  function bowWave(c,b,length,time){
    const power=Math.min(1,(b.v||0)/1.4)*(1-.85*(b.lift||0));
    if(power<.04)return;
    c.save();
    c.translate(b.x,b.y);c.rotate(b.a);
    const k=length/100;
    c.scale(k,k);
    c.lineCap='round';
    for(const side of [-1,1]){
      c.save();c.scale(1,side);
      for(let j=0;j<4;j++){
        const phase=(time*1.6+j/4)%1;
        c.globalAlpha=power*(1-phase)*.67;
        c.strokeStyle=j%2?'#b4edf5':'#ffffff';
        c.lineWidth=1.5+3*phase;
        c.beginPath();c.moveTo(51-phase*6,1);
        c.quadraticCurveTo(32,14+phase*12,-42-phase*40,24+phase*30+power*14);
        c.stroke();
      }
      for(let i=0;i<34;i++){
        const t=(i*.618+time*1.3)%1;
        c.globalAlpha=power*(1-t)*.83;
        c.fillStyle='#edffff';c.beginPath();
        c.arc(49-86*t,3+Math.sqrt(t)*(18+i%11)+t*(i%6)*3,.45+i%4*.33,0,Math.PI*2);c.fill();
      }
      c.restore();
    }
    c.restore();
  }
  function rock(c,b,ship,length,time){
    const size=b.type[3];
    if(size>=length*.85)return;
    const dx=b.x-ship.x,dy=b.y-ship.y;
    const along=dx*Math.cos(ship.a)+dy*Math.sin(ship.a);
    const across=Math.abs(dy*Math.cos(ship.a)-dx*Math.sin(ship.a));
    const spread=length*.55+Math.max(0,-along)*.32;
    const force=Math.max(0,1-across/spread)*Math.max(0,1-Math.abs(along+length*.4)/(length*1.55))
      *Math.min(1,Math.max(0,ship.v)/1.2)*(1-size/length);
    if(force<=0)return;
    const phase=time*6+b.x*.07;
    c.translate(b.x,b.y+Math.sin(phase)*force*9);
    c.rotate(Math.cos(phase)*force*.24);c.translate(-b.x,-b.y);
  }
  const wakes=new WeakMap();
  function foam(c,boat,length,time){
    let wake=wakes.get(boat);
    if(!wake||time<wake.time){
      wake={x:boat.x,y:boat.y,time,points:[]};
      wakes.set(boat,wake);
    }
    const ageLimit=5.5;
    const points=wake.points;
    while(points.length&&time-points[0].time>ageLimit)points.shift();
    const dx=boat.x-wake.x,dy=boat.y-wake.y,elapsed=time-wake.time;
    if(elapsed>=.075){
      const distance=Math.hypot(dx,dy),speed=distance/elapsed;
      if(distance>.65&&speed<1800){
        const angle=Math.atan2(dy,dx),power=Math.min(1,speed/85);
        points.push({x:boat.x-Math.cos(angle)*length*.43,y:boat.y-Math.sin(angle)*length*.43, angle,time,power});
      }
      Object.assign(wake,{x:boat.x,y:boat.y,time});
    }
    c.save();c.lineCap='round';c.lineJoin='round';
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],age=time-b.time;
      if(b.time-a.time>.24)continue;
      const fade=Math.pow(Math.max(0,1-age/ageLimit),1.6)*b.power;
      for(const side of [-1,0,1]){
        const spread=p=>side*(length*.055+(time-p.time)*(4+length*.075)*p.power);
        const ax=a.x-Math.sin(a.angle)*spread(a),ay=a.y+Math.cos(a.angle)*spread(a);
        const bx=b.x-Math.sin(b.angle)*spread(b),by=b.y+Math.cos(b.angle)*spread(b);
        const width=length*.035+1.5+age*(1.1+length*.015);
        for(const [opacity,scale] of [[.13,2.4],[.32,1],[.22,.35]]){
          c.strokeStyle='rgba(246,255,255,'+fade*opacity*(side===0?.8:1)+')';
          c.lineWidth=width*scale;c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.stroke();
        }
      }
    }
    c.restore();
  }
  return {models,hull,draw,whenReady,update,water,bowWave,rock,foam};
})();
