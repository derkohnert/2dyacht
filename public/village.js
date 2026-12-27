// Plots follow the shallower parts of each bank, leaving the quays open.
function villagePlots(l){
  const plots=[],seed=l.mission??l.n;
  for(const {edge,points} of l.shores){
    const north=edge===0,sign=north?1:-1;
    for(let i=0;i<9;i++){
      const x=172+i*76+Math.round(7*Math.sin(seed+i*4));
      const depth=Math.min(...points.slice(Math.floor((x-34)/8),Math.ceil((x+34)/8)+1).map(p=>Math.abs(p[1]-edge)));
      const room=north?Math.min(depth,...l.docks.filter(d=>Math.abs(d[0]-x)<80).map(d=>d[1]-67)):depth;
      if(room<38)continue;
      const y=edge+sign*Math.min(room-20,32+6*Math.cos(i+seed));
      plots.push({x,y,kind:(i+seed+(north?0:3))%6});
      if(room>113)plots.push({x,y:edge+sign*(room-37),kind:6});
    }
  }
  if(!plots.some(p=>p.kind===6)&&plots.length)plots[Math.floor(plots.length/2)].kind=6;
  return plots;
}

function resetLandDamage(l){
  l.village=villagePlots(l);
  l.houses=[[56,42,'#e7d8b8'],[793,45,'#dfc99e'],[55,525,'#dfc99e'],[824,524,'#dcc39a']]
    .map(([x,y,color])=>({x,y,color}));
  l.landImpacts=[];
}

function landTargets(l){
  return [
    ...l.houses.map(h=>{
      const base=l.bases.find(b=>b.x===h.x&&b.y===h.y);
      return {object:h,x:h.x+27,y:h.y+9,rx:base?30:20,ry:base?22:15,base};
    }),
    ...l.village.map(p=>({object:p,x:p.x,y:p.y-(p.kind>=7?18:0),rx:[15,20,12,16,21,17,33,10,29][p.kind],ry:p.kind>=7?28:p.kind===6?19:14}))
  ];
}

function targetDistance(target,x,y){
  return Math.hypot(Math.max(0,Math.abs(x-target.x)-target.rx),Math.max(0,Math.abs(y-target.y)-target.ry));
}

// Find a dry escape route and keep people away until the panic subsides.
function shoreFlight(l,x,y,time,w,h,isLand){
  const impact=l.landImpacts?.filter(p=>time<(p.dangerUntil??p.at+12)&&Math.hypot(x-p.x,y-p.y)<p.radius+48).at(-1);
  if(!impact)return {x,y,running:false};
  const age=time-impact.at,remaining=(impact.dangerUntil??impact.at+12)-time,dir=Math.atan2(y-impact.y,x-impact.x);
  let escape=null;
  for(const offset of [0,.5,-.5,1,-1,1.6,-1.6,2.2,-2.2,Math.PI]){
    const a=dir+offset,dx=Math.cos(a),dy=Math.sin(a);
    let safe=0;
    for(let d=8;d<=48;d+=8){
      const u=x+dx*d,v=y+dy*d;
      if(u<5||u>w-5||v<5||v>h-5||!isLand(u,v))break;
      safe=d;
    }
    if(!escape||safe>escape.safe)escape={dx,dy,safe};
    if(safe===48)break;
  }
  const distance=Math.min(escape.safe,age*33,remaining*18);
  return {x:x+escape.dx*distance,y:y+escape.dy*distance,running:distance>0&&(age<1.6||remaining<2.7)};
}

function drawLandRubble(c,x,y,rx,ry,damage){
  c.save();
  c.translate(x,y);
  c.fillStyle='#322e277e';c.beginPath();c.ellipse(0,0,rx,ry*.8,0,0,Math.PI*2);c.fill();
  for(let i=0;i<18;i++){
    const a=i*2.399+x,dist=Math.sqrt((i+.5)/18),u=Math.cos(a)*rx*dist,v=Math.sin(a)*ry*dist*.8;
    c.save();c.translate(u,v);c.rotate(a);
    c.fillStyle=['#514138','#a28364','#79584a','#c1ab87'][i%4];
    c.fillRect(-3,-2,7+i%4,4+i%3);c.restore();
  }
  if(damage<1){
    c.strokeStyle='#352b25';c.lineWidth=1.8;c.beginPath();
    c.moveTo(-rx*.72,-ry*.65);c.lineTo(-4,-5);c.lineTo(-8,3);c.lineTo(rx*.5,ry*.5);c.stroke();
  }
  c.restore();
}

