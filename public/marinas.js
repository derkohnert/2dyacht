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
    ['liner','Küstenkreuzer','Kreuzfahrt',80,.65,'#bf99eb',20]
  ];
  async function api(data){
    const res=await fetch('/api/fleet',data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{cache:'no-store'});
    const result=await res.json();
    if(!res.ok||(!result.boats&&!result.ticket))throw Error(result.error||'Flotte nicht erreichbar.');
    return result;
  }
  function boat(c,b,type){
    const [id,,,length,,color]=type;
    c.save();c.translate(b.x,b.y);c.rotate(b.a);c.scale(length/60,length/60);
    function box(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}
    c.beginPath();c.moveTo(-29,-10);c.lineTo(9,-10);c.quadraticCurveTo(23,-9,30,0);
    c.quadraticCurveTo(23,9,9,10);c.lineTo(-29,10);c.closePath();
    c.shadowColor='#042534aa';c.shadowBlur=5;c.shadowOffsetY=3;
    c.fillStyle=id==='rib'?'#213743':'#faf4df';c.fill();c.shadowColor='transparent';
    c.strokeStyle=color;c.lineWidth=2;c.stroke();
    box(-25,-7,34,14,id==='launch'?'#995831':color);
    if(id==='sail'){
      box(-24,-4,40,8,'#ede6d7');box(-23,-1,36,2,'#34566a');box(4,-8,2,16,'#7f9095');
    }else if(id==='rib'||id==='launch'){
      for(let x=-19;x<9;x+=10)box(x,-6,4,12,'#fff2d6');
      box(-33,-4,6,8,'#142933');
    }else{
      box(-13,-7,24,14,'#173746');box(-11,-6,17,12,'#fff8e4');
      if(id==='tug'){box(-25,-6,7,12,'#253b43');box(-4,-4,7,8,'#ce4025');}
      if(id==='yacht'){box(-23,-5,13,10,'#b3d1db');box(-8,-4,17,8,'#547992');}
      if(id==='liner'||id==='ferry')for(let x=-22;x<12;x+=5)for(const y of [-9,7])box(x,y,3,2,'#193542');
      if(id==='liner')box(-11,-3,9,6,'#804695');
    }
    c.restore();
  }
  function create(index,type,parking){
    const [region,name,landmark,style,top,bottom]=ports[index];
    const sizeOrder=[1,2,0,3,4,5,6,7];
    const fork=style==='fork',slots=[],walls=[],pontoons=[],traffic=[];
    const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
    const wall=(...args)=>walls.push(rect(...args));
    wall(880,0,80,600);
    // Outer moles leave the fairway open for arrivals and departures.
    if(style==='bay'){
      for(let j=0;j<7;j++){
        const reach=index===0?215-13*j:72+5*j;
        wall(j*16,0,16,reach);
        wall(j*16,600-reach,16,reach);
      }
    }else if(style==='med'||style==='palace'||style==='glass'){
      wall(75,0,37,top[0]+38);
      wall(36,600-bottom[0]-46,76,bottom[0]+46);
    }else if(style==='park'||style==='elbe'){
      wall(14,0,98,top[0]);
      wall(14,600-bottom[0],98,bottom[0]);
    }
    if(fork)wall(362,284,546,32);
    for(const [row,profile] of [top,bottom].entries()){
      const sign=row?-1:1;
      profile.forEach((depth,i)=>{
        const x=160+i*96,y=row?600-depth:depth;
        wall(x-48,row?y:0,96,depth);
        const pier=[x-45,row?y-82:y,7,82];
        wall(...pier);pontoons.push(pier);
        const slot={x,y:y+sign*50,a:sign*Math.PI/2,row,i,label:(row?'B':'A')+(i+1)};
        slots.push(slot);
        if((i+row*2)%3!==1){
          const vessel={...slot,type:fleet[sizeOrder[i]],slot};
          slot.occupant=vessel;traffic.push(vessel);
        }
      });
    }
    const playerSlots=slots.filter(s=>!s.occupant&&s.i!==4);
    let goal=playerSlots[0],previous={x:115,y:300},carrying=false,visits=0,departing=false;
    let moving=null,cooldown=1,cycle=0;
    function tick(dt,ship,reward){
      if(previous&&!departing&&Math.hypot(ship.x-previous.x,ship.y-previous.y)>65){
        departing=true;reward();
      }
      cooldown-=dt;
      if(!moving&&cooldown<=0){
        const vessel=traffic[cycle++%traffic.length],slot=vessel.slot;
        const lane=fork?(slot.row?396:204):300;
        moving={vessel,steps:[[slot.x,lane],[-55,lane]]};
      }
      if(!moving)return;
      const v=moving.vessel,[x,y]=moving.steps[0],dx=x-v.x,dy=y-v.y;
      const distance=Math.hypot(dx,dy),step=Math.min(dt*34,distance);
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
        v.a=v.slot.a;moving=null;cooldown=1;
        return;
      }
      const free=slots.find(s=>!s.occupant&&!playerSlots.includes(s)&&Math.abs(s.i-v.slot.i)<=1);
      v.slot.occupant=null;
      if(free)v.slot=free;
      v.slot.occupant=v;
      v.type=fleet[sizeOrder[v.slot.i]];
      v.y=fork?(v.slot.row?396:204):300;
      v.a=0;
      moving={vessel:v,inbound:true,steps:[[v.slot.x,v.y],[v.slot.x,v.slot.y]]};
    }
    function confirm(ship){
      if(Math.hypot(ship.x-goal.x,ship.y-goal.y)>26)return 'Fahre in den markierten Liegeplatz '+goal.label+'.';
      if(Math.hypot(ship.v,ship.sway)>.5)return 'Bitte langsam anhalten.';
      if(parking&&Math.abs(Math.cos(ship.a))>.56)return 'Richte das Boot längs zum Steg aus.';
      ship.v=ship.sway=ship.thrust=0;
      previous=goal;departing=false;visits++;
      if(!parking)carrying=!carrying;
      goal=playerSlots[(visits*3)%playerSlots.length];
      return (parking?'Eingeparkt':carrying?'Gäste an Bord':'Gäste ausgestiegen')+' · Weiter zu '+goal.label;
    }
    function collision(hull,contact){
      for(const poly of walls){
        const hit=contact(hull,poly);if(hit)return hit;
      }
      for(const v of traffic){
        const length=v.type[3],w=length*.17,cos=Math.cos(v.a),sin=Math.sin(v.a);
        const poly=rect(-length/2,-w,length,2*w).map(([x,y])=>[v.x+x*cos-y*sin,v.y+x*sin+y*cos]);
        const hit=contact(hull,poly);if(hit)return hit;
      }
    }
    function draw(c,ship,t){
      const gulf=['track','palace'].includes(style),south=gulf||style==='med'||style==='bay';
      const box=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
      c.save();
      box(0,0,960,600,south?'#0caaa630':'#172f4a44');
      for(const poly of walls){
        const [[x,y],,[r,b]]=poly;
        box(x-3,y-3,r-x+6,b-y+6,'#163941');
        box(x,y,r-x,b-y,gulf?'#e1c49a':south?'#c3ba8e':'#8c9794');
      }
      for(const [x,y,w,h] of pontoons){
        box(x,y,w,h,'#bd9361');
        for(let j=4;j<h;j+=8)box(x,y+j,w,1,'#755638');
        box(x,y+3,w,4,'#ffecb3');box(x,y+h-7,w,4,'#ffecb3');
      }
      for(const s of slots){
        const y=s.y+(s.row?68:-68);
        c.textAlign='center';c.font='bold 13px monospace';c.fillStyle='#153341';c.fillText(s.label,s.x,y+4);
        for(let j=0;j<3;j++){
          const x=s.x-30+j*29,h=13+(s.i*9+j*11)%16,base=s.row?600-h-4:5;
          if(style==='park'||style==='bay'){
            c.fillStyle=j%2?'#527b42':'#839b48';c.beginPath();c.arc(x,base+12,10,0,Math.PI*2);c.fill();
          }else{
            box(x-10,base+4,24,h,'#1c344c66');
            box(x-12,base,24,h,style==='brick'?'#9d5243':south?'#fff1d2':'#c6d4d7');
            box(x-10,base+3,19,h-6,south?'#ce8668':style==='brick'?'#733e31':'#637e93');
          }
        }
      }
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
      for(const v of traffic)boat(c,v,v.type);
      c.strokeStyle='#ffed84';c.lineWidth=4;c.setLineDash([9,5]);c.lineDashOffset=-t*16;
      c.strokeRect(goal.x-29,goal.y-45,58,90);c.setLineDash([]);
      box(goal.x-24,goal.y-13,48,26,'#163e49ee');c.font='bold 18px system-ui';c.fillStyle='#ffeb90';c.fillText(goal.label,goal.x,goal.y+6);
      c.strokeStyle='#b8f5e488';c.lineWidth=2;c.setLineDash([3,10]);c.beginPath();c.moveTo(ship.x,ship.y);c.lineTo(goal.x,goal.y);c.stroke();c.setLineDash([]);
      boat(c,ship,type);
      c.restore();
    }
    return {tick,confirm,draw,collision,type,name,parking,get guests(){return carrying?2:0;},
      get task(){return goal.label+' · '+(parking?'Einparken':carrying?'Gäste absetzen':'Gäste abholen')+' · Anlegen bestätigen';}};
  }
  function choose(parent,onStart){
    const dialog=document.querySelector('#fleet-dialog'),grid=dialog.querySelector('.fleet-grid');
    let unlocked=[],selected=0,port=0;
    function populate(){
      grid.replaceChildren();
      fleet.forEach((type,i)=>{
        const [id,name,category,,agility,,level]=type;
        const button=document.createElement('button'),preview=document.createElement('canvas');
        preview.width=96;preview.height=38;boat(preview.getContext('2d'),{x:48,y:19,a:0},type);
        button.disabled=!!level&&!unlocked.includes(id);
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
      onStart({port,type:fleet[selected],parking:dialog.querySelector('select').value==='park'});
    };
    const title=document.createElement('h3');title.textContent='Häfen';parent.append(title);
    ports.forEach(([region,name],i)=>{
      const b=document.createElement('button'),small=document.createElement('small');
      b.textContent=name;small.textContent=region;b.append(small);
      b.onclick=()=>{
        selected=0;port=i;dialog.querySelector('h2').textContent=name;
        dialog.querySelector('input').value='';populate();dialog.showModal();dialog.scrollTop=0;refresh();
      };
      parent.append(b);
    });
  }
  return {create,choose,api,fleet};
})();
