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
    oval(c,-2,0,3.54,2.02,young?'#ffe281':'#aca99f');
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
    oval(c,0,0,5.7,4.35,'#c6c38a');oval(c,0,0,5.19,3.97,'#435f4a');
    for(let i=-1;i<=1;i++){
      oval(c,i*2.8,0,1.44,1.6,'#7d8656');
      for(const s of [-1,1])oval(c,i*2.34,s*2.42,1.1,.89,'#697c55');
    }
  }
  function dolphin(c,t){
    const rise=Math.sin(t*2.45),tail=Math.cos(t*4.9);
    c.globalAlpha*=.48+.38*rise;
    for(const s of [-1,1]){
      oval(c,-11+tail,s*2.3,3.6,.89,'#315566',-s*.89);
      oval(c,2,s*4,4.45,1.08,'#2c5366',s*.72);
    }
    oval(c,-6,0,6.1,1.58,'#477484');oval(c,1,0,9.3,3.32,'#739ead');
    oval(c,10,0,2.95,.87,'#658d9d');oval(c,2,-1.7,6,.72,'#b3d6d5');
    oval(c,-1,0,3.24,.79,'#193d4e',-.25);
    if(rise>.22)ripple(c,0,13,(rise-.22)*.72);
  }
  // World-anchored swimming routes, independent of camera or framerate.
  function water(c,view,t,sea,field,ship,quality,clear){
    if(quality>1||view.width>2200)return;
    const cx=view.x+view.width/2,cy=view.y+view.height/2;
    const span=420,rad=Math.hypot(view.width,view.height)*.5+160;
    const coast=field?.coast,ground={};
    for(let i=Math.floor((cx-rad)/span);i<=(cx+rad)/span;i++)
    for(let j=Math.floor((cy-rad)/span);j<=(cy+rad)/span;j++){
      const n=Math.abs(i*47+j*31),phase=t*.085+n*1.9;
      const pod=sea&&n%3!==0;
      const x=span*(i+.54)+122*Math.sin(phase),y=span*(j+.53)+76*Math.sin(phase*2);
      if(Math.hypot(x-cx,y-cy)>rad-90)continue;
      const a=Math.atan2(152*Math.cos(2*phase),122*Math.cos(phase));
      const count=quality?1:pod?2:sea?1:4;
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
        if(pod)dolphin(c,t+k*.61);
        else if(sea){c.globalAlpha*=.76+.18*Math.cos(phase);turtle(c,t);}
        else{if(k)c.scale(.54,.54);duck(c,t+k,!!k);}
        c.restore();
      }
    }
  }
  function birds(c,view,t,quality){
    if(quality>1||view.width>2600)return;
    const clock=t%43,heron=clock>22;
    const f=(clock-(heron?22:0))/(heron?17:10);
    if(f>1)return;
    const count=heron||quality?1:3;
    for(let i=0;i<count;i++){
      const x=view.x+view.width*(heron?1.12-f*1.24:f*1.24-.12)-i*18;
      const y=view.y+view.height*((heron?.54:.24)+.095*Math.sin(f*5+i*.32))+i*16;
      const wing=Math.cos(t*(heron?4.6:15)+i);
      c.save();c.translate(x,y);c.rotate((heron?Math.PI:0)+Math.cos(f*5)*.24);
      const size=heron?1.34:.67;c.scale(size,size);
      for(const s of [-1,1]){
        c.save();c.scale(1,s*(.63+.29*wing));c.fillStyle=heron?'#758899':'#193647';
        c.beginPath();c.moveTo(2,0);c.quadraticCurveTo(3,7,-4,14);
        c.quadraticCurveTo(heron?-7:-1,6,-3,0);c.fill();
        oval(c,-4.4,1.05,heron?5:3,.37,'#182a36',-.25);c.restore();
      }
      oval(c,0,0,4.4,1.42,heron?'#c5ced0':'#172a38');
      if(heron){oval(c,3.6,0,2.56,.84,'#eeead7');oval(c,7,0,2.6,.31,'#ebac46');}
      else oval(c,2.8,0,1.14,.91,'#b95935');
      c.restore();
    }
  }
  return {water,birds};
})();