function drawLandScars(c,l){
  c.save();
  c.beginPath();
  for(const {edge,points} of l.shores){
    c.moveTo(points[0][0],edge);
    for(const [x,y] of points)c.lineTo(x,y);
    c.lineTo(points.at(-1)[0],edge);c.closePath();
  }
  c.clip();
  for(const p of l.landImpacts){
    c.save();c.translate(p.x,p.y);c.scale(1,.72);
    const r=p.radius*.48,g=c.createRadialGradient(0,0,2,0,0,r);
    g.addColorStop(0,'#2c231ee8');g.addColorStop(.52,'#4e392bbc');g.addColorStop(1,'#75533c00');
    c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();
    c.strokeStyle='#a48b68a0';c.lineWidth=2;c.beginPath();c.arc(0,0,r*.58,.15,Math.PI*1.72);c.stroke();
    c.restore();
  }
  c.restore();
}

function drawLandFires(c,l,time,anim){
  for(const {object,x,y} of landTargets(l)){
    const burning=object.burnUntil>time;
    if(!burning&&!(object.smokeUntil>time))continue;
    const intensity=burning?1:Math.min(.7,(object.smokeUntil-time)/5),phase=anim*.006;
    c.save();c.globalAlpha=intensity;
    if(burning){
    const glow=c.createRadialGradient(x,y,1,x,y,30);
    glow.addColorStop(0,'#ffb34799');glow.addColorStop(1,'#ff571800');
    c.fillStyle=glow;c.beginPath();c.arc(x,y,30,0,Math.PI*2);c.fill();
    for(let i=0;i<5;i++){
      const u=x+(i-2)*6,v=y+4+Math.sin(phase+i)*2,height=10+Math.sin(phase*1.7+i*2)*4;
      c.fillStyle=i%2?'#ff8b23':'#ffd05d';c.beginPath();c.moveTo(u-5,v);
      c.quadraticCurveTo(u-7,v-height*.6,u+Math.sin(phase+i)*5,v-height);
      c.quadraticCurveTo(u+7,v-height*.35,u+5,v);c.closePath();c.fill();
    }
    }
    for(let i=0;i<7;i++){
      const p=(phase*.13+i/7)%1;
      c.fillStyle='rgba(50,47,45,'+(.34*(1-p))+')';c.beginPath();
      c.ellipse(x+p*24+Math.sin(phase+i)*4,y-15-p*45,5+p*15,4+p*12,0,0,Math.PI*2);c.fill();
    }
    c.restore();
  }
}

function drawBarn(c,x,y,dark){
  c.save();c.translate(x,y);
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  rect(3,5,55,29,'#14262766');
  rect(0,0,54,30,'#993e2e');
  for(let i=1;i<54;i+=4)rect(i,0,2,30,'#c95739');
  rect(0,0,3,30,'#ffe6ba');rect(51,0,3,30,'#ffe6ba');
  rect(13,6,28,24,'#ffe6ba');rect(15,8,24,22,'#752d25');
  c.strokeStyle='#ffedcd';c.lineWidth=1.6;
  for(const u of [15,27]){
    c.beginPath();c.moveTo(u,8);c.lineTo(u+12,29);c.moveTo(u+12,8);c.lineTo(u,29);c.moveTo(u,8);c.lineTo(u,30);c.stroke();
  }
  for(const u of [5,43]){
    rect(u,10,6,8,dark?'#ffcd72':'#78a4ad');rect(u+2,10,1,8,'#51342e');rect(u,13,6,1,'#51342e');
  }
  c.fillStyle='#283948';c.beginPath();c.moveTo(-4,3);c.lineTo(5,-9);c.lineTo(27,-16);
  c.lineTo(49,-9);c.lineTo(58,3);c.fill();
  for(let i=0;i<4;i++)rect(i*4,-i*3,54-8*i,1,'#617480');
  rect(21,-10,12,11,'#ffedcd');rect(23,-8,8,7,'#47342a');
  rect(-4,2,62,2,'#efdeb9');c.restore();
}

