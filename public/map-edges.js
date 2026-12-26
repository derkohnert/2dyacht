// Scenery outside the navigation rectangle is decorative and never affects collisions.
const MapEdges=(()=>{
  function bounds(view){
    const angle=view.angle??0,cos=Math.abs(Math.cos(angle)),sin=Math.abs(Math.sin(angle));
    const width=cos*view.width+sin*view.height+40;
    const height=sin*view.width+cos*view.height+40;
    return {x:view.x+view.width/2-width/2,y:view.y+view.height/2-height/2,width,height};
  }
  function outside(c,view,width,height,options={}){
    const b=bounds(view),right=b.x+b.width,bottom=b.y+b.height;
    if(b.x>=0&&b.y>=0&&right<=width&&bottom<=height)return;
    const {water='#26727b',tints=[],land='#839264',cliff=false,bank,rightLand=false}=options;
    c.save();
    c.beginPath();c.rect(b.x,b.y,b.width,b.height);c.rect(0,0,width,height);c.clip('evenodd');
    c.fillStyle=water;c.fillRect(b.x,b.y,b.width,b.height);
    for(const tint of tints){c.fillStyle=tint;c.fillRect(b.x,b.y,b.width,b.height);}
    const step=Math.max(64,view.width/32);
    c.strokeStyle='#c2f0e226';c.lineWidth=1.5;
    for(let y=Math.floor(b.y/step)*step;y<bottom;y+=step){
      for(let x=Math.floor(b.x/step)*step;x<right;x+=step){
        const offset=Math.sin(x*.027+y*.019)*12;
        c.beginPath();c.moveTo(x,y+offset);c.quadraticCurveTo(x+step*.18,y+offset-5,x+step*.4,y+offset);c.stroke();
      }
    }
    if(bank){
      for(const side of [-1,1]){
        c.beginPath();c.moveTo(b.x,side<0?b.y:bottom);
        for(let x=b.x;x<right;x+=24)c.lineTo(x,bank(x,side));
        c.lineTo(right,bank(right,side));c.lineTo(right,side<0?b.y:bottom);
        c.closePath();c.fillStyle=land;c.fill();
      }
    }
    if(rightLand){
      c.fillStyle=land;c.fillRect(width,b.y,Math.max(0,right-width),b.height);
    }
    if(bank||rightLand){
      for(let y=Math.floor(b.y/step)*step;y<bottom;y+=step){
        for(let x=Math.floor(b.x/step)*step;x<right;x+=step){
          const cx=x+Math.sin(y*.08+x*.01)*step*.25,cy=y+Math.cos(x*.024+y*.012)*step*.25;
          if(!(rightLand&&cx>=width)&&(!bank||cy>bank(cx,-1)-18&&cy<bank(cx,1)+18))continue;
          const r=Math.max(7,step*.12);
          c.fillStyle='#192e3252';c.beginPath();c.ellipse(cx+4,cy+5,r,r*.75,0,0,Math.PI*2);c.fill();
          c.fillStyle=cliff?'#a79378':'#506b43';c.beginPath();c.ellipse(cx,cy,r,r*.76,.3,0,Math.PI*2);c.fill();
          c.fillStyle=cliff?'#d1b894':'#a2b17b';c.beginPath();c.ellipse(cx-r*.24,cy-r*.28,r*.48,r*.34,0,0,Math.PI*2);c.fill();
        }
      }
    }
    c.restore();
  }
  function boundary(c,view,width,height,inset=15){
    const unit=view.width/960;
    c.save();
    c.lineJoin='round';c.lineCap='butt';
    c.setLineDash([12*unit,8*unit]);
    c.strokeStyle='#102e3ae0';c.lineWidth=5*unit;
    c.strokeRect(inset,inset,width-2*inset,height-2*inset);
    c.strokeStyle='#fff0b0';c.lineWidth=2*unit;
    c.strokeRect(inset,inset,width-2*inset,height-2*inset);
    c.restore();
  }
  return {outside,boundary};
})();
