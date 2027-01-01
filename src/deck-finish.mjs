// Fine fittings for the orthographic pass, in hundredths of hull length.
export function finishDeck(c,id,outline){
  c.save();c.scale(10.24,10.24);c.translate(50,18.75);
  c.lineCap=c.lineJoin='round';
  const metal=['#394e58','#f7ffff','#afbfc6','#53646c','#dae8ed'];
  const enamel=['#7b949e','#fff','#f6f7ee','#d4dfe3','#7b8b91'];
  const glass=['#0c202a','#48788c','#a1c9d6','#254859','#112536'];
  const dark='#142837';
  function grad(y,h,colors){
    const g=c.createLinearGradient(0,y-h/2,0,y+h/2);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  function panel(x,y,w,h,r,colors){
    c.fillStyle=Array.isArray(colors)?grad(y,h,colors):colors;
    c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.fill();
  }
  function dome(x,y,r){
    const g=c.createRadialGradient(x-.32*r,y-.38*r,.08*r,x,y,r);
    for(const [t,col] of [[0,'#fff'],[.46,'#e1ebeb'],[.92,'#677f90'],[1,'#243845']])g.addColorStop(t,col);
    panel(x,y,2*r,2*r,r,g);
  }
  function hatch(x,y,w,h){
    panel(x+.15,y+.23,w+.42,h+.42,1,dark);panel(x,y,w,h,1,metal);
    panel(x,y,w-.65,h-.65,.7,glass);
    for(const s of [-1,1])panel(x-w/2,y+s*h*.24,.6,.87,.1,metal);
  }
  const personal=['jet','waterbike','standup','hovercraft','minijet','canoe'].includes(id);
  const race=['sport','offshore','ski','glider','tow','marauder'].includes(id);
  const military=['patrol','assault','enemy0','enemy1','enemy2'].includes(id);
  const liner=['cruise','liner','ferry'].includes(id);
  const beam=i=>outline[i]*.1875;
  c.globalCompositeOperation='source-atop';
  for(const s of [-1,1]){
    c.save();c.scale(1,s);
    const start=['wally','rib','mini','shadow'].includes(id)?2:0;
    const edge=offset=>{
      c.beginPath();
      for(let i=start;i<=20;i++){
        const w=Math.min(beam(i),i>0&&i<20?(beam(i-1)+beam(i+1))/2+.65:19);
        c.lineTo((i-10)*4.95,Math.max(0,w-offset));
      }
    };
    for(const [width,col] of [[5,'#0819214d'],[3.4,'#102935'],[2.62,s<0?'#dfeaf1':'#75868a'],[2,'#183240'],[1.2,'#0e1f29']]){
      edge(0);c.lineWidth=width;c.strokeStyle=col;c.stroke();
    }
    if(!personal&&!race){
      edge(1.7);c.lineWidth=.46;c.strokeStyle='#fcfffc';c.stroke();
      for(let i=start+1;i<=17;i++){
        const x=(i-10)*4.95,y=beam(i)-1.9;
        panel(x+.22,y-.3,.38,1.44,.15,'#152c3988');dome(x,y,.29);
        if([4,10,15].includes(i)){
          panel(x,y-1.42,3.8,1.25,.4,dark);panel(x,y-1.6,3.6,.89,.34,metal);
          for(const d of [-1,1])dome(x+d,y-1.6,.31);
        }
      }
      if(liner)for(let i=-34;i<29;i+=5){
        panel(i,13.4,4.7,2.4,1.1,'#c8571b');panel(i,13.4,3.6,1.72,.72,enamel);
      }
    }
    c.restore();
  }
  if(!personal&&!race){
    panel(41,0,9,1.25,.44,metal);dome(38,0,1.71);
    for(let i=40;i<46;i+=.64)panel(i,0,.4,.7,.15,dark);
    if(!['mini','pzero','shadow','liberty','l63'].includes(id)){
      for(let i=0;i<5;i++){
        c.beginPath();c.ellipse(32,-4,2.42-i*.34,1.97-i*.31,-.42,0,7);
        c.lineWidth=.42;c.strokeStyle='#653e24';c.stroke();
        c.lineWidth=.24;c.strokeStyle='#f9cd86';c.stroke();
      }
    }
  }
  if(liner||['ocean','grande','aurora','yacht','princess','pershing','wally','shadow','l63'].includes(id)){
    const x=liner?12:id==='pershing'?-16:-9;
    if(liner){
      hatch(17,0,8,16);
      for(let y=-6;y<=6;y+=3)panel(17,y,8,.35,.1,metal);
      for(let i=-1;i<2;i++)panel(-26+i*4,0,3.5,12,1,metal);
    }
    if(id==='grande'||id==='cruise'){
      const x=id==='grande'?-34:-10;
      panel(x,0,11,15,2,enamel);panel(x,0,10,14,1.8,['#145b76','#6ad9e2','#228fa8']);
      for(let i=-5;i<=5;i+=2)panel(x-3,i,1.8,.18,.09,'#f1ffff');
    }
    if(id==='ocean'||id==='princess'){
      for(const y of [-4,4])panel(1,y,9,7.8,1,enamel);
      hatch(1,0,6,12);
    }
    if(id==='yacht'||id==='ferry'){
      for(const s of [-1,1])for(let i=-4;i<5;i++){
        panel(i*3,s*13,2.7,1.8,.35,glass);
      }
    }
    if(id==='aurora'){
      panel(28,0,15,15,7.5,'#294a59');panel(28,0,13,13,6.5,'#e4be71');
      panel(28,0,12,12,6,'#294a59');
      for(const d of [-2,2])panel(28+d,0,1,6,.1,'#fff');
      panel(28,0,4,.9,.1,'#fff');
    }
    panel(x+.34,.5,2.4,15,.8,'#0d21348c');panel(x,0,2,15,.83,metal);
    for(const y of [-6,6])dome(x,y,1.75);
    panel(x,0,4.2,1.52,.46,enamel);
    for(let j=0;j<7;j++)panel(x-4-j*.85,0,.56,6,.22,metal);
  }
  if(military||['tug','skiff'].includes(id)){
    const x=military?15:29;
    hatch(x,0,6,7);
    for(const s of [-1,1]){
      const y=s*11;
      panel(-26,y,10,2.8,1,metal);
      for(const t of [-3,3])panel(-26+t,y,.65,2.8,.12,dark);
      for(let j=0;j<8;j++)panel(-14+j*.76,y,.45,2,.15,dark);
      if(!military||id==='patrol'){
        c.beginPath();c.arc(-6,y,1.8,0,7);c.strokeStyle='#de5016';c.lineWidth=1.1;c.stroke();
        for(const t of [-1,1])panel(-6+t*1.8,y,1.1,.69,.1,'#fff');
      }
    }
  }
  if(race||['riva','classic','rib','launch','liberty','minijet'].includes(id)){
    const x=race?-.5:1;
    for(let j=0;j<3;j++)dome(x,-6+j*1.7,.64);
    panel(x,0,1.4,3,.2,'#5396af');
    c.beginPath();c.arc(x-2,5,1.84,0,7);c.lineWidth=.43;c.strokeStyle='#a5b4bc';c.stroke();
    dome(x-2,5,.46);
    if(race){
      hatch(27,0,4,4);
      for(const s of [-1,1])for(let i=0;i<6;i++)panel(-37+i*1.13,s*9,.74,2.62,.24,dark);
    }
  }
  if(personal&&id!=='canoe'){
    for(let j=0;j<9;j++)for(const s of [-1,1])panel(-35+j*2.7,s*10,.7,4,.33,metal);
    if(id==='hovercraft'){
      panel(-31,0,17,23,6,dark);
      for(let j=-9;j<=9;j+=1.8)panel(-31,j,14,.62,.23,metal);
      panel(-31,0,1.1,23,.4,metal);
    }else if(id!=='waterbike')hatch(19,0,5,9);
  }
  if(['offshore','patrol','assault','tug','skiff','ferry','marauder'].includes(id)){
    const label={offshore:'08',patrol:'P 14',assault:'T 07',tug:'TUG',skiff:'S 2',ferry:'F 12',marauder:'50'}[id];
    c.font='bold 2.45px Arial';c.textAlign='center';c.fillStyle='#192e3d';
    c.fillText(label,id==='ferry'?27:id==='offshore'?12:id==='tug'?19:25,1);
  }
  c.restore();
}