function drawVillage(c,l,ship,traffic,anim,light,time,flee,cheer){
  const dark=light!=='day',t=anim*.001;
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const oval=(x,y,a,b,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill();};
  const line=(x,y,u,v,color,width=1)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();};
  const pane=dark?'#ffe9a2':'#40717a';
  for(const plot of l.village){
    const {x,y,kind,damage=0}=plot;
    if(damage>=1){drawLandRubble(c,x,y,30,20,damage);continue;}
    if(kind>=7)continue;
    c.save();c.translate(x,y);
    if(kind!==6)c.scale(.68,.68);
    oval(2,4,32,14,'#41332544');
    if(kind===6){
      oval(0,0,33,19,'#d7c6a4');
      rect(-29,-16,58,14,'#815340');
      for(let j=0;j<10;j++)rect(-30+j*6,-7,6,6,j%2?'#fff1c8':'#c44132');
      c.font='bold 8px system-ui';c.fillStyle='#ffedbb';c.textAlign='center';c.fillText('CAFÉ',0,-8);
      for(const table of [-17,0,17]){
        oval(table,8,5,4,'#a4734d');oval(table,7,5,4,'#fff6d8');oval(table+1,7,1.3,1,'#65372b');
      }
    }else if(kind===3){
      oval(0,0,23,13,'#c7b998');oval(0,0,18,10,'#efe3c6');oval(0,0,16,8,'#488c9c');
      for(let i=-2;i<=2;i++){
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(i*3,-23+2*Math.sin(t*3+i),i*6,2);
        c.strokeStyle='#cbfaff';c.lineWidth=1.3;c.stroke();
        oval(i*6,2,1.8+Math.sin(t*4+i),1,'#dbffff');
      }
      oval(0,-2,4,3,'#e1cfaa');
    }else if(kind===4){
      for(const u of [-19,17,3]){
        const v=6*Math.sin(u+x);
        rect(u-2,v,4,10,'#684632');oval(u,v,10,9,'#235b49');oval(u-2,v-3,8,7,'#609653');oval(u-4,v-5,4,3,'#9bb758');
      }
      rect(-18,10,17,4,'#a96743');line(-17,11,-2,11,'#ebc081');
    }else{
      const w=[17,26,13,0,0,21][kind],h=kind===1?25:16;
      rect(-w,12-h,w*2,h,['#edbd8a','#c87853','#e8ddbd','','','#9dc6bd'][kind]);
      for(let u=-w+4;u<w-4;u+=9)for(let v=15-h;v<8;v+=9){
        rect(u-1,v-1,6,7,'#694f44');
        rect(u,v,4,5,'#365361');
        if(dark){
          const lights=plot.lights??=new Map(),key=u*100+v;
          let room=lights.get(key);
          if(!room){
            room={on:Math.random()<.65,start:t-2,next:t+Math.random()*32};
            lights.set(key,room);
          }
          if(t>=room.next){
            room.on=!room.on;room.start=t;room.next=t+7+Math.random()*28;
          }
          const fade=Math.min(1,(t-room.start)/(room.on?1.4:.16));
          c.save();c.globalAlpha*=room.on?fade:1-fade;
          c.shadowBlur=4;c.shadowColor='#ffad48';
          rect(u,v,4,5,Math.cos(x+v+u)>0?'#ffd180':pane);c.restore();
        }
      }
      rect(-3,3,6,9,'#674139');
      rect(w-7,4-h,4,9,'#914d3a');
      c.fillStyle=kind%2?'#424e60':'#a44b32';c.beginPath();c.moveTo(-w-3,13-h);c.lineTo(-w+4,4-h);c.lineTo(w-4,4-h);c.lineTo(w+3,13-h);c.fill();
      line(-w+4,4-h,w-4,4-h,'#efb581',2);
    }
    if(dark){c.shadowColor='#ffbf52';c.shadowBlur=9;oval(25,10,2,2,'#fff2ad');}
    c.restore();
    if(damage>0)drawLandRubble(c,x,y,18,12,damage);
  }
  for(const plot of l.village.filter(p=>p.kind===6)){
    if(plot.damage>=1&&time-(plot.destroyedAt??0)>=9)continue;
    let nearest=ship;
    for(const b of traffic)if(b.kind!=='swimmer'&&Math.hypot(b.x-plot.x,b.y-plot.y)<Math.hypot(nearest.x-plot.x,nearest.y-plot.y))nearest=b;
    for(const table of [-17,0,17])for(const side of [-1,1]){
      const {x,y,running}=flee(plot.x+table+side*6,plot.y+10+side*2);
      if(running){
        const swing=Math.sin(anim*.017+table);
        line(x,y+2,x+4*swing,y+7,'#40382e',1.8);
        line(x,y+2,x-4*swing,y+7,'#40382e',1.8);
      }
      if(cheer){line(x-2,y,x-7,y-7+Math.sin(anim*.012+table)*2,'#ffd3a3',1.8);line(x+2,y,x+7,y-7-Math.sin(anim*.012+table)*2,'#ffd3a3',1.8);}
      oval(x,y,3,3.8,side>0?'#26618a':'#d85239');
      oval(x,y-2,2.8,2.8,'#53382e');
      const a=Math.atan2(nearest.y-y,nearest.x-x);
      oval(x+1.6*Math.cos(a),y-2+1.6*Math.sin(a),1.9,1.9,'#ffd3a3');
      const id=Math.abs(Math.round(plot.x+table*3+side));
      if(!running&&BoatCrew.activity(t,id,'land')==='smoke')BoatCrew.smoke(c,x+2,y-2,t,id);
    }
  }
}
