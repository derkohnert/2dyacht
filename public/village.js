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

function drawVillage(c,l,ship,traffic,anim,light){
  const dark=light!=='day',t=anim*.001;
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const oval=(x,y,a,b,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill();};
  const line=(x,y,u,v,color,width=1)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();};
  const pane=dark?'#ffe9a2':'#40717a';
  for(const {x,y,kind} of l.village??=villagePlots(l)){
    c.save();c.translate(x,y);
    oval(2,4,32,14,'#41332544');
    if(kind===6){
      oval(0,0,33,19,'#d7c6a4');
      rect(-29,-16,58,14,'#815340');
      for(let j=0;j<10;j++)rect(-30+j*6,-7,6,6,j%2?'#fff1c8':'#c44132');
      c.font='bold 8px system-ui';c.fillStyle='#ffedbb';c.textAlign='center';c.fillText('CAFÉ',0,-8);
      let nearest=ship;
      for(const b of traffic)if(b.kind!=='swimmer'&&Math.hypot(b.x-x,b.y-y)<Math.hypot(nearest.x-x,nearest.y-y))nearest=b;
      for(const table of [-17,0,17]){
        oval(table,8,5,4,'#a4734d');oval(table,7,5,4,'#fff6d8');oval(table+1,7,1.3,1,'#65372b');
        for(const side of [-1,1]){
          const u=table+side*6,v=10+side*2,a=Math.atan2(nearest.y-y-v,nearest.x-x-u);
          oval(u,v,3,3.8,side>0?'#26618a':'#d85239');
          oval(u,v-2,2.8,2.8,'#53382e');
          oval(u+1.6*Math.cos(a),v-2+1.6*Math.sin(a),1.9,1.9,'#ffd3a3');
          oval(u+3*Math.cos(a),v-2+3*Math.sin(a),.75,.75,'#402720');
        }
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
        rect(u-1,v-1,6,7,'#694f44');rect(u,v,4,5,pane);
      }
      rect(-3,3,6,9,'#674139');
      rect(w-7,4-h,4,9,'#914d3a');
      c.fillStyle=kind%2?'#424e60':'#a44b32';c.beginPath();c.moveTo(-w-3,13-h);c.lineTo(-w+4,4-h);c.lineTo(w-4,4-h);c.lineTo(w+3,13-h);c.fill();
      line(-w+4,4-h,w-4,4-h,'#efb581',2);
    }
    if(dark){c.shadowColor='#ffbf52';c.shadowBlur=9;oval(25,10,2,2,'#fff2ad');}
    c.restore();
  }
}
