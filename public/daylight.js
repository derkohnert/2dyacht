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
    const large=r>8,key=color+(large?'/area':'/point');
    if(!halos.has(key)){
      const tile=document.createElement('canvas');tile.width=tile.height=64;
      const paint=tile.getContext('2d'),g=paint.createRadialGradient(32,32,1,32,32,32);
      if(large){
        g.addColorStop(0,color+'70');g.addColorStop(.32,color+'55');g.addColorStop(.72,color+'1c');g.addColorStop(1,color+'00');
      }else{
        g.addColorStop(0,'#fff7dd');g.addColorStop(.13,color);g.addColorStop(.42,color+'55');g.addColorStop(1,color+'00');
      }
      paint.fillStyle=g;paint.fillRect(0,0,64,64);halos.set(key,tile);
    }
    c.save();c.globalAlpha*=Math.min(1,strength);
    c.drawImage(halos.get(key),x-r,y-r,r*2,r*2);
    c.fillStyle=large?'#e8dbc1':'#fff4c9';const size=large?.48:.65;c.fillRect(x-size,y-size,size*2,size*2);c.restore();
  }
  let groundGlow;
  // Soft, asymmetric light pool. Screen blending keeps the stone and wood texture visible.
  function groundLight(c,x,y,angle,length,width,strength){
    if(strength<=.005)return;
    if(!groundGlow){
      groundGlow=document.createElement('canvas');groundGlow.width=groundGlow.height=128;
      const paint=groundGlow.getContext('2d'),g=paint.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'rgba(255,239,211,.48)');g.addColorStop(.32,'rgba(255,236,205,.42)');
      g.addColorStop(.7,'rgba(255,231,190,.18)');g.addColorStop(1,'rgba(255,210,145,0)');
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
    lamp(c,4,-10,9,strength*.72);c.restore();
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
  const lightStates=new WeakMap();
  function boatLights(v,light,parked,occupied,headlight=1){
    const night=Math.max(0,Math.min(1,(light.lamps-.12)/.78));
    const targets={deck:occupied?night:0,stand:parked&&!occupied?night:0,
      beam:!parked?Math.max(0,Math.min(1,(light.dark-.30)/.18))*headlight:0};
    const now=performance.now();
    let state=lightStates.get(v);
    if(!state){state={deck:0,stand:0,beam:0,now:now-16};lightStates.set(v,state);}
    const dt=Math.min(.25,Math.max(0,(now-state.now)/1000));
    for(const key of Object.keys(targets)){
      const rate=key==='stand'?3.4:key==='deck'?2.3:4;
      state[key]+=(targets[key]-state[key])*(1-Math.exp(-rate*dt));
    }
    state.now=now;
    return state;
  }
  // Determine the actual hull edge at a fixture's longitudinal position.
  function hullEdge(hull,x,fallback){
    if(!hull?.length)return fallback;
    let edge=0;
    for(let j=0;j<hull.length;j++){
      const [a,b]=hull[j],[d,e]=hull[(j+1)%hull.length];
      if((a<=x&&x<d)||(d<=x&&x<a))edge=Math.max(edge,Math.abs(b+(e-b)*(x-a)/(d-a)));
    }
    return edge;
  }
  function outsideLamp(c,x,y,angle,strength,color,reach=4){
    if(strength<=.005)return;
    c.save();c.translate(x,y);c.rotate(angle);
    const gradient=c.createLinearGradient(0,0,reach,0);
    gradient.addColorStop(0,color+'70');gradient.addColorStop(.4,color+'28');gradient.addColorStop(1,color+'00');
    c.globalAlpha*=strength;c.fillStyle=gradient;
    c.beginPath();c.moveTo(0,-.55);c.quadraticCurveTo(reach*.55,-reach*.55,reach,0);
    c.quadraticCurveTo(reach*.55,reach*.55,0,.55);c.closePath();c.fill();
    c.fillStyle=color;c.beginPath();c.arc(.3,0,.65,-Math.PI/2,Math.PI/2);c.closePath();c.fill();
    c.restore();
  }
  function fixtures(length,hull){
    const count=length<38?1:length<70?2:length<115?3:4;
    const result=[];
    for(let i=0;i<count;i++){
      const x=length*(-.34+(i+.5)*.62/count);
      const edge=hullEdge(hull,x,length*.15);
      if(edge<1)continue;
      const span=Math.min(length*.105,edge*.85),reach=edge*.64;
      for(const side of [-1,1])result.push({x,y:side*edge*.86,edge:side*edge,side,span,reach});
    }
    return result;
  }
  // Soft, widening beams from submerged transom/side fixtures. The radial
  // falloff leaves the water texture visible and avoids a hard cone edge.
  function underwaterLamp(c,x,y,side,reach,strength){
    if(strength<=.005)return;
    c.save();c.translate(x,y);c.rotate(side*Math.PI/2);
    c.scale(reach,reach*.48);
    c.globalAlpha*=strength;
    c.beginPath();c.moveTo(0,-.055);
    c.bezierCurveTo(.26,-.59,.78,-1.02,1.18,0);
    c.bezierCurveTo(.78,1.02,.26,.59,0,.055);c.closePath();c.clip();
    const glow=c.createRadialGradient(.035,0,0,.25,0,.95);
    glow.addColorStop(0,'rgba(169,240,230,.38)');
    glow.addColorStop(.24,'rgba(92,214,209,.23)');
    glow.addColorStop(.62,'rgba(46,156,169,.09)');
    glow.addColorStop(1,'rgba(46,156,169,0)');
    c.fillStyle=glow;c.fillRect(0,-1,1.2,2);
    c.restore();
  }
  function boat(c,v,length,light,parked=false,headlight=1,mooredLight=0,paintDeck,hull,quality=0,headlightQuality=1){
    if(!v||!Number.isFinite(v.x)||!Number.isFinite(v.y)||!Number.isFinite(v.a))return;
    const tail=Math.max(0,Math.min(1,(light.dark-.08)/.12));
    const occupied=v.deckOccupied??(!parked||mooredLight>.2);
    const lights=boatLights(v,light,parked,occupied,headlight);
    const deck=lights.deck;
    if(tail<=.005&&lights.beam<=.005&&deck<=.005&&lights.stand<=.005)return;
    const L=Math.max(20,Math.min(200,length)),range=(L*2.35+65)*headlightQuality*(v.lightPackage?1.5:1);
    const beam=(L*.52+20)*Math.sqrt(headlightQuality)*(v.lightPackage?2:1);
    c.save();c.translate(v.x,v.y);c.rotate(v.a);
    const rise=v.pitchRise??0;
    const x=L*(.46-.148*rise);
    const fittings=fixtures(length,hull);
    if(length>=25&&hull?.length&&deck>.005){
      c.save();Luxury.pitchHull(c,v,length/2);
      const count=length>=85?2:1,reach=Math.max(9,Math.min(39,length*.38));
      for(let i=0;i<count;i++){
        const u=length*(-.34+i*.29),edge=hullEdge(hull,u,length*.15);
        for(const side of [-1,1])underwaterLamp(c,u,side*edge,side,reach,deck);
      }
      c.restore();
    }
    if(length>=35&&deck>.005&&hull?.length){
      c.save();Luxury.pitchHull(c,v,length/2);
      c.beginPath();hull.forEach(([u,z],i)=>i?c.lineTo(u,z):c.moveTo(u,z));c.closePath();c.clip();
      for(const {x,y,side,span,reach} of fittings){
        c.save();c.translate(x,y-side*reach*.38);c.scale(span*.53,reach*.96);
        const glow=c.createRadialGradient(0,0,0,0,0,1);
        glow.addColorStop(0,'rgba(255,239,210,.38)');
        glow.addColorStop(.45,'rgba(255,235,197,.18)');
        glow.addColorStop(1,'rgba(255,235,197,0)');
        c.globalAlpha=deck;c.fillStyle=glow;c.beginPath();c.arc(0,0,1,0,Math.PI*2);c.fill();c.restore();
        c.globalAlpha=deck*.87;c.fillStyle='#fff0c8';
        c.beginPath();c.arc(x,y,Math.max(.32,Math.min(.75,length*.009)),0,Math.PI*2);c.fill();
      }
      c.restore();
    }
    if(lights.stand>.005){
      c.save();Luxury.pitchHull(c,v,length/2);
      for(const {x,edge,side} of fittings){
        outsideLamp(c,x,edge,side*Math.PI/2,lights.stand,'#ffe9c2',Math.max(2,Math.min(5,length*.052)));
      }
      c.restore();
    }
    if(lights.beam>.005){
      c.save();c.translate(0,-(v.lift??0)*16+(v.waveRoll??0)*5-(v.hop??0)*5);
      c.rotate((v.waveRoll??0)*.09);
      const layers=quality>=2?6:14,g=c.createLinearGradient(x,0,x+range,0);
      g.addColorStop(0,`rgba(255,244,197,${.052*8/layers})`);g.addColorStop(.24,`rgba(255,238,180,${.035*8/layers})`);g.addColorStop(1,'rgba(255,239,181,0)');
      for(let i=layers;i>=1;i--){
        const width=beam*i/layers;
        c.globalAlpha=lights.beam;c.fillStyle=g;c.beginPath();c.moveTo(x,-L*.055*i/layers);c.lineTo(x+range,-width);c.quadraticCurveTo(x+range+12,0,x+range,width);c.lineTo(x,L*.055*i/layers);c.closePath();c.fill();
      }
      c.globalAlpha=1;lamp(c,x,0,Math.max(6,L*.12),lights.beam,'#ffe8ae');c.restore();
    }
    c.globalAlpha=1;
    if(!parked)outsideLamp(c,hull?Math.min(...hull.map(p=>p[0])):-length*.5,0,Math.PI,tail*.8,'#fff9de',Math.max(2,Math.min(5,L*.055)));

    c.restore();
  }
  return {state,next,shade,lamp,lantern,groundLight,streetLamp,lighthouse,boat,boatLights,fixtures,hullEdge,outsideLamp};
})();
