// Shared by the overhead renderer and Three.js. Coordinates on deck are
// percentages of length, with the bow at +50 and port at negative Y.
const Marine=(()=>{
  const codes='ad ae af ag ai al am ao aq ar as at au aw ax az ba bb bd be bf bg bh bi bj bl bm bn bo bq br bs bt bv bw by bz ca cc cd cf cg ch ci ck cl cm cn co cr cu cv cw cx cy cz de dj dk dm do dz ec ee eg eh er es et fi fj fk fm fo fr ga gb gd ge gf gg gh gi gl gm gn gp gq gr gs gt gu gw gy hk hm hn hr ht hu id ie il im in io iq ir is it je jm jo jp ke kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mf mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pn pr ps pt pw py qa re ro rs ru rw sa sb sc sd se sg sh si sj sk sl sm sn so sr ss st sv sx sy sz tc td tf tg th tj tk tl tm tn to tr tt tv tw tz ua ug um us uy uz va vc ve vg vi vn vu wf ws ye yt za zm zw'.split(' ');
  const flags=new Image(),select=document.querySelector('#ensign-country');
  const flagTiles=new Map(),painted=new Map(),registry=new WeakMap();
  const names=Intl.DisplayNames&&new Intl.DisplayNames('de',{type:'region'});
  const options=codes.map(code=>[names?.of(code.toUpperCase())??code.toUpperCase(),code]).sort(([a],[b])=>a.localeCompare(b,'de'));
  select.add(new Option('Ohne Flagge','off'));
  for(const [name,code] of options)select.add(new Option(name,code));
  let chosen='de',serial=0;
  const captainFlag=document.querySelector('#captain-flag');
  const captainFlagContext=captainFlag.querySelector('canvas').getContext('2d');
  captainFlag.onclick=()=>document.querySelector('#progress-open').click();
  function refresh(){
    const code=CaptainProfile.progress().ensign?.code;
    chosen=codes.includes(code)||code==='off'?code:'de';
    select.value=chosen;
    const c=document.querySelector('#ensign-preview').getContext('2d');
    c.clearRect(0,0,128,84);
    if(chosen!=='off'&&flags.naturalWidth){
      c.drawImage(tile(chosen),4,2,120,80);
      const fold=c.createLinearGradient(4,0,124,0);
      for(const [t,col] of [[0,'#0003'],[.24,'#fff2'],[.56,'#09162e55'],[.83,'#fff2'],[1,'#0002']])fold.addColorStop(t,col);
      c.fillStyle=fold;c.fillRect(4,2,120,80);
    }
    c.canvas.hidden=chosen==='off';
    captainFlag.hidden=chosen==='off'||!flags.naturalWidth;
    captainFlagContext.clearRect(0,0,128,84);
    if(!captainFlag.hidden){
      captainFlagContext.drawImage(c.canvas,0,0);
      const country=names?.of(chosen.toUpperCase())??chosen.toUpperCase();
      captainFlag.title='Flagge '+country+' · Dein Spielstand';
      captainFlag.setAttribute('aria-label','Flagge '+country+' · Dein Spielstand öffnen');
    }
  }
  select.onchange=()=>{
    CaptainProfile.recordProgress({ensign:{code:select.value,at:Math.max(Date.now(),(CaptainProfile.progress().ensign?.at??0)+1)}});
    refresh();
  };
  flags.onload=refresh;flags.src='./assets/marine/flags.png';
  for(const event of ['captain-progress','captain-balance'])window.addEventListener(event,refresh);
  refresh();
  function tile(code){
    if(!flags.naturalWidth||code==='off')return null;
    if(!flagTiles.has(code)){
      const i=codes.indexOf(code);
      if(i<0)return null;
      const canvas=document.createElement('canvas');canvas.width=96;canvas.height=72;
      canvas.getContext('2d').drawImage(flags,i%16*96,Math.floor(i/16)*72,96,72,0,0,96,72);
      flagTiles.set(code,canvas);
    }
    return flagTiles.get(code);
  }
  const visitors=['es','de','nl','it','fr','fi','se','gb','dk','hr','pt','no','gr','ch','us','mt','at'];
  function country(b,own){
    if(own)return chosen;
    const key=b.crewOwner??b;
    if(!registry.has(key)){
      const i=serial++;
      registry.set(key,i%5===3?'off':visitors[i*7%visitors.length]);
    }
    return registry.get(key);
  }
  // Logo file, model name, deck centre (length %, beam fraction), width and optional 3D roof centre.
  const brands={
    sun100:['sunseeker','100 YACHT',-10,0,10.5,-4],pred65:['sunseeker','PREDATOR 65',7,0,14],
    hawk55:['sunseeker','SUPERHAWK 55',-22,0,11],ocean:['sunseeker','90 OCEAN',-4,-.54,16,-1],
    grande:['azimut','GRANDE 36M',-3,-.54,16,1],riva:['riva','AQUARIVA SUPER',24,-.26,10],
    pershing:['pershing','8X',-1,0,10],princess:['princess','V50',-18,0,12,1],
    wally:['wally','WALLYTENDER 48X',1,0,13],marauder:['cigarette','50 MARAUDER',11,0,11],
    shadow:['brabus','SHADOW 900',2,0,15],liberty:['petticrows','LIBERTY 25',-38,0,15],
    pzero:['pirelli','1400 CABIN',-27,0,15],l63:['tecnomar','LAMBORGHINI 63',0,0,13],
    cruise:['royal','ICON OF THE SEAS',27,0,10,9]
  };
  const images={};
  for(const [name] of Object.values(brands)){
    if(images[name])continue;
    const image=images[name]=new Image();image.src='./assets/marine/'+name+'.png';
  }
  function badge(id,side){
    const brand=brands[id];if(!brand)return;
    const [name,label]=brand,img=images[name];
    const key=id+Number(side);
    if(!img.naturalWidth)return;
    if(painted.has(key))return painted.get(key);
    const canvas=document.createElement('canvas'),ratio=side?6.6:name==='cigarette'?1.5:name==='wally'?3:4.7;
    canvas.width=528;canvas.height=Math.round(528/ratio);
    const c=canvas.getContext('2d'),h=canvas.height;
    const pale=['shadow','liberty','riva','wally','pred65','sun100','pershing','pzero','ocean','grande','princess'].includes(id);
    const ink=pale?'#fff9e7':'#101f2c',base=pale?'#0c2032':'#fffdf1';
    const crop={princess:[5,27,287,68],pershing:[44,34,463,52],tecnomar:[0,65,768,92],pirelli:[0,0,137,28]}[name]??[0,0,img.width,img.height];
    const scale=Math.min((side?220:483)/crop[2],(h-15)/crop[3]);
    const w=scale*crop[2],height=scale*crop[3];
    c.drawImage(img,...crop,(side?123:264)-w/2,(h-height)/2,w,height);
    if(name!=='cigarette'){
      c.globalCompositeOperation='source-in';c.fillStyle=ink;c.fillRect(0,0,528,h);
      c.globalCompositeOperation='source-over';
    }
    if(side){
      c.fillStyle=ink;c.font='bold 34px Arial';c.textBaseline='middle';c.textAlign='center';
      c.fillText(label,380,h*.53,257);
      c.fillRect(242,16,2,h-32);
    }
    c.globalCompositeOperation='destination-over';c.fillStyle=base+'dc';
    c.beginPath();c.roundRect(0,0,528,h,Math.min(14,h*.2));c.fill();
    painted.set(key,canvas);return canvas;
  }
  function decorate(c,b,id,w,px,t,quality,own,widths,enthusiast){
    const brand=brands[id];
    if(brand&&px>130){
      const logo=badge(id,false),plate=badge(id,true);
      if(logo&&plate){
        c.save();c.globalAlpha*=Math.min(1,(px-130)/90);
        const [,,x,y,size]=brand,l=enthusiast?size*.54:size,h=l*logo.height/logo.width;
        c.drawImage(logo,x-l/2,y*w-h/2,l,h);
        for(const s of [-1,1]){
          const a=widths[14]*w*.01,d=widths[16]*w*.01;
          c.save();c.translate(25,s*((a+d)/2-(enthusiast?1.65:2.85)));
          c.rotate(Math.atan2(s*(d-a),10)+(s<0?Math.PI:0));
          if(enthusiast)c.scale(.55,.55);
          c.drawImage(plate,-8,-1.2,16,2.4);c.restore();
        }
        c.restore();
      }
    }
    const code=country(b,own),image=tile(code);
    if(!image||(!own&&px<44))return;
    c.save();c.globalAlpha*=Math.min(1,(px-(own?27:44))/18);
    const speed=Math.min(1,Math.abs(b.v??(b.speed||0)/30)/4);
    const phase=t*5.2+(codes.indexOf(code)%8),small=['jet','waterbike','standup','canoe'].includes(id);
    const l=small?8:Math.min(16,10+250/px),height=l*(code==='ch'?.88:.63);
    const y=['wally','shadow','rib','mini'].includes(id)?-.65*w:-.32*w;
    c.translate(small?-32:-42,y);
    c.rotate(.28*(1-speed)+.08*Math.sin(phase*.42));
    c.lineCap='round';c.lineWidth=.85;c.strokeStyle='#253641';
    c.beginPath();c.moveTo(.4,1);c.lineTo(-2,-height*.68);c.stroke();
    c.strokeStyle='#e2d5a9';c.lineWidth=.38;c.stroke();
    c.fillStyle='#ffdfa3';c.beginPath();c.arc(-2,-height*.68,.55,0,7);c.fill();
    const n=px<85||quality>1?2:px<180?6:14,step=l/n;
    c.translate(-2,-height*.6);c.scale(-1,1);
    for(let i=0;i<n;i++){
      const u=i/n,fold=phase-u*6,dy=u*height*.14*Math.sin(fold);
      const x=step*i,top=dy+u*height*.17*(1-speed);
      c.drawImage(image,i*96/n,0,96/n,72,x,top,step+.11,height);
      c.fillStyle='rgba(9,24,44,'+(.13+.12*Math.sin(fold+.8))+')';
      c.fillRect(x,top,step+.08,height);
    }
    c.restore();
  }
  return {brands,badge,decorate,country,tile};
})();
