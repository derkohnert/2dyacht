// A compact day/night cycle shared by all maps. Times are real playing seconds.
const Daylight=(()=>{
  const duration=180,fade=45;
  const phases=[
    {name:'Morgen',warm:.14,dark:.06,lamps:.08},
    {name:'Mittag',warm:0,dark:0,lamps:0},
    {name:'Abend',warm:.25,dark:.26,lamps:.78},
    {name:'Nacht',warm:0,dark:.65,lamps:1}
  ];
  function state(start,elapsed){
    const index=Math.max(0,phases.findIndex(p=>p.name===start));
    const step=Math.floor(elapsed/duration),a=phases[(index+step)%4],b=phases[(index+step+1)%4];
    const p=Math.max(0,(elapsed%duration-duration+fade)/fade),f=p*p*(3-2*p);
    return {name:f<.5?a.name:b.name,warm:a.warm+(b.warm-a.warm)*f,
      dark:a.dark+(b.dark-a.dark)*f,lamps:a.lamps+(b.lamps-a.lamps)*f};
  }
  function next(name){return phases[(Math.max(0,phases.findIndex(p=>p.name===name))+1)%phases.length];}
  let shadeCanvas;
  function shade(c,view,light,v,length=70,quality=1){
    if(light.warm<=0&&light.dark<=0)return;
    if(v&&!v.anchor&&light.dark>.30&&Number.isFinite(v.x)){
      shadeCanvas??=document.createElement('canvas');
      if(shadeCanvas.width!==c.canvas.width||shadeCanvas.height!==c.canvas.height){
        shadeCanvas.width=c.canvas.width;shadeCanvas.height=c.canvas.height;
      }
      const layer=shadeCanvas.getContext('2d');
      layer.setTransform(1,0,0,1,0,0);layer.clearRect(0,0,shadeCanvas.width,shadeCanvas.height);
      layer.fillStyle='#bc6846';layer.globalAlpha=light.warm;layer.fillRect(0,0,shadeCanvas.width,shadeCanvas.height);
      layer.fillStyle='#071839';layer.globalAlpha=light.dark;layer.fillRect(0,0,shadeCanvas.width,shadeCanvas.height);
      layer.setTransform(c.getTransform());layer.translate(v.x,v.y);layer.rotate(v.a);
      const L=Math.max(20,Math.min(200,length)),range=(L*2.35+65)*quality*(v.lightPackage?1.5:1);
      const x=L*.46,beam=(L*.52+20)*(v.lightPackage?2:1);
      layer.globalCompositeOperation='destination-out';layer.globalAlpha=Math.min(.92,(light.dark-.30)/.18*.72);
      const g=layer.createRadialGradient(x+range*.34,0,0,x+range*.34,0,range*.72);
      g.addColorStop(0,'rgba(0,0,0,.92)');g.addColorStop(.55,'rgba(0,0,0,.50)');g.addColorStop(1,'rgba(0,0,0,0)');
      layer.fillStyle=g;for(let i=12;i>=1;i--){const width=beam*quality*i/12;layer.globalAlpha=Math.min(.92,(light.dark-.30)/.18*.72)/12;layer.beginPath();layer.moveTo(x,0);layer.lineTo(x+range,-width);layer.quadraticCurveTo(x+range*1.1,0,x+range,width);layer.closePath();layer.fill();}
      layer.globalCompositeOperation='source-over';layer.globalAlpha=1;
      c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(shadeCanvas,0,0);c.restore();
      return;
    }
    c.save();
    const r=Math.hypot(view.width,view.height),x=view.x+view.width/2-r,y=view.y+view.height/2-r;
    c.globalAlpha=light.warm;c.fillStyle='#bc6846';c.fillRect(x,y,r*2,r*2);
    c.globalAlpha=light.dark;c.fillStyle='#071839';c.fillRect(x,y,r*2,r*2);
    c.restore();
  }
  const halos=new Map();
  function lamp(c,x,y,r,strength,color='#ffcf80'){
    if(strength<=.005)return;
    if(!halos.has(color)){
      const tile=document.createElement('canvas');tile.width=tile.height=64;
      const paint=tile.getContext('2d'),g=paint.createRadialGradient(32,32,1,32,32,32);
      g.addColorStop(0,'#fff7dd');g.addColorStop(.13,color);g.addColorStop(.42,color+'55');g.addColorStop(1,color+'00');
      paint.fillStyle=g;paint.fillRect(0,0,64,64);halos.set(color,tile);
    }
    c.save();c.globalAlpha*=Math.min(1,strength);
    c.drawImage(halos.get(color),x-r,y-r,r*2,r*2);
    c.fillStyle='#fff4c9';c.fillRect(x-.65,y-.65,1.3,1.3);c.restore();
  }
  let groundGlow;
  // Soft, asymmetric light pool. Screen blending keeps the stone and wood texture visible.
  function groundLight(c,x,y,angle,length,width,strength){
    if(strength<=.005)return;
    if(!groundGlow){
      groundGlow=document.createElement('canvas');groundGlow.width=groundGlow.height=128;
      const paint=groundGlow.getContext('2d'),g=paint.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'rgba(255,235,194,.86)');g.addColorStop(.32,'rgba(255,225,172,.55)');
      g.addColorStop(.7,'rgba(255,210,145,.18)');g.addColorStop(1,'rgba(255,210,145,0)');
      paint.fillStyle=g;paint.fillRect(0,0,128,128);
    }
    c.save();c.translate(x,y);c.rotate(angle);c.globalCompositeOperation='screen';
    c.globalAlpha=Math.min(1,strength);
    c.drawImage(groundGlow,-length*.28,-width/2,length,width);c.restore();
  }
  function streetLamp(c,x,y,angle,strength,size=1){
    groundLight(c,x,y,angle,104*size,64*size,strength*.76);
    c.save();c.translate(x,y);c.rotate(angle+Math.PI/2);
    lantern(c,0,0,strength,size);c.restore();
  }
  function lantern(c,x,y,strength,size=1){
    c.save();c.translate(x,y);c.scale(size,size);
    c.fillStyle='#182a30';c.beginPath();c.ellipse(1,2,2.5,1.5,0,0,7);c.fill();
    c.strokeStyle='#394443';c.lineWidth=1.6;c.beginPath();c.moveTo(0,0);c.lineTo(0,-8);c.quadraticCurveTo(0,-12,4,-12);c.stroke();
    c.fillStyle='#313a38';c.fillRect(2,-13,5,5);
    c.fillStyle='#e2d9be';c.fillRect(3,-12,3,3);
    lamp(c,4,-10,11,strength);c.restore();
  }
  function lighthouse(c,x,y,scale,t,light,offset=0,quality=0){
    c.save();c.translate(x,y);c.scale(scale,scale);
    if(quality>=3){
      c.fillStyle='#d5cec0';c.fillRect(-6,-34,12,34);
      c.fillStyle='#a84838';c.fillRect(-5,-23,10,8);c.fillRect(-7,-44,14,6);
      c.fillStyle='#526c71';c.fillRect(-5,-38,10,6);
      lamp(c,0,-38,18,light.lamps,'#ffe8ae');c.restore();return;
    }
    c.filter='brightness('+(1-light.dark*.55)+')';
    // Circular limestone plinth, tapered tower, gallery and lantern house.
    c.fillStyle='#24333466';c.beginPath();c.ellipse(8,6,16,10,0,0,7);c.fill();
    c.fillStyle='#b9ac8e';c.beginPath();c.ellipse(0,1,13,9,0,0,7);c.fill();
    const body=c.createLinearGradient(-9,0,9,0);
    body.addColorStop(0,'#a49d8a');body.addColorStop(.35,'#f3eee1');body.addColorStop(1,'#bdb4a0');
    c.beginPath();c.moveTo(-9,0);c.lineTo(-5,-33);c.lineTo(5,-33);c.lineTo(9,0);
    c.quadraticCurveTo(0,4,-9,0);c.closePath();c.fillStyle=body;c.fill();c.strokeStyle='#736d62';c.lineWidth=1;c.stroke();
    c.fillStyle='#a84838';c.beginPath();c.moveTo(-7,-15);c.lineTo(7,-15);c.lineTo(6,-23);c.lineTo(-6,-23);c.closePath();c.fill();
    c.fillStyle='#504b43';c.fillRect(-2,-7,4,8);c.fillRect(-2,-30,3,5);
    c.fillStyle='#45565a';c.beginPath();c.ellipse(0,-33,9,4,0,0,7);c.fill();
    c.strokeStyle='#e1ddc8';c.beginPath();c.ellipse(0,-35,9,4,0,0,7);c.stroke();
    c.fillStyle='#526c71';c.fillRect(-5,-43,10,9);
    c.fillStyle='#d5dad0';for(const x of [-5,0,5])c.fillRect(x,-43,1,9);
    c.beginPath();c.moveTo(-7,-44);c.lineTo(0,-52);c.lineTo(7,-44);c.closePath();c.fillStyle='#a64c3c';c.fill();
    c.fillStyle='#4b4c42';c.fillRect(-1,-55,2,5);
    c.filter='none';
    if(light.lamps>.01){
      c.save();c.translate(0,-39);c.rotate(t*.48+offset);
      for(const angle of [0,Math.PI]){
        c.save();c.rotate(angle);
        const beam=c.createLinearGradient(0,0,170,0);
        beam.addColorStop(0,'#fff9c8b0');beam.addColorStop(.14,'#fff5b751');beam.addColorStop(1,'#fff7bd00');
        c.globalAlpha=light.lamps*.85;c.fillStyle=beam;
        c.beginPath();c.moveTo(0,-2);c.lineTo(170,-13);c.lineTo(170,13);c.lineTo(0,2);c.closePath();c.fill();c.restore();
      }
      c.restore();lamp(c,0,-39,18,light.lamps,'#ffe8ae');
    }
    c.restore();
  }
  function boat(c,v,length,light,parked=false,headlight=1,mooredLight=0,paintDeck,hull,quality=0,headlightQuality=1){
    if(!v||!Number.isFinite(v.x)||!Number.isFinite(v.y)||!Number.isFinite(v.a))return;
    const strength=Math.max(0,Math.min(1,(light.dark-.30)/.18));
    const tail=Math.max(0,Math.min(1,(light.dark-.08)/.12));
    const illumination=Math.min(1,Math.max(0,(light.lamps-.12)/.78));
    const deck=illumination*(v.anchor?.62:parked?mooredLight:length>=55?.86:.52);
    if(tail<=.005&&strength<=.005&&deck<=.005)return;
    const L=Math.max(20,Math.min(200,length)),range=(L*2.35+65)*headlightQuality*(v.lightPackage?1.5:1);
    const beam=(L*.52+20)*Math.sqrt(headlightQuality)*(v.lightPackage?2:1);
    c.save();c.translate(v.x,v.y);c.rotate(v.a);
    const rise=v.pitchRise??0;
    const x=L*(.46-.148*rise);
    // A single, low-opacity repaint preserves grain and upholstery under the warm pools.
    if(deck>.005&&paintDeck&&hull?.length){
      const base=c.getTransform(),w=Math.max(...hull.map(p=>Math.abs(p[1])));
      c.save();Luxury.pitchHull(c,v,L/2);
      c.beginPath();hull.forEach(([u,z],i)=>i?c.lineTo(u,z):c.moveTo(u,z));c.closePath();c.clip();
      c.save();c.setTransform(base);c.rotate(-v.a);c.translate(-v.x,-v.y);
      c.globalAlpha*=deck*.33;paintDeck();c.restore();
      c.globalCompositeOperation='screen';c.globalAlpha*=deck;
      function pool(x,y,rx,ry,core){
        c.save();c.translate(x,y);c.scale(rx,ry);
        const g=c.createRadialGradient(0,0,0,0,0,1);
        g.addColorStop(0,core);g.addColorStop(.35,'#ffd39248');
        g.addColorStop(.72,'#ffb76313');g.addColorStop(1,'#ffad5000');
        c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
      }
      pool(-L*.09,0,L*.37,w*1.1,'#ffdfaa68');
      for(const s of [-1,1])pool(-L*.19,w*.52*s,L*.24,w*.53,'#fff2c29c');
      if(L>65)pool(L*.19,0,L*.17,w*.73,'#ffe9b970');
      c.restore();
    }
    if(!parked&&strength*headlight>.005){
      c.save();c.translate(0,-(v.lift??0)*16+(v.waveRoll??0)*5-(v.hop??0)*5);
      c.rotate((v.waveRoll??0)*.09);
      const layers=quality>=2?6:14,g=c.createLinearGradient(x,0,x+range,0);
      g.addColorStop(0,`rgba(255,244,197,${.052*8/layers})`);g.addColorStop(.24,`rgba(255,238,180,${.035*8/layers})`);g.addColorStop(1,'rgba(255,239,181,0)');
      for(let i=layers;i>=1;i--){
        const width=beam*i/layers;
        c.globalAlpha=strength*headlight;c.fillStyle=g;c.beginPath();c.moveTo(x,-L*.055*i/layers);c.lineTo(x+range,-width);c.quadraticCurveTo(x+range+12,0,x+range,width);c.lineTo(x,L*.055*i/layers);c.closePath();c.fill();
      }
      c.globalAlpha=1;lamp(c,x,0,Math.max(6,L*.12),strength*headlight,'#ffe8ae');c.restore();
    }
    c.globalAlpha=1;
    if(!parked)lamp(c,-L*.45,0,Math.max(3,L*.055),tail*.8,'#fff9de');

    c.restore();
  }
  return {state,next,shade,lamp,lantern,groundLight,streetLamp,lighthouse,boat};
})();
