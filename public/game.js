(() => {
  'use strict';
  const canvas = document.querySelector('#game');
  const ctx = canvas.getContext('2d');
  const $ = (s) => document.querySelector(s);
  const W = canvas.width, H = canvas.height;
  const levels = [
    {name:'Morgen am Anleger', count:2, start:[150,450], pickup:[155,450], drop:[795,155], buoys:[[335,355],[485,250],[660,420]], docks:[[155,450],[795,155]], text:'Nimm zwei Gäste am Südweststeg auf.'},
    {name:'Die kleine Bucht', count:3, start:[165,150], pickup:[165,150], drop:[780,440], buoys:[[345,145],[380,290],[530,330],[680,190]], docks:[[165,150],[780,440]], text:'Drei Gäste warten an der oberen Mole.'},
    {name:'Zwischen den Stegen', count:3, start:[120,440], pickup:[120,440], drop:[815,420], buoys:[[300,150],[310,380],[490,235],[610,405],[700,175]], docks:[[120,440],[815,420]], text:'Fahre vorsichtig durch die enge Hafengasse.'},
    {name:'Leuchtturm-Linie', count:4, start:[135,155], pickup:[135,155], drop:[805,155], buoys:[[285,250],[405,400],[520,175],[600,325],[710,440],[750,250]], docks:[[135,155],[805,155]], text:'Vier Fahrgäste möchten zum Leuchtturmsteg.'},
    {name:'Abendfähre', count:4, start:[125,430], pickup:[125,430], drop:[810,165], buoys:[[260,145],[290,350],[405,250],[500,440],[585,170],[675,340],[755,470]], docks:[[125,430],[810,165]], text:'Die letzte Fahrt: bring alle Gäste sicher hinüber.'}
  ];
  const keys = new Set();
  let levelIndex = 0, mode = 'title', time = 0, last = performance.now(), anim = 0, toastTimer = 0, collided = 0;
  let passengerCount = 0, ship = {x:150,y:450,a:-.35,v:0};
  const joystick = {x:0,y:0,pointerId:null};
  let brakeHeld = false;
  let soundOn = true, audio = null;
  const level = () => levels[levelIndex];
  function tone(freq, duration=.11, type='square', volume=.035, endFreq=null) {
    if (!soundOn) return;
    try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); if(audio.state==='suspended') audio.resume();
      const o=audio.createOscillator(), g=audio.createGain(); o.type=type; o.frequency.setValueAtTime(freq,audio.currentTime); if(endFreq)o.frequency.exponentialRampToValueAtTime(endFreq,audio.currentTime+duration);
      g.gain.setValueAtTime(volume,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration);
    } catch (_) {}
  }
  function jingle(kind='success'){ if(kind==='bump'){tone(180,.13,'square',.045,90);return;} const notes=kind==='win'?[523,659,784,1047]:[660,880];notes.forEach((n,i)=>setTimeout(()=>tone(n,.12,'square',.025),i*95)); }
  function message(text){const el=$('#toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2100);$('#status-message').textContent=text;}
  function setOverlay(kicker,title,copy,button,action,stamp='⚓'){$('#overlay-kicker').textContent=kicker;$('#overlay-title').textContent=title;$('#overlay-copy').textContent=copy;$('#primary-button').innerHTML=button+' <span>→</span>';$('#overlay-stamp').textContent=stamp;$('#primary-button').onclick=action;$('#overlay').classList.remove('hidden');}
  function updateHud(){const l=level();$('#level-name').textContent=l.name;$('#level-count').textContent=`${levelIndex+1} / ${levels.length}`;$('#passengers').textContent=`${passengerCount} / ${l.count}`;$('#objective').textContent=passengerCount===l.count?'Alle an Bord – zum Zielsteg!':l.text;$('#timer').textContent=`${String(Math.floor(time/60)).padStart(2,'0')}:${String(Math.floor(time%60)).padStart(2,'0')}`;}
  function start(){mode='playing';$('#overlay').classList.add('hidden');time=0;updateHud();message(level().text);}
  function nextLevel(){if(levelIndex===levels.length-1){mode='won';jingle('win');setOverlay('HAFEN-TAXI · FERTIG','Was für eine Fahrt!','Alle Gäste sind sicher angekommen. Der Hafenmeister lässt ausrichten: Du hast das Zeug zum Kapitän.','Nochmal spielen',()=>{levelIndex=0;resetLevel();start();},'✦');return;}levelIndex++;resetLevel();mode='playing';$('#overlay').classList.add('hidden');message(`Nächster Halt: ${level().name}`);updateHud();}
  function resetLevel(){const l=level();ship={x:l.start[0],y:l.start[1],a:Math.atan2(l.drop[1]-l.start[1],l.drop[0]-l.start[0]),v:0};passengerCount=0;collided=0;}
  function distance(a,b){return Math.hypot(a[0]-ship.x,a[1]-ship.y);}
  function interact(){if(mode!=='playing')return;const l=level(), nearPickup=distance(l.pickup)<63,nearDrop=distance(l.drop)<63;
    if(Math.abs(ship.v)>.75){message('Ein bisschen langsamer zum Anlegen …');tone(240,.07);return;}
    if(passengerCount===0&&nearPickup){passengerCount=l.count;jingle();message(`${l.count} Fahrgäste an Bord. Ab zum Zielsteg!`);}
    else if(passengerCount>0&&nearDrop){passengerCount=0;jingle('win');message('Alle sicher angekommen. Gute Fahrt!');setTimeout(nextLevel,1200);}
    else if(nearPickup&&passengerCount===l.count)message('Alle sind schon an Bord – weiter zum Ziel!');
    else message('Fahre langsam in den leuchtenden Anleger.');updateHud();
  }
  function rounded(x,y,w,h,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
  function drawWater(){ctx.fillStyle='#26727b';ctx.fillRect(0,0,W,H);ctx.fillStyle='#2d7d82';ctx.fillRect(10,10,W-20,H-20);for(let i=0;i<36;i++){const x=(i*173+42)%W,y=(i*97+anim*.13)%H;ctx.strokeStyle=`rgba(190,226,194,${.09+((i%3)*.025)})`;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+10,y-4,x+23,y);ctx.stroke();}
    // Soft harbor wall and land pockets
    ctx.fillStyle='#e7d8b5';ctx.fillRect(0,0,W,13);ctx.fillRect(0,H-13,W,13);ctx.fillRect(0,0,13,H);ctx.fillRect(W-13,0,13,H);
    ctx.fillStyle='#b8c89c';ctx.fillRect(22,22,182,74);ctx.fillRect(746,26,188,82);ctx.fillRect(30,510,150,62);ctx.fillRect(776,506,158,66);
    for(let i=0;i<16;i++){const x=28+(i*59)%900,y=30+(i*83)%526;ctx.fillStyle=i%2?'#d8cbab':'#9db68f';ctx.beginPath();ctx.arc(x,y,2+(i%3),0,Math.PI*2);ctx.fill();}
  }
  function drawDock(x,y,target,label){ctx.save();ctx.translate(x,y);const pulse=(Math.sin(anim/280)+1)/2;ctx.strokeStyle=target?`rgba(232,250,184,${.3+pulse*.45})`:'#91b9ae';ctx.lineWidth=target?2.5:2;ctx.setLineDash(target?[7,6]:[3,5]);ctx.beginPath();ctx.arc(0,0,40+pulse*3,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#9a7250';ctx.fillRect(-18,-31,36,13);ctx.fillStyle='#c19767';ctx.fillRect(-16,-29,32,8);for(let i=-1;i<=1;i++){ctx.fillStyle='#71573f';ctx.fillRect(i*13-2,-34,4,19);}ctx.fillStyle='#f0e2bd';ctx.font='10px DM Mono, monospace';ctx.textAlign='center';ctx.fillText(label,0,31);if(target){ctx.fillStyle='#eaf3bf';ctx.beginPath();ctx.arc(0,0,3+pulse*2,0,Math.PI*2);ctx.fill();}ctx.restore();}
  function drawBuoy(x,y,i){ctx.fillStyle='#184f5a';ctx.beginPath();ctx.ellipse(x+3,y+6,10,7,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=i%2?'#ef9b70':'#f1d17f';ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff0c9';ctx.fillRect(x-1,y-6,2,4);}
  function drawShip(){ctx.save();ctx.translate(ship.x,ship.y);ctx.rotate(ship.a);ctx.fillStyle='#194954';ctx.beginPath();ctx.ellipse(1,5,21,11,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f0a975';ctx.beginPath();ctx.moveTo(20,0);ctx.quadraticCurveTo(10,-12,-11,-10);ctx.lineTo(-16,-6);ctx.lineTo(-16,6);ctx.lineTo(-11,10);ctx.quadraticCurveTo(10,12,20,0);ctx.fill();ctx.strokeStyle='#ffe0b6';ctx.lineWidth=1.5;ctx.stroke();ctx.fillStyle='#f3dfb2';ctx.fillRect(-7,-6,9,12);ctx.fillStyle='#587f78';ctx.fillRect(-5,-4,6,8);ctx.fillStyle='#f4ddaa';ctx.beginPath();ctx.arc(11,0,2,0,Math.PI*2);ctx.fill();for(let i=0;i<passengerCount;i++){ctx.fillStyle=['#e5d38d','#c8dbb0','#d3b5d9','#f2ceb3'][i%4];ctx.beginPath();ctx.arc(-7+(i%2)*5,-3+Math.floor(i/2)*6,2,0,Math.PI*2);ctx.fill();}ctx.restore();if(Math.abs(ship.v)>.15){ctx.strokeStyle='rgba(219,244,218,.35)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(ship.x-Math.cos(ship.a)*22,ship.y-Math.sin(ship.a)*22);ctx.lineTo(ship.x-Math.cos(ship.a)*(28+Math.abs(ship.v)*5),ship.y-Math.sin(ship.a)*(28+Math.abs(ship.v)*5));ctx.stroke();}}
  function drawPerson(x,y,i){const bob=Math.sin(anim/160+i)*1.5;ctx.fillStyle='#224f56';ctx.beginPath();ctx.ellipse(x,y+9,5,2,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=['#f0b37f','#ded48f','#c6d9bb','#d4b8db'][i%4];ctx.beginPath();ctx.arc(x,y+bob,4,0,Math.PI*2);ctx.fill();ctx.fillStyle='#533e3a';ctx.beginPath();ctx.arc(x,y-2+bob,2.2,Math.PI,0);ctx.fill();}
  function draw(){drawWater();const l=level();l.docks.forEach((d,i)=>drawDock(d[0],d[1],passengerCount===0?i===0:i===1,i===0?'ABHOLEN':'ZIEL'));l.buoys.forEach(drawBuoy);if(passengerCount===0){for(let i=0;i<l.count;i++)drawPerson(l.pickup[0]+(i%3)*12-12,l.pickup[1]+50+Math.floor(i/3)*12,i);}drawShip();
    // Decorative sheds and channel markers
    ctx.fillStyle='#d3bb8f';for(const [x,y,c] of [[56,42,'#e3cfaa'],[793,45,'#e2c89d'],[55,525,'#dfc99e'],[824,524,'#dcc39a']]){ctx.fillStyle=c;ctx.fillRect(x,y,54,30);ctx.fillStyle='#aa7958';ctx.beginPath();ctx.moveTo(x-3,y);ctx.lineTo(x+27,y-13);ctx.lineTo(x+58,y);ctx.fill();ctx.fillStyle='#577c79';ctx.fillRect(x+8,y+10,9,11);ctx.fillRect(x+35,y+10,10,20);}
  }
  function update(dt){anim+=dt;if(mode!=='playing')return;time+=dt/1000;const keyTurn=(keys.has('ArrowLeft')||keys.has('a')? -1:0)+(keys.has('ArrowRight')||keys.has('d')?1:0);const turn=Math.max(-1,Math.min(1,keyTurn+joystick.x));const keyThrottle=(keys.has('ArrowUp')||keys.has('w')?1:0)-(keys.has('ArrowDown')||keys.has('s')?1:0);const throttle=Math.max(-1,Math.min(1,keyThrottle-joystick.y));const brake=keys.has(' ')||brakeHeld;
    ship.a+=turn*(.0028+Math.min(Math.abs(ship.v),2)*.001)*dt*(ship.v<-.1?-1:1);
    if(throttle>0)ship.v+=.00095*dt*throttle;if(throttle<0)ship.v+=.00065*dt*throttle;if(brake)ship.v*=Math.pow(.001,dt/180);else ship.v*=Math.pow(.985,dt/16);ship.v=Math.max(-1.3,Math.min(2.45,ship.v));
    const ox=ship.x,oy=ship.y;ship.x+=Math.cos(ship.a)*ship.v*dt*.057;ship.y+=Math.sin(ship.a)*ship.v*dt*.057;
    let hit=false;if(ship.x<31||ship.x>W-31){ship.x=Math.max(31,Math.min(W-31,ship.x));hit=true;}if(ship.y<31||ship.y>H-31){ship.y=Math.max(31,Math.min(H-31,ship.y));hit=true;}
    for(const b of level().buoys){if(Math.hypot(ship.x-b[0],ship.y-b[1])<20){const dx=ship.x-b[0],dy=ship.y-b[1],len=Math.hypot(dx,dy)||1;ship.x=b[0]+dx/len*21;ship.y=b[1]+dy/len*21;ship.v*=-.28;hit=true;break;}}
    if(hit){ship.v*=.5;if(anim-collided>750){jingle('bump');message('Huch! Die Boje wackelt noch.');collided=anim;}}
  }
  function loop(now){const dt=Math.min(40,now-last);last=now;update(dt);draw();requestAnimationFrame(loop);}
  window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();const k=e.key===' '?' ':e.key.length===1?e.key.toLowerCase():e.key;keys.add(k);if(k==='e'&&!e.repeat)interact();if(k==='Escape'&&mode==='playing'){mode='paused';setOverlay('KURZE PAUSE','Einmal durchatmen.','Dein Boot treibt ganz gemütlich im Hafen. Wenn du bereit bist, geht es weiter.','Weiterfahren',()=>{mode='playing';$('#overlay').classList.add('hidden');},'Ⅱ');}});
  window.addEventListener('keyup',e=>keys.delete(e.key===' '?' ':e.key.length===1?e.key.toLowerCase():e.key));
  $('#pause-button').addEventListener('click',()=>{if(mode==='playing'){mode='paused';setOverlay('KURZE PAUSE','Einmal durchatmen.','Dein Boot treibt ganz gemütlich im Hafen. Wenn du bereit bist, geht es weiter.','Weiterfahren',()=>{mode='playing';$('#overlay').classList.add('hidden');},'Ⅱ');}else if(mode==='paused'){mode='playing';$('#overlay').classList.add('hidden');}});
  $('#sound-toggle').addEventListener('click',e=>{soundOn=!soundOn;e.currentTarget.innerHTML=(soundOn?'♫':'♪')+' <span>'+(soundOn?'TON AN':'TON AUS')+'</span>';if(soundOn)tone(650,.1);});
  // Analog touch joystick: up/down throttle, left/right steering.
  const stick=$('#joystick'),knob=$('#joystick-knob');
  function moveStick(e){if(e.pointerId!==joystick.pointerId)return;const r=stick.getBoundingClientRect(),radius=r.width*.34,dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.hypot(dx,dy),scale=len>radius?radius/len:1;const x=dx*scale,y=dy*scale;joystick.x=x/radius;joystick.y=y/radius;knob.style.transform=`translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;}
  function releaseStick(e){if(e.pointerId!==joystick.pointerId)return;joystick.pointerId=null;joystick.x=0;joystick.y=0;stick.classList.remove('active');knob.style.transform='translate(-50%,-50%)';}
  stick.addEventListener('pointerdown',e=>{if(mode!=='playing')return;e.preventDefault();joystick.pointerId=e.pointerId;stick.setPointerCapture(e.pointerId);stick.classList.add('active');moveStick(e);});
  stick.addEventListener('pointermove',moveStick);stick.addEventListener('pointerup',releaseStick);stick.addEventListener('pointercancel',releaseStick);stick.addEventListener('lostpointercapture',releaseStick);
  $('#dock-button').addEventListener('click',interact);
  const brakeButton=$('#brake-button');brakeButton.addEventListener('pointerdown',e=>{e.preventDefault();brakeHeld=true;brakeButton.setPointerCapture(e.pointerId);});
  const releaseBrake=()=>{brakeHeld=false;};brakeButton.addEventListener('pointerup',releaseBrake);brakeButton.addEventListener('pointercancel',releaseBrake);brakeButton.addEventListener('lostpointercapture',releaseBrake);
  const frame=$('#game-frame'),fullscreenButton=$('#fullscreen-button'),fullscreenHudButton=$('#fullscreen-hud-button');
  function syncFullscreen(){const active=!!document.fullscreenElement||document.body.classList.contains('fullscreen-fallback');fullscreenButton.setAttribute('aria-label',active?'Vollbild verlassen':'Spiel im Vollbild öffnen');fullscreenButton.innerHTML=(active?'⤢':'⛶')+' <span>'+(active?'BEENDEN':'VOLLBILD')+'</span>';fullscreenHudButton.textContent=active?'⤢':'⛶';}
  async function toggleFullscreen(){const active=!!document.fullscreenElement||document.body.classList.contains('fullscreen-fallback');try{if(active){if(document.fullscreenElement)await document.exitFullscreen();else document.body.classList.remove('fullscreen-fallback');}else if(frame.requestFullscreen){await frame.requestFullscreen();if(screen.orientation?.lock)screen.orientation.lock('landscape').catch(()=>{});}else document.body.classList.add('fullscreen-fallback');}catch(_){document.body.classList.toggle('fullscreen-fallback');}syncFullscreen();}
  fullscreenButton.addEventListener('click',toggleFullscreen);fullscreenHudButton.addEventListener('click',toggleFullscreen);document.addEventListener('fullscreenchange',syncFullscreen);
  window.addEventListener('resize',()=>{if(!document.fullscreenElement)document.body.classList.remove('fullscreen-fallback');});
  resetLevel();updateHud();setOverlay('WILLKOMMEN IM HAFEN','Hafen-Taxi','Dein Boot wartet schon. Nimm deine Fahrgäste am markierten Steg auf und bring sie sicher ans andere Ufer.','Leinen los',start,'⚓');requestAnimationFrame(loop);
})();
