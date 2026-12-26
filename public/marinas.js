const Marinas=(()=>{
  // Each plan faces the entrance to the left. Depths describe the two quay lines.
  const ports=[
    ['Mallorca','Port de Sóller','Cap Gros','bay',[174,107,68,55,61,83,135,184],[171,114,80,54,49,60,101,156]],
    ['Mallorca',"Port d’Andratx",'Club de Vela','bay',[85,68,79,107,98,107,147,178],[58,84,108,129,161,152,139,172]],
    ['Ibiza','Marina Ibiza','Dalt Vila','med',[120,120,105,90,75,60,60,60],[179,179,164,149,134,119,104,89]],
    ['Ibiza','Marina Santa Eulalia','Santa Eulària des Riu','med',[70,70,70,70,96,122,148,174],[155,132,109,86,63,63,63,63]],
    ['Frankfurt am Main','Westhafen','Westhafen Tower','tower',[142,142,142,142,142,142,142,142],[155,155,155,155,155,155,155,155]],
    ['Frankfurt am Main','Osthafen','Wendebecken','fork',[58,58,58,58,58,58,58,58],[58,58,58,58,58,58,58,58]],
    ['Rhein · Köln','Rheinauhafen','Kranhäuser','crane',[112,112,112,112,112,112,112,112],[146,146,146,146,146,146,146,146]],
    ['Rhein · Düsseldorf','MedienHafen','Neuer Zollhof','gehry',[82,82,82,110,110,110,110,110],[90,90,90,90,90,152,152,152]],
    ['Hamburg','Sandtorhafen','Magellan-Terrassen','brick',[133,133,133,133,133,133,133,133],[118,118,118,118,118,118,118,118]],
    ['Hamburg','City Sporthafen Hamburg','Überseebrücke','elbe',[121,121,121,121,121,121,121,121],[48,48,48,48,48,48,48,48]],
    ['New York','North Cove Marina','Brookfield Place','glass',[168,96,96,96,96,96,96,96],[168,96,96,96,96,96,96,96]],
    ['New York','ONE°15 Brooklyn Marina','Brooklyn Bridge Park','park',[134,134,134,134,134,134,134,134],[85,85,85,85,85,85,85,85]],
    ['Abu Dhabi','Yas Marina','Yas Marina Circuit','track',[148,98,70,70,70,70,106,144],[118,86,86,86,86,86,118,151]],
    ['Abu Dhabi','Emirates Palace Marina','Emirates Palace','palace',[158,112,90,90,90,90,112,158],[158,112,90,90,90,90,112,158]]
  ];
  const fleet=[
    ['taxi','Hafen-Taxi','Standard',44,1.15,'#ffb347'],
    ['rib','Schlauchboot','Sport',32,1.85,'#fa6647'],
    ['launch','Elektroschaluppe','Freizeit',39,1.4,'#67e2bc'],
    ['tug','Schlepper','Arbeit',49,1.05,'#e45538'],
    ['sail','Segelyacht','Segler',55,.94,'#89bcff'],
    ['ferry','Hafenfähre','Passagiere',63,.84,'#4fc4e8',10],
    ['yacht','Motoryacht','Luxus',71,.76,'#e9dfbc',15],
    ['liner','Küstenkreuzer','Kreuzfahrt',80,.65,'#bf99eb',20],
    ['riva','Riva Aquariva Super','Runabout',42,1.52,'#b97841'],
    ['ocean','Sunseeker 90 Ocean','Flybridge',96,.78,'#f1eada',15],
    ['grande','Azimut Grande 36M','Superyacht',118,.69,'#e1e9ee',15],
    ['cruise','Icon of the Seas','Kreuzfahrtschiff',158,.49,'#97d4ff',20]
  ];
  async function api(data){
    const res=await fetch('/api/fleet',data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{cache:'no-store'});
    const result=await res.json();
    if(!res.ok||(!result.boats&&!result.ticket))throw Error(result.error||'Flotte nicht erreichbar.');
    return result;
  }
  function boat(c,b,type){
    const [id,,,length,,color]=type;
    const liner=id==='cruise',yacht=['yacht','grande','ocean'].includes(id);
    c.save();c.translate(b.x,b.y);c.rotate(b.a);
    c.scale(length/100,length/100);
    const w=liner?10:yacht?13:17;
    const box=(x,y,width,height,fill,r=0)=>{
      c.fillStyle=fill;c.beginPath();c.roundRect(x,y,width,height,r);c.fill();
    };
    const disc=(x,y,r,fill)=>{
      c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    };
    const gradient=c.createLinearGradient(0,-w,0,w);
    for(const [t,col] of [[0,'#768e96'],[.13,'#fff'],[.45,'#f8f6ea'],[.93,'#c7cfd0'],[1,'#506777']])gradient.addColorStop(t,col);
    c.beginPath();c.moveTo(-49,-w*.75);c.quadraticCurveTo(-49,-w,-39,-w);
    c.lineTo(liner?34:10,-w);c.quadraticCurveTo(41,-w*.9,50,0);
    c.quadraticCurveTo(41,w*.9,liner?34:10,w);c.lineTo(-39,w);
    c.quadraticCurveTo(-49,w,-49,w*.75);c.closePath();
    c.shadowColor='#002536aa';c.shadowBlur=5;c.shadowOffsetY=4;
    c.fillStyle=id==='rib'?'#243844':gradient;c.fill();c.shadowColor='transparent';
    c.strokeStyle='#203c47';c.lineWidth=1;c.stroke();c.clip();
    box(-46,-w+2,79,2*w-4,id==='tug'?'#566664':'#bb895a',4);
    for(let i=3;i<2*w-2;i+=2)box(-45,i-w,78,.4,'#ffe9b680');
    if(liner){
      box(-44,-8,83,16,'#fbfcf5',5);
      for(const side of [-1,1]){
        for(let i=-38;i<=31;i+=4)box(i,side*8-1,3,2,'#fb8b2f',.6);
        box(-29,side*6,59,1,'#285876');
      }
      disc(34,0,7,'#5489a0');disc(35,-1,5,'#acdce5');
      for(const x of [-21,7,21])box(x,-4,10,8,'#2fbad9',3);
      for(let j=0;j<3;j++){disc(-37+j*3,j*2-2,3,['#fa6136','#f3be45','#5d79dd'][j]);}
      box(-8,-5,10,10,'#223b58',2);box(-7,-3,8,2,'#edba57');
    }else if(yacht){
      box(-45,-10,11,20,'#d7ad79',2);
      box(-39,-8,6,16,id==='grande'?'#50baca':'#fff5dc',2);
      box(-29,-11,52,22,'#1c374b',7);
      box(-28,-9,45,18,gradient,6);box(-21,-7,14,14,'#be9868',2);
      for(const side of [-1,1])box(-20,side*5-1,11,2,'#fff9e6',1);
      box(-5,-8,17,16,id==='ocean'?'#e7ebea':'#365267',4);
      box(23,-7,9,14,'#faf4e1',3);
      for(const y of [-5,5])disc(-6,y,2.4,'#fff');
      box(-4,-6,2,12,'#708692');disc(-3,0,2,'#fbfbf9');
      if(id==='grande')box(0,-6,10,12,'#b7d5df',3);
    }else if(id==='sail'){
      box(-29,-11,49,22,gradient,7);box(-21,-8,30,16,'#3b6273',5);
      box(-38,-2,67,4,'#f8fcf8',2);box(4,-14,2,28,'#9babb0');disc(5,0,3,'#304d61');
    }else if(id==='rib'||id==='launch'||id==='riva'){
      box(-39,-12,44,24,id==='rib'?color:'#703922',6);
      for(let x=-35;x<4;x+=15)box(x,-10,8,20,'#fff4d9',3);
      box(3,-13,7,26,'#2d536a',3);box(7,-11,1,22,'#b0e8ed');
      if(id==='rib')box(-49,-6,9,12,'#101e27',2);
      if(id==='riva')box(12,-1,36,2,'#f2e7c2');
    }else{
      box(-29,-14,53,28,'#193d52',6);box(-25,-11,41,22,gradient,4);
      box(-20,-8,25,16,color,3);
      for(let x=-26;x<18;x+=7)for(const y of [-14,11])box(x,y,5,3,'#70a4b7',1);
      if(id==='tug'){
        for(let x=-40;x<25;x+=13)for(const y of [-15,15])disc(x,y,3,'#13232a');
        disc(-35,0,7,'#253944');disc(-35,0,4,'#95adb2');
      }
      if(id==='ferry'||id==='liner')for(const x of [-18,-8,2])box(x,-7,6,14,'#edf6f1',2);
      disc(10,0,3,'#43606e');box(9,-9,2,18,'#fff');
    }
    disc(38,0,1.5,'#657985');c.restore();
  }
  function create(index,type,parking,difficulty=0){
    const [region,name,landmark,style,top,bottom]=ports[index];
    const large=['fork','elbe','park','glass','track','palace','med'].includes(style)||type[3]>90;
    const scale=large?2:1,width=960*scale,height=600*scale;
    const fork=style==='fork',slots=[],walls=[],pontoons=[],traffic=[];
    const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
    const wall=(...args)=>walls.push(rect(...args));
    const shore=(...args)=>wall(...args.map(v=>v*scale));
    shore(880,0,80,600);
    if(style==='bay'){
      for(let j=0;j<7;j++){
        const reach=index===0?215-13*j:72+5*j;
        shore(j*16,0,16,reach);
        shore(j*16,600-reach,16,reach);
      }
    }else if(['med','palace','glass'].includes(style)){
      shore(75,0,37,top[0]+38);
      shore(36,600-bottom[0]-46,76,bottom[0]+46);
    }else if(['park','elbe'].includes(style)){
      shore(14,0,98,top[0]);shore(14,600-bottom[0],98,bottom[0]);
    }
    if(fork)shore(362,284,546,32);
    const order=large?[1,2,8,0,3,4,5,6,7,9,10,11]:[1,2,8,0,3,4,5,6,7];
    const count=(large?[16,22,28]:[8,11,14])[difficulty];
    const pitch=768*scale/count;
    const clearance=[21,12,5][difficulty];
    const berthWidth=Math.min(pitch-7,Math.max(type[3]*.39+2*clearance,[70,48,31][difficulty]));
    const targets=[],bursts=[];
    for(const [row,profile] of [top,bottom].entries()){
      const sign=row?-1:1;
      for(let i=0;i<count;i++){
        const x=112*scale+(i+.5)*pitch;
        const depth=Math.min(profile[Math.floor(i*8/count)],large?176:142)*scale;
        const y=row?height-depth:depth;
        wall(x-pitch/2,row?y:0,pitch,depth);
        const reserved=i===Math.floor(count*(row?.32:.17))||i===Math.floor(count*(row?.86:.68));
        const model=fleet[order[Math.round(i*(order.length-1)/(count-1))]];
        const length=reserved?type[3]:model[3];
        const reach=Math.max(54,length+9);
        const slot={x,edge:y,y:y+sign*(length/2+8),a:sign*Math.PI/2,row,i,model,label:(row?'B':'A')+(i+1)};
        const gap=reserved?berthWidth:pitch-7;
        for(const side of [-1,1]){
          const pier=[x+side*(gap/2+3)-3,row?y-reach:y,6,reach];
          wall(...pier);pontoons.push(pier);
        }
        slots.push(slot);
        if(reserved)targets.push(slot);
        else if(i===count-1||((i*7+row*3)%10)<[5,7,10][difficulty]){
          const vessel={...slot,type:model,slot};
          slot.occupant=vessel;traffic.push(vessel);
        }
      }
    }
    const start={x:83*scale,y:height/2};
    let goal=targets[0],previous=start,carrying=false,visits=0,departing=false;
    const lanes=[0,1].map(row=>({row,cooldown:1+row*3,cycle:0,moving:null}));
    function advance(lane,dt,ship){
      lane.cooldown-=dt;
      if(!lane.moving&&lane.cooldown<=0){
        const eligible=traffic.filter(v=>v.slot.row===lane.row);
        const vessel=eligible[lane.cycle++%eligible.length],slot=vessel.slot;
        const center=fork?(lane.row?396:204)*scale:height/2+(difficulty===2?(lane.row?1:-1)*36:0);
        lane.moving={vessel,steps:[[slot.x,center],[-110,center]]};
      }
      if(!lane.moving)return;
      const moving=lane.moving,v=moving.vessel,[x,y]=moving.steps[0],dx=x-v.x,dy=y-v.y;
      const distance=Math.hypot(dx,dy),step=Math.min(dt*[26,39,54][difficulty],distance);
      const angle=Math.atan2(dy,dx);
      const desired=moving.inbound&&moving.steps.length===1?v.slot.a:angle;
      const turn=Math.atan2(Math.sin(desired-v.a),Math.cos(desired-v.a));
      const next={x:v.x+Math.cos(angle)*step,y:v.y+Math.sin(angle)*step};
      const gap=Math.hypot(next.x-ship.x,next.y-ship.y);
      if(gap<(type[3]+v.type[3])*.5+6&&gap<=Math.hypot(v.x-ship.x,v.y-ship.y))return;
      if(Math.abs(turn)>.06){v.a+=Math.sign(turn)*dt*1.6;return;}
      Object.assign(v,next);
      if(distance>step)return;
      moving.steps.shift();
      if(moving.steps.length)return;
      if(moving.inbound){
        v.a=v.slot.a;lane.moving=null;lane.cooldown=[8,3,.5][difficulty];return;
      }
      const free=slots.find(s=>!s.occupant&&s.row===lane.row&&!targets.includes(s)&&s.model===v.type);
      v.slot.occupant=null;
      if(free)v.slot=free;
      v.slot.occupant=v;v.a=0;
      lane.moving={vessel:v,inbound:true,steps:[[v.slot.x,v.y],[v.slot.x,v.slot.y]]};
    }
    let activeRow=0;
    function tick(dt,ship,reward){
      if(!departing&&Math.hypot(ship.x-previous.x,ship.y-previous.y)>65){
        departing=true;reward();
      }
      for(let i=bursts.length-1;i>=0;i--){
        bursts[i].age+=dt;
        if(bursts[i].age>1.5)bursts.splice(i,1);
      }
      if(difficulty===2){
        for(const lane of lanes)advance(lane,dt,ship);
      }else{
        const lane=lanes[activeRow],busy=!!lane.moving;
        advance(lane,dt,ship);
        if(busy&&!lane.moving)activeRow=1-activeRow;
      }
    }
    function confirm(ship){
      if(Math.hypot(ship.x-goal.x,ship.y-goal.y)>[26,18,11][difficulty])return 'Fahre in den markierten Liegeplatz '+goal.label+'.';
      if(Math.hypot(ship.v,ship.sway)>.5)return 'Bitte langsam anhalten.';
      if(parking&&Math.abs(Math.cos(ship.a))>[.56,.38,.22][difficulty])return 'Richte das Boot längs zum Steg aus.';
      ship.v=ship.sway=ship.thrust=0;
      bursts.push({x:ship.x,y:ship.y,age:0});
      previous=goal;departing=false;visits++;
      if(!parking)carrying=!carrying;
      goal=targets[(visits*3)%targets.length];
      return (parking?'Eingeparkt':carrying?'Gäste an Bord':'Gäste ausgestiegen')+' · Weiter zu '+goal.label;
    }
    function hull(model=type){
      const l=model[3]/2,w=model[3]*(model[0]==='cruise'?.10:model[3]>=71&&model[0]!=='liner'?.13:.17);
      return [[l,0],[l*.58,w],[-l,w],[-l,-w],[l*.58,-w]];
    }
    function collision(player,contact){
      for(const poly of walls){
        const hit=contact(player,poly);if(hit)return hit;
      }
      for(const v of traffic){
        const cos=Math.cos(v.a),sin=Math.sin(v.a);
        const poly=hull(v.type).map(([x,y])=>[v.x+x*cos-y*sin,v.y+x*sin+y*cos]);
        const hit=contact(player,poly);if(hit)return hit;
      }
    }
    function drawQuays(c){
      const gulf=['track','palace'].includes(style),south=gulf||style==='med'||style==='bay';
      const box=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
      c.save();
      box(0,0,width,height,south?'#0caaa630':'#172f4a44');
      for(const poly of walls){
        const [[x,y],,[r,b]]=poly;
        box(x-3,y-3,r-x+6,b-y+6,'#163941');
        box(x,y,r-x,b-y,gulf?'#e1c49a':south?'#c3ba8e':'#8c9794');
        for(let j=y+10;j<b;j+=10){
          box(x,j,r-x,.8,'#243b4130');
          for(let k=x+((j-y)%20?9:18);k<r;k+=18)box(k,j-10,.6,10,'#263b3d33');
        }
        box(x,y,r-x,2,'#ffffe370');
        box(x,b-3,r-x,3,'#21313e66');
      }
      for(const [x,y,w,h] of pontoons){
        box(x,y,w,h,'#bd9361');
        for(let j=2;j<h;j+=4){
          box(x,y+j,w,1,'#755638');box(x+1,y+j+1,w-2,.6,'#ffeaaa');
        }
        for(const py of [y+3,y+h-6]){
          box(x-1,py,w+2,4,'#203541');box(x,py,w,2,'#d7e5df');
        }
        for(let j=14;j<h-10;j+=22)box(x-1,y+j,w+2,5,'#203943');
      }
      for(const s of slots){
        const y=s.edge+(s.row?17:-17);
        c.textAlign='center';c.font='bold 13px monospace';c.fillStyle='#153341';c.fillText(s.label,s.x,y+4);
        for(let j=0;j<2;j++){
          const x=s.x+(j-.5)*pitch*.47,h=13+(s.i*9+j*11)%16,base=s.row?height-h-4:5;
          if(style==='park'||style==='bay'){
            for(let k=0;k<6;k++){
              const a=k*2.4;
              c.fillStyle=['#365636','#527b42','#839b48'][k%3];c.beginPath();
              c.arc(x+Math.cos(a)*6,base+12+Math.sin(a)*6,8-k*.45,0,Math.PI*2);c.fill();
            }
          }else{
            box(x-10,base+4,24,h,'#1c344c66');
            box(x-12,base,24,h,style==='brick'?'#9d5243':south?'#fff1d2':'#c6d4d7');
            box(x-10,base+3,19,h-6,south?'#ce8668':style==='brick'?'#733e31':'#637e93');
            box(x-10,base+h/2,19,1,'#e1e4d7');
            for(let k=-8;k<10;k+=6)box(x+k,base+1,3,2,'#264653');
            box(x+3,base+4,4,4,'#e0decb');
          }
        }
        if(Math.abs(y-(s.row?height:0))>60){
          const py=y+(s.row?26:-26);
          box(s.x-13,py-5,26,10,'#40545866');box(s.x-13,py-7,24,10,'#ddd1b8');
          box(s.x-9,py-6,13,8,'#365363');box(s.x-6,py-6,8,8,'#a8563b');
        }
      }
      c.save();c.scale(scale,scale);
      if(style==='track'){
        c.strokeStyle='#414e58';c.lineWidth=16;c.beginPath();c.moveTo(124,67);c.bezierCurveTo(320,-50,560,71,918,36);c.stroke();
        c.strokeStyle='#f9faf3';c.lineWidth=2;c.setLineDash([12,6]);c.stroke();c.setLineDash([]);
      }
      if(style==='crane'||fork)for(const x of [310,485,660]){
        box(x,32,28,44,'#4e6774');box(x-26,32,59,19,fork?'#ffb84b':'#f8f6df');
      }
      if(['tower','palace','gehry','glass'].includes(style)){
        for(let i=0;i<(style==='tower'?1:3);i++){
          c.fillStyle=gulf?'#aa7832':['#46778a','#d7dde0','#a75546'][i];
          c.beginPath();c.ellipse(452+i*52,40,22,18,i*.6,0,Math.PI*2);c.fill();
          c.strokeStyle='#ecf4e3';c.lineWidth=3;c.stroke();
        }
      }
      if(style==='bay'||style==='med'){
        const towerY=style==='med'?top[0]+23:top[0]-14;
        c.fillStyle='#fff9d8';c.beginPath();c.arc(94,towerY,9,0,Math.PI*2);c.fill();
        c.fillStyle='#dc5244';c.beginPath();c.arc(94,towerY,5,0,Math.PI*2);c.fill();
      }
      if(fork)box(362,284,546,32,'#8e9282');
      c.save();c.translate(940,300);c.rotate(-Math.PI/2);c.fillStyle='#142f37';c.font='bold 16px system-ui';c.fillText(landmark,0,0);c.restore();
      c.restore();c.restore();
    }
    let quayLayer;
    function draw(c,ship,t){
      if(!quayLayer){
        quayLayer=document.createElement('canvas');
        quayLayer.width=width;quayLayer.height=height;
        drawQuays(quayLayer.getContext('2d'));
      }
      c.save();
      c.drawImage(quayLayer,0,0);
      c.textAlign='center';
      for(const v of traffic)boat(c,v,v.type);
      const half=berthWidth/2-2;
      c.strokeStyle='#ffed84';c.lineWidth=2;c.setLineDash([9,5]);c.lineDashOffset=-t*16;
      c.strokeRect(goal.x-half,goal.y-type[3]/2-5,half*2,type[3]+10);c.setLineDash([]);
      c.fillStyle='#163e49ee';c.fillRect(goal.x-18,goal.y-11,36,22);c.font='bold 15px system-ui';c.fillStyle='#ffeb90';c.fillText(goal.label,goal.x,goal.y+5);
      c.strokeStyle='#b8f5e488';c.lineWidth=2;c.setLineDash([3,10]);c.beginPath();c.moveTo(ship.x,ship.y);c.lineTo(goal.x,goal.y);c.stroke();c.setLineDash([]);
      boat(c,ship,type);
      for(const burst of bursts)firework(c,burst);
      c.restore();
    }
    return {tick,confirm,draw,collision,hull,type,name,parking,start,width,height,difficulty,get guests(){return carrying?2:0;},
      get task(){return goal.label+' · '+(parking?'Einparken':carrying?'Gäste absetzen':'Gäste abholen')+' · Anlegen bestätigen';}};
  }
  function firework(c,burst){
      c.save();c.globalCompositeOperation='lighter';
      for(let k=0;k<3;k++){
        const age=burst.age-k*.19;
        if(age<0||age>1.1)continue;
        c.globalAlpha=Math.max(0,1-age/1.1);
        c.strokeStyle=['#ffbe56','#6bfaff','#ff6e94'][k];c.lineWidth=2.4;
        for(let j=0;j<26;j++){
          const a=j*2.4+k,r=(1-Math.exp(-age*3))*(42+j%6*7);
          const x=burst.x+(k-1)*38,y=burst.y-32-k*12+age*age*46;
          c.beginPath();c.moveTo(x+Math.cos(a)*r*.78,y+Math.sin(a)*r*.78);
          c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);c.stroke();
        }
      }
      c.restore();
  }
  function choose(parent,getDifficulty,onStart){
    const dialog=document.querySelector('#fleet-dialog'),grid=dialog.querySelector('.fleet-grid');
    let unlocked=[],selected=0,port=0;
    function populate(){
      grid.replaceChildren();
      fleet.forEach((type,i)=>{
        const [id,name,category,,agility,,level]=type;
        const button=document.createElement('button'),preview=document.createElement('canvas');
        preview.width=192;preview.height=76;
        const c=preview.getContext('2d');
        c.translate(96,38);const ratio=Math.min(2.6,176/type[3]);c.scale(ratio,ratio);
        boat(c,{x:0,y:0,a:0},type);
        button.disabled=!!level&&!unlocked.includes(fleet.find(b=>b[6]===level)[0]);
        button.setAttribute('aria-pressed',String(i===selected));
        const detail=document.createElement('small');
        detail.textContent=category+' · '+(button.disabled?'🔒 Level '+level:agility>1.3?'sehr wendig':agility>=1?'wendig':'träge');
        button.append(preview,name,detail);
        button.onclick=()=>{selected=i;populate();};
        grid.append(button);
      });
    }
    const status=dialog.querySelector('output');
    async function refresh(data){
      try{
        const result=await api(data);
        unlocked=result.boats;populate();
        status.textContent=data?'Flotte für alle freigeschaltet.':'';
      }catch(e){status.textContent=e instanceof SyntaxError?'Flottenserver offline':e.message;}
    }
    dialog.querySelector('#redeem').onclick=()=>refresh({action:'code',code:dialog.querySelector('input').value.trim()});
    dialog.querySelector('#sail').onclick=()=>{
      dialog.close();parent.close();
      onStart({port,difficulty:dialog.querySelector('#port-density').selectedIndex,type:fleet[selected],parking:dialog.querySelector('select').value==='park'});
    };
    const title=document.createElement('h3');title.textContent='Häfen';parent.append(title);
    ports.forEach(([region,name],i)=>{
      const b=document.createElement('button'),small=document.createElement('small');
      b.textContent=name;small.textContent=region;b.append(small);
      b.onclick=()=>{
        selected=0;port=i;dialog.querySelector('#port-density').selectedIndex=getDifficulty();dialog.querySelector('h2').textContent=name;
        dialog.querySelector('input').value='';populate();dialog.showModal();dialog.scrollTop=0;refresh();
      };
      parent.append(b);
    });
  }
  return {create,choose,api,fleet,firework,boat};
})();
