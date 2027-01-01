// The same routes and dive timeline drive the charts and the perspective view.
// Coordinates for each body run from the flukes (-50) to the nose (+50).
const SeaLife=(()=>{
  const tau=Math.PI*2;
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  const hash=n=>{const f=Math.sin(n*17.27+9.35)*3745.37;return f-Math.floor(f);};
  const species={
    dolphin:{length:24,back:'#507789',flank:'#b1d1d6',fin:19,tail:14,period:10,air:1.04,
      widths:[0,1.6,2.4,4,5.7,7.2,8.5,9,9.3,9,8,7.7,7,5.7,2,1.6,0]},
    humpback:{length:88,back:'#273e50',flank:'#789292',fin:30,tail:19,period:34,air:2.2,
      widths:[0,1.6,2.6,4,6,7.2,8.3,9.6,10.4,10.6,10.4,10,9.3,8.3,7,5.2,0]},
    finWhale:{length:106,back:'#3d5463',flank:'#95b0ad',fin:15,tail:12,period:41,air:0,
      widths:[0,1,1.6,2.6,3.8,5,6.1,6.9,7.6,7.8,7.6,7.3,6.9,6.1,4.6,2.7,0]},
    shark:{length:29,back:'#30596d',flank:'#729eaa',fin:21,tail:0,period:18,air:0,
      widths:[0,1.7,2.3,3.1,4.7,6,7,8,8.6,8.6,8,7,6,5,3.7,2,0]},
    tuna:{length:19,back:'#134566',flank:'#87b5c3',fin:13,tail:0,period:14,air:.67,
      widths:[0,1.4,2,3,4,6,8.4,10,10.8,11,10,8.6,7,5.6,3.7,2,0]},
    swordfish:{length:31,back:'#264865',flank:'#79afc4',fin:13,tail:0,period:21,air:.86,
      widths:[0,1.1,1.9,3,4,5.4,6.7,7.4,7.6,6.7,5.2,3,.93,.8,.55,.31,0]}
  };
  const routes=['dolphin','shark','tuna','swordfish','dolphin','tuna','dolphin','shark'];
  // Reserve two offshore tracks per region so a small chart also has both whale species.
  function resident(i,j,n){
    const patch=Math.floor(i/4)*29+Math.floor(j/4)*37;
    const slot=((i&3)+4*(j&3)+patch)&15;
    if(slot===6)return 'humpback';
    if(slot===9)return 'finWhale';
    return routes[Math.floor(hash(n+31)*routes.length)];
  }
  // Use elapsed simulation time, so pauses and camera switches don't restart a breach.
  function dive(kind,t,offset){
    const s=species[kind],clock=t+offset,cycle=Math.floor(clock/s.period);
    const age=clock-cycle*s.period;
    const jump=s.air&&(cycle%(kind==='dolphin'?3:2)===0);
    const duration=jump?s.air:kind==='finWhale'||kind==='humpback'?4.8:1.8;
    const u=(age-2)/duration;
    const approach=smooth(age/2)*smooth((4+duration-age)/2);
    const arc=jump&&u>=0&&u<=1?4*u*(1-u):0;
    const depth=1-approach;
    const rise=arc*(kind==='humpback'?.22:.37);
    const launch=kind==='humpback'?Math.min(1.33,Math.max(-.42,1.53-1.62*u)):Math.atan((1-2*u)*1.1);
    const pitch=jump?launch*smooth((approach-.63)/.37):Math.sin(u*Math.PI)*.07*approach;
    const visible=.22+.78*approach+.08*Math.sin(clock*1.27);
    return {age,u,jump,arc,depth,rise,pitch,visible,duration};
  }
  // Alternate broad, curved tracks with tight schools. Avoid reefs and vessels.
  function visit(view,t,sea,field,ship,quality,clear,animal,school){
    if(quality>2||view.width>2400)return;
    const cx=view.x+view.width/2,cy=view.y+view.height/2;
    const rad=Math.hypot(view.width,view.height)*.5+95;
    const ground={},span=490;
    function water(x,y,r){
      if(clear&&!clear(x,y,r))return 0;
      const d=field?.coast?.sample(x,y,ground).distance??180;
      return smooth((d-r)/24);
    }
    for(let i=Math.floor((cx-rad)/span);i<=(cx+rad)/span;i++)
    for(let j=Math.floor((cy-rad)/span);j<=(cy+rad)/span;j++){
      const n=i*733+j*197,seed=hash(n),phase=seed*tau;
      const centerX=(i+.5)*span,centerY=(j+.5)*span;
      if(school){
        const f=phase+t*.154;
        const x=centerX+172*Math.cos(f),y=centerY+144*Math.sin(f);
        const alpha=water(x,y,46);
        if(alpha&&Math.hypot(x-cx,y-cy)<rad)
          school(x,y,Math.atan2(144*Math.cos(f),-172*Math.sin(f)),n,alpha);
      }
      if(!sea||!animal)continue;
      const kind=resident(i,j,n),s=species[kind];
      const whale=s.length>70,rate=whale?.074:kind==='shark'?.09:.18;
      const count=kind==='dolphin'?3:kind==='tuna'?4:1;
      for(let k=0;k<count;k++){
        const f=t*rate+phase+2.6-k*.17;
        const rx=189-k*10,ry=139-k*9;
        const x=centerX+rx*Math.sin(f),y=centerY+ry*Math.cos(f);
        if(Math.hypot(x-cx,y-cy)>rad)continue;
        const length=s.length*(1-.07*k),a=Math.atan2(-ry*Math.sin(f),rx*Math.cos(f));
        const distance=Math.hypot(ship.x-x,ship.y-y);
        const alpha=water(x,y,whale?68:25)*smooth((distance-shipRadius(ship)-length*.48)/38);
        if(alpha<.01)continue;
        const motion=dive(kind,t,seed*s.period*4-k*.32);
        animal({kind,s,x,y,a,length,alpha,motion,velocity:Math.hypot(rx*Math.cos(f),ry*Math.sin(f))*rate,beat:t*(whale?1.7:s.tail?5.7:8.9)+phase+k});
      }
    }
  }
  function shipRadius(ship){return Math.max(26,(ship.portBeam||0)*1.45);}

  function oval(c,x,y,rx,ry,col,a=0){
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,a,0,tau);c.fill();
  }
  function path(c,d,fill){
    c.fillStyle=fill;c.fill(new Path2D(d));
  }
  const sprites=new Map();
  function sprite(kind){
    if(sprites.has(kind))return sprites.get(kind);
    const s=species[kind],whale=s.length>70;
    const canvas=document.createElement('canvas');canvas.width=448;canvas.height=288;
    const c=canvas.getContext('2d');c.translate(224,144);c.scale(4,4);
    for(const side of [-1,1]){
      c.save();c.scale(1,side);
      const f=s.fin;
      const shade=c.createLinearGradient(0,0,-12,f);
      shade.addColorStop(0,'#1a3849');shade.addColorStop(.28,s.back);
      shade.addColorStop(.65,kind==='humpback'?'#9baaad':s.flank);shade.addColorStop(1,s.back);
      path(c,`M 15 4 Q 10 ${f*.82} ${13-f} ${f} Q ${17-f} ${f*.72} 4 5Z`,shade);
      if(s.tail){
        const w=s.tail;
        path(c,`M-39 0 Q-38 ${w*.65} -48 ${w} Q-44 ${w*.65} -49 1 L-47 0Z`,shade);
      }
      c.restore();
    }
    const g=c.createLinearGradient(0,-11,0,11);
    for(const [v,col] of [[0,'#142d3d'],[.18,s.back],[.35,s.flank],[.48,s.back],[.67,s.back],[.9,'#172e40'],[1,'#213d4a']])g.addColorStop(v,col);
    c.beginPath();
    for(const side of [-1,1]){
      for(let j=0;j<=16;j++){
        const i=side===1?j:16-j;
        const x=i*6.25-50,y=side*s.widths[i],next=side===1?i+1:i-1;
        if(!j)c.lineTo(x,y);
        else if(j===16)c.quadraticCurveTo(x,y,x,y);
        else c.quadraticCurveTo(x,y,(x+next*6.25-50)*.5,(y+side*s.widths[next])*.5);
      }
    }
    c.closePath();c.fillStyle=g;c.fill();
    c.save();c.clip();
    // Fine, irregular skin grain and specular highlights. Precomputed once.
    for(let i=0;i<1200;i++){
      const X=hash(i+881)*100-50,Y=hash(i+219)*22-11;
      const size=whale?.25+hash(i+7)*.55:.13+hash(i+7)*.26;
      oval(c,X,Y,size,size*.51,i%4===0?'#d2e8de20':'#081e2f26');
    }
    const sheen=c.createRadialGradient(9,-3,1,3,-2,32);
    sheen.addColorStop(0,'#c7e9ef48');sheen.addColorStop(.3,'#9cc7d52b');sheen.addColorStop(1,'#729ca000');
    c.fillStyle=sheen;c.fillRect(-50,-11,100,22);
    if(!whale&&!s.tail){
      c.strokeStyle='#d5e8e62b';c.lineWidth=.22;
      for(let i=0;i<12;i++)for(const d of [-1,1]){
        const X=-26+i*4,Y=d*(3+1.6*Math.sin(i*.24));c.beginPath();
        c.moveTo(X-.4,Y-.8);c.quadraticCurveTo(X+1,Y,X-.4,Y+.8);c.stroke();
      }
    }
    if(whale){
      for(const d of [-1,1])for(let i=0;i<5;i++){
        c.strokeStyle='#a1b7b63c';c.lineWidth=.31;
        c.beginPath();c.moveTo(-2+i*4,d*3.1);c.quadraticCurveTo(13+i*3,d*(5+i*.3),27+i*1.7,d*5.9);c.stroke();
      }
      for(let i=0;i<180;i++)oval(c,hash(i)*100-50,hash(i+81)*20-10,.28+hash(i+11)*.4,.24,'#c7e4dc36');
      oval(c,27,0,1.7,.88,'#0d202c');
      if(kind==='humpback')for(let i=0;i<10;i++)for(const side of [-1,1])
        oval(c,28+i*2,side*(7-i*.47),.55,.47,'#c1d3cb98');
    }
    if(kind==='shark')for(let i=0;i<5;i++)for(const d of [-1,1])oval(c,16+i*1.28,d*5.2,.26,2.3,'#102b3c99',d*.26);
    if(kind==='tuna')for(let i=0;i<8;i++)oval(c,-34+i*2.7,0,.98,.69,'#dfb64f');
    c.restore();
    const eye=kind==='swordfish'?13:whale?26:kind==='dolphin'?28:36;
    for(const d of [-1,1])oval(c,eye,d*s.widths[Math.round((eye+50)/6.25)]*.87,.86,.54,'#0f2230');
    c.translate(whale?-15:0,0);
    path(c,'M 6 0 Q 1 -2 -8 -2.6 Q -5 -1 -6 1 Q 1 1.8 6 0','#112d40');
    path(c,'M 5 0 Q 0 -1 -7 -2.4 L -3 -.5Z','#93acb7');
    const soft=document.createElement('canvas');soft.width=112;soft.height=72;
    const blur=soft.getContext('2d');blur.filter='blur(1.7px)';
    blur.drawImage(canvas,0,0,112,72);
    const result={canvas,soft};sprites.set(kind,result);return result;
  }

  function shoal(c,x,y,a,n,alpha,t,ship,quality){
    const dx=x-ship.x,dy=y-ship.y;
    const flee=smooth((150-Math.hypot(dx,dy))/100);
    c.save();c.translate(x,y);c.rotate(a);
    const side=dy*Math.cos(a)-dx*Math.sin(a);
    c.translate(0,Math.tanh(side/32)*flee*18);
    c.rotate(Math.tanh(side/32)*flee*.83);
    c.globalAlpha*=alpha*(.54-.25*flee);
    for(let i=0;i<[23,13,7][quality];i++){
      const phase=t*2.7+i*.82,offset=hash(n+i)*2-1;
      const u=offset*32+Math.cos(phase)*2,v=(hash(n+i+42)-.5)*(31-12*Math.abs(offset))+Math.sin(phase)*2;
      const size=.6+hash(i+81)*.53;
      c.save();c.translate(u,v);c.rotate(.14*Math.sin(phase)+.28*flee*Math.sign(v));c.scale(size,size);
      const tail=Math.sin(t*13+i*5)*.81;
      c.fillStyle='#0a3549';c.beginPath();c.moveTo(-2,0);c.lineTo(-4.6,tail-1.1);c.lineTo(-4.6,tail+1.1);c.fill();
      oval(c,0,0,3.3,.96,'#113648');
      oval(c,.5,-.4,2.1,.26,Math.cos(phase)>.86?'#d7f9ee':'#669aa0');c.restore();
    }
    c.restore();
  }

  function spray(c,b,elapsed,impact,quality){
    const age=elapsed/(b.length>70?2.5:1.24);
    if(age<0||age>=1)return;
    c.save();c.globalAlpha*=(1-age)**1.5;
    const radius=impact?16+age*38:9+age*25;
    c.strokeStyle='#d3ffff';c.lineWidth=1.3*(1-age)+.33;
    for(let i=0;i<3;i++){
      c.beginPath();c.ellipse(0,0,radius+i*2,radius*.7+i*2,0,i*2.1,i*2.1+1.92);c.stroke();
    }
    for(let i=0;i<(quality?10:29);i++){
      const f=i*2.4,r=radius*(.37+.65*hash(i));
      oval(c,r*Math.cos(f),r*.78*Math.sin(f),1.2+hash(i+8)*2,.84,'#eeffffcc',f);
    }
    c.restore();
  }
  function drawAnimal(c,b,t,quality,subsurface){
    const {motion:m,s,kind,length,x,y,a,alpha,beat}=b;
    const {canvas,soft}=sprite(kind);
    const scale=length/100;
    c.save();c.translate(x,y);c.rotate(a);c.scale(scale,scale);
    c.globalAlpha*=alpha;
    if(m.jump){
      const velocity=b.velocity/scale;
      for(const impact of [false,true]){
        const elapsed=m.age-2-(impact?m.duration:0);
        c.save();c.translate(-velocity*elapsed,0);spray(c,b,elapsed,impact,quality);c.restore();
      }
    }
    if(m.depth<.28&&!m.arc){
      c.save();c.globalAlpha*=.56*(1-m.depth/.28);
      c.strokeStyle='#abede9';c.lineWidth=1.1;
      for(const side of [-1,1]){
        c.beginPath();c.moveTo(42,0);c.quadraticCurveTo(22,side*12,-37,side*(15+Math.sin(beat)*2));c.stroke();
      }
      c.restore();
    }
    if(m.arc>0){
      c.save();c.globalAlpha*=.46*m.arc;c.drawImage(soft,-56,-36,112,72);c.restore();
      c.translate(-Math.sin(a)*m.rise*67,-Math.cos(a)*m.rise*67);
      c.scale(1+m.rise*.28,1+m.rise*.28);
    }
    if(!subsurface||m.depth>.01){
      c.save();
      const depth=m.depth,fade=subsurface?smooth(depth/.18):1;
      c.globalAlpha*=Math.min(1,m.visible)*fade;
      c.scale(1-(1-Math.cos(m.pitch))*m.arc,1);
      const opacity=c.globalAlpha;
      // Bend the tail around the peduncle. Cetacean flukes beat vertically.
      const bend=Math.sin(beat)*(s.tail?.05:.28),fluke=s.tail?1+.14*Math.cos(beat):1;
      for(const tail of [false,true]){
        c.save();
        if(tail){c.translate(-23,0);c.rotate(bend);c.scale(fluke,1);c.translate(23,0);}
        for(const [image,weight] of [[soft,depth],[canvas,1-depth]]){
          if(weight<.003)continue;
          c.globalAlpha=opacity*weight;
          const start=tail?0:33,width=tail?33.2:79;
          c.drawImage(image,image.width*start/112,0,image.width*width/112,image.height,start-56,-36,width,72);
        }
        c.restore();
      }
      c.restore();
    }
    if(!subsurface&&kind==='humpback'&&m.arc){
      c.save();c.translate(-40*Math.cos(m.pitch),0);c.globalAlpha*=m.arc;
      spray(c,b,m.arc*.41,false,quality);c.restore();
    }
    if(!subsurface&&s.length>70&&m.age>2&&m.age<3.7&&!m.jump){
      const p=(m.age-2)/1.7;c.globalAlpha*=(1-p)*.64;
      for(let i=0;i<18;i++)oval(c,26-p*hash(i)*22,(i%2?1:-1)*p*hash(i+4)*14,1+p*3,1+p*2,'#d9f9ff88');
    }
    c.restore();
  }
  function draw(c,view,t,sea,field,ship,quality,clear,breaching){
    visit(view,t,sea,field,ship,quality,clear,b=>{
      if(breaching&&b.motion.depth<.18)breaching(b);
      drawAnimal(c,b,t,quality,!!breaching);
    },(...args)=>shoal(c,...args,t,ship,quality));
  }
  return {draw,visit,species};
})();
