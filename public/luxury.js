const Luxury=(()=>{
  let performanceLevel=0;
  function setPerformance(level){performanceLevel=level;}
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
      {beam:14,ports:[-9,-3,3,9],spread:.15,jet:42,swirl:1.55,life:1350}],
    ['marauder','Cigarette 50 Marauder','Offshore · Racing',51,1.71,'#e5332e','Premium',
      {beam:8,ports:[-3,3],spread:.07,jet:55,swirl:2,life:1580}],
    ['shadow','BRABUS Shadow 900','T-Top · Außenborder',40,1.75,'#454e56','Premium',
      {beam:14.3,ports:[-5,5],spread:.16,jet:43,swirl:2,life:1370}],
    ['liberty','Petticrows Liberty 25','Klassischer Runabout',29,1.49,'#133547','Premium',
      {beam:15,ports:[0],spread:.21,jet:23,swirl:2,life:1210}],
    ['pzero','Pirelli PZERO 1400 Cabin','Sport-RIB',46,1.58,'#868c92','Premium',
      {beam:13.2,ports:[-5,5],spread:.15,jet:37,swirl:2,life:1400}],
    ['l63','Tecnomar for Lamborghini 63','Sportyacht · V12',65,1.42,'#b5d337','Premium',
      {beam:14,ports:[-6,6],spread:.08,jet:50,swirl:2.6,life:1660}]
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
    if(['marauder','shadow','liberty','pzero','l63'].includes(id)){
      const race=id==='marauder',classic=id==='liberty',rib=id==='pzero',shadow=id==='shadow',wedge=id==='l63';
      const aft=shadow?-41:-49,tip=shadow?44:race?25:32;
      const shape=new Path2D(`M${aft} ${-w*.86} Q-8 ${-w*1.12} 16 ${-w*.91} Q${tip} ${-w*.76} 50 0 Q${tip} ${w*.76} 16 ${w*.91} Q-8 ${w*1.12} ${aft} ${w*.86}Z`);
      c.save();c.clip(shape);c.fillStyle=classic?'#a56538':rib?'#eee9dc':paint;c.fill(shape);
      if(classic)for(let y=-15;y<16;y+=1.6)rect(-50,y,100,.18,'#ffdea6');
      c.lineWidth=rib?8:classic?4:1.6;c.strokeStyle=rib?'#525961':classic?paint:'#d4dfe2';c.stroke(shape);
      const seat=shadow?'#da3739':classic?'#ffedcd':race?'#202330':'#c6a37f';
      for(const s of [-1,1]){
        if(race||wedge)path(`M-49 ${s*w*.86} L34 ${s*2} L-30 ${s*w*.82}Z`,race?'#fff':'#20262b');
        else rect(17,s*3-2.8,14,5.6,seat,1.4);
        rect(-36,s*w*.22-w*.2,11,w*.4,seat,1);
        rect(-34,s*w*.22-w*.18,1,w*.36,'#ffffff77');
      }
      rect(-19,-w*.63,26,w*1.26,'#15222d',2);
      for(const x of [-17,-7])for(const s of [-1,1])rect(x,s*w*.29-w*.22,6,w*.44,seat,1.2);
      path(`M-10 ${-w*.7} L7 ${-w*.68} L14 0 L7 ${w*.68} L-10 ${w*.7} Q17 0 -10 ${-w*.7}`,'#34586b');
      if(wedge||shadow){
        path('M-25 -9 L4 -7 L9 0 L4 7 L-25 9 L-17 0Z',wedge?paint:'#12191f');
        rect(-12,-5,15,10,'#1c3440',1.5);
      }
      if(race)for(let x=-44;x<-37;x+=1.5)rect(x,-4,.8,8,'#202632');
      if(rib)for(const s of [-1,1])rect(-42,s*10.8-.45,43,.9,'#eb4835');
      c.restore();
    }else if(p.crop){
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
    const size={sun100:3.4,pred65:4.2,hawk55:3,pershing:5,princess:3.7,wally:9,shadow:10,marauder:4,pzero:4,liberty:3,l63:5}[id];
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
  const twinDrive={beam:14,ports:[-6,6],spread:.18,jet:36,swirl:3.8,life:1900};
  const singleDrive={beam:16,ports:[0],spread:0,jet:27,swirl:4,life:1350};
  function update(trail,b,length,drive,dt){
    const p=drive??(length>=60?twinDrive:singleDrive);
    const k=length/100;
    for(const point of trail)point.age+=dt;
    while(trail.length&&trail[0].age>=p.life)trail.shift();
    // RPM responds to the throttle long before a heavy hull gathers speed.
    const demand=Math.min(1,b.propellerDrive??0);
    const power=demand*(b.turboing?1.22:1);
    const reverse=b.engineDir<0;
    const starting=power>.02&&(!b.washOn||b.washReverse!==reverse);
    b.washOn=power>.02;
    b.washReverse=reverse;
    if(!starting&&trail.length&&trail.at(-1).age<32*(1+performanceLevel*.6))return;
    const cos=Math.cos(b.a),sin=Math.sin(b.a);
    function emit(key,x,y,vx,vy,power,spin,propeller=false){
      trail.push({key,x:b.x+k*(x*cos-y*sin),y:b.y+k*(x*sin+y*cos),
        dx:vx*cos-vy*sin,dy:vx*sin+vy*cos,age:0,life:p.life,power,spin,r:p.swirl*k,propeller,seed:Math.random()*Math.PI*2});
    }
    if(power>.02){
      const thrust=(p.jet+length*.21)*Math.sqrt(power);
      const outlets=reverse&&p.ports.length===1?[-4,4]:p.ports;
      for(const y of outlets){
        const sign=Math.sign(y)||1;
        const lateral=reverse?sign*.78:p.spread*y/6+.30*(b.turn||0);
        const vx=reverse?thrust*.78:-thrust;
        const vy=thrust*lateral;
        // Reverse jets split around the transom and run forward along the hull.
        emit(reverse?'reverse'+y:y,-50,reverse?sign*(p.beam+1):y,vx,vy,power,sign,true);
      }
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
      if(q.propeller){
        const radius=q.r*(.85+1.9*Math.sqrt(t))*(.55+.65*q.power);
        const angle=Math.atan2(q.dy,q.dx);
        c.save();c.translate(x,y);c.rotate(angle);
        // Overlapping plumes break up into small counter-rotating bubbles.
        const alpha=q.power*fade*fade;
        c.globalAlpha=alpha*.23;
        c.fillStyle='#78dfde';c.beginPath();
        c.ellipse(radius*.65,0,radius*1.9,radius,0,0,Math.PI*2);c.fill();
        c.globalAlpha=alpha*(.37+.4*Math.exp(-q.age/60));
        c.fillStyle='#efffff';c.beginPath();
        c.ellipse(radius*.55,0,radius*1.15,radius*.53,0,0,Math.PI*2);c.fill();
        for(let i=0;i<Math.max(0,7-performanceLevel*2);i++){
          const a=q.seed+i*2.4+phase;
          const spread=radius*(.52+i*.125);
          c.globalAlpha=alpha*(.8-i*.09);
          c.beginPath();c.arc(Math.cos(a)*spread+radius*.65,Math.sin(a)*spread,
            Math.max(.35,radius*(.046+.014*i)),0,Math.PI*2);c.fill();
        }
        c.restore();
      }
      const prev=last.get(q.key);
      last.set(q.key,{x,y,age:q.age});
      if(!prev||prev.age-q.age>80+performanceLevel*32)continue;
      c.beginPath();c.moveTo(prev.x,prev.y);c.lineTo(x,y);
      c.globalAlpha=fade*(.2+.65*q.power);
      c.strokeStyle='rgba(99,230,224,.36)';c.lineWidth=r*2.6;c.stroke();
      c.strokeStyle='#edffff';c.lineWidth=.4+fade*q.r*.6;c.stroke();
      if(performanceLevel<2&&Math.floor(q.age/32)%4===0){
        c.beginPath();c.ellipse(x,y,r*1.35,r*.77,phase,0,4.7);
        c.lineWidth=.7;c.stroke();
      }
    }
    c.restore();
  }
  let visibleBounds=null;
  let deckLevel=0;
  const detailLayers=new Map();
  // Same 100-unit deck coordinates as the hulls. Cache the fine hardware
  // separately so an image-backed deck can finish loading at any time.
  function deckDetails(c,type,beam){
    if(!deckLevel||!type[6])return;
    const id=type[0],key=id+'-'+deckLevel;
    if(!detailLayers.has(key)){
      const tile=document.createElement('canvas');
      tile.width=800;tile.height=288;
      const paint=tile.getContext('2d');
      paint.scale(8,8);paint.translate(50,18);
      fittings(paint,id,beam,deckLevel);
      detailLayers.set(key,tile);
    }
    c.drawImage(detailLayers.get(key),-50,-18,100,36);
  }
  function fittings(c,id,beam,level){
    const steel='#a7bfca',shadow='#132c40ad',cream='#fff5db';
    const line=(points,width,color)=>{
      c.strokeStyle=color;c.lineWidth=width;c.beginPath();
      for(const [x,y] of points)c.lineTo(x,y);
      c.stroke();
    };
    const panel=(x,y,w,h,color,r=.25)=>{
      c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
    };
    const dome=(x,y,r)=>{
      const shine=c.createRadialGradient(x-.32*r,y-.38*r,.06*r,x,y,r);
      shine.addColorStop(0,'white');shine.addColorStop(.58,'#dae5e7');shine.addColorStop(1,'#577182');
      c.fillStyle=shine;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    };
    const tender=['riva','wally','hawk55','liberty','shadow','pzero','marauder'].includes(id);
    const liner=id==='cruise'||id==='liner'||id==='ferry';
    const sport=id==='pershing'||id==='pred65'||id==='l63';
    c.lineJoin=c.lineCap='round';
    for(const side of [-1,1]){
      c.save();c.scale(1,side);
      // Raised rail, shadow, mooring cleats and teak swim steps.
      const rail=[[-39,beam*.81],[-25,beam*.91],[4,beam*.89],[18,beam*.77],[30,beam*.55],[40,beam*.29],[47,.4]];
      line(rail,.68,shadow);line(rail,.29,'#eefaff');
      for(const [x,y] of rail.slice(1,-1)){
        panel(x-1.25,y-1.55,2.6,.9,shadow);
        panel(x-1.35,y-1.68,2.6,.43,steel);
        if(level===3)dome(x,y,.42);
      }
      for(let j=0;j<5;j++){
        const x=-43+j*1.12,y=beam*.57;
        panel(x,y,.94,2.35,'#825336');
        panel(x,y,.67,2.2,'#efc791');
      }
      if(sport){
        const wing=new Path2D('M-34 7.3 L-20 8.6 L9 8.1 L-14 10 L-24 9.5Z');
        c.fillStyle=id==='pershing'?'#9caebe':'#f6f7ed';c.fill(wing);
        line([[-30,7.8],[-19,8.9],[3,8.45]],.36,'white');
      }
      if(level>=2){
        for(let i=1;i<rail.length;i++){
          const [x,y]=rail[i-1],[u,v]=rail[i];
          for(let j=0;j<1;j+=.25)line([[x+(u-x)*j,y+(v-y)*j],[x+(u-x)*j-.36,y+(v-y)*j-.65]],.26,steel);
        }
        panel(9,beam*.77,1.8,.74,side===1?'#23ab86':'#d34837');
      }
      c.restore();
    }
    if(!liner&&!tender&&id!=='aurora'){
      for(const y of [-5.3,.16]){
        panel(23,y,9.3,5.1,'#846d58',.85);
        panel(23.2,y+.1,8.8,4.64,cream,.8);
        panel(23.5,y+.35,1.9,4.1,'#dacbb4',.55);
        if(level>=2)for(let j=0;j<3;j++)panel(26,y+1+j*1.28,5.5,.16,'#c9bba5');
      }
    }
    if(liner){
      for(const side of [-1,1])for(let x=-35;x<26;x+=5){
        panel(x,side*beam*.74-1,3.8,2,'#dd692d',.8);
        panel(x+.4,side*beam*.74-.68,2.9,1.2,cream,.5);
      }
    }else if(tender){
      const x=id==='riva'?1:id==='marauder'?0:-8;
      panel(x,-Math.min(7,beam*.65),2.1,Math.min(14,beam*1.3),'#163040');
      for(const y of [-5,0,5])panel(x+.3,y-1.35,1.4,2.7,'#65c5d6');
      c.strokeStyle=steel;c.lineWidth=.42;c.beginPath();c.arc(x-1.4,4,1.5,0,Math.PI*2);c.stroke();
    }else{
      const mast=sport?-17:-5;
      panel(mast-1,-6,2,12,shadow);
      panel(mast-.8,-5.8,1.28,11.6,steel);
      for(const y of [-4.6,4.6])dome(mast,y,1.5);
      dome(mast,0,1.12);
      if(level>=2){
        panel(mast-1.8,-.4,3.6,.75,'white');
        for(const y of [-3,3])line([[mast,y],[mast-5,y+.55]],.28,shadow);
      }
    }
    if(level===3){
      // Windlass, paired fairleads and individual chain links.
      panel(36,-1.45,6,2.9,shadow,.8);
      dome(37.4,0,1.16);
      for(let j=0;j<8;j++)panel(39+j*.82,-.27,.59,.54,j%2?steel:cream);
      for(const side of [-1,1])dome(38,side*2.15,.54);
    }
  }
  function setView(view,detail=0){
    deckLevel=detail;
    if(!view){visibleBounds=null;return;}
    const a=view.angle??0,cos=Math.abs(Math.cos(a)),sin=Math.abs(Math.sin(a));
    const w=cos*view.width+sin*view.height,h=sin*view.width+cos*view.height;
    const cx=view.x+view.width/2,cy=view.y+view.height/2;
    visibleBounds={left:cx-w/2,right:cx+w/2,top:cy-h/2,bottom:cy+h/2};
  }
  function visible(x,y,r=0){
    const v=visibleBounds;
    return !v||(x+r>=v.left&&x-r<=v.right&&y+r>=v.top&&y-r<=v.bottom);
  }
  function visibleSegment(x,y,X,Y,r=0){
    const v=visibleBounds;
    return !v||(Math.max(x,X)+r>=v.left&&Math.min(x,X)-r<=v.right&&
      Math.max(y,Y)+r>=v.top&&Math.min(y,Y)-r<=v.bottom);
  }
  const bowStates=new WeakMap();
  function waveCrest(c,front,inner,tail,outer,opacity,thickness,bend){
    if(opacity<.004)return;
    if(performanceLevel>=2){
      c.beginPath();c.moveTo(front,inner);
      c.quadraticCurveTo(front-10,outer*.65+bend,tail,outer);
      c.globalAlpha=opacity*.75;c.strokeStyle='#e6feff';c.lineWidth=thickness;c.stroke();return;
    }
    const foam=c.createLinearGradient(front,inner,tail,outer);
    foam.addColorStop(0,'rgba(239,255,255,0)');
    foam.addColorStop(.12,'rgba(244,255,255,.92)');
    foam.addColorStop(.36,'rgba(235,252,255,.65)');
    foam.addColorStop(.7,'rgba(204,244,249,.24)');
    foam.addColorStop(1,'rgba(206,248,255,0)');
    c.beginPath();c.moveTo(front,inner);
    c.bezierCurveTo(front-9,inner+outer*.23+bend,
      tail+(front-tail)*.42,outer*.84+bend,tail,outer);
    c.lineCap='round';
    c.globalAlpha=opacity*.30;
    c.strokeStyle=foam;c.lineWidth=thickness*2.7;c.stroke();
    c.globalAlpha=opacity;c.lineWidth=thickness;c.stroke();
  }
  function bowWave(c,b,length,time){
    const impact=b.bowImpact??0;
    if(impact>.04){
      c.save();c.translate(b.x,b.y);c.rotate(b.a+(b.v<-.05?Math.PI:0));
      const front=length*(.46-.1*(b.pitchRise??0));
      for(const side of [-1,1]){
        c.save();c.scale(1,side);
        const reach=length*(.23+.34*impact);
        waveCrest(c,front,1,front-length*.52,reach,impact,1+impact*4,2);
        for(let i=0;i<Math.ceil(38/(1+performanceLevel));i++){
          const age=(time*3.2+i*.618)%1;
          c.globalAlpha=impact*(1-age);c.fillStyle='#edffff';
          c.beginPath();c.arc(front-age*length*.4,age*reach*(.6+i%7*.11),.5+impact*(i%3)*.9,0,7);c.fill();
        }
        c.restore();
      }
      c.restore();
    }
    let state=bowStates.get(b);
    if(!state||time<state.time){
      state={x:b.x,y:b.y,sample:time,time,power:0,speed:0,packets:[],next:time,serial:0};
      bowStates.set(b,state);
    }
    const dt=Math.max(0,Math.min(.2,time-state.time));
    state.time=time;
    const elapsed=time-state.sample;
    if(elapsed>=.045){
      const dx=b.x-state.x,dy=b.y-state.y;
      // Use forward travel through the water, including traffic without a velocity field.
      const forward=(dx*Math.cos(b.a)+dy*Math.sin(b.a))/elapsed/57;
      if(Math.hypot(dx,dy)>1800*elapsed+length){
        state.speed=state.power=0;state.packets.length=0;
      }else {state.speed=Math.abs(forward);state.reverse=forward<0;}
      Object.assign(state,{x:b.x,y:b.y,sample:time});
    }
    const speed=state.speed;
    const lift=1-.86*Math.max(0,Math.min(1,b.lift??0));
    const demand=(1-Math.exp(-speed/1.05))*lift*(b.wakePower??1);
    const previous=state.power;
    state.power+=(demand-state.power)*(1-Math.exp(-dt/(demand>state.power?.32:.48)));
    const power=state.power;
    const surge=Math.max(0,Math.min(1,(demand-previous)*2));
    const k=length/100;
    const packets=state.packets;
    const lifetime=3.4/(1+performanceLevel*.35);
    while(packets.length&&time-packets[0].time>lifetime)packets.shift();
    if(power>.04&&speed>.08&&time>=state.next){
      const phase=++state.serial*2.399963;
      packets.push({x:b.x,y:b.y,a:b.a+(state.reverse?Math.PI:0),time,power,phase,speed});
      // Slightly irregular groups of waves, closer together as the boat accelerates.
      state.next=time+(.22/(1+speed*.12)+.045*(1+Math.sin(phase)))*(1+performanceLevel*.45);
    }
    c.save();
    // Released waves stay in world space, travelling outwards after the hull passes.
    for(const wave of packets){
      if(!visible(wave.x,wave.y,length*1.6))continue;
      const age=time-wave.time,t=age/lifetime;
      const fade=Math.min(1,age/.09)*Math.pow(1-t,1.8);
      c.save();c.translate(wave.x,wave.y);c.rotate(wave.a);c.scale(k,k);
      for(const side of [-1,1]){
        c.save();c.scale(1,side);
        const shift=Math.sin(wave.phase+side*.8);
        const outward=13+64*t+wave.power*(9+t*14);
        waveCrest(c,48-35*t,3+24*t,-28-91*t,outward,
          wave.power*fade*(.37+.10*shift),.8+1.9*t,shift*4);
        if(performanceLevel<2)waveCrest(c,38-37*t,6+27*t,-46-85*t,outward+8+shift*3,
          wave.power*fade*.19,.65+1.4*t,shift*5);
        c.restore();
      }
      c.restore();
    }
    // Continuous pressure wave at the bow and shoulders, with a strength that follows speed.
    if(power>.015&&visible(b.x,b.y,length*1.8)){
      c.save();c.translate(b.x,b.y);c.rotate(b.a+(state.reverse?Math.PI:0));c.scale(k,k);
      for(const side of [-1,1]){
        c.save();c.scale(1,side);
        const phase=time*(2.1+Math.min(5,speed*.3))+side*.85;
        const pulse=.83+.11*Math.sin(phase)+.06*Math.sin(phase*.47+1.6);
        const shoulder=12+power*16+surge*5;
        const reach=45+power*49+Math.min(28,speed*3.1);
        waveCrest(c,51,1.4,-reach,shoulder+21+power*16,
          power*pulse*.73,1.15+power*.65+surge*.7,2*Math.sin(phase*.7));
        waveCrest(c,47,3,-reach*.87,shoulder+8,
          power*pulse*.44,.65+power*1.1,2.4*Math.cos(phase));
        waveCrest(c,42,6,-reach*.74,shoulder,
          power*(.21+surge*.27),2+power*1.9,Math.sin(phase)*2);
        // Uneven flecks of aerated water peel from the crest and dissipate at the shoulders.
        for(let i=0;i<Math.max(0,18-performanceLevel*5);i++){
          const offset=i*.61803398875;
          const t=(offset+time*(.54+Math.min(speed,10)*.065))%1;
          const variation=Math.sin(i*12.9898+side*7.2);
          const x=48-(48+reach*.68)*t;
          const y=2+Math.sqrt(t)*(shoulder+variation*6)+t*t*(10+power*9);
          c.globalAlpha=power*pulse*Math.sin(Math.PI*t)*(.12+.20*(variation+1)/2);
          c.fillStyle='#f0ffff';c.beginPath();
          c.ellipse(x,y,.4+power*(.35+.3*(variation+1)),.42+power*.28,
            -.36+variation*.3,0,Math.PI*2);c.fill();
        }
        c.restore();
      }
      c.restore();
    }
    c.restore();
  }
  const wakes=new WeakMap();
  let foamCloud=null;
  function cloudTexture(){
    if(!foamCloud){
      foamCloud=document.createElement('canvas');foamCloud.width=foamCloud.height=96;
      const paint=foamCloud.getContext('2d'),g=paint.createRadialGradient(48,48,0,48,48,48);
      g.addColorStop(0,'rgba(249,255,255,.82)');
      g.addColorStop(.24,'rgba(247,255,255,.72)');
      g.addColorStop(.52,'rgba(242,255,255,.39)');
      g.addColorStop(.78,'rgba(230,250,250,.12)');
      g.addColorStop(1,'rgba(230,250,250,0)');
      paint.fillStyle=g;paint.fillRect(0,0,96,96);
    }
    return foamCloud;
  }
  function foam(c,boat,length,time,traffic=false){
    let wake=wakes.get(boat);
    if(!wake||time<wake.time){
      wake={x:boat.x,y:boat.y,time,points:[]};
      wakes.set(boat,wake);
    }
    const points=wake.points;
    const lifeScale=1/(1+performanceLevel*.38),maxLifetime=22*lifeScale;
    while(points.length&&time-points[0].time>maxLifetime)points.shift();
    const dx=boat.x-wake.x,dy=boat.y-wake.y,elapsed=time-wake.time;
    if(elapsed>=(traffic ? .26 : .12)*(1+performanceLevel*.4)){
      const distance=Math.hypot(dx,dy),speed=distance/elapsed;
      if(distance>.65&&speed<1800){
        const angle=Math.atan2(dy,dx),power=Math.min(1,speed/170);
        // Fast boats leave foam in the water considerably longer.
        const life=12+10*Math.min(1,speed/500);
        points.push({x:boat.x-Math.cos(angle)*length*.43,y:boat.y-Math.sin(angle)*length*.43, angle,time,power,life});
      }
      Object.assign(wake,{x:boat.x,y:boat.y,time});
    }
    const cloud=cloudTexture();
    c.save();
    function stamp(x,y,r,fade,spacing,intensity){
      // Reduce the opacity as the expanding clouds overlap, so the tail remains soft.
      c.globalAlpha=fade*intensity*Math.min(1,spacing/Math.max(1,r*.88));
      c.drawImage(cloud,x-r,y-r,r*2,r*2);
    }
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      if(b.time-a.time>(traffic ? .75 : .40)*(1+performanceLevel*.4))continue;
      const age=time-b.time;
      if(age>=b.life*lifeScale||!visibleSegment(a.x,a.y,b.x,b.y,length+age*(13+length*.18)))continue;
      const segmentLength=Math.hypot(b.x-a.x,b.y-a.y);
      // Fixed sampling in world space prevents visible jumps as the foam ages.
      const count=Math.max(1,Math.min(16,Math.ceil(segmentLength/(Math.max(traffic?12:7,length*(traffic ? .23 : .14))*(1+performanceLevel*.65)))));
      const spacing=Math.max(1,segmentLength/count);
      const angleChange=Math.atan2(Math.sin(b.angle-a.angle),Math.cos(b.angle-a.angle));
      for(let j=0;j<count;j++){
        const f=(j+.5)/count;
        const age=time-(a.time+(b.time-a.time)*f);
        const life=(a.life+(b.life-a.life)*f)*lifeScale;
        const power=a.power+(b.power-a.power)*f;
        const fade=Math.pow(Math.max(0,1-age/life),1.25)*power;
        if(fade<.003)continue;
        const x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f,angle=a.angle+angleChange*f;
        const nx=-Math.sin(angle),ny=Math.cos(angle);
        const spread=length*.055+age*(4.5+length*.065)*power;
        const core=length*.07+3+age*(2.5+length*.038);
        const ripple=Math.sin((a.time+(b.time-a.time)*f)*8.6)*Math.min(3,age*.35)*power;
        const edge=length*.046+2+age*(2.2+length*.025);
        // A single broad cloud keeps distant traffic inexpensive, even in the full-island view.
        if(traffic||performanceLevel>=2){
          stamp(x+nx*ripple,y+ny*ripple,Math.max(core*1.35,spread+edge*.85),fade,spacing,.8);
          continue;
        }
        stamp(x+nx*ripple,y+ny*ripple,core*1.35,fade,spacing,.56);
        for(const side of [-1,1]){
          const offset=side*spread+ripple;
          stamp(x+nx*offset,y+ny*offset,edge,fade,spacing,.38);
        }
      }
    }
    c.restore();
  }
  const pitchStates=new WeakMap();
  function updatePitch(boat,length,normalSpeed,time,rough=0,swellPhase,hullLength=length){
    let state=pitchStates.get(boat);
    if(!state||time<state.time){
      state={time,sample:time,x:boat.x,y:boat.y,a:boat.a,phase:0,speed:0,yaw:0,rise:0,underway:0,acceleration:0,launch:0,nextBreak:time,launchPulse:0,launchAge:0,launchArmed:true};
      pitchStates.set(boat,state);
    }
    const dt=Math.max(0,Math.min(.2,time-state.time));
    state.time=time;
    const elapsed=time-state.sample;
    if(elapsed>=.045){
      const dx=boat.x-state.x,dy=boat.y-state.y;
      const forward=(dx*Math.cos(boat.a)+dy*Math.sin(boat.a))/elapsed/57;
      const angle=Math.atan2(Math.sin(boat.a-state.a),Math.cos(boat.a-state.a));
      state.yaw=angle/elapsed;
      const speed=forward>.025?Math.max(0,boat.v??forward):0;
      const acceleration=Math.max(0,Math.min(8,(speed-state.speed)/elapsed));
      state.acceleration+=(acceleration-state.acceleration)*(1-Math.exp(-elapsed*5));
      state.speed=speed;
      Object.assign(state,{x:boat.x,y:boat.y,a:boat.a,sample:time});
    }
    const ratio=Math.max(0,Math.min(1.45,state.speed/Math.max(.15,normalSpeed)));
    // Pressure at the bow builds up quickly whenever the hull advances through water.
    if(ratio<.12)state.underway=0;
    else if(ratio>.22)state.underway=Math.min(8,state.underway+dt);
    else state.underway=Math.max(0,state.underway-dt*2);
    const buildup=Math.max(0,Math.min(1,state.underway/.65));
    // A longer hull spans more waves and has a slower, smaller response.
    const mass=Math.max(.22,Math.min(1,Math.pow(82/length,1.65)));
    const speedFactor=Math.min(1.2,Math.max(0,(ratio-.4)/.6));
    const agility=Math.max(.24,Math.min(1.25,Math.sqrt(12/Math.max(3,hullLength))));
    const launchTarget=Math.min(1.2,state.acceleration*.54)*agility*Math.max(0,1-ratio*.78);
    state.launch+=(launchTarget-state.launch)*(1-Math.exp(-dt*(launchTarget>state.launch?7:1.55)));
    if(state.acceleration<.12)state.launchArmed=true;
    if(state.launchArmed&&state.acceleration>.3&&ratio<.8){
      state.launchPulse=Math.min(1,state.acceleration*.65)*agility;
      state.launchAge=0;state.launchArmed=false;
    }
    state.launchAge+=dt;
    const bounce=state.launchPulse*Math.exp(-state.launchAge*.65)*(.5+.5*Math.cos(state.launchAge*6.2));
    if(state.launchAge>7)state.launchPulse=0;
    const pace=Math.min(1.5,ratio*(.7+.3*agility));
    const straight=Math.max(0,1-Math.max(Math.abs(boat.turn??0)*1.25,Math.abs(state.yaw)*.8));
    const irregular=1+.13*Math.sin(time*.73+length*.11)+.09*Math.sin(time*1.91+length*.031);
    state.phase+=dt*(2+3.3*ratio)*irregular/Math.sqrt(Math.max(.75,length/80));
    // Spend two thirds of each cycle climbing, then settle rapidly.
    const cycle=state.phase/(2*Math.PI)%1;
    const crest=.5-.5*Math.cos(Math.PI*(cycle<.66?cycle/.66:(1-cycle)/.34));
    const sea=Math.min(1,Math.abs(rough));
    const swell=.5+.5*Math.cos(swellPhase??state.phase);
    const lift=1-.76*(boat.lift??0);
    const target=state.launch*.55+bounce+mass*lift*(speedFactor*(.6+.4*straight)*crest*(.74+.13*Math.sin(state.phase*.42))
      +sea*(.58*pace+state.launch*.42)*swell);
    const previous=state.rise;
    const response=target>previous?6:14;
    state.rise+=(Math.min(1,target)-previous)*(1-Math.exp(-dt*response));
    const previousImpact=boat.bowImpact??0;
    boat.bowImpact=Math.max(boat.waterImpact??0,previousImpact-dt*3.1);
    let breaking=false;
    if(ratio>.13&&time>=state.nextBreak){
      const pressure=Math.min(1.5,pace**1.25*1.3+.32*sea+state.launch*.35);
      // Short-lived breaking crests are caused by forward pressure even on flat water.
      const impact=(.09+pressure*.57)*Math.max(.35,lift)*(.8+.2*mass);
      boat.bowImpact=Math.max(boat.bowImpact,Math.min(1,impact));
      state.nextBreak=time+Math.max(.18,(1.08-.78*Math.min(1,pace)+.08*Math.sin(state.phase))/agility);
      breaking=true;
    }
    if(dt>0&&previous>state.rise&&buildup>0){
      const pace=Math.max(0,Math.min(1.35,(ratio-.15)/.85));
      const size=Math.max(.35,Math.min(1.1,Math.sqrt(length/65)));
      const impact=(previous-state.rise)/dt*.58*pace**1.5*size*lift*buildup;
      boat.bowImpact=Math.max(boat.bowImpact,Math.min(1,impact));
    }
    if(dt>0&&previous>state.rise&&state.launchAge<7){
      const impact=(previous-state.rise)/dt*.24*state.launchPulse*lift;
      boat.bowImpact=Math.max(boat.bowImpact,Math.min(1,impact));
    }
    const stationary=Math.hypot(boat.v??state.speed,boat.sway??0)<.12;
    const waveSound=stationary
      ?sea>=.6&&(boat.waterImpact??0)>.08&&time-(boat.lastBowSound??-10)>=2
      :(breaking||previousImpact<=.04)&&boat.bowImpact>.04&&time-(boat.lastBowSound??-10)>.23;
    if(waveSound){
      boat.lastBowSound=time;
      boat.bowSoundPending=boat.bowImpact;
    }
    const leanTarget=Math.max(-1,Math.min(1,state.yaw/1.2))*Math.min(1,ratio/.55);
    boat.turnLean=(boat.turnLean??0)+(leanTarget-(boat.turnLean??0))*(1-Math.exp(-dt*3));
    boat.launchRise=state.launch;
    boat.pitchRise=state.rise;
    return state.rise;
  }
  function pitchShadow(c,boat,halfL,halfB){
    const rise=boat.pitchRise??0;
    if(rise<.015)return;
    c.save();
    c.globalAlpha=rise*.42;
    c.fillStyle='#07313c';
    c.beginPath();c.ellipse(halfL*.40,halfB*(.16+rise*.50),halfL*.53,halfB*.53,0,0,Math.PI*2);c.fill();
    c.restore();
  }
  function pitchHull(c,boat,halfL){
    if(boat.hop>0)c.translate(0,-boat.hop*halfL*.16);
    const rise=boat.pitchRise??0;
    const roll=boat.weatherRoll??0,pitch=boat.weatherPitch??0;
    const heave=boat.heaveRatio??0;
    if(Math.abs(heave)>.001){
      // Project vertical travel towards the top of the screen even in heading-up mode.
      const transform=c.getTransform(),up=-heave*halfL*.76/Math.max(.001,Math.hypot(transform.b,transform.d));
      c.translate(up*transform.b,up*transform.d);
      c.scale(1+heave*.35,1+heave*.35);
    }
    c.translate(-pitch*halfL*.08,((boat.turnLean??0)*.09+roll*.20)*halfL);
    if(rise<.002&&Math.abs(roll)<.002&&Math.abs(pitch)<.002)return;
    // Foreshorten around the stern: the bow rises towards the viewer as the stern stays in the water.
    const anchor=-halfL*.82;
    c.translate(anchor,0);c.scale(1-.17*rise-.16*Math.abs(pitch),1-.24*Math.abs(roll));c.translate(-anchor,0);
  }
  // Smooth rudder response, acceleration and rounded waypoints shared by AI vessels.
  function roundedRoute(points,radius){
    const out=[points[0]];
    for(let i=1;i<points.length-1;i++){
      const a=points[i-1],b=points[i],c=points[i+1];
      const first=Math.hypot(b[0]-a[0],b[1]-a[1]),last=Math.hypot(c[0]-b[0],c[1]-b[1]);
      if(first<.1||last<.1){out.push(b);continue;}
      const r=Math.min(radius,first*.44,last*.44);
      const start=b.map((v,j)=>v+(a[j]-v)*r/first),end=b.map((v,j)=>v+(c[j]-v)*r/last);
      for(let j=0;j<=8;j++){
        const f=j/8;out.push(start.map((v,k)=>(1-f)**2*v+2*f*(1-f)*b[k]+f*f*end[k]));
      }
    }
    out.push(points.at(-1));return out;
  }
  function steerTraffic(v,x,y,dt,maxSpeed,heading){
    const previousAngle=v.a,dx=x-v.x,dy=y-v.y,distance=Math.hypot(dx,dy);
    const bearing=Math.atan2(dy,dx);
    const desired=heading??bearing;
    const error=Math.atan2(Math.sin(desired-v.a),Math.cos(desired-v.a));
    const length=v.type?Marinas.dataFor(v.type)[0]:16;
    const handling=Math.max(.10,Math.min(1,Math.sqrt(16/length)));
    const rate=Math.max(.12,Math.min(1.7,85/(v.type?.[3]??45)))*handling;
    const rudder=Math.max(-rate,Math.min(rate,error*2.7));
    v.yawRate=(v.yawRate??0)+(rudder-(v.yawRate??0))*(1-Math.exp(-dt*3.4*handling));
    v.a+=v.yawRate*dt;
    const alignment=Math.max(0,Math.cos(error));
    const target=maxSpeed*(.08+.92*alignment)**2;
    v.motionSpeed=(v.motionSpeed??0)+(target-(v.motionSpeed??0))*(1-Math.exp(-dt*2.5*handling));
    v.roll=(v.roll??0)+(v.yawRate*.15*Math.min(1,v.motionSpeed/maxSpeed)-(v.roll??0))*(1-Math.exp(-dt*4));
        const step=Math.min(distance,v.motionSpeed*dt);
    // Keep the final docking approach precise, but let large vessels describe
    // a broader arc on the way to each waypoint.
    const pathAngle=!v.route||heading!==undefined||distance<Math.max(5,step*2)?bearing:
      bearing-Math.atan2(Math.sin(bearing-v.a),Math.cos(bearing-v.a))*(1-handling)*.8;
    return {x:v.x+Math.cos(pathAngle)*step,y:v.y+Math.sin(pathAngle)*step,reached:distance<=step+.001,previousAngle,goalX:x,goalY:y};
  }
  function waterMotion(c,view,t){
    const spacing=view.period?50:Math.max(46,Math.round(view.width/28));
    const bounds=visibleBounds??{left:view.x,top:view.y,right:view.x+view.width,bottom:view.y+view.height};
    c.save();c.lineCap='round';c.strokeStyle='#b5eee9';c.globalAlpha=.18;c.lineWidth=1.25;c.beginPath();
    const drift=4*Math.sin(t*.7);
    for(let row=Math.floor(bounds.top/spacing);row<=Math.ceil(bounds.bottom/spacing);row++)for(let col=Math.floor((bounds.left-drift)/spacing)-1;col<=Math.ceil(bounds.right/spacing)+1;col++){
      const u=view.period?col-Math.floor(col*spacing/view.period[0])*view.period[0]/spacing:col;
      const v=view.period?row-Math.floor(row*spacing/view.period[1])*view.period[1]/spacing:row;
      const x=col*spacing+drift+12*Math.sin(v*7.31+u*2.7),y=row*spacing+11*Math.cos(u*3.7+v*2.13)+3*Math.sin(t*.8+u);
      c.moveTo(x-8,y);c.quadraticCurveTo(x,y-3,x+9,y);
    }
    c.stroke();c.restore();
  }
  return {waterMotion,deckDetails,roundedRoute,steerTraffic,models,hull,draw,whenReady,update,water,bowWave,foam,updatePitch,pitchShadow,pitchHull,setView,setPerformance,visible,visibleSegment};
})();
