const Wildlife=(()=>{
  const tau=Math.PI*2;
  const smooth=v=>{const p=Math.min(1,Math.max(0,v));return p*p*(3-2*p);};
  function oval(c,x,y,rx,ry,col,a=0){
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,a,0,tau);c.fill();
  }
  function ripple(c,x,r,opacity){
    c.save();c.globalAlpha*=opacity;c.strokeStyle='#c9f8f2';c.lineWidth=.52;
    c.beginPath();c.ellipse(x,0,r,r*.49,0,.4,tau-.4);c.stroke();c.restore();
  }
  function duck(c,t,young){
    ripple(c,-1,7+Math.sin(4*t),.42);
    oval(c,-1,.44,5,2.52,'#10364679');
    oval(c,-1,0,4.35,2.23,young?'#dfb059':'#885132');
    const back=c.createLinearGradient(0,-2.1,0,2.1);
    back.addColorStop(0,young?'#fdecaa':'#d7cdb5');back.addColorStop(.45,young?'#e4b45c':'#9b9686');back.addColorStop(1,young?'#ad782e':'#564f43');
    oval(c,-2,0,3.54,2.02,back);
    if(!young)for(let i=0;i<7;i++)for(const d of [-1,1])oval(c,-4.2+i*.55,d*.65,.75,.19,'#dad8c65c',d*.21);
    if(!young)for(const s of [-1,1])oval(c,-2,s*1.25,1.35,.41,'#315675');
    c.save();c.translate(2.4,0);c.rotate(.21*Math.sin(t*2.7));
    oval(c,0,0,1.28,1.64,'#fff6d8');oval(c,2,0,1.57,.64,'#ffb72c');
    oval(c,.66,0,1.63,1.5,young?'#ffcd70':'#14574d');
    for(const s of [-1,1])oval(c,1.36,s*.94,.23,.21,'#121e22');
    c.restore();
  }
  function turtle(c,t){
    const stroke=Math.sin(t*2.4);
    for(const s of [-1,1]){
      oval(c,1,s*4.4,4.28,1.24,'#477464',s*(.94+.54*stroke));
      oval(c,-4,s*2.8,2.5,1.1,'#426d59',s*(-.68+.17*stroke));
    }
    oval(c,5.3,0,2.21,1.47,'#93a572');
    const shell=c.createRadialGradient(-1.6,-1.7,.4,0,0,5.75);
    shell.addColorStop(0,'#a9a473');shell.addColorStop(.48,'#6f8058');shell.addColorStop(1,'#203d36');
    oval(c,0,0,5.7,4.35,'#c6c38a');oval(c,0,0,5.19,3.97,shell);
    for(let i=-1;i<=1;i++){
      oval(c,i*2.8,0,1.44,1.6,'#b6ad734f');
      for(const s of [-1,1])oval(c,i*2.34,s*2.42,1.1,.89,'#c5bf8b39');
    }
  }
  // World-anchored swimming routes, independent of camera or framerate.
  function water(c,view,t,sea,field,ship,quality,clear){
    SeaLife.draw(c,view,t,sea,field,ship,quality,clear);
    if(quality>1||view.width>2200)return;
    const cx=view.x+view.width/2,cy=view.y+view.height/2;
    const span=420,rad=Math.hypot(view.width,view.height)*.5+160;
    const coast=field?.coast,ground={};
    for(let i=Math.floor((cx-rad)/span);i<=(cx+rad)/span;i++)
    for(let j=Math.floor((cy-rad)/span);j<=(cy+rad)/span;j++){
      const n=Math.abs(i*47+j*31),phase=t*.085+n*1.9;
      if(sea&&n%3!==0)continue;
      const x=span*(i+.54)+122*Math.sin(phase),y=span*(j+.53)+76*Math.sin(phase*2);
      if(Math.hypot(x-cx,y-cy)>rad-90)continue;
      const a=Math.atan2(152*Math.cos(2*phase),122*Math.cos(phase));
      const count=quality||sea?1:4;
      for(let k=0;k<count;k++){
        const u=x-k*14*Math.cos(a)-Math.sin(a)*k*4,v=y-k*14*Math.sin(a)+Math.cos(a)*k*4;
        if(clear&&!clear(u,v,8))continue;
        const distance=Math.hypot(ship.x-u,ship.y-v);
        if(field?.bounds?.[2]){
          const [left,top,size]=field.bounds;
          const col=Math.floor((u-left)*Ocean.cells/size),row=Math.floor((v-top)*Ocean.cells/size);
          if(col>=0&&row>=0&&col<Ocean.cells&&row<Ocean.cells&&field.coastChart[(row*Ocean.cells+col)*4]<48)continue;
        }
        const wet=coast?coast.sample(u,v,ground).distance:100;
        const alpha=smooth((wet-9)/18)*smooth((distance-30)/42);
        if(!alpha)continue;
        c.save();c.translate(u,v);c.rotate(a+Math.sin(phase*4+k)*.07);c.globalAlpha*=alpha;
        if(sea){c.globalAlpha*=.76+.18*Math.cos(phase);turtle(c,t);}
        else{if(k)c.scale(.54,.54);duck(c,t+k,!!k);}
        c.restore();
      }
    }
  }
  function flocks(view,t,quality,visit){
    if(quality>1||view.width>3200)return;
    const span=780,cx=view.x+view.width/2,cy=view.y+view.height/2;
    const radius=Math.hypot(view.width,view.height)*.5+90;
    for(let i=Math.floor((cx-radius)/span);i<=(cx+radius)/span;i++)
    for(let j=Math.floor((cy-radius)/span);j<=(cy+radius)/span;j++){
      const n=i*73+j*41,phase=n*1.73,tick=(t+Math.abs(n)*2.34),heron=Math.abs(n)%6===1;
      const swallow=Math.abs(n)%3===2&&!heron;
      const rate=swallow?.21:heron?.068:.104;
      const f=tick*rate+phase;
      const x=(i+.5)*span+320*Math.cos(f),y=(j+.5)*span+224*Math.sin(f);
      if(Math.hypot(x-cx,y-cy)>radius)continue;
      const a=Math.atan2(224*Math.cos(f),-320*Math.sin(f));
      visit({x,y,a,n,count:heron?1:quality?2:swallow?3:4,heron,swallow,
        height:heron?26:swallow?16:31,beat:tick*(heron?4.8:swallow?15:7.7)});
    }
  }
  function birds(c,view,t,quality){
    flocks(view,t,quality,b=>{
      const {x,y,a,heron,swallow,count,height,beat}=b,size=heron?1.32:swallow?.55:.88;
      for(let i=0;i<count;i++){
        const side=i%2?1:-1,offset=i?Math.ceil(i/2)*side*14:0,back=-i*15;
        const u=x+Math.cos(a)*back-Math.sin(a)*offset,v=y+Math.sin(a)*back+Math.cos(a)*offset;
        const wing=Math.cos(beat+i*.73);
        c.save();c.translate(u+height*.48,v+height*.55);c.rotate(a);c.globalAlpha*=.18;
        oval(c,0,0,3.1*size,(6+wing*2)*size,'#092936');c.restore();
        c.save();c.translate(u,v);c.rotate(a);c.scale(size,size);
        for(const s of [-1,1]){
          c.save();c.scale(1,s*(.63+.29*wing));
          const g=c.createLinearGradient(0,0,-5,14);
          g.addColorStop(0,heron?'#909ca6':swallow?'#5c6872':'#f1f0e5');
          g.addColorStop(.62,heron?'#667b8c':swallow?'#293e4d':'#a2afb4');g.addColorStop(1,'#263746');
          c.beginPath();c.moveTo(2,0);c.quadraticCurveTo(3,7,-4,14);
          c.quadraticCurveTo(heron?-7:-1,6,-3,0);c.fillStyle=g;c.fill();
          c.strokeStyle='#293b485a';c.lineWidth=.35;
          if(!quality)for(let k=0;k<5;k++){c.beginPath();c.moveTo(0,k+5);c.lineTo(-3.8,k+6.6);c.stroke();}
          c.restore();
        }
        oval(c,-.6,0,4.4,1.45,heron?'#aab8bc':swallow?'#253848':'#e7ebdf');
        oval(c,2.8,0,1.4,1.05,heron?'#f4eddd':swallow?'#a65c44':'#fffbea');
        oval(c,4.17,0,.92,.31,heron?'#dca044':'#ddac47');
        if(heron){oval(c,4.5,0,2.6,.36,'#ece8d6');oval(c,7,0,2.4,.28,'#e3bf77');}
        if(swallow)for(const d of [-1,1])oval(c,-4,d*.75,2,.34,'#1b2c37',d*-.24);
        c.restore();
      }
    });
  }
  return {water,birds,flocks};
})();
