(() => {
  'use strict';
  const canvas = document.querySelector('#game');
  const ctx = canvas.getContext('2d',{alpha:false});
  const $ = (s) => document.querySelector(s);
  for(const name of ['selectstart','contextmenu','dblclick','dragstart']){
    $('.shell').addEventListener(name,event=>{
      if(!event.target.closest('#level-code-input'))event.preventDefault();
    });
  }
  const W = canvas.width, H = canvas.height;
  const art={water:new Image(),grass:new Image(),wood:new Image(),taxi:new Image(),pilot:new Image(),assault:new Image()},patterns={};
  for(const [key,file] of Object.entries({water:'harbor-water.webp',grass:'island-grass.webp',wood:'dock-wood.webp',taxi:'taxi-boat.webp',pilot:'pilot-boat.webp',assault:'torpedo-boat.webp'})){art[key].src=`./assets/${file}`;}
  function texture(name){const img=art[name];if(!img.complete||!img.naturalWidth)return null;if(!patterns[name])patterns[name]=ctx.createPattern(img,'repeat');return patterns[name];}
  const difficultyNames=['Entspannt','Geübt','Profi'];
  const mapNames=['Erste Fahrt','Weite Bucht','Bojenübung','Windungsfahrt','Fährkanal','Möwenriff','Werftpassage','Abendroute','Inselbogen','Hafenlabyrinth','Nordarm','Südliche Rinne','Kranbecken','Grüne Lagune','Steinbogen','Nachtschleuse','Kapitänskurve','Reedekanal','Außenhafen','Heimathafen'];
  const levels=[];
  const missions=[
    ['Frühmarkt','Kühlkiste','Frischer Fisch','Fischhändler',0,'dusk'],
    ['Café am Kai','Kuchenkiste','Hochzeitstorte','Konditorin',3,'day'],
    ['Lichterfest','Polsterkiste','Glaslaternen','Glasbläser',5,'night'],
    ['Brunnenbau','Werkzeugkiste','Brunnenpumpe','Monteurin',7,'dusk']
  ];
  function missionFreight(id,via){
    const [,box,goods,guest]=missions[id],end=via?2:0;
    const orders=[
      {label:box,from:0,to:1,size:2},
      {label:goods,from:1,to:end,size:2,requires:[0]},
      {label:guest,person:true,from:0,to:id===3?1:(via?2:1),size:1}
    ];
    if(id===3)orders[1].requires.push(2);
    if(id===2)orders.push({label:'Festgast',person:true,from:end,to:1,size:1,requires:[1]});
    if(id===1)orders.push({label:'Kaffeebohnen',from:1,to:end,size:2});
    return {capacity:id===1?4:3,orders};
  }
  function freightOrders(n,difficulty,hasVia){
    if(n<10)return null;
    const mixed=n!==10&&n%3!==1,orders=[];
    const add=(size,from,to,person=false)=>orders.push({size,from,to,person});
    if(hasVia){
      add(3,0,1);add(1,0,1,mixed);add(2,0,2);add(3,0,2);
      add(2,1,2);add(1,1,2,mixed);add(1,2,0,mixed);
    }else{
      add(3,0,1);add(2,0,1);add(3,0,1);add(1,0,1,mixed);
      if(mixed)add(1,0,1,true);
      if(n>=14)add(2,1,0);
    }
    for(let i=0;i<difficulty;i++)add(i+1,0,hasVia?2:1,mixed&&i===0);
    return {capacity:6+(difficulty===0?1:0),orders};
  }
  function trainingLayout(n){
    const pickup=[850,475],drop=[110,125];
    const docks=[pickup,drop];
    const coast=makeCoast([], (x,side)=>{
      const depth=24+5*Math.sin(x/64)+3*Math.cos(x/27);
      return side<0?depth:600-depth;
    });
    const buoys=n===0?[]:n===1?[[240,245],[410,110],[470,390],[650,270],[760,125]]:[[250,180],[340,300],[430,205],[520,355],[620,230],[720,390]];
    return {...coast,pickup,drop,docks,via:null,rocks:[],buoys,tint:'#5b813a55',sand:'#ffe0a2',training:true,mapScale:n===1?.55:1};
  }
  function makeLevel(difficulty,n){
    const seed=difficulty*100+n+1, rand=(()=>{let s=seed*7919;return()=>{s=(s*48271)%2147483647;return s/2147483647;};})();
    const count=2+Math.min(3,Math.floor(n/5))+difficulty;
    const layout=n<3?trainingLayout(n):n===15?lockLayout(difficulty):harborLayout(n,difficulty,rand);
    const {pickup}=layout;
    const houseSpots=[[56,42],[793,45],[55,525],[824,524]],baseCount=n>=4?1+Math.min(2,Math.floor((n-4)/8)):0,bases=[];
    for(let i=0;i<baseCount;i++){const [x,y]=houseSpots[(seed+i*2)%houseSpots.length];bases.push({x,y,hp:2,alive:true});}
    const enemyCount=n!==15&&n>=7?1+Math.min(2,Math.floor((n-7)/6)):0,enemies=[];
    for(let i=0;i<enemyCount;i++)enemies.push({x:330+i*145,y:160+((n*47+i*113)%285),phase:(i+n)*1.17,shotClock:2700+i*1400,targeting:0,alive:true});
    const currents=n>=9?(n%2?1:-1):0;
    const dname=difficultyNames[difficulty], name=`${mapNames[n]} · ${dname}`;
    const start=[pickup[0],pickup[1]+42];
    const text=n===0?'Fahre einfach von unten rechts zum Ziel oben links.':n===1?'Fahre durch die weite Bucht und weiche den Bojen aus.':n===2?'Übe das Steuern zwischen den Bojen.':
      'Nimm die Fahrgäste auf und umfahre die felsigen Landzungen.';
    const freight=n>=10&&n%2===0?missionFreight(((n-10)/2)%4,!!layout.via):freightOrders(n,difficulty,!!layout.via);
    return {name,count,start,...layout,bases,enemies,currents,difficulty,n,freight,text:freight?.orders[0].label?freight.orders[0].label+' nach B bringen, um die Sonderladung zu übernehmen.':freight?(freight.orders.some(item=>item.person)?'Bringe Kisten und Fahrgäste zu ihren Zielen. Plane den Laderaum!':'Bringe alle Kisten zu ihren Zielen. Plane den Laderaum!'):text};
  }
  for(let d=0;d<3;d++)for(let n=0;n<20;n++)levels.push(makeLevel(d,n));
  const keys = new Set();
  const courseStart=levels.length;
  const picker=$('#course');
  courses.forEach(([name],i)=>picker.add(new Option('Parcours '+(i+1)+' · '+name,i)));
  for(const [d,name] of difficultyNames.entries()){
    courses.forEach((_,i)=>levels.push(makeCourse(i,d,name)));
  }
  const missionStart=levels.length;
  for(let d=0;d<3;d++)missions.forEach(([name,box,goods,,n,light],id)=>{
    const l=makeLevel(d,n);
    const layout=harborLayout([11,13,15,17][id],d,()=>.15+.18*id);
    levels.push({...l,...layout,training:false,mapScale:1,start:[layout.pickup[0],layout.pickup[1]+42],
      name,mission:id,light,freight:missionFreight(id,!!layout.via),
      text:box+(id===3?' und Monteurin':'')+' nach B bringen und dort die Sonderladung übernehmen.'});
  });
  const destination=$('#destinations');
  function group(title,entries){
    const heading=document.createElement('h3');
    heading.textContent=title;destination.append(heading);
    for(const [value,name,detail] of entries){
      const button=document.createElement('button');
      button.type='button';button.textContent=name;
      const supportsAuto=value==='l0'||value==='l1';
      if(supportsAuto)button.insertAdjacentHTML('beforeend',' <span class="auto-badge">Demo</span>');
      if(detail){const small=document.createElement('small');small.textContent=detail;button.append(small);}
      button.onclick=()=>{
        picker.value=value;picker.onchange();destination.close();startScenario(supportsAuto&&window.confirm('Mit Autopilot starten? OK = Autopilot · Abbrechen = selbst fahren'));
      };
      destination.append(button);
    }
  }
  missions.forEach(([name],i)=>picker.add(new Option(name,'m'+i)));
  mapNames.forEach((name,i)=>picker.add(new Option((i+1)+' · '+name,'l'+i)));
  group('Einfache Einstiegslevel',[['l0','1 · Erste Fahrt','Freies Wasser, direkt zum Ziel'],['l1','2 · Weite Bucht','Große Karte mit wenigen Bojen'],['l2','3 · Bojenübung','Sanfter Slalom im freien Wasser']]);
  let harborChoice=null,marina=null,runTicket=null,newsTimeout;
  let speedChoice=null,speedRun=null;
  let raceTicket=null,raceFinish=null,raceCountdown=0,raceGreen=0;
  const raceLight=$('#race-start-light'),blockedRaceKeys=new Set();
  document.addEventListener('pointerdown',event=>{
    if(raceCountdown>0&&mode==='playing'&&event.target.closest?.('#game,.touch-controls')){event.preventDefault();event.stopImmediatePropagation();}
  },true);
  function showRaceLight(phase,label){
    raceLight.hidden=!phase;
    if(phase){raceLight.dataset.phase=phase;raceLight.querySelector('strong').textContent=label;}
  }
  function updateRaceStart(dt){
    if(raceCountdown>0){
      raceCountdown=Math.max(0,raceCountdown-dt);
      if(raceCountdown>2000)showRaceLight('red','3 · Bereitmachen');
      else if(raceCountdown>1000)showRaceLight('red','2 · Warten');
      else if(raceCountdown>0)showRaceLight('amber','1 · Achtung');
      else{
        releaseControls();$('.touch-controls').inert=false;
        showRaceLight('green','GRÜN · LOS!');raceGreen=1100;
        if(soundOn&&enableAudio())tone(880,.18,'sine',.07);
      }
      return true;
    }
    if(raceGreen>0){raceGreen=Math.max(0,raceGreen-dt);if(!raceGreen)showRaceLight(null);}
    return false;
  }
  const chooseSpeed=Speedboats.choose(destination,choice=>{
    harborChoice=null;speedChoice=choice;
    if(choice.difficulty!==undefined)selectedDifficulty=choice.difficulty;
    picker.value='l0';startScenario(choice.auto);
  },()=>selectedDifficulty);
  Mallorca.choose(destination,choice=>{
    speedChoice=null;harborChoice=choice;
    picker.value='l0';
    if(choice.mallorca&&!['2d','3d','3d-top'].includes(islandView)){islandDialog.showModal();return;}
    startScenario();
  });
  Marinas.choose(destination,()=>selectedDifficulty,choice=>{
    speedChoice=null;harborChoice=choice;selectedDifficulty=choice.difficulty;
    picker.value='l0';
    startScenario(choice.auto);
  });
  function fleetNews(text){
    const news=$('#fleet-news');
    news.textContent=text;news.hidden=false;
    clearTimeout(newsTimeout);
    newsTimeout=setTimeout(()=>news.hidden=true,6500);
  }
  async function awardFleet(ticket,number){
    try{
      const run=await ticket;
      if(!run)throw Error();
      const result=run.ticket?await Marinas.api({action:'win',level:number,ticket:run.ticket},run.name):run;
      fleetNews(Marinas.fleet.filter(t=>t[6]===number).map(t=>t[1]).join(' · ')+(result.added.length?' für '+run.name+' freigeschaltet!':' für '+run.name+' bereits verfügbar.'));
    }catch{fleetNews('Flottenserver nicht erreichbar · Freischaltung ausstehend');}
  }
  group('Hafentour',[['','Hafentour fortsetzen','Nächstes offenes Level · alternativ mit Levelcode']]);
  group('Sonderfahrten',missions.map(([name,box,goods,guest],i)=>['m'+i,name,box+' → '+goods+' · '+guest]));
  ['Weitere erste Fahrten','Manöver und Gefechte','Fracht und Handel','Außenhafen'].forEach((name,i)=>{
    const start=i*5;
    group(name,mapNames.slice(start,start+5).map((label,j)=>['l'+(start+j),(start+j+1)+' · '+label,Marinas.fleet.filter(t=>t[6]===start+j+1).map(t=>'⚓ '+t[1]).join(' · ')]).filter(([value])=>!['l0','l1','l2'].includes(value)));
  });
  group('Hindernisparcours',courses.map(([name],i)=>[String(i),name]));
  $('#go-to').onclick=()=>destination.showModal();
  picker.onchange=()=>{

    $('#level-code-input').value='';
    $('#overlay').classList.toggle('parcours',picker.value!=='');
  };
  $('#back-menu').onclick=()=>{
    harborChoice=marina=null;
    speedChoice=speedRun=null;raceCountdown=raceGreen=0;blockedRaceKeys.clear();$('.touch-controls').inert=false;showRaceLight(null);zoomMode=0;updateZoomButton();
    showTempo();
    pedestrian=null;transportAnimation=null;$('#game-frame').classList.remove('walking');
    $('#game-frame').classList.remove('in-port','in-speed','armed-port');
    picker.value='';
    picker.onchange();
    takeWheel();releaseControls();mode='title';transition=null;gpuActive=false;fps.hidden=true;syncFullscreen();
    setOverlay('WILLKOMMEN IM HAFEN','Hafen-Taxi','Dein Boot wartet schon. Nimm deine Fahrgäste am markierten Steg auf und bring sie sicher ans andere Ufer.','Leinen los',start,'⚓');
  };
  let levelIndex = 0, selectedDifficulty = 0, mode = 'title', time = 0, last = performance.now(), anim = 0, toastTimer = 0;
  let freight=[],cargoPlan=null;
  let passengerCount = 0, routeStage=0, lostPassengers=[], ship = {x:150,y:450,a:-.35,v:0,sway:0,energy:2,turbo:100,cannon:3,torpedo:2};
  const joystick = {x:0,y:0,pointerId:null};
  const coinReward=()=>(selectedDifficulty===2?30:20)+(!marina&&!speedRun?Math.max(0,level().n)*3:0);
  const repairCost=5,repairDuration=10,repairRequired=.75;
  let coins=CaptainProfile.balance().coins,totalPoints=CaptainProfile.balance().points,repairOffered=false,repairChallenge=null,repairAttempts=0,repairWon=false;
  let repairLevel=-1;
  const repairPrice=()=>repairCost*(repairAttempts?2:1);
  const specialAmmo={cannon:0,torpedo:0};
  try{const saved=JSON.parse(localStorage.getItem("harbor.specialAmmo")||"{}");for(const key of Object.keys(specialAmmo))if(Number.isSafeInteger(saved[key])&&saved[key]>=0)specialAmmo[key]=saved[key];}catch{}
  let enemyAttackReadyAt=0,lastAttackingEnemy=null;

  const repairDialog=$('#repair-dialog');
  const repairCanvas=$('#repair-track'),repairContext=repairCanvas.getContext('2d');
  const repairStick={x:0,y:0,pointerId:null};
  function ammoCount(name,special=name===weaponMode&&weaponSpecial){return special?specialAmmo[name]:(ship[name]||0);}
  function weaponLabel(name,special){const label=name==='cannon'?(special?'Panzergranate':'Kanone'):(special?'Schnelltorpedo':'Torpedo');return !special&&doubleWeapon(name)?(name==='cannon'?'Doppelkanone':'Doppeltorpedo'):label;}
  function saveAmmo(){try{localStorage.setItem("harbor.specialAmmo",JSON.stringify(specialAmmo));}catch{}}
  function takeSpecial(name){if(!specialAmmo[name])return false;specialAmmo[name]--;saveAmmo();return true;}
  function showCoins(){
    $('#coin-count').textContent=coins.toLocaleString('de-DE');
    $('#repair-coins').textContent=coins.toLocaleString('de-DE');
  }
  function changeCoins(delta){CaptainProfile.add(0,delta);}
  function changeScore(delta){score+=delta;CaptainProfile.add(delta,0);}
  window.addEventListener('captain-balance',event=>{
    coins=event.detail.coins;totalPoints=event.detail.points;showCoins();
    $('#score').textContent=String(totalPoints).padStart(4,'0');
  });
  let turboHeld=false,fireHeld=false,chargingAt=0,weaponMode='cannon',weaponSpecial=false,weaponAngle=0,score=0,boarding=null,transition=null,sinkingElapsed=0,enemies=[],projectiles=[],effects=[],wakeTrail=[];
  let soundOn = true, musicOn = true, audio = null, musicTimer = null,aimVisibleUntil=0;
  const level = () => levels[levelIndex];
  let waves, musicBus,engine,soundBus;
  let soundVolume=1,musicVolume=.18;
  const motorVolume={starter:1,idle:.8,sea:.4};
  let ignitionPending=false;
  try{const a=localStorage.getItem('harbor.soundVolume'),b=localStorage.getItem('harbor.musicVolume');if(a!==null)soundVolume=Math.max(0,Math.min(1,Number(a)||0));if(b!==null)musicVolume=Math.max(0,Math.min(1,Number(b)||0));}catch{}
  function enableAudio(){
    try{
      audio ||= new (window.AudioContext||window.webkitAudioContext)();
      if(audio.state==='suspended'||audio.state==='interrupted')audio.resume().catch(()=>{});
      if(!soundBus){soundBus=audio.createGain();soundBus.gain.value=soundVolume;soundBus.connect(audio.destination);}
      if(!waves){
        waves=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate);
        const samples=waves.getChannelData(0);
        for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
        musicBus=audio.createGain();
        musicBus.gain.value=0;
        musicBus.connect(audio.destination);
      }
      return true;
    }catch{return false;}
  }

  function voice(freq,duration,type,volume,end=freq,delay=0,bus=soundBus){
    const t=audio.currentTime+delay,osc=audio.createOscillator(),gain=audio.createGain();
    osc.type=type;
    osc.frequency.setValueAtTime(freq,t);
    osc.frequency.exponentialRampToValueAtTime(end,t+duration);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(volume,t+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(gain).connect(bus);
    osc.start(t);osc.stop(t+duration);
  }
  function tone(freq,duration=.11,type='triangle',volume=.035,end=freq){
    if(soundOn&&enableAudio())voice(freq,duration,type,volume,end);
  }
  function spray(hz,duration,volume,delay=0,bus=soundBus){
    const t=audio.currentTime+delay,noise=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
    noise.buffer=waves;
    filter.type='bandpass';filter.frequency.setValueAtTime(hz,t);
    filter.frequency.exponentialRampToValueAtTime(hz*.35,t+duration);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(volume,t+.014);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    noise.connect(filter).connect(gain).connect(bus);
    noise.start(t);noise.stop(t+duration);
  }
  let nightBus=null,nextCall=0,nightStep=0;
  function stopNight(){
    if(nightBus){
      nightBus.gain.setTargetAtTime(0,audio.currentTime,.015);
      nightBus=null;
    }
    nextCall=0;
    nightStep=0;
  }
  function coastalBirdCall(bus,volume=.005){
    const f=3500+Math.random()*700;
    for(let i=0;i<3;i++)for(let j=0;j<4;j++)
      voice(f,.055,'sine',volume,f*1.07,i*.55+j*.074,bus);
  }
  function harborHorn(bus,volume=.065,delay=0){
    // Reuse the game's original two-tone harbour greeting.
    for(const key of [50,57]){
      const hz=pitch(key);
      voice(hz,.76,'triangle',volume,hz,delay,bus);
    }
  }
  // Air horns have a finite attack and a pressure tail. Larger ships use lower, longer tones.
  function startPlayerHorn(){
    if(!soundOn||!enableAudio())return null;
    const type=speedRun?.type??marina?.speedboat??marina?.type;
    const meters=type?Marinas.dataFor(type)[0]:12;
    const size=Math.max(0,Math.min(1,Math.log2(meters/5)/4));
    const frequency=480-350*size;
    const now=audio.currentTime,output=audio.createGain(),filter=audio.createBiquadFilter();
    const volume=.065+.05*size,attack=.055+.085*size;
    output.gain.value=0;output.connect(soundBus);
    filter.type='lowpass';filter.frequency.value=2400-1250*size;filter.Q.value=.75;filter.connect(output);
    const tones=[1,1.255].map((ratio,i)=>{
      const tone=audio.createOscillator(),level=audio.createGain();
      tone.type='sawtooth';tone.frequency.setValueAtTime(frequency*ratio*.94,now);
      tone.frequency.exponentialRampToValueAtTime(frequency*ratio,now+attack);
      level.gain.value=i?.43:.7;tone.connect(level).connect(filter);tone.start();return tone;
    });
    const flutter=audio.createOscillator(),depth=audio.createGain();
    flutter.frequency.value=27-9*size;depth.gain.value=frequency*.008;
    flutter.connect(depth);for(const tone of tones)depth.connect(tone.frequency);flutter.start();
    output.gain.setTargetAtTime(volume,now,attack/3);
    return {
      warn(){output.gain.setTargetAtTime(volume*1.65,audio.currentTime,.12);},
      stop(){
        const t=audio.currentTime,tail=.21+.23*size;
        output.gain.cancelAndHoldAtTime?.(t);
        output.gain.setTargetAtTime(0,t,tail/5);
        for(const [i,tone] of tones.entries()){
          tone.frequency.cancelScheduledValues(t);
          tone.frequency.setTargetAtTime(frequency*(i?1.255:1)*.84,t,tail/3);
          tone.stop(t+tail);
        }
        flutter.stop(t+tail);
        setTimeout(()=>output.disconnect(),(tail+.1)*1000);
      }
    };
  }
  function isNightWater(){
    return activeDaylight().dark>.49;
  }
  function nightSounds(){
    if(!soundOn||mode!=='playing'||guide.open||transition||document.hidden||
       audio.state!=='running'||!isNightWater()){
      if(nightBus)stopNight();
      return;
    }
    const now=audio.currentTime;
    if(!nightBus){
      nightBus=audio.createGain();
      nightBus.connect(soundBus);
      nextCall=now+2;
    }
    if(now<nextCall)return;
    const l=level(),step=nightStep++%4;
    if(step===0){
      const pitch=360+Math.random()*65;
      for(const [delay,length,scale] of [[0,.45,1],[.55,.18,.94],[.82,.8,.89]]){
        const t=now+delay,f=pitch*scale,osc=audio.createOscillator(),gain=audio.createGain();
        osc.frequency.setValueAtTime(f*.86,t);
        osc.frequency.linearRampToValueAtTime(f,t+length*.23);
        osc.frequency.linearRampToValueAtTime(f*.81,t+length);
        gain.gain.setValueAtTime(0,t);
        gain.gain.linearRampToValueAtTime(.043,t+length*.22);
        gain.gain.linearRampToValueAtTime(0,t+length);
        osc.connect(gain).connect(nightBus);
        osc.start(t);osc.stop(t+length);
      }
    }else if(step===2&&!marina&&!speedRun&&l.mission===2){
      // Glass lanterns at the festival.
      [1046,1568,1318].forEach((f,i)=>{
        voice(f,1.3,'sine',.018,f,i*.32,nightBus);
        voice(f*2.7,.35,'sine',.004,f*2.7,i*.32,nightBus);
      });
    }else if(step===2&&!marina&&!speedRun&&l.n>=18){
      for(const f of [110,164,220])voice(f,1.9,'sine',.022,f*.98,0,nightBus);
    }else{
      coastalBirdCall(nightBus);
      spray(850,1.7,.026,.1,nightBus);
    }
    nextCall=now+4+Math.random()*4;
  }
  const vehicleVoices=new Map();
  function vehicleSoundVisible(vehicle){
    const factor=localZoomFactor();
    const halfW=W/(2*factor),halfH=H/(2*factor);
    const x=localZoomFactor()>1.001?cameraX:W/2,y=localZoomFactor()>1.001?cameraY:H/2;
    const radius=vehicle.kind?20:48;
    return Math.abs(vehicle.x-x)<halfW+radius&&Math.abs(vehicle.y-y)<halfH+radius;
  }
  // Idle and full-load firing frequencies, response time and engine family.
  const motorProfiles={
    mini:[83,292,.1,'outboard'],skiff:[35,119,.3,'diesel'],classic:[57,203,.17,'sport'],
    taxi:[42,132,.21,'diesel'],tug:[29,83,.39,'heavy'],ferry:[34,107,.36,'heavy'],
    liner:[27,88,.43,'heavy'],cruise:[24,70,.55,'heavy'],aurora:[30,97,.47,'heavy'],
    launch:[112,440,.17,'electric'],sail:[37,103,.29,'diesel'],rib:[65,263,.12,'outboard'],
    yacht:[43,159,.25,'diesel'],ocean:[39,151,.29,'diesel'],grande:[35,125,.34,'heavy'],
    sun100:[38,143,.32,'diesel'],pred65:[50,202,.18,'sport'],hawk55:[56,228,.16,'sport'],
    riva:[51,212,.16,'sport'],pershing:[48,196,.2,'sport'],princess:[46,178,.23,'diesel'],
    marauder:[65,310,.11,'sport'],shadow:[58,255,.13,'outboard'],liberty:[46,160,.21,'diesel'],
    pzero:[49,197,.17,'diesel'],l63:[47,225,.15,'sport'],
    wally:[61,244,.14,'outboard'],sport:[62,250,.13,'outboard'],offshore:[53,285,.12,'sport'],
    glider:[78,325,.16,'turbine'],patrol:[45,165,.23,'diesel'],ski:[78,310,.09,'outboard']
  };
  const harmonics={
    heavy:[.8,1,.62,.34,.42,.19,.27,.12,.08,.15,.07,.06],
    diesel:[1,.62,.34,.48,.19,.26,.1,.13,.06,.05],
    sport:[.87,.34,1,.22,.46,.15,.23,.09,.11],
    outboard:[1,.75,.22,.34,.13,.17,.07,.08],
    turbine:[1,.22,.08,.16,.03,.07],electric:[1,.12,.04,.025]
  };
  const motorWaves=new Map();
  function motorId(type){
    if(Array.isArray(type))return type[0];
    if(type?.special==='waterbike')return 'launch';
    if(type?.special==='hovercraft'||type?.special==='minijet'||type?.special==='standup')return 'ski';
    if(type?.yacht)return type.yacht;
    if(type?.jet)return 'ski';
    if(type?.armed)return type.armed==='assault'?'patrol':type.armed;
    if(type?.offshore)return 'offshore';
    if(type?.glider)return 'glider';
    return 'sport';
  }
  function createMotor(id,output){
    const profile=motorProfiles[id]??motorProfiles.taxi;
    const family=profile[3];
    if(!motorWaves.has(family)){
      const partials=Float32Array.from([0,...harmonics[family]]);
      motorWaves.set(family,audio.createPeriodicWave(new Float32Array(partials.length),partials));
    }
    const primary=audio.createOscillator(),secondary=audio.createOscillator();
    primary.setPeriodicWave(motorWaves.get(family));
    secondary.setPeriodicWave(motorWaves.get(family));
    const resonance=audio.createBiquadFilter(),layer=audio.createGain();
    resonance.type='lowpass';resonance.Q.value=.55;
    layer.gain.value=family==='electric'?.12:.42;
    primary.connect(resonance);secondary.connect(layer).connect(resonance);resonance.connect(output);
    const noise=audio.createBufferSource(),filter=audio.createBiquadFilter(),wash=audio.createGain();
    noise.buffer=waves;noise.loop=true;filter.type='bandpass';filter.Q.value=.65;
    noise.connect(filter).connect(wash).connect(output);
    primary.frequency.value=profile[0];
    secondary.frequency.value=profile[0];
    wash.gain.value=0;
    primary.start();secondary.start();noise.start(0,Math.random()*1.9);
    return {id,profile,primary,secondary,resonance,filter,wash,noise,
      stop(){primary.stop();secondary.stop();noise.stop();resonance.disconnect();wash.disconnect();}};
  }
  function tuneMotor(motor,rpm,load,now,reverse=false){
    const [idle,full,response,family]=motor.profile;
    const electric=family==='electric',heavy=family==='heavy';
    const flutter=(electric?.002:.011)*(Math.sin(now*13.7)+.4*Math.sin(now*31.1));
    const base=SportMotors.profiles[motor.id]?.hz??idle;
    const frequency=(base+(full-base)*rpm)*(1+flutter);
    motor.primary.frequency.setTargetAtTime(frequency,now,response);
    const ratio=electric?2.02:family==='turbine'?1.994:heavy?.504:1.012;
    motor.secondary.frequency.setTargetAtTime(frequency*ratio,now,response*1.14);
    motor.resonance.frequency.setTargetAtTime((heavy?270:470)+(heavy?550:1650)*load,now,.14);
    const intake=SportMotors.profiles[motor.id]?.air??0;
    motor.filter.frequency.setTargetAtTime(360+rpm*(1350+intake*850)+(reverse?430:0),now,.18);
    motor.wash.gain.setTargetAtTime((electric?.6:.26)+load*(1.15+intake),now,.12);
  }
  const motionSamples=new WeakMap();
  function trafficSpeed(boat){
    let sample=motionSamples.get(boat);
    if(!sample){
      sample={x:boat.x,y:boat.y,time:anim,speed:0};
      motionSamples.set(boat,sample);
    }
    const dt=anim-sample.time;
    if(dt>=90){
      sample.speed=Math.min(1,Math.hypot(boat.x-sample.x,boat.y-sample.y)*1000/dt/76);
      Object.assign(sample,{x:boat.x,y:boat.y,time:anim});
    }
    return sample.speed;
  }
  const maxVehicleVoices=10;
  function vehicleSounds(){
    const now=audio.currentTime;
    const active=soundOn&&mode==='playing'&&!guide.open&&!transition&&!document.hidden&&audio.state==='running';
    const vessels=marina?marina.traffic:speedRun?(speedRun.leader?[speedRun.leader]:[]):[...traffic,...enemies.filter(e=>e.alive)];
    const targets=[],listener=pedestrian??ship;
    if(active)for(const boat of vessels){
      const distance=Math.hypot(boat.x-listener.x,boat.y-listener.y);
      if(distance>1400&&!(headingView&&(marina||speedRun)&&Luxury.visible(boat.x,boat.y,35)))continue;
      const paddle=boat.kind==='canoe'||boat.kind==='swimmer';
      const speed=trafficSpeed(boat);
      if(!paddle&&speed<.025)continue;
      const inView=headingView&&(marina||speedRun)?Luxury.visible(boat.x,boat.y,35):vehicleSoundVisible(boat);
      if(!inView&&distance>850)continue;
      const attenuation=1/(1+Math.pow(distance/310,1.8));
      const rhythm=.38+.62*Math.pow(Math.max(0,Math.sin(anim*.008+boat.x*.04)),3);
      const volume=paddle?(boat.kind==='swimmer'?.004:.008)*rhythm:(.011+.018*speed);
      targets.push({boat,paddle,speed,volume:volume*attenuation});
    }
    targets.sort((a,b)=>b.volume-a.volume);
    targets.splice(maxVehicleVoices);
    // Free displaced voices before allocating replacements, even during heavy traffic.
    for(const [boat,voice] of vehicleVoices){
      if(targets.some(t=>t.boat===boat))continue;
      voice.water?.stop();voice.motor?.stop();
      voice.gain.disconnect();voice.pan?.disconnect();
      vehicleVoices.delete(boat);
    }
    const total=targets.reduce((sum,t)=>sum+t.volume,0);
    const mix=Math.min(1,.048/Math.max(.001,total));
    for(const {boat,paddle,speed,volume} of targets){
      let voice=vehicleVoices.get(boat);
      if(!voice){
        const gain=audio.createGain(),pan=audio.createStereoPanner?.();
        gain.gain.value=0;
        if(pan)gain.connect(pan).connect(soundBus);else gain.connect(soundBus);
        voice={gain,pan};
        if(paddle){
          const water=audio.createBufferSource(),filter=audio.createBiquadFilter();
          water.buffer=waves;water.loop=true;filter.type='bandpass';filter.frequency.value=1250;
          water.connect(filter).connect(gain);water.start();voice.water=water;
        }else{
          const id=marina?motorId(boat.speedboat??boat.type):speedRun?'offshore':boat.kind==='ski'?'ski':boat.kind?'sport':'patrol';
          voice.motor=createMotor(id,gain);
        }
        vehicleVoices.set(boat,voice);
      }
      voice.lastSeen=now;
      voice.gain.gain.setTargetAtTime(volume*mix,now,.13);
      if(voice.motor)tuneMotor(voice.motor,speed,speed,now);
      if(voice.pan){
        const angle=pedestrian?0:headingAngle();
        const lateral=(boat.x-listener.x)*Math.cos(angle)-(boat.y-listener.y)*Math.sin(angle);
        voice.pan.pan.setTargetAtTime(Math.max(-.85,Math.min(.85,lateral/250)),now,.15);
      }
    }

  }
  // Position-aware ambience using the project's existing live motor/water audio engine.
  let coastalAudio=null;
  function closestShore(){
    let best={distance:Infinity,x:ship.x,y:ship.y};
    function segment(a,b){
      const dx=b[0]-a[0],dy=b[1]-a[1];
      const ratio=Math.max(0,Math.min(1,((ship.x-a[0])*dx+(ship.y-a[1])*dy)/Math.max(1,dx*dx+dy*dy)));
      const x=a[0]+ratio*dx,y=a[1]+ratio*dy,distance=Math.hypot(x-ship.x,y-ship.y);
      if(distance<best.distance)best={distance,x,y};
    }
    const paths=marina?.shorelines??speedRun?.shorelines??level().shores.map(bank=>bank.points);
    for(const points of paths){
      if(points.length<2)continue;
      for(let i=1;i<points.length;i++)segment(points[i-1],points[i]);
      if(marina||speedRun)segment(points.at(-1),points[0]);
    }
    if(speedRun?.shoreBank){
      for(const side of [-1,1]){
        for(let x=ship.x-240;x<ship.x+240;x+=48){
          segment([x,speedRun.shoreBank(x,side)],[x+48,speedRun.shoreBank(x+48,side)]);
        }
      }
    }
    return best;
  }
  function coastalPan(x,y){
    const a=headingAngle(),dx=x-ship.x,dy=y-ship.y;
    return Math.max(-.8,Math.min(.8,(dx*Math.cos(a)-dy*Math.sin(a))/420));
  }
  function createCoastalAudio(){
    const bus=audio.createGain();bus.gain.value=0;bus.connect(soundBus);
    const seaBus=audio.createGain();seaBus.gain.value=motorVolume.sea;seaBus.connect(bus);
    function noiseLayer(frequency,output=bus){
      const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
      const panner=audio.createStereoPanner?.();
      source.buffer=waves;source.loop=true;filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.45;
      gain.gain.value=0;source.connect(filter).connect(gain);
      if(panner)gain.connect(panner).connect(output);else gain.connect(output);
      source.start(0,Math.random()*1.8);
      return {gain,filter,panner};
    }
    return {bus,seaBus,surf:noiseLayer(850,seaBus),wind:noiseLayer(340),rain:noiseLayer(4200),next:0,nextBird:0,nextHorn:0,nextSwash:0,
      encounters:new WeakMap(),scene:null,active:false};
  }
  function ambientEvent(bus,x,y,play,duration){
    const gain=audio.createGain(),pan=audio.createStereoPanner?.();
    if(pan){pan.pan.value=coastalPan(x,y);gain.connect(pan).connect(bus);}
    else gain.connect(bus);
    play(gain);
    setTimeout(()=>{gain.disconnect();pan?.disconnect();},duration*1000+200);
  }
  function coastalSounds(){
    const now=audio.currentTime;
    const active=soundOn&&mode==='playing'&&!guide.open&&!transition&&!document.hidden&&audio.state==='running';
    if(!active){
      if(coastalAudio?.active){coastalAudio.bus.gain.setTargetAtTime(0,now,.08);coastalAudio.active=false;}
      return;
    }
    const scene=marina??speedRun??level();
    coastalAudio??=createCoastalAudio();
    const ambient=coastalAudio;
    if(!ambient.active){ambient.bus.gain.setTargetAtTime(1,now,.35);ambient.active=true;}
    if(ambient.scene!==scene){
      ambient.scene=scene;ambient.next=0;ambient.nextBird=now+1.5+Math.random()*3;
      ambient.nextHorn=now+2;ambient.nextSwash=now+1;ambient.encounters=new WeakMap();
    }
    if(now<ambient.next)return;
    ambient.next=now+.16;
    const shore=closestShore(),coast=1/(1+Math.pow(shore.distance/170,2));
    const sheltered=marina&&!marina.practice&&marina.name!=='Mallorca'?.56:1;
    const swell=.65+.23*Math.sin(now*1.32)+.12*Math.sin(now*.81+1.8);
    const weather=marina?.weather,rough=ship.weatherRough??0;
    ambient.surf.gain.gain.setTargetAtTime((.011+.14*coast)*swell*sheltered+(weather?rough*.055:0),now,.28);
    ambient.surf.filter.frequency.setTargetAtTime(610+460*coast+180*swell,now,.24);
    ambient.surf.panner?.pan.setTargetAtTime(coastalPan(shore.x,shore.y)*coast,now,.22);
    const speed=Math.min(1,Math.hypot(ship.v,ship.sway)/normalTopSpeed());
    const wind=weather?Math.hypot(weather.windX,weather.windY)/38:0;
    ambient.wind.gain.gain.setTargetAtTime((.018+.022*speed+.008*Math.sin(now*.37))*(1-.5*coast)+wind*.075,now,.4);
    ambient.rain.gain.gain.setTargetAtTime((weather?.rain??0)*.10,now,.3);
    ambient.rain.filter.frequency.setTargetAtTime(3700+Math.sin(now*1.7)*480,now,.4);
    if(now>=ambient.nextSwash){
      ambient.nextSwash=now+3+Math.random()*4;
      if(coast>.16){
        ambientEvent(ambient.seaBus,shore.x,shore.y,bus=>spray(850,1.7,.026*coast*sheltered,.1,bus),2);
      }
    }
    if(now>=ambient.nextBird){
      const sunshine=weather?.sunshine??0;
      ambient.nextBird=now+(sunshine>.45?4:8)+Math.random()*(sunshine>.45?7:13);
      if(!isNightWater()&&(coast>.12||sunshine>.45)){
        ambientEvent(ambient.bus,shore.x,shore.y,bus=>coastalBirdCall(bus,.006*Math.min(1,coast+.2+sunshine*.5)),2);
      }
    }
    const boats=marina?marina.traffic:speedRun?(speedRun.leader?[speedRun.leader]:[]):traffic;
    for(const boat of boats){
      if(boat.kind==='canoe'||boat.kind==='swimmer')continue;
      const distance=Math.hypot(boat.x-ship.x,boat.y-ship.y);
      const wasNear=ambient.encounters.get(boat)??false;
      if(distance>360){ambient.encounters.set(boat,false);continue;}
      if(distance>260||trafficSpeed(boat)<.06||wasNear)continue;
      ambient.encounters.set(boat,true);
      if(now<ambient.nextHorn||Math.random()>.45)continue;
      ambient.nextHorn=now+14+Math.random()*12;
      ambientEvent(ambient.bus,boat.x,boat.y,bus=>harborHorn(bus,.028/(1+distance/180)),1.2);
    }
  }
  let audioPlaybackFailed=false;
  function engineSound(){
    if(audioPlaybackFailed||!audio)return;
    try{
      updateEngineSound();
    }catch(error){
      reportAudioFailure(error);
    }
  }
  function reportAudioFailure(error){
    audioPlaybackFailed=true;
    console.error('Audio-Wiedergabe unterbrochen:',error);
    message('Ton nicht verfügbar. Die Fahrt läuft weiter.',4000);
  }
  // Relative engine size for the sound mix, including multi-engine sports boats.
  const motorSize={mini:.08,ski:.12,rib:.27,classic:.26,skiff:.21,liberty:.32,sport:.37,
    shadow:.68,offshore:.77,marauder:1,l63:1,pershing:.96,pred65:.86,hawk55:.77,
    riva:.55,princess:.69,wally:.81,pzero:.62,patrol:.74,yacht:.68,ocean:.88,
    grande:.94,sun100:.92,tug:.82,ferry:.86,liner:.95,cruise:1,aurora:1};
  function sportTake(id,kind,output){
    const {data,ready}=SportMotors.render(id,kind);
    const clip=audio.createBuffer(1,data.length,SportMotors.rate);
    clip.getChannelData(0).set(data);
    const source=audio.createBufferSource();
    source.buffer=clip;source.loop=kind==='idle';
    source.connect(output);source.start();
    return {source,ready};
  }
  function igniteMotor(state){
    const {starter,motor,size}=state;
    if(SportMotors.profiles[motor.id])return sportTake(motor.id,'start',starter).ready;
    const [idle,,,family]=motor.profile;
    if(family==='electric'||family==='turbine'){
      voice(125,.58,'sine',.032,idle*3,0,starter);
      spray(1750,.65,.065,0,starter);
      return .45;
    }
    const crank=.33+.73*size,weight=.65+.65*size;
    // Solenoid, accelerating compression strokes, then a short flare as the engine catches.
    spray(2600,.09,.16,0,starter);
    voice(165,.14,'triangle',.065,63,0,starter);
    voice(280-size*110,crank,'triangle',.038,530-size*220,.045,starter);
    const strokes=Math.round(3+size*5);
    for(let i=0;i<strokes;i++){
      const phase=i/strokes,delay=.04+crank*phase*(1.34-.34*phase);
      voice(idle*(2+phase),.14,'triangle',weight*(.042+.03*phase),idle*.85,delay,starter);
      spray(1250-size*580,.12,.17*weight,delay,starter);
    }
    const catchAt=crank+.04;
    spray(830-size*370,.75,.32*weight,catchAt,starter);
    voice(idle*3,.56,'sine',.15*weight,idle*.84,catchAt,starter);
    const rev=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+catchAt;
    rev.setPeriodicWave(motorWaves.get(family));
    rev.frequency.setValueAtTime(idle*.75,t);
    rev.frequency.exponentialRampToValueAtTime(idle*(family==='sport'?2.65:1.9),t+.17);
    rev.frequency.exponentialRampToValueAtTime(idle,t+.86);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.116*weight,t+.065);
    gain.gain.exponentialRampToValueAtTime(.001,t+1.12);
    rev.connect(gain).connect(starter);rev.start(t);rev.stop(t+1.13);
    return catchAt+.25;
  }

  function exhaustLoop(motor,size,output){
    if(SportMotors.profiles[motor.id])return sportTake(motor.id,'idle',output).source;
    const [idle,,,family]=motor.profile;
    if(family==='electric'||family==='turbine')return null;
    const sport=family==='sport'||['wally','shadow'].includes(motor.id);
    // Uneven firing intervals and two resonances give each exhaust bank its own pulse.
    const spacing=sport?[.68,1.32,.93,1.07,1.25,.75,1,1]:[1,.94,1.08,.98];
    const rate=24000,seconds=4,buffer=audio.createBuffer(1,rate*seconds,rate);
    const data=buffer.getChannelData(0);
    const cycles=Math.round(seconds*(sport?12-size*3:idle*.28)/spacing.length);
    const interval=data.length/(cycles*spacing.length);
    let cursor=0;
    for(let i=0;i<cycles*spacing.length;i++){
      const start=Math.round(cursor),force=(.74+Math.random()*.26)*(i%2?.78:1);
      const base=(sport?88-size*39:idle*1.35)*(1+Math.random()*.09);
      let phase=0,noise=0;
      for(let j=0;j<rate*.22;j++){
        const t=j/rate;
        phase+=Math.PI*2*base*(1+.88*Math.exp(-t*47))/rate;
        noise=.76*noise+.24*(Math.random()*2-1);
        const body=Math.sin(phase)+.43*Math.sin(phase*2.08)+.23*Math.sin(phase*3.1);
        const envelope=(1-Math.exp(-t*750))*Math.exp(-t*(sport?27:38));
        data[(start+j)%data.length]+=force*envelope*(body+noise*1.4);
      }
      cursor+=interval*spacing[i%spacing.length]*(1+.045*Math.sin(i*2.1));
    }
    const source=audio.createBufferSource();
    source.buffer=buffer;source.loop=true;source.connect(output);source.start();
    return source;
  }
  function driveMotor(state,now,speed,load){
    const [idle,,response,family]=state.motor.profile;
    const demand=Math.max(ship.propellerDrive??ship.thrust,Math.abs(ship.sideJet),Math.abs(ship.bowJet),Math.abs(ship.sternJet));
    const engaged=!ship.anchor&&demand>(state.engaged?.015:.045);
    if(engaged&&!state.engaged&&now-state.shifted>.32){
      state.shifted=now;
      if(family!=='electric')voice(idle*2.7,.15,'sine',.014,idle,0,state.effects);
      spray(970,.35+response,.09,0,state.effects);
    }else if(!engaged&&state.engaged)spray(610,.45+response,.075,0,state.effects);
    state.engaged=engaged;
    const surge=engaged?.18*Math.exp(-(now-state.shifted)/(.18+response)):0;
    const rpm=Math.min(1.36,.42*speed+.58*load+surge+(ship.turboing?.13:0));
    tuneMotor(state.motor,rpm,load,now,ship.v<-.05);
    const power=Math.min(1,Math.max(speed*6,load*4,engaged?.15:0));
    const settle=Math.min(1,Math.max(0,(now-state.readyAt)*4));
    const idleMix=(1-power)*settle*motorVolume.idle;
    const volume=(.009+.031*load+.012*speed+surge*.045+(ship.turboing?.012:0))*(family==='electric'?.48:1);
    const profile=SportMotors.profiles[state.motor.id];
    state.gain.gain.setTargetAtTime(profile&&now<state.readyAt?0:volume*(power+idleMix),now,.065);
    state.starter.gain.setTargetAtTime(motorVolume.starter,now,.025);
    if(state.exhaust){
      if(profile){
        const resting=power<.08&&now>state.readyAt;
        if(!resting)state.nextPop=null;
        else if(profile.pop){
          state.nextPop??=now+4+Math.random()*12/profile.pop;
          if(now>=state.nextPop){
            sportTake(state.motor.id,'pop',state.idle);
            state.nextPop=null;state.dip=now;
          }
        }
        const dip=state.dip===undefined?0:Math.exp(-(now-state.dip)*6);
        const drift=.013*Math.sin(now*2.7)+.008*Math.sin(now*4.11);
        state.idle.gain.setTargetAtTime(idleMix*(.67+.27*state.size)*(1-.24*dip),now,.06);
        state.exhaust.playbackRate.setTargetAtTime(1+.26*power+drift-.078*dip,now,.085);
        return;
      }
      const sport=family==='sport'||['shadow','wally'].includes(state.motor.id);
      state.idle.gain.setTargetAtTime(idleMix*(sport?.061:.027)*(.68+state.size),now,.075);
      state.exhaust.playbackRate.setTargetAtTime(1+.2*power+.018*Math.sin(now*3.2),now,.12);
    }
  }
  function fadeEngine(state,now){
    state.nextPop=null;
    for(const node of [state.gain,state.effects,state.idle,state.starter])node.gain.setTargetAtTime(0,now,.025);
  }
  function updateEngineSound(){
    nightSounds();
    vehicleSounds();
    coastalSounds();
    torpedoSounds();
    const now=audio.currentTime;
    const active=soundOn&&mode==='playing'&&!guide.open&&(!transition||transition.sailing)&&!boarding&&!pedestrian&&!document.hidden;
    if(!active){
      if(!soundOn)ignitionPending=false;
      if(engine)fadeEngine(engine,now);
      return;
    }
    const type=speedRun?.type??marina?.speedboat??marina?.type;
    const id=type?motorId(type):ship.sport?'sport':level().n>=7?'patrol':level().n>=3?'ferry':'taxi';
    const stopped=transportAnimation?.disembark||!engineHasFuel();
    if(stopped){
      if(engine&&!engine.stopped){
        fadeEngine(engine,now);
        engine.stopped=true;
        if(engine.owner===ship&&motorVolume.starter&&SportMotors.profiles[id]){
          const tail=audio.createGain();tail.gain.value=motorVolume.starter;tail.connect(soundBus);
          sportTake(id,'stop',tail).source.onended=()=>tail.disconnect();
        }
      }
      return;
    }
    if(engine?.stopped&&engine.owner===ship)ignitionPending=true;
    if(ignitionPending||engine?.motor.id!==id||engine.owner!==ship){
      const previous=engine;
      if(previous){
        fadeEngine(previous,now);
        setTimeout(()=>{
          previous.motor.stop();previous.exhaust?.stop();
          for(const node of [previous.gain,previous.effects,previous.idle,previous.starter])node.disconnect();
        },200);
      }
      const channel=volume=>{
        const node=audio.createGain();node.gain.value=volume;node.connect(soundBus);return node;
      };
      const gain=channel(0),idle=channel(0),motor=createMotor(id,gain),size=motorSize[id]??.46;
      engine={owner:ship,gain,idle,motor,size,effects:channel(1),starter:channel(motorVolume.starter),
        exhaust:exhaustLoop(motor,size,idle),engaged:false,shifted:-10,readyAt:now};
      if(ignitionPending&&motorVolume.starter>0){
        const delay=igniteMotor(engine);
        engine.readyAt=audio.currentTime+delay;
      }
      ignitionPending=false;
    }
    const speed=Math.min(1.5,Math.abs(ship.v)/normalTopSpeed());
    const load=Math.min(1,ship.thrust+.45*Math.abs(ship.sideJet)+.35*Math.abs(ship.bowJet));
    engine.effects.gain.setTargetAtTime(1,now,.02);
    driveMotor(engine,now,speed,load);
  }

  const musicTracks=new Map();
  let musicMood=null,musicTrack=null,musicRequest=0,musicWorld=null,dangerUntil=0,stormMusic=false;
  const pitch=n=>440*2**((n-69)/12);
  let openingBus=null,firstDeparture=true,introPlayed=false,introPending=true,introDelay=null;
  function startBackgroundAfterIntro(){
    clearTimeout(introDelay);
    introDelay=setTimeout(()=>{introPending=false;if(musicOn&&enableAudio()){musicBus.gain.setTargetAtTime(.52*musicVolume,audio.currentTime,.4);musicNote();clearInterval(musicTimer);musicTimer=setInterval(musicNote,350);}},2000);
  }
  function fadeOpening(){
    if(!openingBus)return;
    const bus=openingBus;
    openingBus=null;
    bus.gain.cancelAndHoldAtTime?.(audio.currentTime);
    bus.gain.cancelScheduledValues(audio.currentTime+.001);
    bus.gain.setTargetAtTime(0,audio.currentTime,.018);
    setTimeout(()=>bus.disconnect(),140);
  }
  function sonar(bus){
    if(!soundOn||!enableAudio())return;
    const target=bus||soundBus;
    // A clear ping, a brief upper partial and two softer returns.
    voice(990,.68,'sine',.105,975,0,target);
    voice(1980,.14,'sine',.018,1950,0,target);
    voice(982,.53,'sine',.038,970,.29,target);
    voice(978,.45,'sine',.016,966,.55,target);
  }
  const fanfare=new Audio('./fanfare.mp3');
  fanfare.preload='auto';
  let fanfareSource;
  let fanfareBus=null;
  function scheduleFanfareOutro(){
    if(!fanfareBus||openingBus!==fanfareBus||!Number.isFinite(fanfare.duration))return;
    const gain=fanfareBus.gain,now=audio.currentTime;
    const remaining=Math.max(0,fanfare.duration-fanfare.currentTime);
    const fade=Math.min(1.8,fanfare.duration*.35);
    const level=.46*Math.min(1,remaining/fade);
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(level,now);
    gain.setValueAtTime(level,now+Math.max(0,remaining-fade));
    gain.linearRampToValueAtTime(0,now+remaining);
  }
  fanfare.addEventListener('ended',()=>{if(introPending)startBackgroundAfterIntro();});
  fanfare.addEventListener('playing',scheduleFanfareOutro);
  fanfare.addEventListener('seeked',scheduleFanfareOutro);
  fanfare.addEventListener('durationchange',scheduleFanfareOutro);
  function openingSound(departure){
    if(audioPlaybackFailed)return;
    try{ playOpeningSound(departure); }catch(error){ reportAudioFailure(error); }
  }
  function playOpeningSound(departure){
    fadeOpening();
    if(!soundOn||!enableAudio())return;
    const bus=openingBus=audio.createGain();
    bus.connect(soundBus);
    if(!departure){
      fanfareSource??=audio.createMediaElementSource(fanfare);
      fanfareSource.disconnect();fanfareSource.connect(bus);
      fanfareBus=bus;
      bus.gain.value=.46;
      fanfare.currentTime=0;
      fanfare.play().catch(()=>{introPlayed=false;});
      return;
    }
    const leadIn=introPlayed?0:1;
    if(leadIn)sonar(bus);
    const note=(key,start,length,volume,type='sine')=>{
      const hz=pitch(key);
      voice(hz,length,type,volume,hz,leadIn+start,bus);
    };
    if(departure){
      // A low two-tone harbor horn followed by a rising brass call.
      harborHorn(bus,.065,leadIn);
      [62,66,69,74].forEach((key,i)=>note(key,.28+i*.15,i===3?.85:.35,.068,'triangle'));
      spray(2200,1.35,.105,leadIn+.18,bus);
      return;
    }
  }
  function tryIntro(){
    if(introPlayed||!firstDeparture||mode!=='title'||!soundOn||document.hidden)return;
    if(audio?.state!=='running')return;
    introPlayed=true;
    openingSound(false);
  }
  function unlockIntro(event){
    if(introPlayed||!firstDeparture||!soundOn||event.target.closest?.('#sound-toggle,#music-toggle,#primary-button,#start-full'))return;
    if(enableAudio())tryIntro();
  }
  function initIntro(){
    if(enableAudio()){
      audio.addEventListener('statechange',tryIntro);
      tryIntro();
    }
    for(const name of ['pointerdown','pointerup','keydown','click']){
      window.addEventListener(name,unlockIntro,true);
    }
    document.addEventListener('visibilitychange',tryIntro);
  }
  function desiredMusic(){
    if(mode==='title'){dangerUntil=0;musicWorld=null;return 'harbor';}
    if(mode==='paused')return musicMood??(speedRun?'speed':marina?.name==='Mallorca'?'mallorca':'harbor');
    const world=marina??speedRun??level();
    if(world!==musicWorld){musicWorld=world;dangerUntil=0;stormMusic=false;}
    const thunder=marina?.weather?.thunder??(marina?.connected?mallorcaWeather.thunder:0);
    stormMusic=thunder>(stormMusic?.20:.35);
    if(stormMusic)return 'combat';
    if(mode==='repair-play'||mode==='sinking')return 'combat';
    const now=audio.currentTime;
    if(mode==='playing'){
      const combat=!marina&&!speedRun&&[...enemies,...level().bases].some(e=>e.alive&&Math.hypot(e.x-ship.x,e.y-ship.y)<260);
      if(combat||fireHeld&&weaponAvailable('cannon'))dangerUntil=now+7;
      if(now<dangerUntil)return 'combat';
    }
    if(speedRun)return 'speed';
    if(marina?.name==='Mallorca')return 'mallorca';
    return 'harbor';
  }
  function getMusicTrack(mood){
    if(!musicTracks.has(mood)){
      const player=new Audio('./assets/music/'+mood+'.mp3');
      player.preload='none';player.loop=true;
      const gain=audio.createGain();gain.gain.value=0;
      const source=audio.createMediaElementSource(player);source.connect(gain).connect(musicBus);
      musicTracks.set(mood,{player,gain,source,pauseTimer:null});
    }
    return musicTracks.get(mood);
  }
  function fadeTrack(track,volume){
    const now=audio.currentTime,gain=track.gain.gain;
    if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(now);
    else gain.cancelScheduledValues(now);
    gain.setTargetAtTime(volume,now,.30);
  }
  function retireMusicTrack(track){
    clearTimeout(track.pauseTimer);fadeTrack(track,0);
    track.pauseTimer=setTimeout(()=>{if(musicTrack!==track)track.player.pause();},1500);
  }
  function resetMusic(){
    musicRequest++;musicMood=null;musicTrack=null;
    for(const track of musicTracks.values()){
      clearTimeout(track.pauseTimer);
      track.player.pause();
      track.player.removeAttribute('src');
      track.player.load();
      track.source.disconnect();track.gain.disconnect();
    }
    musicTracks.clear();
  }
  function stopMusic(){
    musicRequest++;musicMood=null;musicTrack=null;
    for(const track of musicTracks.values())retireMusicTrack(track);
  }
  async function musicNote(){
    if(!musicOn||introPending||audio.state!=='running')return;
    const mood=desiredMusic();
    if(mood===musicMood&&(!musicTrack||!musicTrack.player.paused))return;
    const request=++musicRequest;musicMood=mood;
    try{
      const track=getMusicTrack(mood);
      clearTimeout(track.pauseTimer);
      await track.player.play();
      if(!musicOn||request!==musicRequest){
        if(musicTrack!==track&&musicMood!==mood)retireMusicTrack(track);
        return;
      }
      if(musicTrack&&musicTrack!==track)retireMusicTrack(musicTrack);
      musicTrack=track;fadeTrack(track,1);
    }catch(error){
      if(request===musicRequest&&musicOn){
        musicMood=null;
        console.warn('Spielmusik konnte nicht gestartet werden:',error);
        if(!musicTrack)message('Musik konnte nicht geladen werden. Musik aus- und wieder einschalten.');
      }
    }
  }
  function recoverAudio(){
    if(document.hidden||!audio||(!soundOn&&!musicOn))return;
    if(audio.state==='suspended'||audio.state==='interrupted'){
      audio.resume().then(()=>{if(musicOn)musicNote();}).catch(()=>{});
    }else if(audio.state==='running'&&musicOn)musicNote();
  }
  document.addEventListener('visibilitychange',recoverAudio);
  window.addEventListener('pageshow',recoverAudio);
  window.addEventListener('focus',recoverAudio);
  window.addEventListener('pointerdown',recoverAudio,true);
  window.addEventListener('keydown',recoverAudio,true);
  function jingle(kind='success'){
    if(!soundOn||!enableAudio())return;
    switch(kind){
      case 'load':
        spray(850,.25,.07);
        voice(185,.17,'triangle',.065,95,.04);
        voice(520,.26,'sine',.055,700,.16);break;
      case 'unload':
        spray(1100,.22,.07);
        voice(740,.2,'sine',.056,490,.03);
        voice(145,.22,'triangle',.08,70,.18);break;
      case 'arrival':
        [392,494,587,784,988,1175].forEach((n,i)=>{
          voice(n,.5,'triangle',.085,n,.12*i);
          voice(n/2,.67,'sine',.055,n/2,.12*i);
        });
        spray(2600,.55,.09,.62);break;
      case 'cannon': voice(175,.68,'triangle',.21,36);spray(1250,.55,.42);spray(280,.95,.32,.045);break;
      case 'splash': spray(4100,.68,.26);spray(1450,.73,.19,.1);
        for(let i=0;i<5;i++)voice(280+i*80,.12,'sine',.025,590+i*140,.08*i);
        break;
      case 'impact': case 'hit': voice(150,.55,'triangle',.17,38);spray(770,.62,.34);voice(370,.29,'sine',.048,140,.04);break;
      case 'bump': voice(136,.19,'triangle',.082,69);spray(400,.14,.12);break;
      case 'alarm': voice(392,.41,'triangle',.065,494);voice(523,.45,'triangle',.067,698,.26);break;
      default: (kind==='win'?[523,659,784,1047]:[660,880]).forEach((n,i)=>voice(n,.41,'sine',.05,n,.105*i));
    }
  }
  function message(text,duration=2100){const el=$('#toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),duration);$('#status-message').textContent=text;}
  function levelCode(l){return `HT-${['E','G','P'][l.difficulty]}-${String(l.n+1).padStart(2,'0')}`;}
  function difficultyLevelIndex(l,d){
    if(l.mission!==undefined)return missionStart+d*missions.length+l.mission;
    if(l.course!==undefined)return courseStart+d*courses.length+l.course;
    return d*20+l.n;
  }
  function syncDifficulty(){
    $('#game-difficulty').textContent=difficultyNames[selectedDifficulty];
    document.querySelectorAll('[data-game-difficulty]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.gameDifficulty)===selectedDifficulty)));
    document.querySelectorAll('[data-difficulty]').forEach(b=>b.classList.toggle('selected',Number(b.dataset.difficulty)===selectedDifficulty));
  }
  const upgrades=[{level:5,title:'Deckkanone',icon:'◉',copy:'Kugel laden, Zielrichtung wählen und mit gehaltener Taste die Schusskraft dosieren.'},{level:8,title:'Torpedos & Gegner',icon:'◈',copy:'Torpedos fliegen direkt in die gewählte Richtung. Gegnerboote tauchen im Hafen auf.'},{level:10,title:'Gezeitenströmung',icon:'≋',copy:'In Teilen des Hafens ziehen sanfte Strömungen dein Boot sichtbar mit.'},{level:11,title:'Frachtaufträge',icon:'▧',copy:'Kisten und Fahrgäste brauchen Ladeplätze. Plane Lieferungen und wähle, welche Ladung zuerst mitfährt.'},{level:12,title:'Gegnerisches Feuer',icon:'⌖',copy:'Gegner nehmen dich sichtbar ins Visier und eröffnen nach einer Warnphase das Feuer.'},{level:14,title:'Feindtorpedos',icon:'➤',copy:'Nach zwei Kanonenschüssen wechseln Gegner auf Torpedos.'},{level:15,title:'Schwerer Torpedo',icon:'➤',copy:'Eine breitere, wirkungsvollere Torpedoausführung kommt in die Rohre.'},{level:16,title:'Angriffswellen',icon:'✦',copy:'Mehr Gegner patrouillieren und richten ihre Angriffe schneller auf dein Boot.'}];
  function updateStartButton(){
    if(!$('#overlay').classList.contains('welcome'))return;
    const levels=CaptainProfile.progress().levels??{};
    const completed=Object.keys(levels).some(key=>key.startsWith(selectedDifficulty+':')&&levels[key]);
    const next=Array.from({length:20},(_,i)=>i).find(i=>!levels[selectedDifficulty+':'+i]);
    $('#primary-button').innerHTML=(completed?'Level '+((next??0)+1):'Leinen los!')+' <span aria-hidden="true">⛶</span>';
  }
  function setOverlay(kicker,title,copy,button,action,stamp='⚓'){$('#replay-level').hidden=true;$('#race-result-ranking').hidden=true;$('#race-result-list').replaceChildren();const welcome=kicker==='WILLKOMMEN IM HAFEN';$('#overlay').classList.toggle('welcome',welcome);$('#overlay-kicker').textContent=kicker;$('#overlay-title').textContent=title;$('#overlay-copy').textContent=copy;$('#primary-button').innerHTML=button+' <span>→</span>';$('#overlay-stamp').textContent=stamp;$('#primary-button').onclick=welcome?()=>{if(!document.fullscreenElement&&!document.body.classList.contains('fullscreen-fallback'))toggleFullscreen();start();}:action;if(welcome)updateStartButton();$('#difficulty-picker').classList.toggle('hidden',!welcome);$('.code-entry').classList.toggle('visible',welcome);$('#code-feedback').classList.toggle('visible',welcome);$('#overlay').classList.remove('hidden');}
  function updateUpgradePanel(){
    if(level().course!==undefined){
      $('#upgrade-emblem').textContent='⚓';
      $('#upgrade-title').textContent='Küstenparcours';
      $('#upgrade-copy').textContent='Fahre zwischen den Bojen und Felsen hindurch. Lege an jedem Steg langsam an.';
      $('#upgrade-when').textContent='A → B → C';
      $('#upgrade-progress').style.width=(routeStage*100/3)+'%';
      $('#upgrade-foot').textContent='Freie Streckenwahl im Pausenmenü';
      return;
    }
    const current=level().n+1,next=upgrades.find(u=>u.level>current);if(!next){$('#upgrade-emblem').textContent='✓';$('#upgrade-title').textContent='Alles an Bord';$('#upgrade-copy').textContent='Alle Ausrüstungsstufen sind freigeschaltet. Jetzt zählen Kurs und Trefferquote.';$('#upgrade-when').textContent='ALLE SYSTEME FREI';$('#upgrade-progress').style.width='100%';$('#upgrade-foot').textContent='Kapitänsstufe erreicht';return;}const distance=next.level-current;$('#upgrade-emblem').textContent=next.icon;$('#upgrade-title').textContent=next.title;$('#upgrade-copy').textContent=next.copy;$('#upgrade-when').textContent=distance===1?`ALS NÄCHSTES · LEVEL ${next.level}`:`NOCH ${distance} LEVEL · LEVEL ${next.level}`;$('#upgrade-progress').style.width=`${Math.max(4,Math.min(100,current/next.level*100))}%`;$('#upgrade-foot').textContent=`Level ${next.level} · ${distance===1?'Freischaltung direkt voraus':'Freischaltung in Kürze'}`;}
  function freightOnboard(){return freight.filter(item=>item.status==='aboard');}
  function freightUsed(items=freightOnboard()){return items.reduce((sum,item)=>sum+item.size,0);}
  function dockName(index){return String.fromCharCode(65+index);}
  function freightWaiting(index){
    return freight.filter(item=>item.status==='waiting'&&item.from===index&&
      (!item.requires||item.requires.every(id=>{
        const prior=freight[id];
        return prior.status==='delivered'||(prior.status==='aboard'&&prior.to===index);
      })));
  }
  function freightOutgoing(index){return freightOnboard().filter(item=>item.to===index);}
  function freeAtDock(index){return level().freight.capacity-freightUsed()+freightUsed(freightOutgoing(index));}
  function freightDockActive(index){
    return freightOutgoing(index).length>0||freightWaiting(index).some(item=>item.size<=freeAtDock(index));
  }
  function freightObjective(){
    const remaining=freight.filter(item=>item.status!=='delivered').length;
    if(!remaining)return 'Fahrt abgeschlossen';
    if(freight[0]?.label){
      const next=freightOnboard()[0]||level().docks.flatMap((_,i)=>freightWaiting(i))[0];
      if(next)return next.label+' · '+(next.status==='aboard'?'nach '+dockName(next.to):dockName(next.from)+' → '+dockName(next.to))+' · '+remaining+' offen';
    }
    const deliveries=level().docks.map((_,i)=>({i,count:freightOutgoing(i).length})).filter(d=>d.count);
    const pickup=level().docks.map((_,i)=>({i,count:freightWaiting(i).length})).filter(d=>d.count&&freightDockActive(d.i));
    return remaining+' offen · '+(deliveries.length?'Liefern '+deliveries.map(d=>dockName(d.i)+' ('+d.count+')').join(', '):'Laden '+pickup.map(d=>dockName(d.i)+' ('+d.count+')').join(', '));
  }
  let emptyTripMs=0;
  function emptyTrip(l){
    return !marina && !speedRun && !boarding && !lostPassengers.length && (l.freight ? !freightUsed() : l.count>0 && !passengerCount);
  }
  function showLoadDetails(){
    const list=$('#load-dialog-list');list.replaceChildren();
    const items=level().freight?freightOnboard().map(item=>(item.label??(item.person?'Fahrgast':'Frachtkiste'))+' · '+item.size+' Platz'+(item.size===1?'':'plätze')):[passengerCount?passengerCount+' Fahrgäste an Bord':'Niemand an Bord'];
    if(!items.length)items.push('Der Laderaum ist leer.');
    for(const text of items){const item=document.createElement('li');item.textContent=text;list.append(item);}
    releaseControls();if(mode==='playing')mode='paused';$('#load-dialog').showModal();
  }
  $('#load-dialog').addEventListener('close',()=>{if(mode==='paused'){mode='playing';last=performance.now();}});
  $('#load').addEventListener('click',showLoadDetails);
  $('#load').addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();showLoadDetails();}});
  function updateLoad(l){
    $('#load').classList.toggle('empty-trip',mode==='playing' && emptyTripMs>=4000 && emptyTrip(l));
    if(l.freight){
      const used=freightUsed(),remaining=lostPassengers.length?Math.ceil((rescueLimit-lostPassengers[0].age)/1000):0;
      $('#load').classList.toggle('urgent',!!remaining);
      $('#load-label').textContent=remaining?'RETTUNG · '+remaining+' s':'LADERAUM';
      $('#passengers').textContent=used+' / '+l.freight.capacity;
      const slots=$('#load-slots');
      if(slots.childElementCount!==l.freight.capacity)slots.innerHTML='<i></i>'.repeat(l.freight.capacity);
      const classes=freightOnboard().flatMap(item=>Array(item.size).fill(item.person?'full':'full crate-slot'));
      for(let i=0;i<slots.childElementCount;i++)slots.children[i].className=classes[i]||'';
      return;
    }
    const box=$('#load'),remaining=lostPassengers.length?Math.ceil((rescueLimit-lostPassengers[0].age)/1000):0;
    box.classList.toggle('urgent',!!remaining);
    $('#load-label').textContent=remaining?'RETTUNG · '+remaining+' s':'AN BORD';
    $('#passengers').textContent=passengerCount+' / '+l.count;
    const dots=$('#load-slots');
    if(dots.childElementCount!==l.count)dots.innerHTML='<i></i>'.repeat(l.count);
    for(let i=0;i<l.count;i++)dots.children[i].className=i<passengerCount?'full':remaining?'missing':'';
  }
  let lastHud='',dualBeforeBeginner=null;
  function updateHud(){
    const l=level();
    if(pendingWeapon&&time>=readyAt&&!boarding&&mode==='playing')completeSwitch();
    const key=[levelIndex,selectedDifficulty,mode,emptyTripMs>=4000,score,routeStage,passengerCount,Math.floor(time),activeDaylight().name,
      ship.energy,ship.rudderDamage,energy.count,energy.refilling,Math.ceil(ship.turbo),weaponMode,weaponSpecial,ship.cannon,ship.torpedo,specialAmmo.cannon,specialAmmo.torpedo,freight.map(item=>item.status).join(','),
      !!boarding,fireHeld,Math.ceil(Math.max(0,readyAt-time)*10),Math.ceil(Math.max(0,ship.refillAt-time)),
      fireHeld?Math.min(100,Math.round((time*1000-chargingAt)/18)):0,
      speedRun?.collection?.coins,speedRun?.collection?.eligible(ship),
      lostPassengers.length?Math.ceil(lostPassengers[0].age/1000):0].join('|');
    if(key===lastHud)return;
    lastHud=key;
    const boostLabel=$('#boost-label');
    boostLabel.textContent=energy.count||energy.refilling?(energy.refilling?'↻ ':'')+'⚡×'+energy.count:'TURBO';
    boostLabel.title=energy.refilling?'Nächster Booster startet nach 0,3 Sekunden':'Spezialbooster · 100 % Turbo und 50 % mehr Schub';
    $('#turbo-fill').style.background=energy.count||energy.refilling?'linear-gradient(90deg,#23ebea,#fff178)':'';
    const right=$('#right-stick'),left=$('#joystick'),big=!!marina||!!speedRun||l.n>=3;
    const beginner=!!speedRun?.collection&&selectedDifficulty===0;
    left.classList.toggle('steer-only',beginner);
    left.querySelector('.axis-left').textContent=beginner?'◀':kidsMode?'W':'◀';
    left.querySelector('.axis-right').textContent=beginner?'▶':kidsMode?'O':'▶';
    left.setAttribute('aria-label',beginner?'Links und rechts lenken · automatische Fahrt':kidsMode?'Direkt fahren: oben Norden, rechts Osten, unten Süden, links Westen':normalStickLabel);
    right.classList.toggle('kids-right',kidsMode);
    right.querySelector('.axis-down').hidden=false;
    right.querySelector('.axis-down').textContent=marina?.speedboat?.tow?'STOP':'RÜCK';
    for(const side of ['left','right'])right.querySelector('.axis-'+side).hidden=big||kidsMode;
    for(const pos of ['nw','ne','sw','se'])right.querySelector('.'+pos).hidden=!big&&!kidsMode;
    right.querySelector('.nw').textContent='↶';
    right.querySelector('.ne').textContent='↷';
    right.querySelector('.sw').textContent='←';
    right.querySelector('.se').textContent='→';
    right.setAttribute('aria-label',beginner?'Links und rechts: Seitenruder':big?'Oben Turbo, unten Rückwärts, obere diagonale Pfeile zum Drehen, untere zum seitlichen Versetzen':'Oben Turbo, unten Rückwärts, links und rechts seitlich versetzen');
    right.classList.toggle('side-only',beginner);
    if(beginner&&dualBeforeBeginner===null){
      if(throttleMode)setThrottleMode(false);
      dualBeforeBeginner=$('.touch-controls').classList.contains('dual');
      if(!dualBeforeBeginner)setDual(true);
    }else if(!beginner&&dualBeforeBeginner!==null){
      setDual(dualBeforeBeginner);dualBeforeBeginner=null;
    }
    if(beginner){
      right.querySelector('.axis-up').hidden=true;right.querySelector('.axis-down').hidden=true;
      for(const side of ['left','right'])right.querySelector('.axis-'+side).hidden=false;
      for(const pos of ['nw','ne','sw','se'])right.querySelector('.'+pos).hidden=true;
    }else right.querySelector('.axis-up').hidden=false;
    for(const [selector,unlock] of [['#bow-button',3],['#stern-button',3],['#aim-stick',4],['#weapon-button',7],['#fire-button',4]]){
      const button=$(selector);
      button.disabled=!((marina||speedRun)&&unlock===3)&&(unlock===4?!weaponAvailable('cannon'):unlock===7?!weaponAvailable('torpedo'):l.n<unlock)&&!(selector==='#weapon-button'&&l.n>=4&&(specialAmmo.cannon||weaponSpecial));
      button.title=button.disabled?'Ab Level '+(unlock+1):button.getAttribute('aria-label');
    }
    weaponHud();
    $('#level-name').textContent=l.name.replace(/ · (Entspannt|Geübt|Profi)$/,'')+' · '+difficultyNames[selectedDifficulty];$('#level-count').textContent=l.mission!==undefined?'Sonderfahrt '+(l.mission+1):l.course!==undefined?'Parcours '+(l.course+1)+' / '+courses.length:`${l.n+1} / 20`;$('#level-code').textContent=l.mission===undefined&&l.n>0?`CODE FÜR LEVEL ${l.n}: ${levelCode(levels[levelIndex-1])}`:'';updateLoad(l);$('#objective').textContent=lostPassengers.length?(l.freight?'Verlorene Ladung langsam anfahren!':'Rettungsring langsam anfahren!'):l.freight?freightObjective():l.training?l.text:routeStage===0?l.text:l.via&&routeStage===1?'Alle an Bord – weiter zum Zwischenstopp B!':l.via&&routeStage===2?'Zwischenstopp erledigt – weiter zum Ziel C!':'Alle an Bord – zum Zielsteg!';$('#timer').textContent=`${String(Math.floor(time/60)).padStart(2,'0')}:${String(Math.floor(time%60)).padStart(2,'0')}`;$('#score').textContent=String(totalPoints).padStart(4,'0');$('#damage-label').textContent=ship.rudderDamage?'RUDER DEFEKT':'SCHADEN';$('#energy-value').textContent=Math.round(100-ship.energy*50)+'%';$('#energy-fill').style.width=`${100-ship.energy*50}%`;$('#turbo-value').textContent=`${Math.ceil(ship.turbo)}%`;$('#turbo-fill').style.width=`${ship.turbo}%`;const cannonUnlocked=weaponAvailable("cannon"),torpedoUnlocked=weaponAvailable("torpedo");$('#weapon-status').textContent=!cannonUnlocked?'KANONE · AB LEVEL 5':weaponLabel(weaponMode,weaponSpecial).toUpperCase()+' · '+ammoCount(weaponMode);$('#charge-value').textContent=`${Math.round((fireHeld?Math.min(1,(time*1000-chargingAt)/1800):0)*100)}%`;$('#charge-fill').style.width=$('#charge-value').textContent;$('#weapon-button').querySelector('span').textContent=weaponLabel(weaponMode,weaponSpecial).toUpperCase();const fireButton=$('#fire-button');if(!fireHeld&&(time<readyAt||pendingWeapon))fireButton.disabled=true;fireButton.querySelector('span').textContent=pendingSalvo?'2. SCHUSS':'SCHIESSEN';updateUpgradePanel();
    if(speedRun){
      $('#level-name').textContent=speedRun.route.name;
      $('#level-count').textContent='Speedboot';
      $('#objective').textContent=mode==='victory'||mode==='won'?'Ziel erreicht!':speedRun.timeTrial?'Fahre auf Bestzeit'+(speedRun.penalty>0?' · +'+speedRun.penalty.toFixed(1).replace('.',',')+' s Strafe':''):speedRun.chase?'Hole das grüne Boot ein · Zielabstand höchstens '+speedRun.limit+' m':'Fahre zum Ziel · Hindernisse umfahren';
      $('#upgrade-title').textContent=speedRun.type.name;
      $('#upgrade-emblem').textContent='⚡';
      $('#upgrade-foot').textContent='Speedboot';
      $('#upgrade-copy').textContent=speedRun.type.glider?'Ab 20,8 kn hebt sich der Gleiter aus dem Wasser und beschleunigt stärker.':'Halte die Richtung und nutze freie Wasserflächen für hohes Tempo.';
      $('#upgrade-when').textContent='Ziel in '+Math.round(speedRun.distance(ship)/50)*50+' m (Spielkarte)';
      $('#upgrade-progress').style.width=100*Math.max(0,1-speedRun.distance(ship)/speedRun.distance(speedRun.start))+'%';
    }
    if(speedRun?.collection){
      const run=speedRun.collection;
      $('#objective').textContent=mode==='victory'||mode==='won'?'Münzen gesichert!':
        run.eligible(ship)?(selectedDifficulty===0?'Automatische Fahrt · Links / rechts lenken · Ausfahrt ansteuern':'Münzen sammeln · Grüne Ausfahrt zum Sichern anfahren'):(selectedDifficulty===0?'Boot beschleunigt automatisch':'Zu langsam · Gas geben zum Sammeln');
      $('#level-count').textContent=run.coins+' Münzen an Bord';
      $('#upgrade-title').textContent=run.coins+' Goldmünzen';
      $('#upgrade-emblem').textContent='✦';
      $('#upgrade-copy').textContent='TNT kostet 25 % der gesammelten Münzen.';
      $('#upgrade-when').textContent=(run.distance/1000).toFixed(2).replace('.',',')+' km · '+run.points+' Punkte';
      $('#upgrade-progress').style.width=(run.distance%1000)/10+'%';
    }
    if(marina){
      $('#level-name').textContent=marina.name;
      $('#level-count').textContent=activeDaylight().name;
      if(marina.weather){
        const info=marina.weather.info(marina.weatherExposure(ship.x,ship.y),marina.weatherBoost);
        $('#level-count').textContent=activeDaylight().name+' · '+info.name;
        $('#level-code').textContent='Wind '+info.direction+' '+info.wind+' kn · See ≈ '+info.height.toLocaleString('de-DE',{maximumFractionDigits:1})+' m';
      }
      $('#objective').textContent=pedestrian?'Zu Fuß · Geh zum gewünschten Boot':marina.task;
      $('#port-task').textContent=marina.task;
      $('#upgrade-title').textContent=marina.type[1];
      $('#upgrade-emblem').textContent='⚓';
      $('#upgrade-foot').textContent=activeDaylight().name;
      $('#upgrade-copy').textContent=marina.task;
      $('#upgrade-when').textContent='Eine Münze pro Abfahrt';
      $('#upgrade-progress').style.width='0';
    }
  }
  function beginTransition(){const from=document.createElement('canvas');from.width=canvas.width;from.height=canvas.height;from.getContext('2d').drawImage(canvas,0,0);transition={image:from,elapsed:0,duration:1250};}
  let resumePending=false;
  async function start(){
    CaptainProfile.select();if(soundOn)enableAudio();
    const entry=$('#level-code-input').value.trim().toUpperCase();
    if(!picker.value&&!entry&&!harborChoice&&!speedChoice){
      if(resumePending)return;
      resumePending=true;const captain=CaptainProfile.currentName();
      try{await Promise.race([CaptainProfile.syncProgress(),new Promise(resolve=>setTimeout(resolve,2000))]);}finally{resumePending=false;}
      if(captain!==CaptainProfile.currentName()||picker.value||harborChoice||speedChoice||mode!=='title')return;
    }if(picker.value.startsWith('m'))levelIndex=missionStart+selectedDifficulty*missions.length+Number(picker.value.slice(1));else if(picker.value.startsWith('l'))levelIndex=selectedDifficulty*20+Number(picker.value.slice(1));else if(picker.value!=='')levelIndex=courseStart+selectedDifficulty*courses.length+Number(picker.value);else if(entry){const match=entry.match(/^HT-([EGP])-(\d{2})$/),d=match?['E','G','P'].indexOf(match[1]):-1,n=match?Number(match[2]):-1;if(d<0||n<1||n>20){$('#code-feedback').textContent='Code nicht erkannt. Beispiel: HT-E-04';$('#code-feedback').classList.add('error');$('#code-feedback').classList.add('visible');return;}selectedDifficulty=d;levelIndex=d*20+n-1;document.querySelectorAll('[data-difficulty]').forEach(b=>b.classList.toggle('selected',Number(b.dataset.difficulty)===d));}
    else {
      const completed=CaptainProfile.progress().levels;
      const next=Array.from({length:20},(_,i)=>i).find(i=>!completed[selectedDifficulty+':'+i]);
      levelIndex=selectedDifficulty*20+(next??0);
    }
    if(firstDeparture){
      firstDeparture=false;
      if(!introPlayed){
        introPlayed=true;
        openingSound(false);
      }else if(fanfare.paused||fanfare.ended)openingSound(true);
    }
    introduced.clear();
    applyGraphics();if(speedChoice)transition=null;else beginTransition();$('#level-code-input').value='';$('#code-feedback').textContent='Code nach einem Levelaufstieg notieren und hier eingeben.';$('#code-feedback').classList.remove('error');mode='playing';syncFullscreen();$('#overlay').classList.add('hidden');time=0;score=0;repairLevel=-1;resetLevel();updateHud();message(speedRun?.collection?'Halte Mindesttempo und fahre in eine grüne Ausfahrt zum Sichern.':speedRun?'Fahre zum markierten Ziel.':marina?marina.task:level().text);}
  function showReplayChoice(){
    const button=$('#replay-level');
    button.textContent='↻ Level erneut spielen';
    button.hidden=false;
    button.onclick=replayCompletedLevel;
  }
  function replayCompletedLevel(){
    if(speedRun){
      chooseSpeed(speedChoice.index,Speedboats.boats.indexOf(speedChoice.type),choice=>{
        speedChoice=choice;
        if(choice.difficulty!==undefined)selectedDifficulty=choice.difficulty;
        restartCompletedLevel();
      },!!speedChoice.timeTrial);
      return;
    }
    restartCompletedLevel();
  }
  function restartCompletedLevel(){
    releaseControls();
    repairLevel=-1;
    mode='playing';
    transition=null;
    resetLevel();updateHud();
    $('#replay-level').hidden=true;$('#race-result-ranking').hidden=true;
    $('#overlay').classList.add('hidden');
    last=performance.now();
    message(speedRun?.collection?'Halte Mindesttempo und fahre in eine grüne Ausfahrt zum Sichern.':speedRun?'Fahre zum markierten Ziel.':level().text);
  }
  function advanceCampaign(){
    beginTransition();levelIndex=selectedDifficulty*20+level().n+1;resetLevel(true);mode='playing';
    $('#replay-level').hidden=true;
    $('#overlay').classList.add('hidden');updateHud();last=performance.now();
    message(`Code für Level ${level().n}: ${levelCode(levels[levelIndex-1])}`);
  }
  function nextLevel(){
    if(speedRun){
      mode='won';jingle('win');
      if(speedRun.collection){
        const run=speedRun.collection;
        setOverlay('MÜNZEN GESICHERT','Ausfahrt erreicht',
          '+'+run.coins+' Goldmünzen · '+run.points+' Punkte · '+(run.distance/1000).toFixed(2).replace('.',',')+' km',
          'Neue Sammelfahrt',replayCompletedLevel,'✦');
        const menu=$('#replay-level');menu.hidden=false;menu.textContent='Zur Startseite';menu.onclick=()=>$('#back-menu').click();
        return;
      }
      if(speedRun.timeTrial){
        const index=Speedboats.routes.findIndex(r=>r.chase&&r.variant===(speedRun.route.variant+1)%4);
        const result=raceFinish;
        setOverlay('ZEITFAHRT · ZIEL ERREICHT',speedRun.route.name,
          'Zeit '+(result.millis/1000).toFixed(2).replace('.',',')+' s · Bestzeit wird gespeichert …',
          'Nächste Zeitfahrt',()=>chooseSpeed(index,Speedboats.boats.indexOf(speedChoice.type),undefined,true),'⚡');
        showReplayChoice();
        $('#race-result-ranking').hidden=false;
        renderRaceResult(result);
        return;
      }
      const chase=speedRun.chase,index=chase?speedChoice.index:(speedChoice.index+1)%Speedboats.routes.filter(r=>!r.chase&&!r.coinRun).length;
      setOverlay(chase?'SCHLUCHT-JAGD · GEWONNEN':'SPEEDBOOT · ZIEL ERREICHT',speedRun.route.name,
        'Fahrzeit '+time.toFixed(1).replace('.',',')+' s · '+(chase?'Abstand '+Math.round(speedRun.gap(ship))+' m · ':'')+'+'+coinReward()+' Goldmünzen',
        'Nächste Strecke',()=>chooseSpeed(chase?Speedboats.routes.findIndex(r=>r.chase&&r.variant===(speedRun.route.variant+1)%4):index,Speedboats.boats.indexOf(speedChoice.type)),'⚡');
      showReplayChoice();
      return;
    }
    if(level().mission!==undefined){
      mode='won';jingle('win');
      setOverlay('SONDERFAHRT GESCHAFFT',level().name,'Alle Aufträge erledigt · '+score+' Punkte','Erneut fahren',replayCompletedLevel,'✦');
      return;
    }
    if(level().course!==undefined){
      mode='won';
      setOverlay('PARCOURS GESCHAFFT',courses[level().course][0],
        'Alle an Bord sicher am Ziel. Fahrzeit '+time.toFixed(1).replace('.',',')+' s · '+score+' Punkte',
        'Erneut fahren',replayCompletedLevel,'✦');
      return;
    }
    mode='won';
    if(level().n===19){
      jingle('win');setOverlay('HAFEN-TAXI · FERTIG','Was für eine Fahrt!',`Du hast die Hafentour abgeschlossen und ${score} Punkte gesammelt.`,'Neue Hafentour',()=>{picker.value='';start();},'✦');
    }else{
      setOverlay('LEVEL GESCHAFFT',level().name,'+'+coinReward()+' Goldmünzen · Weiter zu Level '+(level().n+2),'Nächstes Level',advanceCampaign,'✦');
    }
    showReplayChoice();
  }
  function submitRace(result){
    result.submission=(async()=>{
      const ticket=result.ticket??await result.ticketPromise;
      if(!ticket)throw Error('Keine Verbindung beim Start der Zeitfahrt.');
      result.ticket=ticket;
      return CaptainProfile.finishRace({ticket:ticket.ticket,track:ticket.track,difficulty:ticket.difficulty,
        millis:result.millis,driveMillis:result.driveMillis},ticket.name);
    })().then(data=>({data}),error=>({error:error.message}));
    return result.submission;
  }
  function renderRaceResult(result){
    const retry=$('#race-save-retry');
    retry.hidden=true;
    result.submission.then(({data,error})=>{
      if(raceFinish!==result||mode!=='won')return;
      const timeText='Zeit '+(result.millis/1000).toFixed(2).replace('.',',')+' s'+
        (result.penalty?' (inkl. '+(result.penalty/1000).toFixed(1).replace('.',',')+' s Strafe)':'');
      if(data){
        $('#overlay-copy').textContent=timeText+' · +'+data.reward+' Goldmünzen · Persönliche Bestzeit '+(data.best/1000).toFixed(2).replace('.',',')+' s';
        Speedboats.showTimes($('#race-result-list'),data.times);
      }else{
        $('#overlay-copy').textContent=timeText+' · '+error;
        retry.hidden=!result.ticket;
        retry.onclick=()=>{submitRace(result);renderRaceResult(result);};
      }
    });
  }
  let proCurrentAngle=null;
  let pilotPath=null;
  function takeWheel(){
    if(!pilotPath)return;
    if(marina){
      marina.setDemo(false,ship);
      lastHud='';
    }
    pilotPath=null;
    $('#take-wheel').hidden=true;
    releaseControls();
  }
  $('#random-start').addEventListener('click',()=>{
    const pick=items=>items[Math.floor(Math.random()*items.length)];
    const kind=pick(['level','harbor','mallorca','speed']);
    harborChoice=null;speedChoice=null;
    if(kind==='level'){
      const ranges=[[0,1,2,3,4,5],[3,4,5,6,7,8,9,10,11,12],[8,9,10,11,12,13,14,15,16,17,18,19]];
      picker.value='l'+pick(ranges[selectedDifficulty]);
    }else if(kind==='harbor'){
      harborChoice={port:Math.floor(Math.random()*Marinas.portCount),type:Marinas.fleet[0],parking:Math.random()<.5};
      picker.value='l0';
    }else if(kind==='mallorca'){
      harborChoice={mallorca:true,model:Marinas.fleet[0],light:pick(['Morgen','Mittag','Abend','Nacht']),size:1};
      picker.value='l0';
    }else{
      const available=Speedboats.boats.filter(boat=>!boat.armed&&!boat.yacht);
      const routes=Speedboats.routes.map((route,index)=>({route,index})).filter(({route})=>!route.chase&&!route.sea&&!route.coinRun);
      speedChoice={index:pick(routes).index,type:pick(available)};
      picker.value='l0';
    }
    $('#level-code-input').value='';
    start();
  });
  $('#take-wheel').onclick=takeWheel;
  function showPilotStick(){
    const radius=stick.getBoundingClientRect().width*.34/Math.max(1,Math.hypot(joystick.x,joystick.y));
    $('#joystick-knob').style.transform='translate(calc(-50% + '+joystick.x*radius+'px),calc(-50% + '+joystick.y*radius+'px))';
  }
  function steerPilot(){
    const fast=!!speedRun;
    if(pilotPath.length>1&&distance(pilotPath[0])<310)pilotPath.shift();
    const [tx,ty]=pilotPath[0];
    const bearing=Math.atan2(ty-ship.y,tx-ship.x);
    const error=Speedboats.angleDiff(bearing,ship.a);
    const power=fast?Math.min(Math.max(.55,1-Math.abs(error)*.9),pilotPath.length===1?Math.max(.25,Math.min(1,distance(pilotPath[0])/650)):1):.89;
    if(kidsMode){
      const angle=bearing+headingAngle(),travel=1.5*Math.sqrt(power);
      joystick.x=travel*Math.cos(angle);
      joystick.y=travel*Math.sin(angle);
    }else{
      joystick.x=Speedboats.clamp(error*(fast?2.8:6),-.85,.85);
      joystick.y=-Math.min(power,Math.sqrt(1-joystick.x**2));
    }
    showPilotStick();
  }
  let pedestrian=null,transportAnimation=null,boardingHintShown=false;
  try{boardingHintShown=localStorage.getItem('harbor.boardingHint')==='1';}catch{}
  const shoreButton=$('#shore-action'),inviteButton=$('#invite-action');
  const dealerAction=$('#dealer-action'),dealerDialog=$('#dealer-dialog');
  function nearDealer(){
    const shop=marina?.dealer;
    if(!shop||mode!=='playing'||transition||transportAnimation||Math.hypot(ship.v||0,ship.sway||0)>.5)return false;
    const p=pedestrian??ship;
    return Math.hypot(p.x-shop.doorX,p.y-shop.doorY)<(pedestrian?72:Math.max(180,marina.type[3]+90));
  }
  function dealerHandover(model,direct){
    if(!direct){
      preparedPassage=null;passagePreparation=null;
      message(model[1]+' wird nach '+Mallorca.homeHarborName()+' (Porto Cristo) geliefert.',7000);
      return;
    }
    const oldMap=marina;
    harborChoice={...harborChoice,port:oldMap.index,type:model,speedboat:null,parking:false,fleetState:voyage.fleetState};
    marina=Marinas.create(oldMap.index,model,false,selectedDifficulty,null,voyage);
    applyPortWeather(marina);
    pedestrian=null;transportAnimation=null;
    $('#game-frame').classList.remove('walking');
    $('#game-frame').classList.toggle('armed-port',armedPort());
    ship={x:marina.start.x,y:marina.start.y,a:0,v:0,sway:0,thrust:0,engineDir:1,
      sideJet:0,bowJet:0,sternJet:0,steerPower:0,turboWait:0,energy:2,turbo:100,refillAt:0,
      cannon:6,torpedo:2,lift:0,waveRoll:0,waveTime:0,fuelOwnedId:model[0]};
    const start={x:ship.x,y:ship.y};
    let found=false;
    search:for(const y of [450,530,610,690]){
      for(const x of [1240,1170,1320,1090,1400]){
        ship.x=x;ship.y=y;
        if(!collisionInfo()){found=true;break search;}
      }
    }
    if(!found)Object.assign(ship,start);
    YachtDealer.celebrate(ship,model[0],time);
    free3D=anchored3D=false;anchorRun=null;
    zoomMode=zoomStageFor(marina.width/Math.max(230,model[3]*2.4));
    cameraX=ship.x;cameraY=ship.y;overviewPaint=null;preparedPassage=null;passagePreparation=null;
    energy.place(marina,null,contact);wakeTrail=[];effects=[];projectiles=[];dockedActions=null;
    ignitionPending=soundOn&&!!enableAudio();awaitDeparture();updateZoomButton();updateHud();
    message('Deine neue '+model[1]+' ist bereit zur Abfahrt!',6500);
  }
  dealerAction.addEventListener('click',()=>{
    if(!nearDealer())return;
    releaseControls();mode='paused';
    YachtDealer.open(voyage.fleetState,state=>{
      voyage.fleetState=state;
      harborChoice.fleetState=state;
      preparedPassage=null;passagePreparation=null;
    },dealerHandover);
  });
  dealerDialog.addEventListener('close',()=>{if(mode==='paused'){mode='playing';last=performance.now();}});
  let dockedActions=null;
  const guestNames=['Mara','Sofia','Lina','Nora','Elena','Lea'];
  let invitedCandidate=null;
  const hornGuests={chart:null,people:new Map(),visitors:[]};
  function harborGuests(){
    const people=[];
    for(const [id,path] of (marina?.guestPaths??[]).entries()){
      if(ship.socialGuests?.some(g=>g.id===id&&g.chart===marina))continue;
      const [x,y,X,Y]=path,phase=(time*.18+id*.43)%2,f=1-Math.abs(1-phase);
      const guest={id,x:x+(X-x)*f,y:y+(Y-y)*f,a:Math.atan2(Y-y,X-x)+(phase>1?Math.PI:0)};
      const reaction=hornGuests.chart===marina&&hornGuests.people.get(id);
      if(reaction&&time<reaction.end){
        const progress=Math.min(1,Math.max(0,(time-reaction.start)/reaction.duration));
        guest.x=reaction.x+(reaction.toX-reaction.x)*progress;
        guest.y=reaction.y+(reaction.toY-reaction.y)*progress;
        guest.a=progress<1?Math.atan2(reaction.toY-reaction.y,reaction.toX-reaction.x):Math.atan2(ship.y-guest.y,ship.x-guest.x);
        guest.hornActivity=progress<1?'walk':'wave';
      }
      people.push(guest);
    }
    return people;
  }
  function inviteGuest(){
    const candidate=invitedCandidate;
    if(!candidate||!shoreAction()||pedestrian||mode!=='playing')return;
    const guests=ship.socialGuests??=[];
    if(guests.length>=3)return;
    guests.push({...candidate,land:landing(),chart:marina,joined:time,nextTalk:time+9});
    releaseControls();ship.v=ship.sway=ship.thrust=0;
    invitedCandidate=null;inviteButton.hidden=true;
    message(guestNames[candidate.id%guestNames.length]+': „Gerne, ich komme mit an Bord!“',3500);
  }
  inviteButton.addEventListener('click',inviteGuest);
  function drawSocialGuests(){
    for(const guest of harborGuests()){
      if(!Luxury.visible(guest.x,guest.y,12))continue;
      const nearby=Math.hypot(guest.x-ship.x,guest.y-ship.y)<95;
      const wave=nearby&&BoatCrew.waveBriefly(time,guest.id);
      BoatCrew.guest(ctx,guest.x,guest.y,guest.hornActivity?guest.a:wave?Math.atan2(ship.y-guest.y,ship.x-guest.x):guest.a,time,guest.id,guest.hornActivity??(wave?'wave':BoatCrew.activity(time,guest.id,'land')));
    }
    if(hornGuests.chart===marina){
      for(const guest of hornGuests.visitors){
        if(time<guest.start||time>=guest.end)continue;
        const progress=Math.min(1,(time-guest.start)/guest.duration);
        const x=guest.x+(guest.toX-guest.x)*progress,y=guest.y+(guest.toY-guest.y)*progress;
        const heading=progress<1?Math.atan2(guest.toY-guest.y,guest.toX-guest.x):Math.atan2(ship.y-y,ship.x-x);
        if(Luxury.visible(x,y,12))BoatCrew.guest(ctx,x,y,heading,time,guest.id,progress<1?'walk':'wave',4,undefined,time-guest.start-guest.duration);
      }
    }
    for(const [i,guest] of (ship.socialGuests??[]).entries()){
      const age=Math.max(0,time-guest.joined),p=Math.min(1,age/3);
      const {x,y,a,action,size}=BoatCrew.deckPosition(ship,i,time,guest.id);
      const leg=guest.land??guest,first=p<.65;
      const f=first?p/.65:(p-.65)/.35;
      const from=first?guest:leg,to=first?leg:{x,y};
      const direction=p<1?Math.atan2(to.y-from.y,to.x-from.x):a;
      BoatCrew.guest(ctx,from.x+(to.x-from.x)*f,from.y+(to.y-from.y)*f,direction,time,guest.id,p<1?'walk':action,size);
    }
  }
  function updateSocialGuests(){
    for(const guest of ship.socialGuests??[]){
      if(time<guest.nextTalk)continue;
      guest.nextTalk=time+30+Math.random()*45;
      const lines=['„Was für eine schöne Aussicht!“','„Du fährst wirklich gut.“','„Komm, lass uns noch etwas aufs Meer hinausfahren.“','„Hier gefällt es mir.“'];
      message(guestNames[guest.id%guestNames.length]+': '+lines[Math.floor(Math.random()*lines.length)],3500);
    }
  }
  function nearestGround(x,y,polygons=marina.ground){
    let best={distance:Infinity};
    for(const poly of polygons){
      let inside=false;
      for(let i=0,j=poly.length-1;i<poly.length;j=i++){
        const [a,b]=poly[j],[u,v]=poly[i],dx=u-a,dy=v-b;
        if((b>y)!==(v>y)&&x<a+(y-b)*dx/dy)inside=!inside;
        const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
        const X=a+t*dx,Y=b+t*dy,distance=Math.hypot(X-x,Y-y);
        if(distance<best.distance)best={x:X,y:Y,distance};
      }
      if(inside)return {x,y,distance:0};
    }
    return best;
  }
  function pedestrianBlocked(x,y){
    for(const poly of marina.walkingObstaclesAt?.(x,y)??marina.walkingObstacles??[]){
      if(poly.every(p=>p[0]<x)||poly.every(p=>p[0]>x)||poly.every(p=>p[1]<y)||poly.every(p=>p[1]>y))continue;
      let inside=false;
      for(let i=0,j=poly.length-1;i<poly.length;j=i++){
        const [ax,ay]=poly[j],[bx,by]=poly[i];
        if((ay>y)!==(by>y)&&x<ax+(y-ay)*(bx-ax)/(by-ay))inside=!inside;
      }
      if(inside)return true;
    }
    return false;
  }
  function landing(){
    if(Math.hypot(ship.v,ship.sway)>.15)return;
    const hull=marina.hull(),range=marina.name==='Mallorca'&&marina.atPort(ship)?43:18;
    const radius=Math.max(...hull.map(([x,y])=>Math.hypot(x,y)));
    if(nearestGround(ship.x,ship.y).distance>radius+range)return;
    let best;
    for(const [x,y] of hull){
      const p=nearestGround(ship.x+x*Math.cos(ship.a)-y*Math.sin(ship.a),ship.y+x*Math.sin(ship.a)+y*Math.cos(ship.a));
      if(p.distance<=range&&(!best||p.distance<best.distance)&&!pedestrianBlocked(p.x,p.y))best=p;
    }
    return best;
  }
  function nearbyBoat(){
    let best,range=23;
    for(const b of [ship,...marina.traffic]){
      if(b!==ship&&!marina.available(b))continue;
      const length=(b===ship?marina.type:b.type)[3],dx=pedestrian.x-b.x,dy=pedestrian.y-b.y;
      const along=Math.abs(dx*Math.cos(b.a)+dy*Math.sin(b.a)),side=Math.abs(dy*Math.cos(b.a)-dx*Math.sin(b.a));
      const d=Math.hypot(Math.max(0,along-length/2),Math.max(0,side-length*.17));
      if(d<range){best=b;range=d;}
    }
    return Math.hypot(pedestrian.x-pedestrian.startX,pedestrian.y-pedestrian.startY)<5?ship:best;
  }
  function shoreAction(){
    if(transportAnimation||ship.passengerTransfer)return;
    if(!marina?.ground||mode!=='playing'||transition||pilotPath)return;
    return pedestrian?nearbyBoat():landing();
  }
  const helmDialog=$('#helm-dialog');
  let helm=null;
  const helmTimeLimit=15000;
  function setHelmRound(missed=false){
    const hits=helm.hits;
    const previous=helm.center;
    let center=.2+Math.random()*.6;
    if(previous!==undefined&&Math.abs(center-previous)<.18)center=previous<.5?Math.min(.8,previous+.2+Math.random()*(.6-previous)):.2+Math.random()*Math.max(0,previous-.4);
    helm.center=center;
    helm.radius=.15-.025*hits;
    helm.elapsed=0;helm.position=0;
    $('#helm-zone').style.left=(helm.center-helm.radius)*100+'%';
    $('#helm-zone').style.width=helm.radius*200+'%';
    $('#helm-needle').style.left='0%';
    $('#helm-score').textContent=(missed?'Daneben · Noch einmal! ':hits?'Treffer! ':'')+hits+' von 3';
  }
  function finishHelm(success){
    const target=helm.target;
    helm=null;helmDialog.close();releaseControls();
    mode='playing';last=performance.now();
    if(success&&shoreAction()===target)enterTransport(target);
  }
  function hitHelm(){
    if(!helm)return;
    const hit=Math.abs(helm.position-helm.center)<=helm.radius;
    helm.hits=hit?helm.hits+1:0;
    if(helm.hits===3)return finishHelm(true);
    setHelmRound(!hit);
  }
  $('#helm-hit').addEventListener('click',hitHelm);
  $('#helm-cancel').addEventListener('click',()=>finishHelm(false));
  helmDialog.addEventListener('cancel',e=>{e.preventDefault();finishHelm(false);});
  function changeTransport(){
    const target=shoreAction();
    if(!target)return;
    releaseControls();
    // Use the original length so chart scaling never changes the requirement.
    if(pedestrian&&target!==ship&&!target.ownedId&&!target.saved?.fuelOwnedId&&(target.originalLength??target.type[3])>=63){
      helm={target,hits:0,totalElapsed:0};mode='helm';
      $('#helm-title').textContent=target.type[1];
      $('#helm-time').textContent='15 s';
      setHelmRound();helmDialog.showModal();return;
    }
    enterTransport(target);
  }
  function shoreMooring(target){
    const hull=marina.hull(),length=marina.type[3],ca=Math.cos(ship.a),sa=Math.sin(ship.a);
    const localX=(target.x-ship.x)*ca+(target.y-ship.y)*sa;
    const localY=-(target.x-ship.x)*sa+(target.y-ship.y)*ca;
    const side=Math.sign(localY)||1;
    const endOn=Math.abs(localX)>length*.37&&Math.abs(localY)<length*.21;
    const alongs=endOn?Array(2).fill(Math.sign(localX)*length*.43):[-length*.36,length*.35];
    const lines=alongs.map((along,i)=>{
      const edge=Daylight.hullEdge(hull,along,length*.14);
      const across=(endOn?(i?1:-1):side)*edge*.85;
      const x=ship.x+ca*along-sa*across,y=ship.y+sa*along+ca*across;
      const quay=nearestGround(x,y);
      const qx=quay.x??target.x,qy=quay.y??target.y;
      return {along,across,x:qx+(qx-x)/Math.max(1,quay.distance)*2,y:qy+(qy-y)/Math.max(1,quay.distance)*2};
    });
    return {x:target.x,edge:target.y,a:ship.a,lines,side:endOn?0:side};
  }
  function enterTransport(target,finished=false){
    if(!finished){
      pendingSalvo=null;
      if(!pedestrian&&!marina.mooring){ship.shoreMooring=shoreMooring(target);Harbour.beginMooring(ship,time);}
      const disembark=!pedestrian,boat=disembark?ship:target;
      const type=boat===ship?marina.type:boat.drawType??boat.type;
      const sport=boat===ship?marina.speedboat:boat.speedboat;
      const seat=Hulls.driverModel(type,sport);
      const ca=Math.cos(boat.a),sa=Math.sin(boat.a);
      const world=(x,y)=>({x:boat.x+x*ca-y*sa,y:boat.y+x*sa+y*ca});
      const land=disembark?target:pedestrian;
      const along=(land.x-boat.x)*ca+(land.y-boat.y)*sa;
      const across=(land.y-boat.y)*ca-(land.x-boat.x)*sa;
      const outline=boat===ship?marina.hull():sport?Speedboats.hull(sport):Marinas.hullFor(type);
      const stern=along<-.45*type[3]&&Math.abs(across)<seat.width*.5;
      const edgeX=stern?-.47*type[3]:Math.max(-type[3]*.43,Math.min(type[3]*.38,along));
      const side=Math.sign(across)||Math.sign(seat.y)||1;
      const edgeY=stern?0:Daylight.hullEdge(outline,edgeX,type[3]*.14)*side*.9;
      const aisle=side*seat.width*.31;
      const path=[world(seat.x,seat.y),world(seat.x,aisle),world(edgeX*.85,aisle),
        world(edgeX,edgeY),{x:land.x,y:land.y}];
      transportAnimation=BoatCrew.transferRoute(path,seat,boat.a,disembark,target);
      if(free3D){free3D=false;anchorRun=null;}
      releaseControls();ship.v=ship.sway=ship.thrust=0;
      return;
    }
    if(!pedestrian){
      setThrottleMode(false);
      if(free3D){free3D=false;anchorRun=null;}
      boatZoomBeforeWalking={mode:zoomMode,scale:autoZoomScale};
      ship.v=ship.sway=ship.thrust=ship.sideJet=ship.bowJet=ship.sternJet=ship.propellerDrive=0;
      ship.turboing=false;
      pedestrian={...target,startX:target.x,startY:target.y,a:ship.a,step:0,leftAt:performance.now()};
      walkingZoom=walkingZoomWidths.length-1;
      if(!boardingHintShown){
        boardingHintShown=true;
        try{localStorage.setItem('harbor.boardingHint','1');}catch{}
        message('Du kannst auch andere Boote betreten! Geh am Steg zu einem Boot und drücke F oder „Einsteigen“.',8000);
      }else message('Zu Fuß · Pfeiltasten, WASD oder linker Stick · F zum Einsteigen');
    }else{
      ignitionPending=soundOn&&!!enableAudio();
      if(target!==ship){
        const type=marina.type;
        marina.traffic.splice(marina.traffic.indexOf(target),1);
        if(!marina.ownedBoats||!marina.speedboat){
          marina.traffic.push({...ship,type,drawType:type,speedboat:marina.speedboat,originalLength:marina.originalLength,speed:0,saved:ship,ownedId:marina.ownedBoats?type[0]:undefined});
        }
        marina.board(target);
        ship=target.saved??{x:target.x,y:target.y,a:target.a,v:0,sway:0,thrust:0,engineDir:1,sideJet:0,bowJet:0,sternJet:0,steerPower:0,turboWait:0,energy:2,turbo:100,refillAt:0,cannon:6,torpedo:2,lift:0,waveRoll:0,waveTime:0};
        if(target.ownedId)ship.fuelOwnedId=target.ownedId;
        if(!tankLevels.has(ship))tankLevels.set(ship,.1+Math.random()*.5);
        weaponAngle=ship.a;weaponMode='cannon';weaponSpecial=false;pendingWeapon=null;wakeTrail=[];
      }
      delete ship.shoreMooring;
      pedestrian=null;
      awaitDeparture();
      if(boatZoomBeforeWalking){
        zoomMode=boatZoomBeforeWalking.mode;
        autoZoomScale=boatZoomBeforeWalking.scale;
        boatZoomBeforeWalking=null;
      }
      message(marina.type[1]+' · '+marina.task);
    }
    $('#game-frame').classList.toggle('walking',!!pedestrian);
    $('#game-frame').classList.toggle('armed-port',armedPort());
    overviewPaint=null;updateZoomButton();
    lastHud='';updateHud();
  }
  shoreButton.addEventListener('click',changeTransport);
  function walk(dt){
    const p=pedestrian,axis=(a,b)=>Number(keys.has(a)||keys.has(b));
    const x=joystick.x+axis('d','ArrowRight')-axis('a','ArrowLeft');
    const y=joystick.y+axis('s','ArrowDown')-axis('w','ArrowUp');
    const power=Math.min(1,Math.hypot(x,y));
    if(p.jump){
      const jump=p.jump;jump.elapsed=Math.min(.55,jump.elapsed+dt/1000);
      const fraction=jump.elapsed/.55,travel=jump.distance*fraction;
      const nx=jump.x+Math.cos(jump.angle)*travel,ny=jump.y+Math.sin(jump.angle)*travel;
      if(nearestGround(nx,ny).distance<.1&&!pedestrianBlocked(nx,ny)){p.x=nx;p.y=ny;}
      if(fraction>=1)p.jump=null;
      updateHud();return;
    }
    if(power>.1){
      p.a=Math.atan2(y,x);
      const step=dt*.085*power,dx=Math.cos(p.a)*step,dy=Math.sin(p.a)*step;
      const pieces=Math.max(1,Math.ceil(step/3));
      let moved=0;
      for(let i=0;i<pieces;i++){
        const sx=dx/pieces,sy=dy/pieces,blocked=pedestrianBlocked(p.x,p.y);
        const candidates=[[sx,sy],[sx,0],[0,sy]];
        let next=null,best=-Infinity;
        for(const [mx,my] of candidates){
          if(Math.hypot(mx,my)<.0001)continue;
          const targetX=p.x+mx,targetY=p.y+my;
          const point=nearestGround(targetX,targetY);
          // Bridge small visual seams between a pontoon and the promenade.
          if(point.distance<=10){point.x=targetX;point.y=targetY;}
          else if(point.distance>=nearestGround(p.x,p.y).distance-.001)continue;
          else {point.x=targetX;point.y=targetY;}
          if(!blocked&&pedestrianBlocked(point.x,point.y))continue;
          const progress=(point.x-p.x)*sx+(point.y-p.y)*sy;
          if(progress>best&&progress>.000001){best=progress;next=point;}
        }
        if(!next)break;
        moved+=Math.hypot(next.x-p.x,next.y-p.y);
        p.x=next.x;p.y=next.y;
      }
      p.step+=moved*.42;
    }else p.step=0;
    updateHud();
  }
  function drawWalker(){
    const p=pedestrian;
    ctx.save();ctx.translate(p.x,p.y-(p.jump?Math.sin(Math.PI*p.jump.elapsed/.55)*15:0));ctx.rotate(p.a);
    ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.strokeStyle='#fff0c480';ctx.lineWidth=.55;ctx.stroke();
    BoatCrew.guest(ctx,0,0,0,p.step/9,3,'walk',3);ctx.restore();
  }
  let voyage,energy=Energy.create(),daylightElapsed=0,daylightStart='Mittag';
  let weatherSetting='auto',startWeather='normal';
  const startWeatherSelect=$('#start-weather');
  for(const id of [...MallorcaWeather.types,'off'])startWeatherSelect.append(new Option(MallorcaWeather.profiles[id].name,id));
  try{const saved=localStorage.getItem('harbor.startWeather');if(Object.hasOwn(MallorcaWeather.profiles,saved))startWeather=saved;}catch{}
  startWeatherSelect.value=startWeather;
  startWeatherSelect.onchange=()=>{startWeather=startWeatherSelect.value;try{localStorage.setItem('harbor.startWeather',startWeather);}catch{}};
  let allowedWeather=[...MallorcaWeather.types];
  try{
    const saved=localStorage.getItem('harbor.mallorcaWeather');
    if(saved==='auto'||Object.hasOwn(MallorcaWeather.profiles,saved))weatherSetting=saved;
    const allowed=JSON.parse(localStorage.getItem('harbor.mallorcaWeatherTypes')??'null');
    if(Array.isArray(allowed))allowedWeather=MallorcaWeather.types.filter(id=>allowed.includes(id)||(id==='golden'&&allowed.includes('sunny')&&!allowed.includes('__golden_configured')));
  }catch{}
  if(weatherSetting!=='auto'&&weatherSetting!=='off'&&!allowedWeather.includes(weatherSetting))weatherSetting='auto';
  let mallorcaWeather=MallorcaWeather.create(weatherSetting,Math.random,allowedWeather);
  const weatherSettings=document.querySelectorAll('[data-mallorca-weather]');
  function syncWeatherSettings(){
    for(const option of startWeatherSelect.options)option.disabled=option.value!=='normal'&&option.value!=='off'&&!allowedWeather.includes(option.value);
    if(startWeatherSelect.selectedOptions[0]?.disabled){startWeather='normal';startWeatherSelect.value=startWeather;try{localStorage.setItem('harbor.startWeather',startWeather);}catch{}}
    for(const select of weatherSettings){
      select.replaceChildren(new Option('Automatisch wechselnd','auto'),new Option('Aus','off'));
      for(const id of MallorcaWeather.types){const option=new Option(MallorcaWeather.profiles[id].name,id);option.disabled=!allowedWeather.includes(id);select.append(option);}
      select.value=weatherSetting;
    }
  }
  syncWeatherSettings();
  for(const id of MallorcaWeather.types){
    const label=document.createElement('label'),input=document.createElement('input');
    input.type='checkbox';input.checked=allowedWeather.includes(id);label.append(input,' '+MallorcaWeather.profiles[id].name);$('#weather-types').append(label);
    input.addEventListener('change',()=>{
      allowedWeather=input.checked?[...allowedWeather,id]:allowedWeather.filter(type=>type!==id);
      mallorcaWeather.setAllowed(allowedWeather);
      weatherSetting=mallorcaWeather.mode;syncWeatherSettings();
      try{localStorage.setItem('harbor.mallorcaWeatherTypes',JSON.stringify([...allowedWeather,'__golden_configured']));localStorage.setItem('harbor.mallorcaWeather',weatherSetting);}catch{}
      lastHud='';
    });
  }
  for(const select of weatherSettings){
    select.value=weatherSetting;
    select.addEventListener('change',()=>{
      weatherSetting=select.value;
      for(const other of weatherSettings)other.value=weatherSetting;
      try{localStorage.setItem('harbor.mallorcaWeather',weatherSetting);}catch{}
      mallorcaWeather.setMode(weatherSetting);
      lastHud='';
    });
  }
  let daylightTransition=null,seaDaylightTransition=null;
  function activeDaylight(){
    if(!daylightTransition)return Daylight.state(daylightStart,daylightElapsed);
    const {from,to,started}=daylightTransition,p=Math.min(1,(performance.now()-started)/15000),f=p*p*(3-2*p);
    if(p>=1){
      daylightTransition=null;daylightStart=to.name;daylightElapsed=0;
      if(speedRun?.route.sea&&!seaDaylightTransition)seaLight.selectedIndex=to.name==='Nacht'?2:to.name==='Abend'?1:0;
      return Daylight.state(daylightStart,0);
    }
    return {name:p<.5?from.name:to.name,warm:from.warm+(to.warm-from.warm)*f,dark:from.dark+(to.dark-from.dark)*f,lamps:from.lamps+(to.lamps-from.lamps)*f};
  }
  let preparedPassage=null,passagePreparation=null;
  function preparePassage(){
    if(!marina||pedestrian||transition||mode!=='playing')return;
    const source=marina;
    let port;
    if(source.gates){
      const nearest=source.gates.reduce((best,g)=>{
        const distance=Math.hypot(g.x-ship.x,g.y-ship.y);
        return distance<best.distance?{gate:g,distance}:best;
      },{distance:Infinity});
      if(nearest.distance>600)return;
      port=Marinas.islandPort(nearest.gate.name);
    }else{
      if(!source.connected||ship.x>600)return;
      port=source.index;
    }
    const key=[port,source.type.join('|'),source.originalLength,selectedDifficulty,voyage.parking,harborChoice.size,voyage.size].join(':');
    if(preparedPassage?.source===source&&preparedPassage.key===key||passagePreparation?.source===source&&passagePreparation.key===key)return;
    const task={source,key};
    passagePreparation=task;
    const run=()=>{
      if(passagePreparation!==task||marina!==source||transition){if(passagePreparation===task)passagePreparation=null;return;}
      const model=[...source.type];model[3]=source.originalLength??model[3];
      const fast=source.speedboat;
      const destination=source.gates?
        Marinas.create(port,model,voyage.parking,selectedDifficulty,fast,voyage):
        Mallorca.create({mallorca:true,model,speedboat:fast,light:voyage.light,size:voyage.size,visited:voyage.visited,difficulty:selectedDifficulty,weather:mallorcaWeather});
      preparedPassage={source,key,port,destination};
      passagePreparation=null;
      if(destination.prepareQuays){
        const warm=()=>{if(preparedPassage?.destination===destination)destination.prepareQuays();};
        if(window.requestIdleCallback)requestIdleCallback(warm,{timeout:500});else setTimeout(warm,0);
      }
    };
    if(window.requestIdleCallback)requestIdleCallback(run,{timeout:300});else setTimeout(run,0);
  }
  function beginPassage(gate){
    const speed=Math.hypot(ship.v,ship.sway);
    transition={sailing:true,gate,elapsed:0,duration:900,speed,
      angle:gate?gate.a+Math.PI:Math.PI};
  }
  function passageOpacity(){
    if(!transition?.sailing)return 1;
    const t=Math.abs(2*transition.elapsed/transition.duration-1);
    return t*t*(3-2*t);
  }
  function sailThrough(dt){
    if(mode!=='playing')return;
    const t=transition,mid=t.duration/2;
    const before=t.elapsed;
    t.elapsed=Math.min(t.duration,before+dt);
    time+=(t.elapsed-before)/1000;
    // Keep moving through the arch. Only swap charts under the opaque veil.
    if(before<mid){
      const step=Math.min(mid,t.elapsed)-before;
      const distance=step*.057*Math.max(.65,Math.min(t.speed,2.4));
      ship.x+=Math.cos(t.angle)*distance;
      ship.y+=Math.sin(t.angle)*distance;
      updateWake(step);
      if(t.elapsed>=mid)changeChart(t.gate);
    }
    const step=t.elapsed-Math.max(mid,before);
    if(step>0){
      const distance=ship.v*step*.057;
      moveHull(Math.cos(ship.a)*distance,Math.sin(ship.a)*distance,step*.057);
      updateWake(step);
    }
    if(t.elapsed>=t.duration)transition=null;
  }
  function applyPortWeather(portMap){
    const shelter=MallorcaWeather.createExposure(portMap.width,portMap.height,portMap.shorelines,[]);
    portMap.weather=mallorcaWeather;
    portMap.weatherBoost=selectedDifficulty===2?1.22:1;
    portMap.weatherExposure=(x,y)=>shelter(x,y)*(.28+.55*Math.max(0,1-x/(portMap.width*.45)));
    portMap.waveAt=(x,y)=>Math.min(1,portMap.weather.sea*portMap.weatherExposure(x,y)*portMap.weatherBoost);
    portMap.isDocked=()=>!!pedestrian||!!(dockedActions?.map===portMap&&Math.hypot(ship.x-dockedActions.x,ship.y-dockedActions.y)<30);
  }
  function changeChart(gate){
    pendingSalvo=null;
    const source=marina,inbound=!!source.gates;
    const previousViewWidth=source.width/marinaMagnification();
    const port=inbound?Marinas.islandPort(gate.name):source.index;
    const key=[port,source.type.join('|'),source.originalLength,selectedDifficulty,voyage.parking,harborChoice.size,voyage.size].join(':');
    const prepared=preparedPassage?.source===source&&preparedPassage.key===key?preparedPassage.destination:null;
    preparedPassage=null;passagePreparation=null;
    const model=[...marina.type],fast=marina.speedboat;
    model[3]=marina.originalLength??model[3];
    if(!inbound&&source.ownedBoats)for(const vessel of source.traffic)if(vessel.ownedId)voyage.ownedBoats.set(vessel.ownedId,vessel);
    if(inbound){
      voyage.visited=marina.visited;
      voyage.light=daylightStart;
      voyage.size=harborChoice.size??1;
      harborChoice={port,type:model,speedboat:fast,parking:voyage.parking};
      marina=prepared??Marinas.create(port,model,voyage.parking,selectedDifficulty,fast,voyage);
      // Share the existing weather clock, including the remaining duration of
      // temporary weather. Harbour walls shelter the water from the open sea.
      applyPortWeather(marina);
      Object.assign(ship,marina.start,{a:0});
    }else{
      harborChoice={mallorca:true,model,speedboat:fast,light:voyage.light,size:voyage.size,visited:voyage.visited};
      marina=prepared??Mallorca.create({...harborChoice,difficulty:selectedDifficulty,weather:mallorcaWeather});
      gate=marina.gates.find(g=>Marinas.islandPort(g.name)===port);
      ship.a=gate.a;
      for(const d of [52,80,110,145,185,230]){
        ship.x=gate.x+Math.cos(ship.a)*d;ship.y=gate.y+Math.sin(ship.a)*d;
        if(!collisionInfo())break;
      }
    }
    energy.place(marina,null,contact);
    ship.v=Math.min(normalTopSpeed(),Math.max(.5,transition.speed));ship.sway=ship.turn=0;
    ship.turboing=false;ship.lift=0;ship.waveRoll=0;
    ship.weatherRoll=ship.weatherPitch=ship.weatherHeave=ship.weatherRough=ship.weatherHeadSea=0;
    delete ship.weatherPoseAt;delete ship.weatherPhase;delete ship.weatherExposure;
    passengerCount=0;wakeTrail=[];effects=[];projectiles=[];weaponAngle=ship.a;
    stopNight();zoomMode=zoomStageFor(marina.width/previousViewWidth/autoZoomScale);cameraX=ship.x;cameraY=ship.y;
    $('#boat-info').hidden=true;updateZoomButton();lastHud='';updateHud();
    message(inbound?gate.name+' · Zurück nach Mallorca durch die offene Ausfahrt links':'Mallorca · '+gate.name);
  }
  function checkPassage(from){
    if(marina?.ski)return;
    if(mode!=='playing'||!marina)return;
    if(marina.endless){
      const dx=ship.x<0?marina.width:ship.x>=marina.width?-marina.width:0;
      const dy=ship.y<0?marina.height:ship.y>=marina.height?-marina.height:0;
      if(dx||dy){
        ship.x+=dx;ship.y+=dy;cameraX+=dx;cameraY+=dy;
        for(const p of wakeTrail){p.x+=dx;p.y+=dy;}
        from.x+=dx;from.y+=dy;overviewPaint=null;
      }
      if(!marina.gates)return;
      const gate=Mallorca.crossing(from,ship);
      if(gate)beginPassage(gate);
    }else if(marina.connected&&ship.x<from.x&&Math.min(...boatHull().map(p=>p[0]))<=24)beginPassage();
  }
  var logStats={peak:0,sum:0,samples:0,fuel:{}};
  let departure=null;
  function awaitDeparture(){
    departure={x:ship.x,y:ship.y,map:marina??speedRun,until:Infinity};
  }
  function departureTip(){
    if(!departure||mode!=='playing'||transition||boarding||pedestrian||ship.anchor||ship.passengerTransfer)return;
    if(departure.map!==(marina??speedRun)||time>departure.until){departure=null;return;}
    if(marina?.mooring||marina?.isDocked?.()||Math.abs(ship.v)<.18)return;
    if(Math.hypot(ship.x-departure.x,ship.y-departure.y)<Math.max(18,boatSize().halfL*.76))return;
    if(!Number.isFinite(departure.until))departure.until=time+9;
    if($('#toast').classList.contains('show')||$('#fleet-news').hidden===false)return;
    const tips=[
      'Nimm vor dem Ziel früh Gas weg. Dein Boot gleitet noch weiter.',
      'Mit einem kurzen Schub rückwärts bremst du schneller ab.',
      'Zoome heraus, um die nächste Kurve früher zu sehen.',
      'Unter „Ansicht“ kannst du die Fahrt in 3D verfolgen.',
      'Mit + und − änderst du den Zoom in jeder Ansicht gezielt.',
      'Lenke sanft. Große Schiffe reagieren träger und brauchen mehr Platz zum Abbremsen.'
    ];
    if(!speedRun&&!level().training&&!marina)tips.unshift('Lege parallel zum Steg an und lass das Ruder kurz los.');
    if(marina){
      tips.push('Halte beim Anlegen etwas Abstand zum Nachbarboot, damit dein Heck ausschwenken kann.');
      if(marina.ground)tips.push('Halte am Ufer an und wähle Aussteigen, um das Boot festzumachen und an Land zu gehen.');
      if(marina.connected||marina.gates)tips.push('Neue Boote gibt es bei Andratx Yachts am Nordkai in Port d’Andratx. Halte vor dem Geschäft an oder gehe zur Eingangstür.');
      if(marina.fuelStations?.length)tips.push('An bedienten Tankstellen kannst du das Boot mit dem Premium-Paket waschen lassen.');
      if(marina.gates)tips.push('Bei einem SOS zeigt die Übersicht das Suchgebiet. Halte neben jeder Person ruhig an.',
        'Prüfe vor längeren Hafenaufträgen den Tank und behalte die Restzeit im Blick.');
    }
    const weather=!!((marina?.weather||marina?.connected)&&allowedWeather.length);
    if(weather)tips.unshift('Fahre rückwärts an die Wetterkiste heran. Dann kannst du das Wetter für drei Minuten wählen.');
    const key='harbor.departureTip.'+(weather?'weather':marina?'port':speedRun?'speed':'tour');
    let index=0;
    try{
      index=Math.abs(parseInt(localStorage.getItem(key),10)||0)%tips.length;
      localStorage.setItem(key,String((index+1)%tips.length));
    }catch{}
    departure=null;
    message('Tipp · '+tips[index],5200);
  }
  function resetLevel(continueDaylight=false){
    dockedActions=null;
    free3D=anchored3D=false;anchorRun=null;
    ignitionPending=soundOn&&(mode==='playing'||continueDaylight);
    mallorcaJob=null;currentJobOffer=null;
    seaRescue=null;nextSeaRescue=90;
    mallorcaJobStatus.hidden=true;rescueHold.hidden=true;
    mallorcaJobAction.hidden=true;
    weatherDebrisMap=null;weatherDebris=[];weatherChangeAt=null;
    const harborStart=mode==='playing'&&harborChoice&&(harborChoice.mallorca||harborChoice.port!=null);
    const prior=harborStart&&CaptainProfile.progress();
    const playedBefore=!!Object.keys(prior?.scenarios??{}).some(key=>key.startsWith('marina:'));
    const explicitStart=startWeather==='off'||allowedWeather.includes(startWeather);
    const welcome=harborStart&&!explicitStart?CaptainProfile.harborWelcomeRemaining(playedBefore):0;
    mallorcaWeather=MallorcaWeather.create(weatherSetting,Math.random,allowedWeather,welcome,startWeather);
    weatherQuality.reset();resetQualitySample();
    logStats={peak:0,sum:0,samples:0,fuel:{}};
    if(!continueDaylight){
      daylightElapsed=0;daylightTransition=null;seaDaylightTransition=null;
      const initial=baseHarborLight(level());
      daylightStart=harborChoice?.light??(harborChoice||speedChoice?'Mittag':initial==='night'?'Nacht':initial==='dusk'?'Abend':'Mittag');
    }
    Harbour.reset();
    voyage={light:daylightStart,size:1,parking:!!harborChoice?.parking,fleetState:harborChoice?.fleetState??{boats:[],purchased:[]},ownedBoats:new Map()};
    pedestrian=null;transportAnimation=null;$('#game-frame').classList.remove('walking');
    takeWheel();
    $('#boat-info').hidden=true;
    seaCamera.selectedIndex=0;seaZoom=9;
    chooseIslandView('2d',false);
    speedRun=speedChoice?Speedboats.create(speedChoice.index,speedChoice.type,selectedDifficulty,speedChoice.timeTrial):null;
    if(speedRun?.route.sea&&!speedRun.type.armed){
      const detailed=speedChoice.type.detailed3D;
      freeView.angle=detailed?2.08:Math.PI;
      freeView.elevation=detailed?.11:.205;
    }
    showTempo();
    raceFinish=null;raceTicket=null;
    raceCountdown=mode==='playing'&&(speedRun?.chase||speedRun?.timeTrial)?3000:0;
    raceGreen=0;blockedRaceKeys.clear();releaseControls();
    $('.touch-controls').inert=!!raceCountdown;
    showRaceLight(raceCountdown?'red':null,'3 · Bereitmachen');
    if(speedRun?.timeTrial){
      const name=CaptainProfile.currentName(),track=speedRun.route.variant,difficulty=selectedDifficulty;
      raceTicket=Speedboats.raceApi({action:'start',name,track,difficulty,boat:speedRun.type.name},'POST')
        .then(result=>({...result,name,track,difficulty})).catch(()=>null);
    }
    $('#game-frame').classList.toggle('in-speed',!!speedRun);
    marina=harborChoice?.mallorca?Mallorca.create({...harborChoice,difficulty:selectedDifficulty,weather:mallorcaWeather}):harborChoice?.practice!=null?Mallorca.createPractice(harborChoice):harborChoice?Marinas.create(harborChoice.port,harborChoice.type,harborChoice.parking,selectedDifficulty,harborChoice.speedboat,voyage):null;
    if(marina?.connected||marina?.harbour)applyPortWeather(marina);
    energy=Energy.create();if(!speedRun?.collection)energy.place(marina,speedRun,contact);
    $('#game-frame').classList.toggle('in-port',!!marina);
    $('#game-frame').classList.toggle('armed-port',armedPort());
    lastHud='';
    const current=level(),number=current.n+1;
    runTicket=!marina&&!speedRun&&current.course===undefined&&current.mission===undefined&&Marinas.fleet.some(type=>type[6]===number)
      ?(()=>{const name=CaptainProfile.currentName();return Marinas.api({action:'start',level:number},name).then(result=>({...result,name})).catch(()=>null);})():null;
    proCurrentAngle=proCurrentAngle===null?Math.random()*Math.PI*2:(proCurrentAngle+Math.PI*.5+Math.random()*Math.PI)%(Math.PI*2);
    syncDifficulty();
    stopNight();
    emptyTripMs=0;
    landed=[];highlights=[];repairOffered=false;repairChallenge=null;repairWon=false;cargoPlan=null;
    if(repairLevel!==levelIndex){repairLevel=levelIndex;repairAttempts=0;}
    enemyAttackReadyAt=0;lastAttackingEnemy=null;
    const l=level();
    freight=l.freight?l.freight.orders.map((order,id)=>({...order,id,status:'waiting'})):[];
    // Restore destructible scenery before placing patrols and charges.
    l.initial??={rocks:l.rocks.slice(),buoys:l.buoys.slice(),bases:l.bases.map(b=>({...b}))};
    l.rocks=l.initial.rocks.slice();
    l.buoys=l.initial.buoys.slice();
    l.bases=l.initial.bases.map(b=>({...b}));
    resetLandDamage(l);
    resetCoastLife(l);
    l.depth??=makeDepthField(l);
    time=readyAt=victoryTime=landCheerUntil=0;pendingWeapon=null;pendingSalvo=null;lostPassengers=[];ship={x:l.start[0],y:l.start[1],a:Math.atan2(l.drop[1]-l.start[1],l.drop[0]-l.start[0]),v:0,sway:0,thrust:0,engineDir:1,sideJet:0,bowJet:0,sternJet:0,steerPower:0,sport:l.n%2===1,turboWait:0,scrapes:0,energy:2,turbo:100,refillAt:0,cannon:6+Math.floor(l.n/2),torpedo:2+Math.floor(l.n/5)};weaponMode='cannon';weaponSpecial=false;passengerCount=0;routeStage=0;boarding=null;chargingAt=0;fireHeld=false;enemies=l.enemies.map((e,i)=>({...e,reloadDuration:e.shotClock,v:0,sway:0,sideJet:0,bowJet:0,sternJet:0,hp:2,weapon:"cannon",rounds:0,cannonShots:0,specialCannon:l.n>=14&&selectedDifficulty>0?1:0,specialTorpedo:l.n>=16&&selectedDifficulty===2?1:0,refillAt:0,cannon:ship.cannon,torpedo:ship.torpedo,type:(l.n+i+2)%3}));placeAtDock(l);
    if(speedRun){
      Object.assign(ship,speedRun.start,{lift:0,v:0,sway:0,thrust:0,sideJet:0,bowJet:0,sternJet:0});
      passengerCount=0;zoomMode=zoomStageFor(.75/speedMapMinimum());cameraX=ship.x;cameraY=ship.y;updateZoomButton();
    }
    if(marina){
      Object.assign(ship,marina.start,{a:marina.start.a??0,lift:0,waveRoll:0,waveTime:0});
      if(harborChoice?.mallorca){
        const {x,y,a}=ship;
        const clear=()=>{
          const position={x:ship.x,y:ship.y};
          let safe=true;
          for(const d of [0,12,24,36]){
            ship.x=position.x+Math.cos(a)*d;
            ship.y=position.y+Math.sin(a)*d;
            if(collisionInfo()){safe=false;break;}
          }
          Object.assign(ship,position);
          return safe;
        };
        if(!clear()){
          // Large yachts need a clear departure corridor as well as a clear berth.
          search:for(let radius=12;radius<=360;radius+=12){
            for(let i=0;i<24;i++){
              const angle=a+i*Math.PI/12;
              ship.x=x+Math.cos(angle)*radius;
              ship.y=y+Math.sin(angle)*radius;
              if(clear())break search;
            }
          }
        }
      }
      if(harborChoice){
        const id=harborChoice.model?.[0]??harborChoice.type?.[0]??harborChoice.speedboat?.yacht;
        if(id&&Marinas.fleet.some(type=>type[0]===id))ship.fuelOwnedId=id;
        else if(harborChoice.mallorca)tankLevels.set(ship,.3+Math.random()*.65);
      }
      zoomMode=marina.width>W?zoomStageFor(marina.zoom??1.8):0;cameraX=ship.x;cameraY=ship.y;updateZoomButton();
      passengerCount=0;
    }
    if(mode==='playing'&&!marina&&!speedRun){const target=savedLevelZoom??(window.matchMedia('(max-width: 700px)').matches?2:0);zoomMode=0;autoZoomScale=1;zoomPreview={remaining:2000,target};updateZoomButton();}
    else zoomPreview=null;
    awaitDeparture();
    placeEnemies();placeCharges();resetTraffic();weaponAngle=ship.a;projectiles=[];effects=[];wakeTrail=[];aimVisibleUntil=time*1000+2100;updateHud();}
  function distance(a,b){return Math.hypot(a[0]-ship.x,a[1]-ship.y);}
  function personPosition(d,i){return [d[0]+(i%4)*12-18,d[1]-43-Math.floor(i/4)*10];}
  let shipScale=1;
  try{const saved=Number(localStorage.getItem('harbor.shipScale'));if([.5,.75,1,1.25].includes(saved))shipScale=saved;}catch{}
  function effectiveShipScale(){return marina?marina.type[3]/78:shipScale*(level().mapScale??1);}
  function boatSize(){if(speedRun)return {halfL:speedRun.type.length/2,halfB:speedRun.type.width/2};const base=level().n>=7?{halfL:60,halfB:23}:level().n>=3?{halfL:56,halfB:21}:{halfL:39,halfB:15};return {halfL:base.halfL*effectiveShipScale(),halfB:base.halfB*effectiveShipScale()};}
  // Pixel coordinates relative to the centre of each rendered sprite.
  const hulls=[
    [[39,-2],[39,0],[31,8],[21,12],[7,14],[-16,14],[-34,12],[-39,9],[-39,-8],[-36,-10],[-24,-13],[9,-15],[24,-10]],
    [[56,-2],[56,1],[46,9],[32,15],[20,17],[-45,19],[-54,16],[-56,8],[-56,-12],[-53,-18],[-47,-21],[23,-19],[40,-13]],
    [[60,0],[48,11],[32,19],[18,23.5],[-34,23.5],[-48,20],[-60,13],[-60,-13],[-48,-20],[-34,-23.5],[18,-23.5],[32,-19],[48,-11]]
  ];
  function localHull(){if(marina)return marina.hull();if(speedRun)return speedRun.hull();return hulls[level().n>=7?2:level().n>=3?1:0].map(([x,y])=>[x*effectiveShipScale(),y*effectiveShipScale()]);}
  function boatHull(){
    const c=Math.cos(ship.a),s=Math.sin(ship.a);
    return localHull().map(([x,y])=>[ship.x+x*c-y*s,ship.y+x*s+y*c]);
  }
  function enemyHull(enemy){const angle=enemy.angle??Math.sin(enemy.phase)*.28,c=Math.cos(angle),s=Math.sin(angle);return patrolShapes[enemy.type].map(([x,y])=>[enemy.x+x*c-y*s,enemy.y+x*s+y*c]);}
  // Minimum translation of the moving hull along a separating axis.
  function contact(a,b){
    let best=null, depth=Infinity;
    for(const poly of [b,a])for(let i=0;i<poly.length;i++){
      const p=poly[i],q=poly[(i+1)%poly.length];
      const dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy);
      if(!len)continue;
      const nx=-dy/len,ny=dx/len;
      let minA=Infinity,maxA=-Infinity,minB=Infinity,maxB=-Infinity;
      for(const [x,y] of a){const d=x*nx+y*ny;minA=Math.min(minA,d);maxA=Math.max(maxA,d);}
      for(const [x,y] of b){const d=x*nx+y*ny;minB=Math.min(minB,d);maxB=Math.max(maxB,d);}
      const plus=maxB-minA+.55,minus=maxA-minB+.55;
      if(plus<=0||minus<=0)return null;
      if(Math.min(plus,minus)<depth){
        depth=Math.min(plus,minus);
        const sign=plus<minus?1:-1;
        best={nx:nx*sign,ny:ny*sign,depth};
      }
    }
    return best;
  }

  const outlines=new WeakMap();
  function obstacle(item){
    if(outlines.has(item))return outlines.get(item);
    const [x,y,w]=item,points=[];
    const angle=w?-.18:0,c=Math.cos(angle),s=Math.sin(angle);
    for(let i=0;i<32;i++){
      const scale=level().mapScale??1;
      const a=i*Math.PI/16,u=(w?w+3:14)*Math.cos(a)*scale,v=(w?w*.82+1:14)*Math.sin(a)*scale;
      points.push([x+c*u-s*v,y+s*u+c*v]);
    }
  outlines.set(item,points);
    return points;
  }

  function collisionInfo(boat=ship){
    const hull=boat===ship?boatHull():enemyHull(boat),l=level();
    if(speedRun)return speedRun.collision(hull,contact);
    const maxX=marina?.width??W,maxY=marina?.height??H;
    for(const [x,y] of hull){
      if(marina?.endless)break;
      // The detail harbour has open water beyond the western edge.
      if(x<15&&!marina?.connected)return {nx:1,ny:0,depth:15-x};
      if(x>maxX-15)return {nx:-1,ny:0,depth:x-maxX+15};
      if(y<15)return {nx:0,ny:1,depth:15-y};
      if(y>maxY-15)return {nx:0,ny:-1,depth:y-maxY+15};
    }
    if(marina)return marina.collision(hull,contact)||null;
    if(l.lock){
      for(const gate of lockGates(l.lock)){
        const hit=contact(hull,gate);
        if(hit)return hit;
      }
    }
    if(l.strips){
      const first=Math.max(0,Math.floor((boat.x-80)/8));
      const last=Math.min(119,Math.floor((boat.x+80)/8));
      for(const offset of [0,120])for(let i=first;i<=last;i++){
        const hit=contact(hull,l.strips[offset+i]);
        if(hit)return hit;
      }
    }
    for(const items of [l.buoys,l.rocks])for(const item of items){
      if(Math.hypot(boat.x-item[0],boat.y-item[1])>95)continue;
      const hit=contact(hull,obstacle(item));
      if(hit)return hit;
    }
    for(const enemy of enemies){
      if(enemy===boat||!enemy.alive||Math.hypot(boat.x-enemy.x,boat.y-enemy.y)>115)continue;
      const hit=contact(hull,enemyHull(enemy));
      if(hit)return {...hit,other:enemy};
    }
    if(boat!==ship&&Math.hypot(boat.x-ship.x,boat.y-ship.y)<115){
      const hit=contact(hull,boatHull());
      if(hit)return {...hit,other:ship};
    }
    return null;
  }

  function placeAtDock(l){
    if(l.training){ship.x=l.pickup[0];ship.y=l.pickup[1];ship.a=Math.atan2(l.drop[1]-ship.y,l.drop[0]-ship.x);passengerCount=l.count;routeStage=1;return;}
    ship.x=l.pickup[0];ship.y=l.pickup[1]-10+boatSize().halfB+6;
    ship.a=l.drop[0]>=l.pickup[0]?0:Math.PI;
  }

  function onLand(l,x,y,margin=0){
    const lo=Math.max(0,Math.floor((x-margin)/8)),hi=Math.min(120,Math.ceil((x+margin)/8));
    for(let i=lo;i<=hi;i++){
      if(y-margin<=l.shores[0].points[i][1]||y+margin>=l.shores[1].points[i][1])return true;
    }
    return false;
  }

  // Resolve rotation independently so a tight corner never blocks reversing.
  function turnHull(delta){
    const {x,y,a}=ship;
    for(let scale=1;scale>.01;scale*=.5){
      ship.x=x;ship.y=y;ship.a=a+delta*scale;
      for(let i=0;i<8;i++){
        const hit=collisionInfo();
        if(!hit)return;
        ship.x+=hit.nx*(hit.depth+.04);
        ship.y+=hit.ny*(hit.depth+.04);
        if(Math.hypot(ship.x-x,ship.y-y)>Math.abs(delta)*66+.3)break;
      }
    }
    ship.x=x;ship.y=y;ship.a=a;
  }

  function trafficHull(v,x=v.x,y=v.y){
    const type=v.drawType??v.type;
    const points=v.speedboat?Speedboats.hull(v.speedboat):Marinas.hullFor(type);
    const c=Math.cos(v.a),s=Math.sin(v.a);
    return points.map(([u,z])=>[x+u*c-z*s,y+u*s+z*c]);
  }
  function shoveTraffic(v,dx,dy){
    if(!marina||!v||!marina.traffic.includes(v))return false;
    const hit=marina.collision(trafficHull(v,v.x+dx,v.y+dy),contact,v);
    if(hit&&!hit.other)return false;
    if(hit?.other)return false;
    v.x+=dx;v.y+=dy;
    v.motionSpeed=(v.motionSpeed??0)*.65;
    return true;
  }
  function damageTraffic(v,impact){
    if(!marina?.traffic.includes(v)||time-(v.lastImpact??-3)<1.3)return;
    v.lastImpact=time;v.damage=Math.min(1,(v.damage??0)+.025+impact*.075);
  }
  function reactToHorn(long,people=true){
    const range=long?850:280;
    for(const boat of marina?.traffic??traffic){
      if(boat.kind==='swimmer'||boat.kind==='canoe')continue;
      const dx=ship.x-boat.x,dy=ship.y-boat.y,distance=Math.hypot(dx,dy);
      if(distance>range||distance<1)continue;
      const approaching=(dx*Math.cos(boat.a)+dy*Math.sin(boat.a))/distance>.2;
      const moving=marina?!!boat.route||!marina.available?.(boat):true;
      if(!moving&&!(boat.motionSpeed>1))continue;
      if(approaching&&distance<330){
        boat.hornYield={until:time+3+Math.random()*2,turn:1,slow:.45};
      }else if(long&&Math.random()<.78){
        boat.hornYield={until:time+2+Math.random()*3,turn:0,slow:Math.random()<.45?0:.15+Math.random()*.25};
      }
    }
    if(long||!people||!marina)return;
    if(hornGuests.chart!==marina){hornGuests.chart=marina;hornGuests.people.clear();hornGuests.visitors.length=0;}
    hornGuests.visitors=hornGuests.visitors.filter(guest=>time<guest.end);
    for(const guest of harborGuests()){
      if(Math.hypot(guest.x-ship.x,guest.y-ship.y)>290||Math.random()>.7||guest.hornActivity)continue;
      const [x,y,X,Y]=marina.guestPaths[guest.id];
      const [toX,toY]=Math.hypot(X-ship.x,Y-ship.y)<Math.hypot(x-ship.x,y-ship.y)?[X,Y]:[x,y];
      const duration=Math.max(.35,Math.hypot(toX-guest.x,toY-guest.y)/27);
      hornGuests.people.set(guest.id,{...guest,toX,toY,start:time,duration,end:time+duration+1.5+Math.random()*1.5});
    }
    for(const [x,y,toX,toY] of (marina.hornExits??[])){
      if(Math.hypot(toX-ship.x,toY-ship.y)>300||Math.random()>.65||hornGuests.visitors.some(g=>g.x===x&&g.y===y))continue;
      const duration=Math.max(.4,Math.hypot(toX-x,toY-y)/28),start=time+Math.random()*.35;
      hornGuests.visitors.push({id:100+hornGuests.visitors.length,x,y,toX,toY,start,duration,end:start+duration+1.5+Math.random()*1.5});
    }
  }
  function resolveTraffic(v,next,dt){
    const warning=v.hornYield?.until>time?v.hornYield:null;
    if(warning&&warning.slow===0){
      v.a=next.previousAngle??v.a;v.motionSpeed=0;v.yawRate=0;next.reached=false;
      return false;
    }
    const length=(v.drawType??v.type)[3],handling=Math.max(.22,Math.min(1,Math.sqrt(16/Marinas.dataFor(v.type)[0])));
    const previousAngle=next.previousAngle??v.a,requestedAngle=v.a;
    // Compensate for wind and tide progressively on the final approach.
    if(!next.reached){
      const drift=currentAt(v.x,v.y),weather=marina.weather;
      const exposure=marina.weatherExposure?.(v.x,v.y)??1;
      const leeway=exposure*handling*(v.type[0]==='sail'?.095:.055);
      const step=dt*Math.min(1,Math.hypot(next.goalX-v.x,next.goalY-v.y)/24,(v.motionSpeed??0)/10);
      next.x+=step*(drift.x+(weather?.windX??0)*leeway);
      next.y+=step*(drift.y+(weather?.windY??0)*leeway);
    }
    const dx=next.x-v.x,dy=next.y-v.y,distance=Math.hypot(dx,dy);
    const bearing=distance>.001?Math.atan2(dy,dx):requestedAngle;
    const speed=v.motionSpeed??0,maxStep=Math.max(distance,Math.min(32,Math.max(14,speed))*dt);
    const clearance=length*.5+Math.max(120,speed*3);
    const nearby=[ship,...marina.traffic].filter(other=>other!==v&&Math.hypot(other.x-v.x,other.y-v.y)<clearance+(other===ship?marina.type[3]:(other.drawType??other.type)[3])*.5)
      .map(other=>({other,length:other===ship?marina.type[3]:(other.drawType??other.type)[3],hull:other===ship?boatHull():trafficHull(other)}));
    v.a=previousAngle;
    const originalHull=trafficHull(v);
    const overlaps=nearby.map(entry=>contact(originalHull,entry.hull));
    const shore=marina.collision(originalHull,contact,v,true);
    const escape={x:0,y:0};
    for(const hit of [...overlaps,shore])if(hit){
      escape.x+=hit.nx*(hit.depth+2);escape.y+=hit.ny*(hit.depth+2);
    }
    const trapped=Math.hypot(escape.x,escape.y)>.01;
    const goalDistance=Math.hypot((next.goalX??next.x)-v.x,(next.goalY??next.y)-v.y);
    const nav=v.navigation??={goalX:next.goalX,goalY:next.goalY,best:goalDistance,age:0,escape:0};
    if(nav.goalX!==next.goalX||nav.goalY!==next.goalY||goalDistance<nav.best-10){
      Object.assign(nav,{goalX:next.goalX,goalY:next.goalY,best:goalDistance,age:0});
    }else nav.age+=dt;
    const forwardX=Math.cos(bearing),forwardY=Math.sin(bearing);
    let steering=0,slow=1;
    for(const {other,length:otherLength} of nearby){
      const rx=other.x-v.x,ry=other.y-v.y;
      const ahead=rx*forwardX+ry*forwardY,lateral=-rx*forwardY+ry*forwardX;
      const opposing=Math.cos(other.a-bearing)<-.35;
      const beam=(length+otherLength)*.18+13+otherLength*.25*Math.abs(Math.sin(other.a-bearing));
      const range=(length+otherLength)*.5+Math.max(speed,other.motionSpeed??0)*(opposing?2.8:1.9)+24;
      // Give way to crossing traffic from starboard and to outbound
      // craft in the narrow approach. Compare closest positions in 3 s.
      const velocity=other===ship?ship.v*57:other.motionSpeed??0;
      const ux=Math.cos(other.a)*velocity-forwardX*speed;
      const uy=Math.sin(other.a)*velocity-forwardY*speed;
      const closest=-(rx*ux+ry*uy)/(ux*ux+uy*uy+1);
      const crossing=lateral>0&&Math.sin(other.a-bearing)<-.4;
      const entering=marina.harbour&&v.x<320&&forwardX>.4&&opposing;
      if(ahead>0&&Math.abs(velocity)>2&&(crossing||entering)&&closest>0&&closest<3&&Math.hypot(rx+ux*closest,ry+uy*closest)<beam+8){
        slow=Math.min(slow,entering?.1:.22);
        steering+=.18;
        nav.age=0;
      }
      if(ahead<0||ahead>range||Math.abs(lateral)>beam*1.6)continue;
      const threat=(1-ahead/range)*(1-Math.min(1,Math.abs(lateral)/(beam*1.6)));
      // In an encounter, both captains turn to starboard.
      steering+=(opposing||Math.abs(lateral)<beam*.3?1:-Math.sign(lateral))*threat;
      slow=Math.min(slow,Math.max(.32,1-threat*.8));
    }
    if(warning){
      steering+=warning.turn*.72;
      slow=Math.min(slow,warning.slow);
      nav.age=0;nav.escape=0;
      v.motionSpeed*=Math.exp(-dt*2.8*(1-warning.slow));
    }
    const turn=Math.max(-.92,Math.min(.92,steering*1.45));
    function safe(x,y,angle){
      // Check the whole short motion, including the swept bow while turning.
      for(const fraction of [.5,1]){
        v.a=previousAngle+Speedboats.angleDiff(angle,previousAngle)*fraction;
        const hull=trafficHull(v,v.x+(x-v.x)*fraction,v.y+(y-v.y)*fraction);
        const wall=marina.collision(hull,contact,v,true);
        if(wall&&(!shore||wall.depth>=shore.depth-.001||wall.nx*shore.nx+wall.ny*shore.ny<.85))return false;
        for(let i=0;i<nearby.length;i++){
          const hit=contact(hull,nearby[i].hull),before=overlaps[i];
          if(hit&&(!before||hit.depth>before.depth+.001))return false;
        }
      }
      return true;
    }
    function attempt(direction,step,angle,reached=false){
      const x=v.x+Math.cos(direction)*step,y=v.y+Math.sin(direction)*step;
      if(!safe(x,y,angle)){v.a=previousAngle;return false;}
      v.a=angle;next.x=x;next.y=y;next.reached=reached;
      const progress=(x-v.x)*forwardX+(y-v.y)*forwardY;
      if(progress>distance*.35)v.blockedFor=Math.max(0,(v.blockedFor??0)-dt*2);
      return true;
    }
    const angleFor=direction=>previousAngle+Math.max(-1.25*handling*dt,Math.min(1.25*handling*dt,Speedboats.angleDiff(direction,previousAngle)));
    if(trapped){
      const direction=Math.atan2(escape.y,escape.x);
      for(const offset of [0,.45,-.45,.9,-.9]){
        if(attempt(direction+offset,maxStep*.7,angleFor(direction+offset)))return true;
      }
    }
    if(!trapped&&nav.age>2.4&&nav.escape<=0){
      nav.escape=1.5;nav.age=0;nav.best=goalDistance;
      // Give oncoming traffic room by backing away on a clear diagonal.
      const preference=turn<-.15?-1:1;
      nav.escapeBearing=bearing+preference*2.15;
    }
    if(!trapped&&nav.escape>0){
      nav.escape-=dt;
      for(const offset of [0,.45,-.45,Math.PI]){
        const direction=nav.escapeBearing+offset;
        if(attempt(direction,maxStep*.7,angleFor(direction+Math.PI)))return true;
      }
    }
    if(!trapped&&attempt(bearing+turn,distance*slow,turn?angleFor(bearing+turn):requestedAngle,next.reached&&(!turn&&slow===1||distance<.001)))return true;
    v.blockedFor=(v.blockedFor??0)+dt;
    // A stopped boat gives space first, then tries a wider detour or reverses.
    const side=turn<-.15?-1:1;
    const angles=v.blockedFor>1.3?[side*.7,side*1.2,-side*.7,-side*1.2,side*1.65,-side*1.65,Math.PI]:
      [side*.5,side*.95,-side*.5,-side*.95];
    for(const offset of angles){
      const direction=bearing+offset,angle=Math.abs(offset)>2.5?previousAngle:angleFor(direction);
      if(attempt(direction,maxStep*(Math.abs(offset)>2.5?.6:.75)*(warning?warning.slow:1),angle))return true;
    }
    // A stationary hull can still safely rotate to prepare its next manoeuvre.
    if(!safe(v.x,v.y,requestedAngle))v.a=previousAngle;
    else v.a=requestedAngle;
    v.motionSpeed=Math.max(0,speed*(1-dt*3));
    next.reached=false;
    return false;
  }
  function moveHull(dx,dy,frameStep){
    const c=Math.cos(ship.a),s=Math.sin(ship.a);
    let vx=c*ship.v-s*ship.sway,vy=s*ship.v+c*ship.sway;
    let impact=0,other,impactPoint;
    for(let pass=0;pass<4;pass++){
      const x=ship.x,y=ship.y;
      // A berthed boat may already touch a pier. Permit movement out of that contact.
      ship.x+=dx;ship.y+=dy;
      let hit=collisionInfo();
      if(!hit)break;
      if(marina){
        ship.x=x;ship.y=y;const initial=collisionInfo();ship.x=x+dx;ship.y=y+dy;
        if(initial&&initial.other===hit.other&&initial.nx*hit.nx+initial.ny*hit.ny>.9&&
          dx*initial.nx+dy*initial.ny>0&&hit.depth<initial.depth-.001)break;
      }
      let lo=0,hi=1;
      for(let i=0;i<12;i++){
        const t=(lo+hi)/2;
        ship.x=x+t*dx;ship.y=y+t*dy;
        const candidate=collisionInfo();
        if(candidate){hi=t;hit=candidate;}else lo=t;
      }
      ship.x=x+lo*dx;ship.y=y+lo*dy;
      const {nx,ny}=hit,into=Math.max(0,-vx*nx-vy*ny);
      if(into>impact){impact=into;other=hit.other;impactPoint={x:ship.x-nx*45,y:ship.y-ny*45};}
      const tangent=vy*nx-vx*ny;
      // Divert part of steep impacts along the surface. Keep existing drift.
      const sign=Math.abs(tangent)>.015?Math.sign(tangent):Math.sign(-ship.turn||-ship.bowJet||ship.slideSign||1);
      const assist=pass===0?sign*Math.max(0,into*.32-Math.abs(tangent)):0;
      ship.slideSign=sign;
      const trafficHit=marina?.traffic.includes(hit.other);
      const rebound=trafficHit?into*.22:0;
      if(trafficHit&&into>.08)shoveTraffic(hit.other,-nx*Math.min(4,into*.8),-ny*Math.min(4,into*.8));
      vx+=nx*(into+rebound)-ny*assist;vy+=ny*(into+rebound)+nx*assist;
      const slide=(dy*nx-dx*ny+assist*frameStep)*(1-lo);
      dx=-ny*slide;dy=nx*slide;
      if(Math.abs(slide)<.0001)break;
    }
    ship.v=c*vx+s*vy;ship.sway=c*vy-s*vx;
    if(impact>.045){
      bump(ship,impactPoint,impact);
      if(other){if(marina?.traffic.includes(other))damageTraffic(other,impact);else bump(other,ship,impact,true);}
    }
  }
  function hurt(boat,amount,point,burning=true){
    const player=boat===ship,key=player?'energy':'hp';
    if(player?mode!=='playing':!boat.alive)return;
    const damage=player?amount*.7:amount;
    if(player)logStats.damage=(logStats.damage??0)+damage;
    boat[key]=Math.max(0,Math.round(((boat[key]??2)-damage)*100)/100);
    if(player){boat.lastDamageAt=time;boat.repairCrew=false;boat.cheerUntil=0;boat.panicUntil=time+3.5;react('panic');}
    scar(boat,point,burning);
    if(player&&boat[key]<=.4&&(!repairOffered||boat[key]===0)&&coins>=repairPrice()){
      offerRepair();return;
    }
    if(boat[key]>0)return;
    if(player){
      sinkPlayer();
    }else{
      boat.alive=false;boat.sunkAt=time;boat.targeting=0;
      effects.push({x:boat.x,y:boat.y,kind:'debris',life:1500,power:1});
    }
  }
  function sinkPlayer(){
    takeWheel();
    boarding=null;mode='sinking';sinkingElapsed=0;
    message('Rumpf zerstört · Boot sinkt!');
  }

  function offerRepair(){
    repairOffered=true;
    repairWon=false;
    mode='repair-offer';
    boarding=null;
    releaseControls();
    showCoins();
    $('#repair-title').textContent=ship.energy<=.4?'Rumpf in Gefahr!':'Boot reparieren';
    $('#repair-copy').textContent='Setze '+repairPrice()+' Goldmünzen ein. Halte den Marker 10 Sekunden lang möglichst genau in der wandernden Spur. Ab 75 % Genauigkeit erhält dein Boot mindestens 80 % Rumpfgesundheit. Der Einsatz wird auch bei einem Fehlschlag verbraucht.';
    const damage=Math.round(100-ship.energy*50);
    $('#repair-damage-text').textContent='Aktueller Rumpfschaden · '+damage+' %';
    $('#repair-damage-bar').value=damage;$('#repair-damage').hidden=false;
    $('#repair-challenge').hidden=true;
    $('#repair-accept').hidden=false;
    $('#repair-accept').textContent=repairPrice()+' Münzen einsetzen';
    $('#repair-decline').hidden=false;
    $('#repair-decline').textContent='Ablehnen';
    repairDialog.showModal();
    jingle('alarm');
    updateHud();
  }

  function beginRepair(){
    const retry=mode==='repair-result'&&!repairWon;
    const price=repairPrice();
    if((mode!=='repair-offer'&&!retry)||coins<price)return;
    changeCoins(-price);
    repairAttempts++;
    releaseControls();
    const now=new Date();
    const day=[now.getFullYear(),now.getMonth()+1,now.getDate()].join('-');
    const storageKey='harbor.repair.daily.'+encodeURIComponent(CaptainProfile.currentName());
    let daily={day,count:0};
    try{
      const saved=JSON.parse(localStorage.getItem(storageKey)||'null');
      if(saved?.day===day&&Number.isSafeInteger(saved.count)&&saved.count>=0)daily=saved;
    }catch{}
    daily.count++;
    try{localStorage.setItem(storageKey,JSON.stringify(daily));}catch{}
    const difficulty=daily.count-1;
    const interval=1.5/(1+.08*difficulty);
    const count=Math.ceil(repairDuration/interval)+1;
    const patterns=[
      (i)=>.5+.25*Math.sin(i*1.1),
      (i)=>.5+.23*Math.sin(i*.68)+.1*Math.sin(i*1.8),
      (i)=>[.5,.25,.25,.68,.75,.44,.27,.68][i%8],
      (i)=>.5+.28*Math.sin(i*1.55),
      ()=>.18+Math.random()*.64,
      (i)=>i%4<2?.25+Math.random()*.12:.64+Math.random()*.12
    ];
    const pattern=patterns[Math.floor(Math.random()*patterns.length)];
    const points=[.5,...Array.from({length:count},(_,i)=>Math.max(.16,Math.min(.84,pattern(i+1)+(Math.random()-.5)*.16)))];
    const tolerance=.065+.04/(1+difficulty*.16);
    const obstacles=[];
    if(daily.count>=3&&Math.random()<.65){
      const count=daily.count>=5&&Math.random()<.5?2:1;
      const start=3.1+Math.random()*1.1;
      obstacles.push(start);
      if(count===2)obstacles.push(start+2.7+Math.random()*.8);
    }
    repairChallenge={elapsed:0,correct:0,position:.5,points,interval,tolerance,obstacles,jumpUntil:0,hitObstacle:false};
    mode='repair-play';
    $('#repair-title').textContent='Folge der Spur';
    $('#repair-copy').textContent='Versuch '+daily.count+' heute. Steuere den Marker in der Spur. Für die Reparatur brauchst du mindestens 75 % Genauigkeit.'+
      (obstacles.length?' Springe über die Hindernisse, bevor sie den Marker erreichen.':'');
    $('#repair-jump').hidden=!obstacles.length;
    $('#repair-challenge').hidden=false;
    $('#repair-accept').hidden=true;
    $('#repair-decline').hidden=true;
    drawRepair();
    last=performance.now();
  }

  function repairPath(seconds){
    const position=Math.max(0,Math.min(repairDuration,seconds))/repairChallenge.interval;
    const index=Math.min(repairChallenge.points.length-2,Math.floor(position));
    const t=Math.min(1,position-index),smooth=t*t*(3-2*t);
    return repairChallenge.points[index]*(1-smooth)+repairChallenge.points[index+1]*smooth;
  }

  function jumpRepair(){
    if(mode!=='repair-play'||!repairChallenge.obstacles.length)return;
    const r=repairChallenge;
    if(r.elapsed<r.jumpUntil)return;
    r.jumpUntil=r.elapsed+.85;
    drawRepair();
  }

  function drawRepair(){
    const r=repairChallenge,c=repairContext,w=repairCanvas.width,h=repairCanvas.height;
    const markerX=156,scrollSpeed=160,tolerance=r.tolerance;
    const target=repairPath(r.elapsed),aligned=Math.abs(r.position-target)<=tolerance;
    c.fillStyle='#0a2632';c.fillRect(0,0,w,h);
    c.strokeStyle='#224451';c.lineWidth=1;
    for(let i=1;i<6;i++){
      c.beginPath();c.moveTo(0,h*i/6);c.lineTo(w,h*i/6);c.stroke();
    }
    const offset=r.elapsed*scrollSpeed%40;
    for(let x=-offset;x<w;x+=40){
      c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();
    }
    const pathEnd=Math.min(w,markerX+(repairDuration-r.elapsed)*scrollSpeed);
    const trace=(offsetY)=>{
      c.beginPath();
      for(let x=0;x<=pathEnd;x+=4){
        const y=(repairPath(r.elapsed+(x-markerX)/scrollSpeed)+offsetY)*h;
        if(x===0)c.moveTo(x,y);else c.lineTo(x,y);
      }
    };
    c.lineJoin='round';c.lineCap='round';
    trace(0);c.strokeStyle='#265d5d';c.lineWidth=tolerance*h*2;c.stroke();
    for(const edge of [-tolerance,tolerance]){
      trace(edge);c.strokeStyle='#74e9c7';c.lineWidth=2;c.stroke();
    }
    trace(0);c.setLineDash([6,7]);c.strokeStyle='#c1ffe4';c.lineWidth=1.5;c.stroke();c.setLineDash([]);
    for(const obstacle of r.obstacles){
      const x=markerX+(obstacle-r.elapsed)*scrollSpeed;
      if(x<0||x>w)continue;
      const y=repairPath(obstacle)*h;
      c.fillStyle='#ffae57';c.strokeStyle='#672d20';c.lineWidth=3;
      c.beginPath();c.moveTo(x-12,y+tolerance*h);c.lineTo(x-12,y-tolerance*h);
      c.lineTo(x+12,y-tolerance*h);c.lineTo(x+12,y+tolerance*h);c.closePath();c.fill();c.stroke();
      c.fillStyle='#6b3122';c.fillRect(x-8,y-3,16,6);
    }
    c.strokeStyle='#e2f6ec88';c.lineWidth=1;
    c.beginPath();c.moveTo(markerX,0);c.lineTo(markerX,h);c.stroke();
    const jumping=r.jumpUntil>r.elapsed;
    if(jumping){c.beginPath();c.ellipse(markerX,r.position*h+10,12,4,0,0,Math.PI*2);c.fillStyle='#05151b88';c.fill();}
    c.beginPath();c.arc(markerX,r.position*h-(jumping?12:0),jumping?12:10,0,Math.PI*2);
    c.fillStyle=aligned?'#32ed78':'#ff3345';c.fill();
    c.strokeStyle='#fff4dc';c.lineWidth=3;c.stroke();
    $('#repair-time').textContent=Math.max(0,repairDuration-r.elapsed).toFixed(1).replace('.',',')+' s';
    $('#repair-accuracy').textContent=Math.floor(r.elapsed?r.correct/r.elapsed*100+1e-7:0)+' %';
    $('#repair-progress').value=r.elapsed;
  }

  function updateRepair(realSeconds){
    if(mode!=='repair-play')return;
    const r=repairChallenge;
    let remaining=Math.min(.25,realSeconds,repairDuration-r.elapsed);
    const up=keys.has('ArrowUp')||keys.has('w'),down=keys.has('ArrowDown')||keys.has('s');
    const direction=Math.max(-1,Math.min(1,Number(down)-Number(up)+repairStick.y));
    while(remaining>1e-8){
      const step=Math.min(remaining,1/120);
      r.position=Math.max(.06,Math.min(.94,r.position+direction*step*.92));
      const before=r.elapsed;
      r.elapsed+=step;
      if(r.obstacles.some(t=>before<t&&r.elapsed>=t&&r.jumpUntil<=t)){
        r.hitObstacle=true;finishRepair();return;
      }
      if(Math.abs(r.position-repairPath(r.elapsed))<=r.tolerance)r.correct+=step;
      remaining-=step;
    }
    drawRepair();
    if(r.elapsed>=repairDuration-1e-7)finishRepair();
  }

  function finishRepair(){
    const r=repairChallenge,accuracy=r.correct/(r.hitObstacle?Math.max(r.elapsed,.001):repairDuration);
    const won=!r.hitObstacle&&accuracy>=repairRequired-1e-7;
    repairWon=won;
    mode='repair-result';
    releaseControls();
    if(won){
      ship.energy=Math.max(ship.energy,1.6);
      ship.rudderDamage=false;
      ship.scars=ship.scars?.slice(-1)||[];
      repairOffered=false;
      jingle('success');
    }else jingle('bump');
    $('#repair-title').textContent=won?'Reparatur gelungen!':'Reparatur fehlgeschlagen';
    const canRetry=!won&&coins>=repairPrice();
    $('#repair-copy').textContent=(r.hitObstacle?'Hindernis getroffen. ':'')+Math.floor(accuracy*100+1e-5)+' % Genauigkeit. '+(won?'Das Boot hat mindestens 80 % Rumpfgesundheit.':canRetry?'Ein weiterer Versuch kostet '+repairPrice()+' Goldmünzen.':!won?'Für einen weiteren Versuch fehlen '+Math.max(0,repairPrice()-coins)+' Goldmünzen.':ship.energy?'Dein Boot bleibt beschädigt.':'Das Boot kann nicht mehr gerettet werden.');
    $('#repair-challenge').hidden=true;
    $('#repair-accept').textContent=canRetry?'Erneut versuchen · '+repairPrice()+' Münzen':ship.energy?'Weiterfahren':'Weiter';
    $('#repair-accept').hidden=false;
    $('#repair-decline').hidden=!canRetry;
    $('#repair-decline').textContent=ship.energy?'Weiterfahren':'Weiter';
    $('#repair-damage-bar').value=Math.round(100-ship.energy*50);
    $('#repair-damage-text').textContent='Aktueller Rumpfschaden · '+$('#repair-damage-bar').value+' %';
    updateHud();
    if(won){const bar=$('#energy-fill');bar.parentElement.classList.remove('repair-highlight');void bar.offsetWidth;bar.parentElement.classList.add('repair-highlight');}
  }

  function resumeAfterRepair(){
    if(mode!=='repair-offer'&&mode!=='repair-result')return;
    releaseControls();
    repairDialog.close();
    repairChallenge=null;
    if(ship.energy<=0)sinkPlayer();
    else{
      ship.v=ship.sway=ship.thrust=0;
      ship.sideJet=ship.bowJet=ship.sternJet=0;
      ship.turboing=false;ship.steerPower=0;
      mode='playing';
    }
    last=performance.now();
    updateHud();
  }

  function collisionSound(impact,distance){
    if(impact<.3||!soundOn||document.hidden||!enableAudio())return;
    const strength=Math.min(1,Math.max(0,(impact-.3)/2.7));
    const volume=(.28+.72*strength)/(1+distance/100);
    voice(115-35*strength,.16+.18*strength,'sine',.13*volume,38);
    voice(265-75*strength,.10+.13*strength,'triangle',.065*volume,85,.012);
    spray(1050+500*strength,.16+.28*strength,.22*volume,.008);
    if(strength>.35){
      for(let i=0;i<3;i++){
        const delay=.06+i*.065;
        voice(680-i*110,.075,'triangle',.025*volume*strength,230,delay);
      }
      spray(1700,.48,.12*volume*strength,.06);
    }
  }
  function bump(boat,point,impact=.6,silent=false){
    if(time-(boat.lastImpact??-2)<1.3)return;
    boat.lastImpact=time;
    if(boat===ship)navigator.vibrate?.(Math.round(45+Math.min(130,impact*65)));
    const difficulty=boat===ship?[.8,1,1.3][selectedDifficulty]:1;
    const multiplier=boat===ship&&speedRun?1.8:1;
    const damage=Math.min(speedRun&&boat===ship?1:.65,(.025+.075*impact+.025*impact*impact)*difficulty*multiplier);
    hurt(boat,damage,point,impact>=2.5);
    if(boat===ship&&mode==='playing'&&(passengerCount||freightUsed())&&impact>.85&&
      (impact>=1.8||Math.random()<.45))losePassenger(point);
    const distance=boat===ship?0:Math.hypot(ship.x-boat.x,ship.y-boat.y);
    if(!silent&&distance<160)collisionSound(impact,distance);
  }
  let charges=[];
  function placeCharges(){
    charges=[];
    const l=level();
    if(l.course!==undefined){charges=l.mines.map(([x,y])=>({x,y,shape:[x,y]}));return;}
    if(l.lock||l.training||l.n<2)return;
    const north=l.northCape;
    for(let i=0;i<320&&charges.length<1+Math.floor(l.n/7);i++){
      const x=45+(i*193+l.n*79)%870,y=118+(i*107+l.n*61)%345;
      // Preserve the crossing between the two headlands and both approaches.
      if(Math.abs(x-480)<106||y<245)continue;
      if(Math.abs(x-north)<260&&x>90&&x<870)continue;
      if(onLand(l,x,y,30))continue;
      if([...l.docks,...l.buoys,...l.rocks].some(([a,b,r])=>Math.hypot(a-x,b-y)<(r||0)+55))continue;
      if([ship,...enemies].some(o=>Math.hypot(o.x-x,o.y-y)<130))continue;
      if(charges.some(o=>Math.hypot(o.x-x,o.y-y)<105))continue;
      if(l.docks.some(([a,b])=>Math.hypot(a-x,b-y)<125))continue;
      charges.push({x,y,shape:[x,y]});
    }
  }
  function checkCharges(){
    for(const bomb of charges){
      if(bomb.spent||mode!=='playing')continue;
      const boats=[ship,...enemies.filter(e=>e.alive)];
      const {x,y}=bomb;
      const dist=b=>Math.hypot(b.x-x,b.y-y);
      const target=boats.find(b=>dist(b)<85&&contact(b===ship?boatHull():enemyHull(b),obstacle(bomb.shape)));
      if(!target)continue;
      bomb.spent=true;blast(x,y,'blast',2.8);
      const sinks=Math.random()<.5;
      if(!sinks)target.rudderDamage=true;
      const health=target===ship?ship.energy:target.hp??2;
      hurt(target,sinks?2:Math.min(.9,health-.02),bomb);
      for(const b of boats)if(b!==target&&dist(b)<125)hurt(b,.6,bomb);
      const l=level();
      for(const base of l.bases)if(base.alive&&dist(base)<125)hitBuilding(base,{power:.55});
      for(const items of [l.rocks,l.buoys])for(let i=items.length-1;i>=0;i--){
        if(Math.hypot(items[i][0]-x,items[i][1]-y)<95)items.splice(i,1);
      }
      if(target===ship&&!sinks)message('TNT! Ruder beschädigt · Steuerung stark erschwert.');
    }
  }
  function updateWake(dt){
    if(marina?.gates&&marina.width/marinaMagnification()>=marina.simpleWaterWidth){wakeTrail.length=0;return;}
    if(marina||speedRun){
      if(mode!=='playing')ship.propellerDrive=0;
      const length=marina?.type[3]??speedRun.type.length;
      Luxury.update(wakeTrail,ship,length,marina?.type[7],dt);
      return;
    }
    for(const p of wakeTrail)p.age+=dt;wakeTrail=wakeTrail.filter(p=>p.age<1700);if(Math.abs(ship.v)<.12&&!ship.turboing&&Math.abs(ship.sideJet)<.06&&Math.abs(ship.bowJet)<.06&&Math.abs(ship.sternJet)<.06)return;const {halfL,halfB}=boatSize(),c=Math.cos(ship.a),s=Math.sin(ship.a),stern=halfL*.88,side=halfB*.53,age=0,common={age,turn:ship.turn??0,speed:Math.abs(ship.v)};if(Math.abs(ship.v)>.12||ship.turboing)wakeTrail.push({x:ship.x-c*stern,y:ship.y-s*stern,kind:'main',...common});if(level().n>=3){for(const sign of [-1,1])if(Math.abs(ship.v)>.12||Math.abs(ship.sideJet)>.06)wakeTrail.push({x:ship.x-c*stern-s*side*sign,y:ship.y-s*stern+c*side*sign,kind:sign<0?'port':'starboard',...common});if(Math.abs(ship.bowJet)>.06)wakeTrail.push({x:ship.x+c*halfL*.74,y:ship.y+s*halfL*.74,kind:'bow',...common});if(Math.abs(ship.sternJet)>.06)wakeTrail.push({x:ship.x-c*halfL*.76,y:ship.y-s*halfL*.76,kind:'stern',...common});}if(wakeTrail.length>300)wakeTrail.splice(0,wakeTrail.length-300);}
  let weatherDebris=[],weatherDebrisMap=null,weatherDebrisNext=0,weatherChangeAt=null;
  const weatherCrateDialog=$('#weather-crate-dialog');
  // Paint once for the 2D lid and the faces of the floating 3D crate.
  function weatherLid(){
    const lid=document.createElement('canvas');lid.width=lid.height=192;
    const c=lid.getContext('2d');c.translate(96,96);c.scale(6,6);
    c.fillStyle='#774526';c.fillRect(-16,-16,32,32);
    c.fillStyle='#db9c54';c.fillRect(-15,-15,30,30);
    c.fillStyle='#163748';c.beginPath();c.roundRect(-13.5,-13.5,27,27,4);c.fill();
    c.lineCap='round';c.lineWidth=1.65;c.strokeStyle='#ffcb48';
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      c.beginPath();c.moveTo(-3.8+6.6*Math.cos(a),-3+6.6*Math.sin(a));
      c.lineTo(-3.8+8.1*Math.cos(a),-3+8.1*Math.sin(a));c.stroke();
    }
    c.fillStyle='#ffdb51';c.beginPath();c.arc(-3.8,-3,5.25,0,Math.PI*2);c.fill();
    c.beginPath();c.moveTo(-2,4);c.bezierCurveTo(-8,4,-7,-3,-2,-3);
    c.bezierCurveTo(0,-10,8,-8,8,-2);c.bezierCurveTo(13,-2,13,4,8,4);c.closePath();
    c.strokeStyle='#163748';c.stroke();c.fillStyle='#eef8ff';c.fill();
    c.strokeStyle='#62d9ff';c.lineWidth=2.1;
    for(const x of [-2,3,8]){c.beginPath();c.moveTo(x,6.6);c.lineTo(x-1.6,10);c.stroke();}
    return lid;
  }
  const crateLid=weatherLid();
  function openWeatherCrate(){
    const options=$('#weather-crate-options');options.replaceChildren();
    for(const id of allowedWeather){
      const button=document.createElement('button');button.type='button';
      button.textContent=MallorcaWeather.profiles[id].name;
      button.onclick=()=>{
        mallorcaWeather.chooseCrateWeather(id);
        weatherCrateDialog.close();message(MallorcaWeather.profiles[id].name+' · Wetter für 3 Minuten');
      };
      options.append(button);
    }
    $('#weather-crate-random').hidden=allowedWeather.length<2;
    releaseControls();mode='paused';weatherCrateDialog.showModal();
  }
  $('#weather-crate-random').onclick=()=>{
    mallorcaWeather.randomChange();weatherCrateDialog.close();message('Zufälliges Wetter für 3 Minuten');
  };
  weatherCrateDialog.addEventListener('cancel',e=>e.preventDefault());
  weatherCrateDialog.addEventListener('close',()=>{if(mode==='paused'){mode='playing';last=performance.now();lastHud='';updateHud();}});

  function updateWeatherDebris(){
    if(!(marina?.weather||marina?.connected)||mallorcaWeather.welcomeRemaining>0)return;
    if(weatherDebrisMap!==marina){weatherDebrisMap=marina;weatherDebris=[];weatherDebrisNext=time+4+Math.random()*8;}
    if(weatherChangeAt!==null&&time>=weatherChangeAt){
      weatherChangeAt=null;
      if(mallorcaWeather.randomChange())message('Das Wetter ändert sich für 3 Minuten!');
      else message('Wetterkiste gefunden · Weitere Wetterlagen in den Einstellungen aktivieren.');
    }
    if(time>=weatherDebrisNext){
      weatherDebrisNext=time+30+Math.random()*20;
      if(weatherDebris.length<4){
        for(let i=0;i<12;i++){
          const angle=ship.a+(Math.random()-.5)*1.8,distance=300+Math.random()*300;
          const x=ship.x+Math.cos(angle)*distance,y=ship.y+Math.sin(angle)*distance;
          if(x<40||y<40||x>marina.width-40||y>marina.height-40)continue;
          const area=[[x-20,y-20],[x+20,y-20],[x+20,y+20],[x-20,y+20]];
          if(!marina.collision(area,contact)){weatherDebris.push({x,y});break;}
        }
      }
    }
    for(let i=weatherDebris.length-1;i>=0;i--){
      const box=weatherDebris[i];
      if(Math.hypot(ship.x-box.x,ship.y-box.y)>100)continue;
      const {x,y}=box;
      if(!contact(boatHull(),[[x-15,y-15],[x+15,y-15],[x+15,y+15],[x-15,y+15]]))continue;
      weatherDebris.splice(i,1);
      tone(880,.2,'triangle',.05,1200);
      if(ship.v<-.05&&allowedWeather.length){weatherChangeAt=null;openWeatherCrate();return;}
      weatherChangeAt=time+2+Math.random()*3;
      message('🌦 Wetterkiste eingesammelt · Wetterwechsel folgt');
    }
  }
  function drawWeatherDebris(){
    if(weatherDebrisMap!==marina)return;
    for(const box of weatherDebris){
      if(!Luxury.visible(box.x,box.y,40))continue;
      ctx.save();ctx.translate(box.x,box.y);ctx.rotate(.1*Math.sin(time*1.5+box.x));
      ctx.fillStyle='#63452d';ctx.fillRect(-18,-16,36,34);
      ctx.drawImage(crateLid,-16,-19,32,32);ctx.restore();
    }
  }
  function openSea(){return !!(marina?.gates||marina?.practice||speedRun&&!speedRun.route.chase);}
  function drawWake(simple=false){
    if(simple===true){energy.draw(ctx,time);drawWeatherDebris();return;}
    if(marina&&headingView){
      const start=performance.now();
      const view=headingView;
      const cos=Math.abs(Math.cos(view.angle??0)),sin=Math.abs(Math.sin(view.angle??0));
      const width=view.width*cos+view.height*sin,height=view.height*cos+view.width*sin;
      paintSurface({x:view.x+(view.width-width)/2,y:view.y+(view.height-height)/2,width,height});
      weatherFrameMs+=performance.now()-start;
    }
    if(mode==='playing'&&activeDaylight().dark<.52&&!speedRun?.route.chase){
      const view=headingView??{x:0,y:0,width:W,height:H};
      Wildlife.water(ctx,view,time,openSea(),waterField,ship,performanceLevel,marina||speedRun?null:clearWater);
    }
    if(!largeMap())Luxury.bowWave(ctx,ship,boatSize().halfL*2,anim*.001);
    if(largeMap()){
      const length=marina?.type[3]??speedRun.type.length;
      Luxury.foam(ctx,ship,length,anim*.001);
      Luxury.bowWave(ctx,ship,length,anim*.001);
    }
    if(marina||speedRun)WaterSports.drivePlume(ctx,ship,marina?.speedboat??speedRun?.type,marina?.type[3]??speedRun.type.length,anim*.001);
    if(marina||speedRun){Luxury.water(ctx,wakeTrail);energy.draw(ctx,time);drawWeatherDebris();return;}
    for(const kind of ['main','port','starboard','bow','stern']){const pts=wakeTrail.filter(p=>p.kind===kind);if(pts.length<2)continue;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],fade=Math.max(0,1-b.age/1700),dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);if(!fade||len<.2)continue;ctx.strokeStyle=kind==='main'?`rgba(205,255,242,${fade*.53})`:`rgba(215,255,247,${fade*.31})`;ctx.lineWidth=(kind==='main'?2.8:1.8)*fade;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo((a.x+b.x)/2-dy*.18,(a.y+b.y)/2+dx*.18,b.x,b.y);ctx.stroke();if(i%4===0){const spin=anim*.006+b.turn*1.6,r=2+Math.min(3,b.speed);ctx.strokeStyle=`rgba(231,255,248,${fade*.54})`;ctx.lineWidth=1.35;ctx.beginPath();ctx.ellipse(b.x,b.y,r*1.55,r*.62,spin,spin*.45,spin*.45+Math.PI*1.48);ctx.stroke();}}}ctx.lineCap='butt';}
  const rescueLimit=30000;
  function losePassenger(point){
    // Search outwards on the water side of the impact.
    const a=Math.atan2(ship.y-point.y,ship.x-point.x);
    for(const radius of [58,72,88,44])for(let i=0;i<24;i++){
      const angle=a+Math.ceil(i/2)*(i%2?-1:1)*Math.PI/12;
      const x=ship.x+radius*Math.cos(angle),y=ship.y+radius*Math.sin(angle);
      if(x<22||x>W-22||!clearWater(x,y,10)||lostPassengers.some(p=>Math.hypot(x-p.x,y-p.y)<24))continue;
      if(contact(boatHull(),obstacle([x,y])))continue;
      if(level().freight){
        const items=freightOnboard(),item=items[Math.floor(Math.random()*items.length)];
        if(!item)return;
        item.status='lost';
        lostPassengers.push({x,y,age:0,item});
        message((item.person?'Mensch':'Kiste')+' über Bord! In 30 s langsam anfahren.');
      }else{
        lostPassengers.push({x,y,age:0});passengerCount--;
        message('Mensch über Bord! In 30 s langsam zum Rettungsring fahren.');
      }
      jingle('alarm');return;
    }
  }
  function updateRescue(dt){
    if(mode!=='playing')return;
    for(const p of lostPassengers){
      p.age+=dt;
      if(p.age>=rescueLimit){
        mode='failed';releaseControls();boarding=null;
        setOverlay('RETTUNGSZEIT ABGELAUFEN','Fahrt gescheitert','Verlorene Ladung ist untergegangen. Fahre nach einem Stoß langsam an die Schwimmhilfe heran.','Level neu starten',()=>{
          beginTransition();$('#overlay').classList.add('hidden');mode='playing';resetLevel();
        },'⚓');return;
      }
    }
    if(Math.hypot(ship.v,ship.sway)>.65)return;
    lostPassengers=lostPassengers.filter(p=>{
      if(p.age<900||!contact(boatHull(),obstacle(p.shape??=[p.x,p.y,21])))return true;
      if(p.item)p.item.status='aboard';else passengerCount++;message('Gerettet und wieder an Bord!');jingle('success');return false;
    });
  }
  function drawRescue(){
    ctx.save();ctx.textAlign='center';ctx.font='bold 12px system-ui';
    for(const p of lostPassengers){
      const f=1-p.age/rescueLimit;
      ctx.save();ctx.translate(p.x,p.y);ctx.scale(Math.min(1,f*12),Math.min(1,f*12));
      ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,9,0,Math.PI*2);ctx.strokeStyle='#ff562f';ctx.stroke();
      ctx.strokeStyle='#fff5cb';ctx.setLineDash([6,8.14]);ctx.stroke();ctx.setLineDash([]);if(p.item&&!p.item.person)drawCrate(0,0,p.item);else drawPerson(0,0,0);ctx.restore();
      const y=p.y<52?p.y+20:p.y-40;
      rounded(p.x-21,y,42,21,5,'#391d1c');ctx.fillStyle='#fff0c8';
      ctx.fillText(Math.ceil(f*30)+' s',p.x,y+12);
      bar(p.x-18,y+15,36,f,'#ff694b');
    }
    ctx.restore();
  }
  // A waterway shared by through traffic and the visible tidal stream.
  let traffic=[],channel=[],channelLength=0,nextArrival=0,arrivalIndex=0;
  function clearWater(x,y,r){
    const l=level();
    if(y<r+14||y>H-14-r||onLand(l,Math.max(0,Math.min(W,x)),y,r))return false;
    for(const [a,b,size] of l.rocks)if(Math.hypot(x-a,y-b)<size+3+r)return false;
    for(const [a,b] of l.buoys)if(Math.hypot(x-a,y-b)<14+r)return false;
    return !charges.some(b=>!b.spent&&Math.hypot(x-b.x,y-b.y)<r+14);
  }
  function waterway(radius){
    const path=[],queue=[],seen=new Set();
    for(let i=0;i<75;i++){
      const y=296+(i%2?-1:1)*8*Math.ceil(i/2);
      if(clearWater(0,y,radius)){queue.push({x:0,y});seen.add(y);}
    }
    for(let i=0;i<queue.length;i++){
      const p=queue[i];
      if(p.x===W){
        for(let q=p;q;q=q.prev)path.push({x:q.x,y:q.y});
        break;
      }
      for(const [dx,dy] of [[8,0],[8,8],[8,-8],[0,8],[0,-8],[-8,0]]){
        const x=p.x+dx,y=p.y+dy,key=x*1000+y;
        if(x<0||x>W||y<0||y>H||seen.has(key))continue;
        seen.add(key);
        if(clearWater(x,y,radius))queue.push({x,y,prev:p});
      }
    }
    path.reverse();
    for(let pass=0;pass<6;pass++)for(let i=1;i<path.length-1;i++){
      const a=path[i-1],p=path[i],b=path[i+1];
      const x=(a.x+2*p.x+b.x)/4,y=(a.y+2*p.y+b.y)/4;
      if(clearWater(x,y,Math.max(16,radius-3)))Object.assign(p,{x,y});
    }
    return path;
  }
  function resetTraffic(){
    traffic=[];arrivalIndex=0;nextArrival=3;
    if(level().lock||level().training){channel=[];channelLength=0;return;}
    channel=waterway(34);
    if(!channel.length)channel=waterway(24);
    if(!channel.length)channel=waterway(18);
    if(!channel.length)channel=waterway(16);
    channelLength=0;
    for(let i=0;i<channel.length;i++){
      const p=channel[i],prev=channel[i-1];
      if(prev)channelLength+=Math.hypot(p.x-prev.x,p.y-prev.y);
      p.s=channelLength;
    }
  }
  function sampleChannel(s){
    if(s<0)return {x:s,y:channel[0].y};
    if(s>=channelLength)return {x:W+s-channelLength,y:channel.at(-1).y};
    let lo=0,hi=channel.length-1;
    while(hi-lo>1){
      const m=(lo+hi)>>1;
      if(channel[m].s<=s)lo=m;else hi=m;
    }
    const a=channel[lo],b=channel[hi],t=(s-a.s)/(b.s-a.s);
    return {x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y)};
  }
  function pose(s,dir){
    const p=sampleChannel(s),a=sampleChannel(s-dir*12),b=sampleChannel(s+dir*12);
    return {...p,a:Math.atan2(b.y-a.y,b.x-a.x)};
  }
  function currentAt(x,y){
    const tide=level().currents;
    const pro=selectedDifficulty===2?{x:Math.cos(proCurrentAngle)*2.8,y:Math.sin(proCurrentAngle)*2.8}:{x:0,y:0};
    if(!tide||!channel.length)return pro;
    let best=10000,s=0;
    for(const p of channel){
      const d=(p.x-x)**2+(p.y-y)**2;
      if(d<best){best=d;s=p.s;}
    }
    const a=sampleChannel(s-38),b=sampleChannel(s+38);
    const speed=tide*4.4*(1-best/10000)**2/Math.max(1,Math.hypot(b.x-a.x,b.y-a.y));
    return {x:(b.x-a.x)*speed+pro.x,y:(b.y-a.y)*speed+pro.y};
  }
  function drawCurrent(){
    const dir=level().currents;
    const lightScale=harborLight(level())==='night'?.55:1;
    function ripple(x,y,angle,alpha,length){
      if(alpha<=0)return;
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);
      ctx.globalAlpha=alpha*lightScale;
      const fade=ctx.createLinearGradient(-length,0,length,0);
      fade.addColorStop(0,'#dbfff500');fade.addColorStop(.28,'#dbfff59e');
      fade.addColorStop(.65,'#dbfff5c9');fade.addColorStop(1,'#dbfff500');
      ctx.strokeStyle=fade;ctx.lineWidth=1.6;
      ctx.beginPath();
      ctx.moveTo(-length,0);
      ctx.bezierCurveTo(-length*.45,-5,length*.25,4,length,0);
      ctx.moveTo(-length*.65,5);
      ctx.bezierCurveTo(-length*.15,1,length*.45,9,length*.85,5);
      ctx.stroke();ctx.restore();
    }
    if(selectedDifficulty===2){
      ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
      const dx=Math.cos(proCurrentAngle),dy=Math.sin(proCurrentAngle);
      const spacing=96,shiftX=(time*7*dx)%spacing,shiftY=(time*7*dy)%(2*spacing);
      for(let row=-3;row<=9;row++)for(let col=-2;col<=11;col++){
        const x=col*spacing+shiftX+(row%2)*spacing*.5;
        const y=row*spacing+shiftY;
        if(x<0||x>=W||y<0||y>=H)continue;
        const i=Math.floor(x/8),t=(x-i*8)/8;
        const coast=level().shores.map(b=>b.points[i][1]+(b.points[i+1][1]-b.points[i][1])*t);
        const distance=Math.min(x,W-x,y-coast[0],coast[1]-y);
        const edgeFade=Math.max(0,Math.min(1,distance/30));
        ripple(x,y,proCurrentAngle,edgeFade*.39,21);
      }
      ctx.restore();
    }
    if(!dir||!channelLength)return;
    ctx.save();ctx.lineCap='round';
    for(let i=-1;i<=1;i++)for(let s=(time*19+i*21+80)%80;s<channelLength;s+=80){
      const p=pose(dir>0?s:channelLength-s,dir);
      const side=i*38+3*Math.sin(s*.04);
      const x=p.x-Math.sin(p.a)*side,y=p.y+Math.cos(p.a)*side;
      const fade=Math.max(0,Math.min(1,s/35,(channelLength-s)/35));
      ripple(x,y,p.a,fade*.5,18);
    }
    ctx.restore();
  }
  function trafficIncident(t,step){
    if(!['ski','canoe','banana','sport'].includes(t.kind))return false;
    if(t.rescue){
      const r=t.rescue,drift=currentAt(r.x,r.y);
      r.elapsed+=step;
      // The paddler swims back to the canoe; the towboat retrieves its skier.
      const dx=t.x-r.x,dy=t.y-r.y,d=Math.hypot(dx,dy);
      const speed=['ski','banana','sport'].includes(t.kind)?19:9,heading=Math.atan2(dy,dx);
      for(const offset of [0,.5,-.5,1.1,-1.1,1.8,-1.8]){
        const x=r.x+(Math.cos(heading+offset)*Math.min(speed,d/step)+drift.x)*step;
        const y=r.y+(Math.sin(heading+offset)*Math.min(speed,d/step)+drift.y)*step;
        if(clearWater(x,y,5)){r.x=x;r.y=y;break;}
      }
      if(['ski','banana','sport'].includes(t.kind)&&d>12){
        const back=-t.dir*Math.min(12*step,d-12),p=pose(t.s+back,t.dir);
        if(clearWater(p.x,p.y,16)){t.s+=back;Object.assign(t,p);}
      }else if(t.kind==='canoe'){
        const flow=currentAt(t.x,t.y),x=t.x+flow.x*step,y=t.y+flow.y*step;
        if(clearWater(x,y,18)){t.x=x;t.y=y;}
      }
      t.drive=Math.max(0,(t.drive??0)-step*2);
      if(r.elapsed>3&&Math.hypot(t.x-r.x,t.y-r.y)<10){
        if(['ski','banana'].includes(t.kind))t.tow={x:r.x,y:r.y,a:t.a};
        t.rescue=null;t.nextIncident=t.age+22+Math.random()*25;
      }
      return true;
    }
    if(t.nextIncident===undefined)t.nextIncident=['ski','canoe'].includes(t.kind)?5+Math.random()*24:Infinity;
    const position=['ski','banana'].includes(t.kind)?t.tow:t;
    if(t.age<t.nextIncident||!position||position.x<55||position.x>W-55||
       t.x<55||t.x>W-55||!clearWater(position.x,position.y,12))return false;
    const sideX=position.x-Math.sin(t.a)*11,sideY=position.y+Math.cos(t.a)*11;
    const beside=clearWater(sideX,sideY,6);
    t.rescue={x:beside?sideX:position.x,y:beside?sideY:position.y,elapsed:0};
    blast(position.x,position.y,'splash',.9);
    return true;
  }
  let lastTrafficTap=null,ownBoatTap=null,activeBoatHit=null;
  function ownBoatHit(e){
    if(pedestrian||transition||transportAnimation)return false;
    if(activeBoatHit){
      const rect=canvas.getBoundingClientRect(),scale=Math.min(rect.width/W,rect.height/H);
      const x=(e.clientX-rect.left-(rect.width-W*scale)/2)/scale;
      const y=(e.clientY-rect.top-(rect.height-H*scale)/2)/scale;
      return activeBoatHit(x,y);
    }
    const {x,y}=mapPointer(e),dx=x-ship.x,dy=y-ship.y;
    const cos=Math.cos(ship.a),sin=Math.sin(ship.a);
    const u=dx*cos+dy*sin,v=-dx*sin+dy*cos;
    const hull=localHull(),padding=Math.min(60,Math.max(5,12*(headingView?.width??W)/W));
    let inside=false;
    for(let i=0,j=hull.length-1;i<hull.length;j=i++){
      const [ax,ay]=hull[j],[bx,by]=hull[i],sx=bx-ax,sy=by-ay;
      if((ay>v)!==(by>v)&&u<ax+(v-ay)*sx/sy)inside=!inside;
      const t=Math.max(0,Math.min(1,((u-ax)*sx+(v-ay)*sy)/(sx*sx+sy*sy||1)));
      if(Math.hypot(u-(ax+t*sx),v-(ay+t*sy))<=padding)return true;
    }
    return inside;
  }
  canvas.addEventListener('pointerup',e=>{
    if(ownBoatTap?.id!==e.pointerId)return;
    const tap=ownBoatTap;ownBoatTap=null;
    if(mode==='playing'&&!tap.moved&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<14&&performance.now()-tap.at<700)showBoatInfo({type:ownBoatModel(),status:'Eigenes Boot',own:true});
  });
  canvas.addEventListener('pointermove',e=>{if(ownBoatTap?.id===e.pointerId&&Math.hypot(e.clientX-ownBoatTap.x,e.clientY-ownBoatTap.y)>=14)ownBoatTap.moved=true;});
  canvas.addEventListener('pointercancel',e=>{if(ownBoatTap?.id===e.pointerId)ownBoatTap=null;});
  canvas.addEventListener('pointerdown',e=>{
    if(mode!=='playing')return;
    if(ownBoatHit(e)){ownBoatTap={id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now()};return;}
    if(anchored3D)return;
    const {x,y}=mapPointer(e);
    if(marina?.inspectBoat){
      const padding=Math.min(60,Math.max(8,12*(headingView?.width??W)/W));
      const vessel=Marinas.inspectTraffic(marina.traffic,x,y,padding),now=performance.now();
      if(vessel&&lastTrafficTap?.target===vessel&&!$('#boat-info').hidden){openBoatSpecs();return;}
      lastTrafficTap=vessel?{target:vessel,time:now}:null;
      const boat=marina.inspectBoat(x,y,padding);
      showBoatInfo(boat&&{...boat,type:vessel?.speedboat??boat.type});return;
    }
    if(speedRun)return;
    const target=traffic.find(t=>Math.hypot(t.x-x,t.y-y)<28||(t.tow&&Math.hypot(t.tow.x-x,t.tow.y-y)<24));
    const now=performance.now();
    if(target&&lastTrafficTap&&lastTrafficTap.target===target&&now-lastTrafficTap.time<500){
      lastTrafficTap=null;
      const direction=target.a+(Math.random()<.5?-.45:.45);
      const nx=target.x+Math.cos(direction)*8,ny=target.y+Math.sin(direction)*8;
      if(clearWater(nx,ny,12)){target.x=nx;target.y=ny;target.a+=Math.random()<.5?-.18:.18;}
      const choice=Math.floor(Math.random()*3);
      if(choice===0||target.kind==='swimmer')target.wobbleUntil=target.age+3;
      else if(choice===1){target.roam=true;target.escape={angle:target.a+(Math.random()<.5?-1:1)*1.1,left:35};}
      else if(!target.rescue){target.nextIncident=target.age;trafficIncident(target,.016);target.wobbleUntil=target.age+3;}
    }else lastTrafficTap=target?{target,time:now}:null;
  });
  function trafficWake(t,step){
    const p=t.wakePosition;
    t.wakePosition={x:t.x,y:t.y};
    if(!p||t.rescue)return;
    const speed=Math.hypot(t.x-p.x,t.y-p.y)/Math.max(.001,step);
    if(speed<2)return;
    t.wakeClock=(t.wakeClock??0)+step;
    if(t.wakeClock<.075)return;
    t.wakeClock=0;
    const add=(x,y,a,power,width)=>{
      wakeTrail.push({x,y,kind:'traffic',age:0,speed:power,turn:a,width});
    };
    const power=Math.min(3,speed/28);
    add(t.x-Math.cos(t.a)*12,t.y-Math.sin(t.a)*12,t.a,power,t.kind==='canoe'||t.kind==='swimmer'?3:7);
    if(t.tow)add(t.tow.x-Math.cos(t.tow.a)*8,t.tow.y-Math.sin(t.tow.a)*8,t.tow.a,power*.7,4);
  }
  function updateTraffic(dt){
    if(!channelLength||mode!=='playing')return;
    if(time>=nextArrival){
      const index=arrivalIndex++,kind=['sport','ski','canoe','banana','swimmer'][(index+levelIndex)%5];
      const dir=(index+levelIndex)%2?1:-1,s=dir>0?-26:channelLength+26;
      if(!traffic.some(t=>t.kind===kind)){
        traffic.push({kind,s,dir,...pose(s,dir),age:0,speed:{sport:76,ski:94,banana:68,canoe:23,swimmer:14}[kind]});
      }
      nextArrival=time+9;
    }
    const vessels=[ship,...enemies.filter(e=>e.alive)];
    const boats=[...vessels,...traffic.filter(t=>t.kind!=='swimmer')];
    const step=dt/1000;
    for(const t of traffic){
      t.age+=step;
      trafficWake(t,step);
      if(trafficIncident(t,step))continue;
      if(t.kind==='canoe'||t.kind==='swimmer'){
        for(const b of vessels){
          const dx=t.x-b.x,dy=t.y-b.y,d=Math.hypot(dx,dy),radius=b===ship?boatSize().halfL*.7+12:40;
          if(d<radius){
            const angle=d>.1?Math.atan2(dy,dx):b.a+Math.PI/2;
            const distance=Math.min(radius-d,45*step);
            const x=t.x+Math.cos(angle)*distance,y=t.y+Math.sin(angle)*distance;
            if(clearWater(x,y,10)){t.x=x;t.y=y;t.a=angle;t.roam=true;}
          }
        }
      }
      const paddler=t.kind==='canoe'||t.kind==='swimmer';
      if(paddler&&t.x>42&&t.x<W-42)t.roam=true;
      if(t.roam){
        if(!t.stuckAnchor)t.stuckAnchor={x:t.x,y:t.y,age:0};
        const anchor=t.stuckAnchor;
        if(Math.hypot(t.x-anchor.x,t.y-anchor.y)>10){anchor.x=t.x;anchor.y=t.y;anchor.age=0;}
        else anchor.age+=step;
        if(t.escape){
          const distance=Math.min(t.escape.left,12*step);
          const x=t.x+Math.cos(t.escape.angle)*distance,y=t.y+Math.sin(t.escape.angle)*distance;
          if(x>=22&&x<=W-22&&y>=22&&y<=H-22&&clearWater(x,y,18)){t.x=x;t.y=y;t.a=t.escape.angle;t.escape.left-=distance;}
          else t.escape.left=0;
          if(t.escape.left<=0){t.escape=null;t.stuckAnchor={x:t.x,y:t.y,age:0};}
          continue;
        }
        if(anchor.age>=3){
          const start=Math.random()*Math.PI*2;
          for(let i=0;i<16;i++){
            const angle=start+i*Math.PI/8, distance=8+Math.random()*8;
            const x=t.x+Math.cos(angle)*distance,y=t.y+Math.sin(angle)*distance;
            if(x>=22&&x<=W-22&&y>=22&&y<=H-22&&clearWater(x,y,18)){t.escape={angle,left:distance};break;}
          }
          anchor.age=0;
          if(t.escape)continue;
        }
        let ax=0,ay=0;
        for(const b of boats){
          if(t===b)continue;
          const d=Math.hypot(t.x-b.x,t.y-b.y);
          if(d<134){ax+=(t.x-b.x)/(d||1)*(134-d);ay+=(t.y-b.y)/(d||1)*(134-d);}
        }
        const scared=Math.hypot(ax,ay)>1;
        const heading=scared?Math.atan2(ay,ax):t.a+Math.sin(t.age*.78)*.065*step*20;
        const drift=currentAt(t.x,t.y);
        for(const offset of [0,.55,-.55,1.2,-1.2,1.7,-1.7,Math.PI]){
          const a=heading+offset,speed=scared?17:t.kind==='canoe'?18:7;
          const x=t.x+(speed*Math.cos(a)+drift.x)*step,y=t.y+(speed*Math.sin(a)+drift.y)*step;
          if(x<22||x>W-22||!clearWater(x,y,18))continue;
          t.x=x;t.y=y;t.a=a;break;
        }
        t.scared=scared;continue;
      }
      // Powered craft slow and yield before crossing a larger vessel's bow.
      const ahead=pose(t.s+t.dir*25,t.dir);
      const blocked=!paddler&&vessels.some(b=>{
        const radius=b===ship?boatSize().halfL+19:62;
        return Math.hypot(ahead.x-b.x,ahead.y-b.y)<radius&&
          Math.hypot(ahead.x-b.x,ahead.y-b.y)<Math.hypot(t.x-b.x,t.y-b.y);
      });
      const warning=t.hornYield?.until>time?t.hornYield:null;
      t.drive=(t.drive??1)+((blocked?0:warning?.slow??1)-(t.drive??1))*Math.min(1,step*6);
      t.s+=t.dir*t.speed*t.drive*step;
      const target=pose(t.s,t.dir),drift=currentAt(t.x,t.y);
      t.offsetX=((t.offsetX??0)+drift.x*step)*Math.exp(-step*.65);
      t.offsetY=((t.offsetY??0)+drift.y*step)*Math.exp(-step*.65);
      if(warning?.turn){
        t.offsetX-=Math.sin(t.a)*warning.turn*18*step;
        t.offsetY+=Math.cos(t.a)*warning.turn*18*step;
      }
      const x=target.x+t.offsetX,y=target.y+t.offsetY;
      if(clearWater(x,y,16))Object.assign(t,{x,y,a:target.a});
      else {t.offsetX=t.offsetY=0;Object.assign(t,target);}
      if(t.kind==='banana'||t.kind==='ski'){
        const q=pose(t.s-70*t.dir,t.dir);
        const d=currentAt(q.x,q.y);
        const tx=q.x+t.offsetX+d.x*.8,ty=q.y+t.offsetY+d.y*.8;
        if(!t.tow)t.tow={...q};
        const k=Math.min(1,step*3);
        const nx=t.tow.x+(tx-t.tow.x)*k,ny=t.tow.y+(ty-t.tow.y)*k;
        if(clearWater(nx,ny,9))Object.assign(t.tow,{x:nx,y:ny,a:Math.atan2(t.y-ny,t.x-nx)});
        else Object.assign(t.tow,q);
      }
    }
    traffic=traffic.filter(t=>t.x>-110&&t.x<W+110);
  }
  function drawTraffic(){
    const oval=(x,y,w,h,color)=>{
      ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fill();
    };
    const rider=(x,y,color,action='ride')=>{
      const i=['#f36349','#18a8aa','#c94d86','#37ae99','#e14545','#e5d061'].indexOf(color)+1;
      BoatCrew.guest(ctx,x,y,0,anim*.001,i,mode==='victory'?'wave':action,4.7);
    };
    const line=(x,y,u,v,color,width)=>{
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
    };
    for(const p of wakeTrail){
      if(p.kind!=='traffic')continue;
      const progress=p.age/1700,fade=(1-progress)*.55;
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.turn);
      ctx.strokeStyle='rgba(215,255,247,'+fade+')';
      ctx.lineWidth=1.1*(1-progress)+.3;
      ctx.beginPath();
      ctx.moveTo(-2-p.speed*progress,-p.width*(1+progress));
      ctx.quadraticCurveTo(4,0,-2-p.speed*progress,p.width*(1+progress));
      ctx.stroke();ctx.restore();
    }
    for(const t of traffic){
      ctx.save();ctx.lineCap='round';
      const swing=Math.sin(t.age*(t.scared?9:5));
      if(t.rescue){
        const r=t.rescue;
        oval(r.x,r.y,9,7,'#c8fff24d');
        oval(r.x,r.y,5,5,'#ffb03d');
        rider(r.x,r.y,'#ef654a','signal');
      }
      if(t.tow&&!t.rescue){
        const q=t.tow;
        line(t.x,t.y,q.x,q.y,'#ffecbc',1);
        ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.a);
        if(t.kind==='banana'){
          for(const side of [-1,1])oval(-2,side*5,16,3,'#f8a11e');
          oval(0,0,21,5,'#ffed3f');oval(17,0,4,4,'#ffbc27');
          for(let i=-1;i<=1;i++)rider(i*10,0,['#f36349','#18a8aa','#c94d86'][i+1]);
        }else{
          for(const side of [-1,1]){
            line(-17,side*6,-4,side*3,'#e1fffac9',1.8);
            line(-8,side*3,9,side*3,'#ffad38',2);
            line(0,side*3,7,0,'#ffe0a6',1.5);
          }
          rider(0,0,'#e14545');
        }
        ctx.restore();
      }
      ctx.translate(t.x,t.y);ctx.rotate(t.a+(t.wobbleUntil>t.age?Math.sin(t.age*15)*.3:0));
      if(t.kind!=='swimmer'){
        Luxury.updatePitch(t,36,t.speed/57,anim*.001);
        Luxury.pitchShadow(ctx,t,18,8);Luxury.pitchHull(ctx,t,18);
      }
      if(t.kind==='swimmer'){
        oval(-2,2,11,10,'#12354555');
        oval(0,0,10,9,'#ff7e9c');oval(0,0,7,6,'#ffd7af');
        oval(8,0,5,5,'#ffe156');oval(12,0,3,2,'#f78029');oval(9,-2,1,1,'#213536');
        rider(-2,0,'#289fd7','swim');
      }else if(t.kind==='canoe'){
        if(t.rescue)ctx.rotate(Math.PI*.12);
        if(!Hulls.draw(ctx,t,'canoe',36,9)) {oval(0,1,18,5,'#6d3925');oval(0,0,18,4.5,'#ffb439');oval(0,0,12,3,'#753f20');}
        if(!t.rescue){
        line(-5*swing,-12,5*swing,12,'#ebd1a2',1.5);
        for(const side of [-1,1])oval(side*5*swing,side*12,2,4,'#ee762c');
        rider(0,0,'#37ae99');
        }
      }else{
        if(!Hulls.draw(ctx,t,t.kind==='sport'?'ski':'tow',36,15)){
        oval(0,2,17,8,'#103b4666');oval(0,0,18,7.5,'#fbfff4');
        oval(0,0,16,5.5,t.kind==='sport'?'#23adc4':'#f28246');
        rounded(-11,-4,13,8,2,'#204352');
        rounded(1,-5,4,10,2,'#a5e1e9');rounded(-19,-3,5,6,1,'#394753');
        }
        rider(-5,0,'#e5d061');
      }
      ctx.restore();
    }
  }
  function dockFor(kind){
    if(kind==='freight')return level().docks[boarding.dockIndex];
    const l=level();
    return kind==='pickup'?l.pickup:kind==='transfer'?l.via:l.drop;
  }
  function berth(dock){
    const [x,y]=dock,parallel=Math.abs(Math.sin(ship.a))<=Math.sin(Math.PI/15);
    // Find the actual deck edge under the gangway, in either heading.
    const bx=Math.max(x-22,Math.min(x+22,ship.x)),hull=boatHull();
    let edge=Infinity;
    for(let i=0;i<hull.length;i++){
      const [ax,ay]=hull[i],[cx,cy]=hull[(i+1)%hull.length];
      if(ax===cx||bx<Math.min(ax,cx)||bx>Math.max(ax,cx))continue;
      edge=Math.min(edge,ay+(cy-ay)*(bx-ax)/(cx-ax));
    }
    const gap=edge-(y-10);
    return {bx,edge,gap,parallel,ready:parallel&&Math.abs(ship.x-x)<=36&&gap>=0&&gap<=12};
  }
  function nearestFreightDock(activeOnly=false){
    return level().docks.filter((_,i)=>!activeOnly||freightDockActive(i))
      .sort((a,b)=>distance(a)-distance(b))[0];
  }
  function freightDockLabel(index){
    const waiting=freightWaiting(index).length,unload=freightOutgoing(index).length;
    return dockName(index)+(waiting?' · '+waiting+' LADEN':'')+(unload?' · '+unload+' LIEFERN':'');
  }
  function startFreightBoarding(index,load,unload){
    const dock=level().docks[index];
    boarding={kind:'freight',dockIndex:index,load,unload,fit:berth(dock),elapsed:0,duration:1000,x:ship.x,y:ship.y,a:ship.a};
    fireHeld=false;chargingAt=0;
    jingle(unload.length?'unload':'load');
    if(load.length&&unload.length)tone(680,.13);
    message('Verladen am Steg '+dockName(index)+' · Eine Sekunde ruhig bleiben.');
  }
  function interactFreight(){
    const dock=nearestFreightDock(),index=level().docks.indexOf(dock),fit=berth(dock);
    if(distance(dock)>80)return message('Fahre zu einem Steg mit offenen Aufträgen.');
    if(!fit.parallel)return message('Richte das Boot parallel zum Steg aus.');
    if(!fit.ready)return message('Mit der Bootsseite näher an die Mitte des Stegs fahren.');
    if(Math.hypot(ship.v,ship.sway)>.12||Math.abs(ship.turn||0)>.15)return message('Erst fast anhalten und das Ruder loslassen.');
    const unload=freightOutgoing(index),waiting=freightWaiting(index);
    if(!waiting.some(item=>item.size<=freeAtDock(index))){
      const locked=freight.find(item=>item.status==='waiting'&&item.from===index&&item.requires&&!waiting.includes(item));
      if(!unload.length&&locked)return message('Zuerst '+locked.requires.map(id=>freight[id].label).join(' und ')+' liefern.');
      if(unload.length)return startFreightBoarding(index,[],unload);
      return message(waiting.length?'Zu wenig Laderaum. Liefere zuerst Ladung an ihren Zielsteg.':'An diesem Steg gibt es aktuell nichts zu verladen.');
    }
    cargoPlan={index,unload,waiting,selected:new Set()};
    releaseControls();
    mode='cargo-plan';
    $('#cargo-title').textContent='Steg '+dockName(index)+' · Ladung auswählen';
    $('#cargo-summary').textContent=unload.length?unload.length+' Lieferung(en) werden hier entladen. Wähle anschließend neue Ladung.':'Wähle die Ladung und beachte ihre Ziele sowie den verfügbaren Platz.';
    const dependency=freight.find(item=>item.requires&&item.status==='waiting');
    if(dependency){
      const needed=dependency.requires.map(id=>freight[id]).filter(o=>o.status!=='delivered');
      if(needed.length)$('#cargo-summary').textContent=needed.map(o=>o.label).join(' und ')+' nach '+dockName(dependency.from)+' bringen. Dort kannst du anschließend '+dependency.label+' laden.';
    }
    const list=$('#cargo-options');
    list.replaceChildren();
    for(const item of waiting){
      const label=document.createElement('label');
      label.className='cargo-option';
      const input=document.createElement('input');
      input.type='checkbox';input.dataset.id=item.id;
      const symbol=document.createElement('span');symbol.className='cargo-symbol '+(item.person?'cargo-person':'cargo-box size-'+item.size);
      symbol.textContent=item.person?'●':'▧';
      const name=document.createElement('span');
      name.textContent=(item.label||(item.person?'Fahrgast':['','Kleine Kiste','Mittlere Kiste','Große Kiste'][item.size]))+' → '+dockName(item.to);
      const size=document.createElement('b');size.textContent=item.size+(item.size===1?' Platz':' Plätze');
      label.append(input,symbol,name,size);list.append(label);
      input.addEventListener('change',()=>{
        if(input.checked)cargoPlan.selected.add(item.id);else cargoPlan.selected.delete(item.id);
        updateCargoPlan();
      });
    }
    updateCargoPlan();
    $('#cargo-dialog').showModal();
    list.querySelector('input:not(:disabled)')?.focus();
  }
  function updateCargoPlan(){
    const plan=cargoPlan,capacity=level().freight.capacity,free=freeAtDock(plan.index);
    const selected=plan.waiting.filter(item=>plan.selected.has(item.id));
    const selectedSize=freightUsed(selected),used=capacity-free+selectedSize;
    $('#cargo-capacity-label').textContent=used+' / '+capacity+' Ladeplätze nach dem Verladen';
    $('#cargo-capacity').max=capacity;$('#cargo-capacity').value=used;
    for(const input of document.querySelectorAll('#cargo-options input')){
      const item=plan.waiting.find(item=>item.id===Number(input.dataset.id));
      input.disabled=!input.checked&&item.size>free-selectedSize;
    }
    $('#cargo-confirm').disabled=used>capacity||(!selected.length&&!plan.unload.length);
  }
  function closeCargoPlan(){
    if(mode!=='cargo-plan')return;
    cargoPlan=null;
    $('#cargo-dialog').close();
    mode='playing';last=performance.now();
  }
  function confirmCargoPlan(){
    if(mode!=='cargo-plan'||$('#cargo-confirm').disabled)return;
    const plan=cargoPlan,load=plan.waiting.filter(item=>plan.selected.has(item.id));
    closeCargoPlan();
    startFreightBoarding(plan.index,load,plan.unload);
  }
  $('#cargo-dialog').addEventListener('keydown',e=>{
    if(!['ArrowUp','ArrowDown'].includes(e.key))return;
    const inputs=[...document.querySelectorAll('#cargo-options input:not(:disabled)')];
    if(!inputs.length)return;
    e.preventDefault();const i=inputs.indexOf(document.activeElement);
    inputs[(i+(e.key==='ArrowDown'?1:-1)+inputs.length)%inputs.length].focus();
  });
  $('#cargo-confirm').addEventListener('click',confirmCargoPlan);
  $('#cargo-close').addEventListener('click',closeCargoPlan);
  $('#cargo-dialog').addEventListener('cancel',e=>{e.preventDefault();closeCargoPlan();});

  function operateLock(){
    const lock=level().lock;
    if(lock.elapsed!==null)return true;
    if(Math.abs(ship.x-480)>125)return false;
    if(!boatHull().every(([x])=>x>374&&x<586)){
      message('Fahre vollständig in die Schleusenkammer.');
    }else{
      releaseControls();
      lock.elapsed=0;
      tone(175,.8,'triangle',.06,82);
      message(lock.low?'Schleuse füllt sich':'Wasserpegel sinkt');
    }
    return true;
  }
  function interact(){
    if(mode!=='playing'||boarding||transition)return;
    if(pedestrian)return changeTransport();
    if(speedRun)return message('Fahre durch den markierten Zielkreis.');
    if(marina){
      if(ship.passengerTransfer)return;
      if(marina.ski)return message(marina.task);
      const result=marina.confirm(ship,()=>{
        changeCoins(5);
        changeScore(10);
        tone(740,.12);
      });
      if(/^(Angelegt|Eingeparkt|Gäste an Bord|Gäste ausgestiegen|Alle Häfen)/.test(result)){dockedActions={map:marina,x:ship.x,y:ship.y};awaitDeparture();}
      message(result);
      passengerCount=marina.guests;
      lastHud='';updateHud();return;
    }
    if(level().training)return message('Fahre direkt zum markierten Ziel.');
    if(level().lock&&operateLock())return;
    if(lostPassengers.length)return message('Erst retten! Langsam an die Rettungsringe heranfahren.');
    if(level().freight){interactFreight();return;}
    const kind=routeStage===0?'pickup':level().via&&routeStage===1?'transfer':'drop';
    const dock=dockFor(kind),fit=berth(dock);
    if(distance(dock)>80)return message('Fahre näher an den markierten Steg.');
    if(!fit.parallel)return message('Richte das Boot parallel zum Steg aus.');
    if(!fit.ready)return message('Mit der Bootsseite näher an die Mitte des Stegs fahren.');
    if(Math.hypot(ship.v,ship.sway)>.12||Math.abs(ship.turn||0)>.15)return message('Erst fast anhalten und das Ruder loslassen.');
    boarding={kind,fit,elapsed:0,duration:1000,x:ship.x,y:ship.y,a:ship.a};
    fireHeld=false;chargingAt=0;
    jingle(kind==='drop'?'unload':'load');
    message('Eine Sekunde ruhig am Steg bleiben.');
  }
  let mallorcaJob=null,currentJobOffer=null;
  let seaRescue=null,nextSeaRescue=90;
  const mallorcaJobDialog=$('#mallorca-job-dialog'),mallorcaJobAction=$('#mallorca-job-action');
  const mallorcaJobStatus=$('#mallorca-job-status'),rescueHold=$('#rescue-hold'),rescueHoldBar=$('#rescue-hold-bar');
  function jobPort(){
    if(mode!=='playing'||transition||pedestrian||fuelService||ship.passengerTransfer||Math.hypot(ship.v,ship.sway)>.5)return null;
    return marina?.portAt?.(ship);
  }
  function jobClock(seconds){
    const remaining=Math.max(0,Math.ceil(seconds));
    return Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');
  }
  function jobInstructions(job){
    return job.phase==='search'?'Suche '+job.item+' im markierten Seegebiet. Langsam an den Fund heranfahren.':'Bringe '+job.item+' nach '+job.destinationName+' und halte im Hafenring an.';
  }
  function refreshJobStatus(){
    mallorcaJobAction.hidden=!jobPort()||!!seaRescue;
    mallorcaJobStatus.hidden=(!mallorcaJob&&!seaRescue)||mode!=='playing';
    if(!mallorcaJobStatus.hidden){
      const text=seaRescue?(seaRescue.guard?'Küstenwache übernimmt die Seenotrettung':
        'SOS · '+jobClock(seaRescue.deadline-time)+' · '+(seaRescue.total-seaRescue.people.length)+'/'+seaRescue.total+' gerettet · '+(selectedDifficulty?'Boot neben der Person ruhig halten':'Langsam an die Personen heranfahren')):
        jobClock(mallorcaJob.deadline-time)+' · '+jobInstructions(mallorcaJob);
      if(mallorcaJobStatus.textContent!==text)mallorcaJobStatus.textContent=text;
    }
    rescueHold.hidden=!(seaRescue&&!seaRescue.guard&&selectedDifficulty&&seaRescue.activeId!=null&&mode==='playing');
    if(!rescueHold.hidden)rescueHoldBar.value=seaRescue.hold/rescueDuration();
  }
  function finishMallorcaJob(success,reason){
    const job=mallorcaJob;
    if(!job)return;
    mallorcaJob=null;
    overviewPaint=null;
    if(success){
      changeCoins(job.reward);
      jingle('arrival');
      message('Auftrag erfüllt · +'+job.reward+' Goldmünzen',5000);
    }else if(reason)message(reason,5000);
    refreshJobStatus();
  }
  mallorcaJobAction.addEventListener('click',()=>{
    const port=jobPort();
    if(!port)return;
    const offer=mallorcaJob??(currentJobOffer?.port===port?currentJobOffer:MallorcaJobs.offerAt(port,marina.portPosition));
    if(!offer)return;
    if(!mallorcaJob)currentJobOffer=offer;
    takeWheel();releaseControls();
    $('#mallorca-job-title').textContent='Hafenbüro · '+port;
    $('#mallorca-job-name').textContent=mallorcaJob?.title??offer.title;
    $('#mallorca-job-description').textContent=mallorcaJob?jobInstructions(mallorcaJob)+' Restzeit '+jobClock(mallorcaJob.deadline-time):offer.kind==='delivery'?'Transportiere '+offer.item+' nach '+offer.destination+'.': 'Finde '+offer.item+' auf dem Wasser'+(offer.destination?' und bringe den Fund nach '+offer.destination:'')+'.';
    $('#mallorca-job-reward').textContent=(mallorcaJob?.reward??offer.reward)+' Goldmünzen bei Erfolg';
    $('#mallorca-job-start').hidden=!!mallorcaJob;
    $('#mallorca-job-cancel').hidden=!mallorcaJob;
    mallorcaJobDialog.showModal();
  });
  mallorcaJobDialog.addEventListener('close',()=>{last=performance.now();mallorcaJobAction.blur();});
  $('#mallorca-job-start').addEventListener('click',()=>{
    const port=jobPort(),offer=currentJobOffer?.port===port?currentJobOffer:MallorcaJobs.offerAt(port,marina.portPosition);
    if(!offer||mallorcaJob)return;
    const origin=marina.portPosition(port),destination=offer.destination?marina.portPosition(offer.destination):null;
    const target=offer.kind==='delivery'?null:MallorcaJobs.findTarget(origin,marina.width,marina.height,(x,y)=>
      nearestGround(x,y,marina.shorelines).distance>=220&&marina.gates.every(gate=>Math.hypot(x-gate.x,y-gate.y)>180),Math.random,{distant:true});
    if(offer.kind!=='delivery'&&!target){message('Kein freies Suchgebiet gefunden. Versuche es erneut.');mallorcaJobDialog.close();return;}
    mallorcaJob=MallorcaJobs.start(offer,origin,destination,target,normalTopSpeed()*57*.65,time);
    mallorcaJob.destinationName=offer.destination;currentJobOffer=null;
    overviewEnabled=true;overviewPaint=null;updateOverviewButton();
    mallorcaJobDialog.close();refreshJobStatus();
    message('Auftrag angenommen · '+jobClock(mallorcaJob.seconds)+' Minuten Zeit',4000);
  });
  $('#mallorca-job-cancel').addEventListener('click',()=>{
    finishMallorcaJob(false,'Auftrag abgebrochen.');mallorcaJobDialog.close();
  });
  function tickMallorcaJob(){
    const job=mallorcaJob;
    if(!job)return;
    if(time>=job.deadline){finishMallorcaJob(false,'Zeit abgelaufen · Auftrag gescheitert.');return;}
    if(!marina?.gates||pedestrian||ship.passengerTransfer)return;
    const stopped=Math.hypot(ship.v,ship.sway)<=.65;
    if(job.phase==='search'){
      const range=Math.max(28,marina.type[3]*.55);
      if(!stopped||Math.hypot(ship.x-job.target.x,ship.y-job.target.y)>range)return;
      if(!job.destination){finishMallorcaJob(true);return;}
      job.phase='delivery';overviewPaint=null;
      message('Fund geborgen · Jetzt nach '+job.destinationName+' bringen!',5000);
    }else if(stopped&&marina.portAt(ship)===job.destinationName)finishMallorcaJob(true);
  }
  function rescueWater(x,y){
    return nearestGround(x,y,marina.shorelines).distance>=220&&marina.gates.every(g=>Math.hypot(x-g.x,y-g.y)>180);
  }
  function rescueDuration(){return [0,3.8,5.5][selectedDifficulty]??3.8;}
  function swimmerPosition(person){
    const t=time+person.phase;
    return {x:person.x+Math.sin(t*.27)*2.8,y:person.y+Math.cos(t*.32)*2.5};
  }
  function rescueRange(person){
    const p=swimmerPosition(person),hull=boatHull();
    let distance=Infinity;
    for(let i=0;i<hull.length;i++){
      const [x,y]=hull[i],[X,Y]=hull[(i+1)%hull.length],dx=X-x,dy=Y-y;
      const t=Math.max(0,Math.min(1,((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy||1)));
      distance=Math.min(distance,Math.hypot(p.x-x-dx*t,p.y-y-dy*t));
    }
    return distance;
  }
  function tickSeaRescue(dt){
    if(!marina?.gates)return;
    if(!seaRescue){
      if(time<nextSeaRescue||mallorcaJob||pedestrian||pilotPath||marina.portDistance(ship)<300)return;
      nextSeaRescue=time+45+Math.random()*45;
      if(Math.random()>.15)return;
      const target=MallorcaJobs.findTarget(ship,marina.width,marina.height,rescueWater);
      if(!target)return;
      const total=1+Math.floor(Math.random()*3);
      const seconds=Math.max(90,Math.ceil(Math.hypot(ship.x-target.x,ship.y-target.y)/Math.max(12,normalTopSpeed()*57*.65)*2+60+total*rescueDuration()));
      const angle=Math.random()*Math.PI*2;
      const people=Array.from({length:total},(_,id)=>({
        id,x:target.x+Math.cos(angle)*((id-(total-1)/2)*19),y:target.y+Math.sin(angle)*((id-(total-1)/2)*19),
        phase:Math.random()*17,skin:id===1?'#bd8969':'#e6b694',shirt:['#c97642','#3e6e8d','#b2b6b9'][id],vest:id!==1
      }));
      seaRescue={target,deadline:time+seconds,guard:null,people,total,hold:0,activeId:null};
      overviewEnabled=true;overviewPaint=null;updateOverviewButton();
      if(soundOn&&enableAudio()){
        for(let i=0;i<3;i++){voice(740,.19,'triangle',.13,1100,i*.47);voice(1100,.19,'triangle',.13,740,i*.47+.2);}
      }
      message('SOS · Seenotrettung! '+total+(total===1?' Person treibt':' Personen treiben')+' im markierten Seegebiet.',6000);
      return;
    }
    const rescue=seaRescue,target=rescue.target;
    if(!rescue.guard&&time<rescue.deadline){
      const speed=Math.hypot(ship.v,ship.sway??0),advanced=selectedDifficulty>0;
      const nearby=!pedestrian&&!ship.passengerTransfer?rescue.people
        .map(person=>({person,d:rescueRange(person)})).filter(({d})=>d<(advanced?15:23)).sort((a,b)=>a.d-b.d):[];
      const current=nearby.find(({person})=>person.id===rescue.activeId)??nearby[0];
      if(!current){rescue.activeId=null;rescue.hold=0;return;}
      if(rescue.activeId!==current.person.id){rescue.activeId=current.person.id;rescue.hold=0;}
      if(speed>(advanced?(selectedDifficulty===2?.14:.24):.65)||(advanced&&Math.abs(ship.turn??0)>.16)){
        rescue.hold=0;return;
      }
      rescue.hold+=dt/1000;
      if(rescue.hold>=rescueDuration()){
        rescue.people=rescue.people.filter(person=>person!==current.person);
        rescue.hold=0;rescue.activeId=null;
        changeCoins(100);jingle('arrival');
        const guests=ship.rescuedGuests??=[];
        guests.push(current.person);if(guests.length>3)guests.shift();
        if(!rescue.people.length){
          seaRescue=null;overviewPaint=null;nextSeaRescue=time+180;
          message('Alle '+rescue.total+' gerettet · +'+rescue.total*100+' Goldmünzen',5000);
        }else message('Person gerettet · +100 Goldmünzen · Noch '+rescue.people.length+' im Wasser',2500);
      }
      return;
    }
    if(!rescue.guard){
      const clear=(x,y)=>rescueWater(x,y)&&Array.from({length:12},(_,i)=>rescueWater(target.x+(x-target.x)*i/12,target.y+(y-target.y)*i/12)).every(Boolean);
      const start=MallorcaJobs.findTarget(target,marina.width,marina.height,clear)??{x:target.x+140,y:target.y};
      rescue.guard={...start,a:Math.atan2(target.y-start.y,target.x-start.x),arrived:0,route:true,drawType:['patrol','Küstenwache','Rettung',54,1.12,'#e5e9e9']};
      message('Zeit abgelaufen · Die Küstenwache ist unterwegs.',5000);
    }
    const guard=rescue.guard,distance=Math.hypot(target.x-guard.x,target.y-guard.y);
    if(distance>12){const step=Math.min(distance,dt*.085);guard.x+=Math.cos(guard.a)*step;guard.y+=Math.sin(guard.a)*step;}
    else if((guard.arrived+=dt)>=2500*rescue.people.length){seaRescue=null;overviewPaint=null;nextSeaRescue=time+180;message('Die Küstenwache hat die übrigen Schiffbrüchigen gerettet.',5000);}
  }
  function sparklingJobRing(c,x,y,radius,color='#fff6a0'){
    const pulse=.5+.5*Math.sin(anim*.006);
    c.save();c.translate(x,y);
    c.strokeStyle=color;c.lineWidth=2.5;
    c.shadowColor=color;c.shadowBlur=5+7*pulse;
    c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.stroke();
    c.shadowBlur=0;
    for(let i=0;i<6;i++){
      const angle=i*Math.PI/3+anim*.00045;
      const brightness=.35+.65*Math.sin(anim*.005+i*1.6)**2;
      const px=Math.cos(angle)*radius,py=Math.sin(angle)*radius,size=3+3*brightness;
      c.globalAlpha=brightness;c.lineWidth=1.5;
      c.beginPath();c.moveTo(px-size,py);c.lineTo(px+size,py);
      c.moveTo(px,py-size);c.lineTo(px,py+size);c.stroke();
    }
    c.restore();
  }
  function drawSeaRescue(c,overview){
    if(!seaRescue||!marina?.gates)return;
    const {target,guard}=seaRescue;
    c.save();
    if(overview){c.strokeStyle='#ff776b';c.lineWidth=26;c.setLineDash([45,20]);c.beginPath();c.arc(target.x,target.y,110,0,Math.PI*2);c.stroke();c.setLineDash([]);}
    else for(const person of seaRescue.people){
      const p=swimmerPosition(person),a=Math.atan2(ship.y-p.y,ship.x-p.x);
      BoatCrew.swimmer(c,p.x,p.y,a,time,person,Math.hypot(ship.x-p.x,ship.y-p.y)<280);
      if(person.id===seaRescue.activeId&&selectedDifficulty){
        const f=seaRescue.hold/rescueDuration();
        c.fillStyle='#102b39d9';c.fillRect(p.x-13,p.y-17,26,3.5);
        c.fillStyle='#c9e8a7';c.fillRect(p.x-13,p.y-17,26*f,3.5);
      }
    }
    if(guard){
      if(!overview)Marinas.boat(c,guard,['patrol','Küstenwache','Rettung',54,1.12,'#e5e9e9']);
      c.fillStyle=Math.sin(anim*.018)>0?'#62d8ff':'#2454cf';c.beginPath();c.arc(guard.x,guard.y,overview?30:8,0,Math.PI*2);c.fill();
    }
    c.restore();
  }
  function drawMallorcaJob(c,overview=false){
    drawSeaRescue(c,overview);
    const job=mallorcaJob;
    if(!job||!marina?.gates)return;
    c.save();
    if(overview){
      const circle=job.phase==='search'?job.circle:{...job.destination,radius:100};
      c.beginPath();c.arc(circle.x,circle.y,circle.radius,0,Math.PI*2);
      c.fillStyle='#ffdc6955';c.fill();c.strokeStyle='#ffe374';c.lineWidth=26;c.setLineDash([50,24]);c.stroke();
      c.setLineDash([]);
    }else if(job.phase==='delivery'&&job.destination){
      sparklingJobRing(c,job.destination.x,job.destination.y,30);
    }
    if(!overview&&job.phase==='search'&&Math.hypot(ship.x-job.target.x,ship.y-job.target.y)<230){
      const {x,y}=job.target;
      c.translate(x,y+Math.sin(anim*.004)*2);
      c.fillStyle='#f8b85b';c.strokeStyle='#49382d';c.lineWidth=2;c.fillRect(-8,-6,16,12);c.strokeRect(-8,-6,16,12);
      c.strokeStyle='#fff0c1';c.lineWidth=3;c.beginPath();c.moveTo(-2,-6);c.lineTo(-2,6);c.stroke();
      sparklingJobRing(c,0,0,24);
    }
    c.restore();
  }
  function updateBoarding(dt){
    if(!boarding||mode!=='playing')return;
    const b=boarding;
    if(!b.returning&&(!berth(dockFor(b.kind)).ready||lostPassengers.length||Math.hypot(ship.v,ship.sway)>.12||
      Math.hypot(ship.x-b.x,ship.y-b.y)>7||Math.abs(ship.a-b.a)>.09)){
      b.returning=true;
      jingle('bump');message('Das Boot bewegt sich! Der Ladevorgang wird abgebrochen.');
    }
    b.elapsed+=dt*(b.returning?-2:1);
    if(b.returning&&b.elapsed<=0)boarding=null;
    else if(b.elapsed>=b.duration)finishBoarding();
  }
  function rounded(x,y,w,h,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
  function drawBowWave(){
    const speed=Math.min(1,Math.abs(ship.v)/4);
    if(speed<.04||mode==='sinking'||mode==='sunk')return;
    const {halfL,halfB}=boatSize();
    ctx.save();ctx.translate(ship.x,ship.y);ctx.rotate(ship.a+(ship.v<0?Math.PI:0));
    ctx.lineCap='round';
    for(const side of [-1,1]){
      const foam=ctx.createLinearGradient(halfL,0,-halfL*1.6,0);
      foam.addColorStop(0,'#f3fffe');foam.addColorStop(.4,'#a8f4eb');foam.addColorStop(1,'#9bfff000');
      ctx.strokeStyle=foam;
      for(let j=0;j<4;j++){
        const age=(anim*.0013+j*.25)%1,spread=halfB+age*12*speed;
        ctx.globalAlpha=speed*(1-age)*.72;
        ctx.lineWidth=1+age*3;
        ctx.beginPath();ctx.moveTo(halfL+1,0);
        ctx.quadraticCurveTo(halfL*.63,side*spread,halfL*.12,side*(spread+3));
        ctx.lineTo(-halfL*1.6,side*(spread+9+speed*24));ctx.stroke();
      }
    }
    ctx.restore();
  }
  const graphics=$('#graphics'),fpsBox=$('#show-fps'),fps=$('#fps');
  let renderWater=null,gpuActive=false,coastCache=null;
  const renderChoices=[...document.querySelectorAll('[data-render-quality]')];
  let renderQuality='auto',autoResolution=null,lastPhysicalScale=0;
  let islandView='2d',islandRenderer,islandLoading;
  const islandSettings=document.querySelectorAll('[data-island-view]');
  const islandDialog=$('#island-view');
  function chooseIslandView(value,save=true){
    islandView=value;
    for(const select of islandSettings)select.value=value;
    if(save)try{localStorage.setItem('harbor.islandView',value);}catch{}
    if(value!=='2d'&&!islandRenderer&&!islandLoading){
      islandLoading=loadGraphicsModule().then(module=>{
        islandRenderer=module.createIsland();
      }).catch(islandFallback).finally(()=>{islandLoading=null;});
    }
  }
  function islandFallback(error){
    console.warn('Mallorca 3D',error);
    islandRenderer=null;
    chooseIslandView('2d',false);
    message('Mallorca in 2D · WebGL 2 ist nicht verfügbar.');
  }
  for(const select of islandSettings)select.onchange=()=>chooseIslandView(select.value);
  for(const button of islandDialog.querySelectorAll('button'))button.onclick=()=>{
    islandDialog.close();
    chooseIslandView(button.value);
    startScenario();
  };
  islandDialog.oncancel=()=>{harborChoice=null;};
  if(['2d','3d','3d-top'].includes(islandView))chooseIslandView(islandView,false);


  const performanceChoices=[...document.querySelectorAll('[data-adaptive-performance]')];
  const performanceScales=[1,.8,.65,.5,.4];
  const touchScreen=matchMedia('(pointer: coarse)').matches;
  let adaptivePerformance=true,performanceLevel=0;
  let weatherQualitySetting='auto';
  try{weatherQualitySetting=localStorage.getItem('harbor.mallorcaWeatherQuality')??'auto';}catch{}
  const weatherQuality=MallorcaWeather.createQuality(weatherQualitySetting);
  const weatherQualityChoices=document.querySelectorAll('[data-weather-quality]');
  for(const choice of weatherQualityChoices){
    choice.value=weatherQuality.mode;
    choice.addEventListener('change',()=>{
      weatherQuality.setMode(choice.value);
      for(const other of weatherQualityChoices)other.value=weatherQuality.mode;
      try{localStorage.setItem('harbor.mallorcaWeatherQuality',weatherQuality.mode);}catch{}
      resetQualitySample();
    });
  }
  function hasWeatherEffects(){
    const weather=marina?.weather;
    return !!weather&&weather.mode!=='off'&&(weather.sea>.01||weather.rain>.01||weather.fog>.01||weather.flash>.01);
  }
  function effectiveWeatherQuality(){return weatherQuality.effective(performanceLevel);}
  let weatherFrameMs=0;
  let qualitySampleAt=null,qualityFrames=0,qualityRecovery=0;
  function resetQualitySample(){
    qualitySampleAt=null;qualityFrames=qualityRecovery=0;
    weatherQuality.resetMeasurements();
  }
  function updateAdaptivePerformance(now,active){
    const weatherActive=active&&hasWeatherEffects()&&weatherQuality.mode==='auto';
    if(!active||(!adaptivePerformance&&!weatherActive)){resetQualitySample();return;}
    if(qualitySampleAt===null){qualitySampleAt=now;return;}
    qualityFrames++;
    if(now-qualitySampleAt<1000)return;
    const rate=qualityFrames*1000/(now-qualitySampleAt);
    qualitySampleAt=now;qualityFrames=0;
    const previousWeather=effectiveWeatherQuality();
    weatherQuality.sample(rate,weatherActive);
    const weatherReduced=effectiveWeatherQuality()>previousWeather;
    if(!adaptivePerformance)return;
    const previous=performanceLevel;
    if(rate<25){
      // Give a newly reduced weather tier one measurement interval before lowering resolution.
      if(!weatherReduced||rate<17)performanceLevel=Math.min(performanceScales.length-1,performanceLevel+(rate<17?2:1));
      qualityRecovery=0;
    }else if(rate>=35&&performanceLevel>0){
      if(++qualityRecovery>=6){performanceLevel--;qualityRecovery=0;}
    }else qualityRecovery=0;
    if(previous!==performanceLevel)sizeControls(false);
  }
  try{
    const saved=localStorage.getItem('harbor.renderQuality');
    if(['auto','1','1.5','2'].includes(saved))renderQuality=saved;
    adaptivePerformance=localStorage.getItem('harbor.adaptivePerformance')!=='0';
  }catch{}
  for(const choice of performanceChoices){
    choice.checked=adaptivePerformance;
    choice.addEventListener('change',()=>{
      adaptivePerformance=choice.checked;
      for(const other of performanceChoices)other.checked=adaptivePerformance;
      try{localStorage.setItem('harbor.adaptivePerformance',adaptivePerformance?'1':'0');}catch{}
      performanceLevel=0;resetQualitySample();sizeControls();
    });
  }
  for(const choice of renderChoices){
    choice.value=renderQuality;
    choice.addEventListener('change',()=>{
      renderQuality=choice.value;autoResolution=null;performanceLevel=0;resetQualitySample();
      for(const other of renderChoices)other.value=renderQuality;
      try{localStorage.setItem('harbor.renderQuality',renderQuality);}catch{}
      sizeControls();
    });
  }
  try{
    graphics.value=localStorage.getItem('harbor.graphics')==='classic'?'classic':'gpu';
    fpsBox.checked=localStorage.getItem('harbor.fps')==='1';
  }catch{}
  function fallback(error){
    console.warn('Wasser: 2D aktiv',error);
    gpuActive=false;renderWater=null;
    graphics.value='classic';
    graphics.options[1].disabled=true;
    graphics.options[1].textContent='WebGL 2 nicht verfügbar';
    message('WebGL 2 nicht verfügbar · Klassische Grafik aktiv');
  }
  function applyGraphics(){
    gpuActive=graphics.value==='gpu';
    if(gpuActive&&!renderWater){
      try{renderWater=makeWaterRenderer(W,H,fallback);}catch(error){fallback(error);}
    }
    fps.hidden=!fpsBox.checked;
    fps.textContent='Messung läuft …';
    sampleAt=performance.now();frames=work=0;
    try{
      localStorage.setItem('harbor.graphics',graphics.value);
      localStorage.setItem('harbor.fps',fpsBox.checked?'1':'0');
    }catch{}
  }
  function cachedCoast(){
    const l=level(),grass=texture('grass');
    if(!coastCache||coastCache.l!==l||coastCache.grass!==grass||coastCache.layer.width!==canvas.width){
      const layer=document.createElement('canvas');
      layer.width=canvas.width;layer.height=canvas.height;
      const paint=layer.getContext('2d');
      paint.scale(canvas.width/W,canvas.height/H);
      drawCoast(paint,l,grass);
      drawPromenade(paint,l);
      coastCache={layer,l,grass};
    }
    ctx.drawImage(coastCache.layer,0,0,W,H);
  }
  function swellStrength(){
    return [0,.76,1.45][selectedDifficulty];
  }
  let waterField,waterBoat,waterMap,waterType,waterDifficulty,rockCount;
  function updateOcean(){
    const map=speedRun??marina??level(),type=speedRun?.type??marina?.speedboat??marina?.type;
    const hullKey=type??shipScale;
    if(waterBoat!==ship||waterMap!==map||waterType!==hullKey||waterDifficulty!==selectedDifficulty||rockCount!==map.rocks?.length){
      waterBoat=ship;waterMap=map;waterType=hullKey;waterDifficulty=selectedDifficulty;
      const [meters,,,mass]=type?Marinas.dataFor(type):[(level().n>=3?14:9)*shipScale];
      const hull=Ocean.hull(localHull(),meters,mass,type?Marinas.detailedFacts(type):undefined);
      let exposure,energy;
      if(speedRun){
        const {route,difficulty}=speedRun;
        exposure=()=>1;
        energy=(x,y)=>difficulty===2?map.waveAt(x,y):route.sea?[.11,.45][difficulty]:0;
      }else if(marina){
        exposure=map.weatherExposure??(() => map.practice ? .52 : .18);
        energy=map.weather?(x,y)=>.12+.88*exposure(x,y):() => map.practice ? .19 : .075;
      }else{
        exposure=map.depth.at;
        const strength=swellStrength()/1.45;
        energy=(x,y)=>strength*(.32+.68*exposure(x,y));
      }
      rockCount=map.rocks?.length;
      waterField=Ocean.create(hull,exposure,energy,map.weather,map.weatherBoost,Coast.build(map,obstacle));
    }
    waterField.step(ship,map.weather?.time??anim*.001,normalTopSpeed());
  }
  function paintSurface(view,overlay=true){
    const detail=Math.max(touchScreen&&adaptivePerformance?1:0,marina?.weather?effectiveWeatherQuality():performanceLevel);
    if(gpuActive){
      try{renderWater(ctx,level(),channel,ship,waterField,view,performanceScales[detail],overlay);}
      catch(error){fallback(error);}
    }
    if(!gpuActive){
      if(!overlay)drawClassicWater();
      drawSwell(ctx,waterField,view,detail);
    }
    ctx.save();ctx.fillStyle='#edffff';
    waterField.spray(view,detail,(x,y,z,alpha)=>{
      ctx.globalAlpha=alpha*.83;
      ctx.fillRect(x,y-z*.32,1+z*.08,1+z*.12);
    });
    ctx.restore();
  }
  function drawWater(){
    paintSurface({x:0,y:0,width:W,height:H},false);
    drawWaterDetails();
  }
  let waterCache=null;
  function drawClassicWater(){
    const t=anim*.001,bucket=Math.floor(anim/(85*(performanceLevel+1))),l=level(),strength=swellStrength();
    const available=art.water.complete&&art.water.naturalWidth;
    if(!waterCache){
      const layer=document.createElement('canvas');layer.width=W;layer.height=H;
      const paint=layer.getContext('2d');
      const depth=paint.createLinearGradient(0,0,W,H);
      depth.addColorStop(0,'#83e1c32b');depth.addColorStop(.52,'#00486050');depth.addColorStop(1,'#0c637b24');
      waterCache={layer,paint,depth};
    }
    const cache=waterCache,c=cache.paint;
    // The soft water background only changes slowly. Cache its expensive full-surface blends.
    if(cache.bucket!==bucket||cache.level!==l||cache.strength!==strength||cache.available!==available){
      if(cache.available!==available)cache.pattern=available?c.createPattern(art.water,'repeat'):null;
      c.save();c.fillStyle=cache.pattern||'#26727b';c.fillRect(0,0,W,H);
      c.globalAlpha=.22;c.translate(8*Math.sin(t*.38),6*Math.cos(t*.55));
      c.fillRect(-10,-10,W+20,H+20);c.restore();
      c.fillStyle=cache.depth;c.fillRect(0,0,W,H);
      if(strength&&l.depth){
        c.save();c.globalAlpha=.58*strength;c.drawImage(l.depth.layer,-2,-2,W+4,H+4);c.restore();
      }
      Object.assign(cache,{bucket,level:l,strength,available});
    }
    ctx.drawImage(cache.layer,0,0,W,H);
  }
  function drawWaterDetails(){
    drawCurrent();drawWake();
    drawBowWave();
    cachedCoast();
  }
  function drawDock(x,y,target,label){if(level().training){if(target){ctx.save();ctx.translate(x,y);ctx.strokeStyle='#e7ffd1';ctx.lineWidth=3;ctx.setLineDash([6,5]);ctx.beginPath();ctx.arc(0,0,35,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff4c2';ctx.fillText('ZIEL',0,-43);ctx.restore();}return;}ctx.save();ctx.translate(x,y);const pulse=(Math.sin(anim/280)+1)/2;ctx.strokeStyle=target?`rgba(232,250,184,${.3+pulse*.45})`:'#91b9ae';ctx.lineWidth=target?2.5:2;ctx.setLineDash(target?[7,6]:[3,5]);ctx.beginPath();ctx.arc(0,0,40+pulse*3,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
    ctx.save();
    if(level().course!==undefined)ctx.scale(.8,1);
    // Stone quay, planked deck, rubber fenders and mooring bollards.
    ctx.fillStyle='#394949';ctx.fillRect(-40,-63,80,53);
    ctx.fillStyle='#aca794';ctx.fillRect(-39,-62,78,40);
    ctx.strokeStyle='#747467';ctx.lineWidth=1;
    for(let row=0;row<3;row++)for(let col=0;col<4;col++)
      ctx.strokeRect(-39+col*19.5,-62+row*12,19.5,12);
    ctx.fillStyle=texture('wood')||'#aa774a';ctx.fillRect(-39,-33,78,19);
    for(let i=0;i<13;i++){
      ctx.fillStyle='#37231177';ctx.fillRect(-39+i*6,-33,1,19);
      ctx.fillStyle='#ffe2a873';ctx.fillRect(-38+i*6,-33,1,19);
    }
    ctx.fillStyle='#e7c189';ctx.fillRect(-40,-16,80,3);
    for(const px of [-33,-12,12,33]){
      rounded(px-4,-14,8,5,2,'#192e33');
      rounded(px-3,-26,6,7,2,'#26383b');
      rounded(px-4,-27,8,4,2,'#e1c992');
    }
    ctx.fillStyle=target?'#ffcd63':'#e5e2cd';
    for(let i=-34;i<36;i+=12)ctx.fillRect(i,-36,7,2);
    ctx.restore();
    ctx.fillStyle='#f0e2bd';ctx.font='10px DM Mono, monospace';ctx.textAlign='center';ctx.fillText(label,0,31);if(target){ctx.fillStyle='#eaf3bf';ctx.beginPath();ctx.arc(0,0,3+pulse*2,0,Math.PI*2);ctx.fill();}ctx.restore();}
  function drawBuoy(x,y,i){
    ctx.save();
    const flow=currentAt(x,y),speed=Math.hypot(flow.x,flow.y);
    ctx.translate(x,y);ctx.scale(level().mapScale??1,level().mapScale??1);ctx.rotate(speed>.1?Math.atan2(flow.y,flow.x):.2);
    ctx.lineCap='round';ctx.strokeStyle='#d3fff2';
    const light=harborLight(level())==='night'?.32:.74;
    for(let k=0;k<3;k++){
      const t=(anim*(.00048+.00003*speed)+k/3+x*.03)%1;
      ctx.globalAlpha=light*Math.sin(Math.PI*t)*(1-t);
      ctx.lineWidth=1.6-t;
      ctx.beginPath();ctx.arc(0,0,13+13*t,2.1,4.18);ctx.stroke();
      for(const side of [-1,1]){
        ctx.beginPath();ctx.moveTo(-9+21*t,side*(10+5*t));
        ctx.quadraticCurveTo(5+22*t,side*(18+3*t),17+24*t,side*(13+10*t));ctx.stroke();
      }
    }
    ctx.fillStyle='#efffff';
    for(let k=0;k<26;k++){
      const t=(anim*.00085+k*.618+x)%1,a=Math.PI+(k%2?1:-1)*t*2.35;
      const r=13+2*Math.sin(19*k+t*5);
      ctx.globalAlpha=light*Math.sin(Math.PI*t);
      ctx.beginPath();ctx.arc(r*Math.cos(a),r*Math.sin(a),.6+k%4*.25,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle='rgba(8,38,44,.58)';ctx.beginPath();ctx.ellipse(x+3,y+7,15,10,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#f4edcf';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,13,0,Math.PI*2);ctx.stroke();const g=ctx.createRadialGradient(x-4,y-5,1,x,y,12);g.addColorStop(0,i%2?'#ffd3a0':'#fff1ad');g.addColorStop(.38,i%2?'#ff9b72':'#ffe071');g.addColorStop(1,i%2?'#bd4f45':'#b87837');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fill();ctx.fillStyle='rgba(255,255,242,.8)';ctx.beginPath();ctx.ellipse(x-3,y-4,2.4,1.3,-.6,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff8dc';ctx.fillRect(x-2,y-9,4,7);ctx.fillStyle='#e8f4d0';ctx.fillRect(x-6,y-2,12,2);}
  function drawRock(x,y,r){ctx.fillStyle='rgba(16,54,55,.42)';ctx.beginPath();ctx.ellipse(x+5,y+8,r+4,r*.8,0,0,Math.PI*2);ctx.fill();const g=ctx.createRadialGradient(x-r*.32,y-r*.38,1,x,y,r+5);g.addColorStop(0,'#c7cba8');g.addColorStop(.42,'#879b85');g.addColorStop(1,'#405e61');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,y,r+2,r*.82,-.18,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ded9b7';ctx.lineWidth=2;ctx.stroke();for(let i=0;i<5;i++){const px=x+Math.sin(i*12.7+x)*r*.53,py=y+Math.cos(i*8.9+y)*r*.36;ctx.fillStyle=i%2?'rgba(226,220,181,.55)':'rgba(42,72,70,.5)';ctx.beginPath();ctx.arc(px,py,1.2+(i%2),0,Math.PI*2);ctx.fill();}ctx.fillStyle='rgba(241,234,196,.68)';ctx.beginPath();ctx.ellipse(x-r*.25,y-r*.2,r*.4,r*.22,-.3,0,Math.PI*2);ctx.fill();}
  function drawPlume(x,y,dx,dy,power){if(power<.025)return;const len=9+power*25,px=-dy,py=dx,phase=anim*.008,alpha=Math.min(.62,power*.58);ctx.save();ctx.globalAlpha*=Math.min(1,power*1.35);ctx.lineCap='round';for(let i=0;i<3;i++){const spread=(i-1)*(.7+power*1.6),bend=Math.sin(phase+i*1.8)*power*4;ctx.strokeStyle=i===1?'rgba(215,255,247,.76)':'rgba(119,226,221,.4)';ctx.lineWidth=(i===1?2.8:1.55)*(.35+power);ctx.beginPath();ctx.moveTo(x+px*spread,y+py*spread);ctx.bezierCurveTo(x+dx*len*.3+px*(spread+bend),y+dy*len*.3+py*(spread+bend),x+dx*len*.72-px*bend,y+dy*len*.72-py*bend,x+dx*len,y+dy*len);ctx.stroke();}ctx.fillStyle=`rgba(224,255,247,${alpha*.42})`;ctx.beginPath();ctx.ellipse(x+dx*len*.83,y+dy*len*.83,2+power*4,1+power*2,Math.atan2(dy,dx),0,Math.PI*2);ctx.fill();ctx.restore();}
  // Store the impact in deck coordinates so the scar follows the hull.
  function scar(boat,shot,burning=true){
    const player=boat===ship;
    const angle=player?ship.a:boat.angle??Math.sin(boat.phase)*.28;
    const dx=shot?shot.x-boat.x:0,dy=shot?shot.y-boat.y:0;
    const width=player?boatSize().halfB:11;
    const x=shot?dx*Math.cos(angle)+dy*Math.sin(angle):boatSize().halfL*.52;
    const y=dy*Math.cos(angle)-dx*Math.sin(angle);
    (boat.scars??=[]).push({x:Math.max(-29,Math.min(26,x)),y:Math.max(-width*.42,Math.min(width*.42,y)),at:time,atAnim:anim,burning});
  }

  function drawDamage(boat,angle){
    if(!boat.scars)return;
    const hull=boat===ship?hulls[level().n>=7?2:level().n>=3?1:0]:patrolShapes[boat.type];
    for(const mark of boat.scars){
      const age=time-mark.at,heat=mark.burning===false?0:Math.max(0,1-age/(boat===ship && boat.energy>1?5:15));
      ctx.save();
      ctx.beginPath();
      for(const [x,y] of hull)ctx.lineTo(x,y);
      ctx.closePath();ctx.clip();
      ctx.translate(mark.x/(boat===ship?effectiveShipScale():1),mark.y/(boat===ship?effectiveShipScale():1));
      const soot=ctx.createRadialGradient(0,0,2,0,0,14);
      soot.addColorStop(0,'#100d0b');soot.addColorStop(.52,'#271b16ed');soot.addColorStop(1,'#26190500');
      ctx.fillStyle=soot;ctx.fillRect(-14,-14,28,28);
      for(let i=0;i<8;i++){
        ctx.rotate(Math.PI/4);
        ctx.strokeStyle=i%2?'#1a1514':'#563529';ctx.lineWidth=1.5;
        ctx.beginPath();ctx.moveTo(2,0);ctx.lineTo(7,i%3-2);ctx.lineTo(10+i%4,1);ctx.stroke();
        if(heat>0){ctx.fillStyle=i%2?'#ffa543':'#e35020';ctx.fillRect(4+i%3,-1,1.8,1.2);}
      }
      ctx.restore();
      if(heat<=0)continue;
      ctx.save();ctx.translate(mark.x,mark.y);ctx.rotate(-angle);
      const opacity=ctx.globalAlpha;
      for(let i=0;i<9;i++){
        const t=(age*.72+i/9)%1;
        if(t>age*.72)continue;
        const x=t*(10+4*Math.sin(i*1.7)),y=-5-t*33,r=3+t*7;
        ctx.globalAlpha=opacity*.64*(1-t)*heat;
        const smoke=ctx.createRadialGradient(x,y,0,x,y,r);
        smoke.addColorStop(0,'#292929');smoke.addColorStop(.55,'#484544');smoke.addColorStop(1,'#70686000');
        ctx.fillStyle=smoke;ctx.fillRect(x-r,y-r,2*r,2*r);
      }
      ctx.globalAlpha=opacity;
      for(let i=-1;i<=1;i++){
        const height=(6+heat*7+Math.sin(age*17+i*3)*2)*(i? .7:1)*heat;
        ctx.fillStyle=i?'#fc5c1f':'#ffce55';
        ctx.beginPath();ctx.moveTo(i*3-2,1);
        ctx.quadraticCurveTo(i*3-4,-3,i*4+Math.sin(age*12)*2,-height);
        ctx.quadraticCurveTo(i*3+4,-3,i*3+2,1);ctx.fill();
      }
      ctx.restore();
    }
  }
  function submerge(t,L){
    t=Math.min(1,t);
    const depth=t*t*(3-2*t),front=(L+8)*(1-2*depth);
    for(let i=0;i<4;i++){
      const u=(t*2+i/4)%1;
      ctx.strokeStyle='rgba(190,245,245,'+((1-u)*(1-t)*.8)+')';
      ctx.lineWidth=2-u;
      ctx.beginPath();ctx.ellipse(0,0,L*(.6+u),14+u*34,0,0,Math.PI*2);ctx.stroke();
    }
    ctx.rotate(.25*depth);ctx.scale(1,1-.42*depth);
    ctx.fillStyle='rgba(219,255,255,'+Math.min(.86,t*9,(1-t)*6)+')';
    for(let i=0;i<70;i++){
      const u=(t*4+i*.618)%1;
      ctx.beginPath();ctx.arc(front+u*28,Math.sin(i*17+u)*(.32*L+10*u),.6+2.6*(1-u),0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1-depth;
    ctx.beginPath();ctx.rect(-L-30,-60,front+L+30,120);ctx.clip();
  }
  function drawSportHull(w,h){
    ctx.save();ctx.scale(w/120,h/46);
    const deck=ctx.createLinearGradient(0,-23,0,23);
    ['#7697a8','#ffffff','#e9f4f4','#a5baca'].forEach((v,i)=>deck.addColorStop(i/3,v));
    ctx.fillStyle=deck;ctx.fillRect(-60,-23,120,46);
    for(const side of [-1,1]){
      ctx.save();ctx.scale(1,side);
      ctx.fillStyle='#ed4924';ctx.beginPath();ctx.moveTo(-60,12);ctx.quadraticCurveTo(8,22,57,0);
      ctx.quadraticCurveTo(12,28,-60,19);ctx.fill();
      ctx.fillStyle='#193449';ctx.fillRect(-59,3,11,8);
      ctx.fillStyle='#86c7d7';ctx.fillRect(-57,4,8,2);
      ctx.fillStyle='#fb7929';ctx.fillRect(15,2,27,2);
      ctx.restore();
    }
    ctx.fillStyle='#243949';ctx.beginPath();ctx.roundRect(-45,-13,50,26,8);ctx.fill();
    for(const x of [-39,-20])for(const y of [-11,2]){
      ctx.fillStyle='#d5a064';ctx.beginPath();ctx.roundRect(x,y,12,9,3);ctx.fill();
      ctx.fillStyle='#fff0ce';ctx.fillRect(x,y,4,9);
    }
    ctx.fillStyle='#155070';ctx.strokeStyle='#89e3ef';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.moveTo(-10,-14);ctx.quadraticCurveTo(29,0,-10,14);
    ctx.quadraticCurveTo(5,0,-10,-14);ctx.fill();ctx.stroke();ctx.restore();
  }
  function drawShip(){const big=level().n>=3,sprite=level().n>=7?art.assault:big?art.pilot:art.taxi,sinking=mode==='sinking'||mode==='sunk';if(ship.sport||(sprite.complete&&sprite.naturalWidth)){ctx.save();const pose=cannonPose(ship);ctx.translate(pose.x,pose.y);ctx.rotate(pose.a);ctx.scale(effectiveShipScale(),effectiveShipScale());
      const roll=ship.roll||0;
      ctx.translate(0,roll*2.4);
      ctx.transform(1,roll*.027,0,1-.08*Math.abs(roll),0,0);
      const bw=level().n>=7?120:big?112:78,bh=level().n>=7?47:big?42:29,stern=-bw*.48;if(sinking)submerge(sinkingElapsed/2600,bw/2);
      const direction=ship.engineDir<0?1:-1,drivePower=Math.min(1,ship.thrust*(ship.turboing?1.45:1));if(direction<0)drawPlume(stern,0,-1,0,drivePower);
      else for(const side of [-1,1])drawPlume(stern*.74,side*bh*.4,.88,side*.48,drivePower*.85);
      if(Math.abs(ship.sideJet)>.04){const side=Math.sign(ship.sideJet);drawPlume(0,-side*bh*.39,0,-side,Math.abs(ship.sideJet));}if(big&&Math.abs(ship.bowJet)>.04)drawPlume(bw*.36,0,0,-Math.sign(ship.bowJet),Math.abs(ship.bowJet));if(big&&Math.abs(ship.sternJet)>.04)drawPlume(-bw*.36,0,0,-Math.sign(ship.sternJet),Math.abs(ship.sternJet));
      if(!sinking){Luxury.pitchShadow(ctx,ship,bw/2,bh/2);Luxury.pitchHull(ctx,ship,bw/2);}
      const id=ship.sport?'sport':sprite===art.assault?'torpedo':big?'pilot':'taxi';
      if(!Hulls.draw(ctx,ship,id,bw,bh,pose.a,sinking)){
      ctx.save();
      ctx.beginPath();
      for(const [x,y] of hulls[level().n>=7?2:level().n>=3?1:0])ctx.lineTo(x,y);
      ctx.closePath();
      ctx.shadowColor='rgba(6,37,42,.5)';
      ctx.shadowBlur=9;
      ctx.shadowOffsetY=4+3*Math.min(1,Math.abs(ship.v)/3);
      ctx.fillStyle='#153e46';
      ctx.fill();
      ctx.shadowColor='transparent';
      ctx.clip();
      if(ship.sport)drawSportHull(bw,bh);
      else if(sprite===art.assault)ctx.drawImage(sprite,46,41,676,210,-bw/2,-bh/2,bw,bh);
      else ctx.drawImage(sprite,-bw/2,-bh/2,bw,bh);
      ctx.restore();
      }
      if(level().n>=4)drawCannon(ship,playerCannonMount(),weaponAngle-pose.a);
      drawDamage(ship,ship.a);
      ctx.restore();return;}
    const L=big?35:21,B=big?19:11;const pose=cannonPose(ship);ctx.save();ctx.translate(pose.x,pose.y);ctx.rotate(pose.a);ctx.scale(effectiveShipScale(),effectiveShipScale());if(sinking)submerge(sinkingElapsed/2600,L);
    const reverse=ship.engineDir<0?1:-1;drawPlume(-L,0,reverse,0,Math.min(1,ship.thrust*(ship.turboing?1.45:1)));if(Math.abs(ship.sideJet)>.04)drawPlume(0,-Math.sign(ship.sideJet)*B*.72,0,-Math.sign(ship.sideJet),Math.abs(ship.sideJet));
    if(!sinking){Luxury.pitchShadow(ctx,ship,L,B);Luxury.pitchHull(ctx,ship,L);}
    ctx.fillStyle='#194954';ctx.beginPath();ctx.ellipse(1,5,L,B,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=big?'#2a7780':'#f0a975';ctx.beginPath();if(big){ctx.moveTo(L,0);ctx.lineTo(L*.38,-B);ctx.lineTo(-L*.62,-B*.92);ctx.lineTo(-L,-B*.58);ctx.lineTo(-L,B*.58);ctx.lineTo(-L*.62,B*.92);ctx.lineTo(L*.38,B);ctx.closePath();}else{ctx.moveTo(L,0);ctx.quadraticCurveTo(L*.55,-B*1.12,-L*.55,-B*.9);ctx.lineTo(-L*.78,-B*.5);ctx.lineTo(-L*.78,B*.5);ctx.lineTo(-L*.55,B*.9);ctx.quadraticCurveTo(L*.55,B*1.12,L,0);}ctx.fill();ctx.strokeStyle='#ffe0b6';ctx.lineWidth=big?2.5:1.5;ctx.stroke();
    if(big){ctx.fillStyle='#f3dfb2';ctx.fillRect(-9,-B*.66,22,B*1.32);ctx.fillStyle='#e99a68';ctx.fillRect(-11,-B*.72,25,5);ctx.fillStyle='#5e99a0';ctx.fillRect(-5,-B*.48,6,B*.35);ctx.fillRect(4,-B*.48,6,B*.35);ctx.fillStyle='#f4ddaa';ctx.fillRect(L*.54,-3,6,6);ctx.fillStyle='#154d58';ctx.fillRect(-L*.96,-B*.74,9,7);ctx.fillRect(-L*.96,B*.37,9,7);if(Math.abs(ship.bowJet)>.04)drawPlume(L*.72,0,0,Math.sign(ship.bowJet),Math.abs(ship.bowJet));if(Math.abs(ship.sternJet)>.04)drawPlume(-L*.72,0,0,Math.sign(ship.sternJet),Math.abs(ship.sternJet));}
    else{ctx.fillStyle='#f3dfb2';ctx.fillRect(-7,-B*.55,10,B*1.1);ctx.fillStyle='#587f78';ctx.fillRect(-5,-B*.37,7,B*.74);ctx.fillStyle='#f4ddaa';ctx.beginPath();ctx.arc(L*.53,0,2.4,0,Math.PI*2);ctx.fill();}
    if(level().n>=4)drawCannon(ship,playerCannonMount(),weaponAngle-pose.a);drawDamage(ship,ship.a);ctx.restore();}
  function seat(i){
    const pose=cannonPose(ship),halfL=boatSize().halfL,anchor=-halfL*.82;
    const u=anchor+((-18+(i%4)*8)*effectiveShipScale()-anchor)*(1-.17*(ship.pitchRise??0)),v=(Math.floor(i/4)*9-5)*effectiveShipScale(),c=Math.cos(pose.a),s=Math.sin(pose.a);
    return [pose.x+c*u-s*v,pose.y+s*u+c*v];
  }
  function drawDockGuide(){
    if(level().training)return;
    if(mode!=='playing'||boarding||lostPassengers.length||transition)return;
    const l=level();
    const dock=l.freight?nearestFreightDock(true):routeStage===0?l.pickup:l.via&&routeStage===1?l.via:l.drop;
    if(!dock)return;
    if(distance(dock)>110)return;
    const fit=berth(dock),steady=Math.hypot(ship.v,ship.sway)<=.12&&Math.abs(ship.turn||0)<=.15;
    const ready=steady&&fit.ready;
    const label=!fit.parallel?'Parallel ausrichten':!fit.ready?'Näher an den Steg':!steady?'Fast anhalten':'Anlegen  ·  , / .';
    const [x,y]=dock;
    ctx.save();ctx.translate(x,y);
    ctx.strokeStyle=ready?'#8affc7':'#ffd488';ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(-32,-9);ctx.lineTo(32,-9);ctx.stroke();
    rounded(-67,-85,134,20,6,'#092932ef');ctx.fillStyle=ctx.strokeStyle;
    ctx.textAlign='center';ctx.font='bold 12px system-ui';ctx.fillText(label,0,-71);ctx.restore();
  }
  let landed=[];
  function fleeingPosition(x,y){
    const l=level();
    return shoreFlight(l,x,y,time,W,H,(u,v)=>onLand(l,u,v));
  }
  function drawShorePerson(x,y,i){
    const p=fleeingPosition(x,y);
    if(p.running){
      BoatCrew.guest(ctx,p.x,p.y,Math.atan2(p.y-y,p.x-x),anim*.0017,i,'walk',5);
      return;
    }
    drawPerson(p.x,p.y,i);
  }
  function drawLanded(){
    for(const entry of landed){
      const progress=Math.min(1,(anim-entry.at)/3500);
      if(entry.item && !entry.item.person)drawCrate(entry.x,entry.y,entry.item);
      else drawShorePerson(entry.x,entry.y-progress*38,entry.index);
    }
  }
  function drawPassengers(){
    drawLanded();
    if(mode==='sinking'||mode==='sunk')return;
    if(level().freight){drawFreight();return;}
    if(!boarding){
      for(let i=0;i<passengerCount;i++)drawPerson(...seat(i),i,true);
      return;
    }
    const b=boarding,dock=dockFor(b.kind),p=Math.max(0,Math.min(1,b.elapsed/b.duration));
    if(!b.returning)b.fit=berth(dock);
    const {bx,edge}=b.fit,hinge=dock[1]-19,end=edge+6;
    const open=Math.min(1,p/.18,(1-p)/.12);
    const length=(end-hinge)*Math.sin(open*Math.PI/2);
    ctx.save();ctx.translate(bx,hinge);
    rounded(-8,2,16,length,2,'#102b3088');
    rounded(-7,0,14,length,1,'#e1ba7d');
    ctx.fillStyle='#755340';
    for(let y=1;y<length;y+=4)ctx.fillRect(-6,y,12,1);
    ctx.fillStyle='#f8efd2';for(const side of [-7,5])ctx.fillRect(side,0,2,length);
    ctx.fillStyle='#433d34';ctx.fillRect(-8,-2,16,4);ctx.restore();
    const walk=Math.max(0,Math.min(1,(p-.18)/.7));
    for(let i=0;i<level().count;i++){
      const t=Math.max(0,Math.min(1,(walk-i*.044)/(1-(level().count-1)*.044)));
      const phase=b.kind==='pickup'?t:b.kind==='drop'?1-t:Math.abs(2*t-1);
      const shore=fleeingPosition(...personPosition(dock,i));
      const path=[[shore.x,shore.y],[bx,hinge],[bx,end],seat(i)];
      const j=Math.min(2,Math.floor(phase*3)),u=phase*3-j;
      const [x,y]=path[j],[ex,ey]=path[j+1];
      const outbound=b.kind==='drop'||b.kind!=='pickup'&&t<.5;
      BoatCrew.guest(ctx,x+(ex-x)*u,y+(ey-y)*u,Math.atan2(ey-y,ex-x)+(outbound?Math.PI:0),anim*.001,i,t>0&&t<1?'walk':'look',5);
    }
  }
  function drawCrate(x,y,item){
    const size=8+item.size*3,color=['#ffd378','#83e7cf','#8eb9ff'][item.to%3];
    ctx.save();ctx.translate(x,y);
    ctx.fillStyle='#061d2588';ctx.fillRect(-size/2+2,-size/2+3,size,size);
    ctx.fillStyle='#b17741';ctx.fillRect(-size/2,-size/2,size,size);
    ctx.strokeStyle='#55371f';ctx.lineWidth=1.2;ctx.strokeRect(-size/2,-size/2,size,size);
    ctx.strokeStyle='#efc080';ctx.lineWidth=2;ctx.beginPath();
    ctx.moveTo(-size/2+2,-size/2+2);ctx.lineTo(size/2-2,size/2-2);
    ctx.moveTo(size/2-2,-size/2+2);ctx.lineTo(-size/2+2,size/2-2);ctx.stroke();
    ctx.fillStyle=color;ctx.fillRect(-size/2,size/2-4,size,4);
    ctx.restore();
  }
  function drawFreightItem(x,y,item){
    if(item.person)drawPerson(x,y,item.id,freightOnboard().includes(item));else drawCrate(x,y,item);
    ctx.save();
    ctx.font='bold 8px monospace';ctx.textAlign='center';
    ctx.fillStyle='#092a34';ctx.fillRect(x-5,y-12,10,9);
    ctx.fillStyle=['#ffd378','#83e7cf','#8eb9ff'][item.to%3];ctx.fillText(dockName(item.to),x,y-5);
    ctx.restore();
  }
  function freightShorePosition(dock,index){
    return [dock[0]-27+(index%4)*18,dock[1]-44-Math.floor(index/4)*18];
  }
  function freightDeckPositions(items){
    const positions=new Map(),c=Math.cos(ship.a),s=Math.sin(ship.a);
    let offset=0;
    for(const item of items){
      const u=-43+(offset+item.size/2)*11,v=1;
      positions.set(item.id,[ship.x+c*u-s*v,ship.y+s*u+c*v]);
      offset+=item.size;
    }
    return positions;
  }
  function drawFreight(){
    const b=boarding?.kind==='freight'?boarding:null,aboard=freightOnboard();
    const deck=freightDeckPositions(aboard);
    const waiting=level().docks.map((_,i)=>freightWaiting(i));
    waiting.forEach((items,i)=>items.forEach((item,index)=>{
      if(b?.load.includes(item))return;
      const shore=freightShorePosition(level().docks[i],index);
      if(item.person){
        const p=fleeingPosition(...shore);
        drawFreightItem(p.x,p.y,item);
      }else drawFreightItem(...shore,item);
    }));
    for(const item of aboard){
      if(b?.unload.includes(item))continue;
      drawFreightItem(...deck.get(item.id),item);
    }
    if(!b)return;
    const dock=level().docks[b.dockIndex],p=Math.max(0,Math.min(1,b.elapsed/b.duration));
    if(!b.returning)b.fit=berth(dock);
    const {bx,edge}=b.fit,hinge=dock[1]-19,end=edge+6;
    const open=Math.min(1,p/.18,(1-p)/.12),length=(end-hinge)*Math.sin(open*Math.PI/2);
    ctx.save();ctx.translate(bx,hinge);
    rounded(-10,0,20,length,2,'#d7ad71');
    ctx.fillStyle='#755340';for(let y=1;y<length;y+=4)ctx.fillRect(-9,y,18,1);
    ctx.fillStyle='#f8efd2';ctx.fillRect(-10,0,2,length);ctx.fillRect(8,0,2,length);ctx.restore();
    const future=freightDeckPositions(aboard.filter(item=>!b.unload.includes(item)).concat(b.load));
    const travel=Math.max(0,Math.min(1,(p-.18)/.7));
    const transfer=(item,shore,position,t)=>{
      if(item.person){const p=fleeingPosition(...shore);shore=[p.x,p.y];}
      const path=[shore,[bx,hinge],[bx,end],position],j=Math.min(2,Math.floor(t*3)),u=t*3-j;
      const [x,y]=path[j],[xx,yy]=path[j+1];
      drawFreightItem(x+(xx-x)*u,y+(yy-y)*u,item);
    };
    // Clear the deck first when a stop combines deliveries and pickups.
    const combined=b.load.length&&b.unload.length;
    const unloading=combined?Math.min(1,travel*2):travel;
    const loading=combined?Math.max(0,travel*2-1):travel;
    b.unload.forEach((item,i)=>transfer(item,freightShorePosition(dock,waiting[b.dockIndex].length+i),deck.get(item.id),1-unloading));
    b.load.forEach(item=>transfer(item,freightShorePosition(dock,waiting[b.dockIndex].indexOf(item)),future.get(item.id),loading));
  }
  function drawPerson(x,y,i,panic=false){
    const cheer=panic?time<(ship.cheerUntil||0)||time<(ship.panicUntil||0):mode==='victory'||anim<landCheerUntil;
    const t=anim*.001,fast=panic&&Math.abs(ship.v)>normalTopSpeed()*.42;
    const activity=(cheer||fast)&&BoatCrew.waveBriefly(t,i)?'wave':fast?'look':BoatCrew.activity(t,i,panic?'deck':'land');
    BoatCrew.guest(ctx,x+(fast?Math.sin(t*8+i)*1.5:0),y,panic?0:Math.PI/2,t,i,activity,5);
  }
  function drawBuilding(x,y,c,base){if(base&&!base.alive)return;ctx.fillStyle='rgba(25,49,41,.3)';ctx.beginPath();ctx.roundRect(x+3,y+4,54,31,4);ctx.fill();const wall=ctx.createLinearGradient(x,y,x,y+30);wall.addColorStop(0,base?'#efd0ae':c);wall.addColorStop(1,'#b89b72');ctx.fillStyle=wall;ctx.beginPath();ctx.roundRect(x,y,54,30,3);ctx.fill();ctx.strokeStyle=base?'#9c4f4a':'#9b805f';ctx.lineWidth=1;ctx.stroke();ctx.save();ctx.beginPath();ctx.moveTo(x-3,y+1);ctx.lineTo(x+27,y-13);ctx.lineTo(x+58,y+1);ctx.closePath();ctx.clip();ctx.fillStyle=texture('wood')||'#aa7958';ctx.fillRect(x-4,y-14,64,17);ctx.restore();ctx.strokeStyle=base?'#873f3d':'#6b4c39';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x-3,y+1);ctx.lineTo(x+27,y-13);ctx.lineTo(x+58,y+1);ctx.stroke();ctx.fillStyle='#315b60';ctx.fillRect(x+8,y+10,9,11);ctx.fillStyle='#91b6ae';ctx.fillRect(x+9,y+11,3,8);ctx.fillStyle='#7d6046';ctx.fillRect(x+35,y+10,10,20);ctx.fillStyle='#d2ae76';ctx.beginPath();ctx.arc(x+41,y+19,1,0,Math.PI*2);ctx.fill();if(base){ctx.fillStyle='#d54f49';ctx.fillRect(x+22,y+3,12,5);ctx.fillStyle='#fff0d7';ctx.font='6px DM Mono, monospace';ctx.textAlign='center';ctx.fillText('FEIND',x+28,y+9);ctx.fillStyle='#381f22';ctx.fillRect(x+15,y+34,26,3);ctx.fillStyle='#f0a36f';ctx.fillRect(x+15,y+34,26*(base.hp/2),3);}}
  const patrolShapes=[
    [[43,0],[25,-10],[-30,-12],[-41,-7],[-44,0],[-41,7],[-30,12],[25,10]],
    [[44,0],[10,-10],[-38,-9],[-42,-6],[-42,6],[-38,9],[10,10]],
    [[41,0],[32,-10],[18,-15],[-33,-15],[-41,-10],[-41,10],[-33,15],[18,15],[32,10]]
  ];
  const cannonLength=30;
  function recoil(boat){
    const age=anim-(boat.firedAt??-2000);
    if(age<0||age>=460)return 0;
    return age<65?Math.sin(age/65*Math.PI/2):Math.exp(-(age-65)/115)*(1-(age-65)/395);
  }
  function cannonPose(boat){
    const bearing=boat===ship?ship.a:boat.angle??Math.sin(boat.phase)*.28;
    const age=(anim-(boat.firedAt??-2000)-75)/1000;
    const swing=age>0&&age<1.25?Math.sin(age*10)*Math.exp(-age*3.1)*(1-age/1.25):0;
    const direction=boat.firedAngle??bearing;
    const kick=10*swing*(boat===ship?effectiveShipScale():.8);
    return {x:boat.x-Math.cos(direction)*kick,y:boat.y-Math.sin(direction)*kick,
      a:bearing-.065*swing*Math.sin(direction-bearing)};
  }
  function drawCannon(boat,x,angle,scale=1,active=true){
    ctx.save();ctx.translate(x,0);ctx.rotate(angle);ctx.scale(scale,scale);
    const slide=active?10*recoil(boat):0;
    const steel=ctx.createLinearGradient(0,-8,0,8);
    steel.addColorStop(0,'#42555b');steel.addColorStop(.24,'#c5c6b6');
    steel.addColorStop(.46,'#8e9b99');steel.addColorStop(.72,'#53666c');steel.addColorStop(1,'#24353c');
    // The bolted mounting ring and recoil cradle stay attached to the deck.
    ctx.shadowColor='#172b34aa';ctx.shadowBlur=3;ctx.shadowOffsetY=2;
    ctx.fillStyle='#283c42';ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.fill();
    ctx.shadowColor='transparent';
    ctx.fillStyle=steel;ctx.beginPath();ctx.arc(0,0,10.5,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#293f45';ctx.lineWidth=1.1;ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.stroke();
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;ctx.fillStyle='#293c42';ctx.beginPath();ctx.arc(9.2*Math.cos(a),9.2*Math.sin(a),1.1,0,Math.PI*2);ctx.fill();
    }
    for(const side of [-1,1]){
      rounded(-9,side*5-2,20,4,1.5,'#3e5157');
      rounded(1-slide,side*5-1,12,2,1,'#c4cbbd');
    }
    ctx.save();ctx.translate(-slide,0);
    const twin=boat===ship&&doubleWeapon('cannon');
    if(twin){
      for(const side of [-1,1]){
        rounded(0,side*5-2.5,30,5,1.3,steel);
        rounded(26,side*5-3,5,6,1,steel);
      }
    }
    rounded(-10,-6,16,12,3,steel);
    rounded(-11,-4.5,4,9,1.5,'#263b42');
    ctx.fillStyle='#415359';ctx.fillRect(-6,-4,4,8);
    ctx.strokeStyle='#1f3036';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-2,-5);ctx.lineTo(-2,5);ctx.stroke();
    if(!twin){
    ctx.fillStyle=steel;ctx.beginPath();ctx.moveTo(3,-4.5);ctx.lineTo(27,-3);
    ctx.lineTo(27,3);ctx.lineTo(3,4.5);ctx.closePath();ctx.fill();
    ctx.fillStyle='#b9c5c2';ctx.fillRect(7,-2.8,18,1);
    rounded(4,-5,4,10,1,'#687a7b');
    rounded(24,-4.5,6,9,1.2,steel);
    ctx.fillStyle='#17282e';ctx.fillRect(28,-3,1.8,6);
    ctx.fillStyle='#b5c5c2';ctx.fillRect(28,-4.3,1,1.2);
    }
    ctx.restore();ctx.restore();
  }
  function playerWeaponScale(){return speedRun?speedRun.type.length/78:marina?marina.type[3]/78:effectiveShipScale();}
  function playerCannonMount(){return marina||speedRun?14:level().n>=7?30:0;}
  function enemyCannonMount(enemy){return enemy.type===2?19:16;}
  function fireCannonRecoil(boat,angle){
    boat.firedAt=anim;boat.firedAngle=angle;
  }
  function drawEnemy(enemy){
    if(enemy.alive)drawPorts(enemy);
    const type=enemy.type,angle=enemy.angle??Math.sin(enemy.phase)*.28;
    const pose=cannonPose(enemy);ctx.save();ctx.translate(pose.x,pose.y);ctx.rotate(pose.a);
    if(enemy.alive){
      const dir=enemy.v<0?1:-1;
      drawPlume(dir*37,0,dir,0,Math.abs(enemy.v)*1.45);
      for(const [x,power] of [[0,enemy.sideJet],[30,enemy.bowJet],[-30,enemy.sternJet]]){
        if(Math.abs(power)>.04)drawPlume(x,0,0,-Math.sign(power),Math.abs(power));
      }
    }
    if(!enemy.alive){
      const t=Math.min(1,(time-enemy.sunkAt)/2.6);
      submerge(t,44);
    }
    if(enemy.alive){
      Luxury.updatePitch(enemy,90,2.4,anim*.001);
      Luxury.pitchShadow(ctx,enemy,44,15);Luxury.pitchHull(ctx,enemy,44);
    }
    if(!Hulls.draw(ctx,enemy,'enemy'+type,[87,86,82][type],[24,20,30][type],pose.a,!enemy.alive)){
    const hull=ctx.createLinearGradient(0,-14,0,15);
    hull.addColorStop(0,'#ffdbab');hull.addColorStop(.21,['#b74a3c','#257387','#635684'][type]);
    hull.addColorStop(.85,['#722f34','#123644','#383450'][type]);hull.addColorStop(1,'#111f2a');
    ctx.beginPath();for(const [x,y] of patrolShapes[type])ctx.lineTo(x,y);ctx.closePath();
    ctx.shadowColor='#031c29aa';ctx.shadowBlur=6;ctx.shadowOffsetY=4;
    ctx.fillStyle=hull;ctx.fill();ctx.shadowColor='transparent';
    ctx.strokeStyle='#ffdbab';ctx.lineWidth=1.2;ctx.stroke();
    ctx.save();ctx.scale(.87,.75);ctx.beginPath();for(const [x,y] of patrolShapes[type])ctx.lineTo(x,y);ctx.closePath();
    ctx.fillStyle=texture('wood')||'#c39b77';ctx.fill();ctx.restore();
    for(const side of [-1,1]){
      if(type)rounded(-33,side*(type===2?10:6)-1.5,43,3,1.5,'#c9d6cb');
      rounded(-28,side*4-1,12,2,1,'#384754');
    }
    rounded(-14,-7,23,14,4,'#1c303c');
    rounded(-13,-6,20,11,3,['#e2af79','#b6c8c0','#91899d'][type]);
    rounded(1,-5,5,10,2,'#174252');
    ctx.fillStyle='#8ccdd4';ctx.fillRect(2,-4,1,7);
    }
    const mount=enemyCannonMount(enemy);
    const aim=enemy.targeting>0?Math.atan2(enemy.aimY-pose.y-Math.sin(pose.a)*mount,enemy.aimX-pose.x-Math.cos(pose.a)*mount):enemy.firedAngle??angle;
    if(type===2)drawCannon(enemy,-24,Math.PI,.72,false);
    drawCannon(enemy,enemyCannonMount(enemy),aim-pose.a,.82);
    rounded(-10,-5,7,10,2,'#da413b');ctx.fillStyle='#ffead8';ctx.fillRect(-8,-3,3,6);
    drawDamage(enemy,angle);
    ctx.restore();
    if(enemy.targeting>0){ctx.strokeStyle=`rgba(255,87,76,${.58+Math.sin(anim*.02)*.25})`;ctx.lineWidth=2;ctx.setLineDash([8,5]);ctx.beginPath();ctx.moveTo(enemy.x,enemy.y);ctx.lineTo(enemy.aimX,enemy.aimY);ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle='#ff9180';ctx.beginPath();ctx.arc(enemy.aimX,enemy.aimY,14+Math.sin(anim*.025)*3,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#ffe0cc';ctx.font='9px DM Mono, monospace';ctx.textAlign='center';ctx.fillText((enemy.weapon==='torpedo'?(enemy.specialTorpedo?'SCHNELLTORPEDO ':'TORPEDO '):(enemy.specialCannon?'PANZERGRANATE ':'KANONE '))+enemy[enemy.weapon],enemy.x,enemy.y-23);}}
  function drawTorpedo(p){
    if(p.age<=torpedoOpening)return;
    ctx.save();
    if(p.age<torpedoReleased){
      const port=portAt(p.launcher,0,p.portIndex),nx=Math.cos(port.normal),ny=Math.sin(port.normal);
      const tx=-ny,ty=nx,span=2000;
      // The hull edge occludes the emerging torpedo until it clears the tube.
      ctx.beginPath();
      ctx.moveTo(port.x+tx*span,port.y+ty*span);
      ctx.lineTo(port.x-tx*span,port.y-ty*span);
      ctx.lineTo(port.x-tx*span+nx*span,port.y-ty*span+ny*span);
      ctx.lineTo(port.x+tx*span+nx*span,port.y+ty*span+ny*span);
      ctx.closePath();ctx.clip();
    }
    ctx.translate(p.x,p.y);
    ctx.rotate(Math.atan2(p.vy,p.vx));
    ctx.scale(p.size,p.size);
    const spin=p.spin,run=Math.min(108,p.travel/p.size);
    // Expanding vortices originate at the propeller. Distance fixes them in the water.
    for(let i=0;i<38;i++){
      const d=(p.travel/p.size+i*2.9)%110;
      if(d>run)continue;
      const t=d/110,side=i%2?1:-1,phase=i*2.4+t*9;
      const x=-22-d,y=side*(1+t*10+Math.sin(phase)*(1+t*3));
      ctx.globalAlpha=(1-t)*p.rpm;
      ctx.fillStyle='#bcfff25e';ctx.beginPath();ctx.arc(x,y,2+t*3,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#edfffb';ctx.lineWidth=.85;
      ctx.beginPath();ctx.ellipse(x,y,1+t*5,.7+t*2,side*.35,phase,phase+3.9);ctx.stroke();
    }
    // The wake rises to the surface, while the metal remains submerged.
    ctx.globalAlpha=.58;
    const steel=ctx.createLinearGradient(0,-5,0,5);
    ['#163d48','#71a6aa','#c3dbd1','#527e85','#315862','#103542'].forEach((c,i)=>steel.addColorStop(i/5,c));
    ctx.fillStyle=steel;
    ctx.beginPath();ctx.moveTo(-20,-1.5);ctx.lineTo(-10,-5);ctx.lineTo(9,-5);ctx.lineTo(21,0);ctx.lineTo(9,5);ctx.lineTo(-10,5);ctx.lineTo(-20,1.5);ctx.closePath();
    ctx.shadowColor='#00394e55';ctx.shadowOffsetY=2;ctx.shadowBlur=5;ctx.fill();ctx.shadowColor='transparent';
    for(const side of [-1,1]){
      ctx.fillStyle='#284556';ctx.beginPath();ctx.moveTo(-10,side*4);ctx.lineTo(-18,side*8);ctx.lineTo(-17,side*2);ctx.fill();
    }
    ctx.fillStyle=p.size>1?'#e98d28':'#ae3930';ctx.fillRect(5,-5,3,10);
    ctx.fillStyle='#b8dcd9';ctx.beginPath();ctx.moveTo(9,-4);ctx.lineTo(21,0);ctx.lineTo(9,-1);ctx.fill();
    ctx.fillStyle='#172c35';for(const x of [-10,-6,4,8])ctx.fillRect(x,-4.7,.8,9.4);
    ctx.fillStyle='#fff9de99';ctx.fillRect(-9,-2.8,18,1);
    for(let blade=0;blade<4;blade++){
      const a=spin+blade*Math.PI/2;
      ctx.fillStyle=Math.cos(a)>0?'#ffe6a1':'#a87334';
      ctx.beginPath();ctx.ellipse(-21+Math.cos(a),3*Math.sin(a),1.25,1+2*Math.abs(Math.sin(a)),.36*Math.cos(a),0,Math.PI*2);ctx.fill();
    }
    rounded(-24,-1.2,6,2.4,1,'#edc274');
    ctx.restore();
  }

  function bar(x,y,w,value,color){
    rounded(x-1,y-1,w+2,6,3,'#072632db');
    rounded(x,y,w*Math.max(0,Math.min(1,value)),4,2,color);
  }
  function timerLayout(){
    const occupied=level().docks.map(([x,y])=>[x-55,y-94,110,142]);
    for(const p of lostPassengers)occupied.push([p.x-26,p.y-45,52,90]);
    for(const boat of [ship,...enemies.filter(e=>e.alive)]){
      const size=boat===ship?65:46;
      occupied.push([boat.x-size,boat.y-size,size*2,size*2]);
    }
    return (boat,w,h)=>{
      const gap=boat===ship?82:69;
      let best,least=Infinity;
      const candidates=[[0,-gap-h],[0,gap],[gap+w/2,-h/2],[-gap-w/2,-h/2]];
      for(const dx of [-w/2-36,w/2+36])candidates.push([dx,-gap-h],[dx,gap]);
      for(const [dx,dy] of candidates){
        const x=Math.min(W-w-12,Math.max(12,boat.x+dx-w/2));
        const y=Math.min(H-h-12,Math.max(12,boat.y+dy));
        let cost=0;
        for(const [a,b,u,v] of occupied){
          cost+=Math.max(0,Math.min(x+w,a+u+6)-Math.max(x,a-6))*
                Math.max(0,Math.min(y+h,b+v+6)-Math.max(y,b-6));
        }
        if(cost<least){least=cost;best=[x,y];}
        if(!cost)break;
      }
      occupied.push([...best,w,h]);
      return best;
    };
  }
  function drawTimers(){
    ctx.save();
    const waits=[];
    if(boarding)waits.push([boarding.returning?'Rückkehr':({pickup:'Einsteigen',transfer:'Umsteigen',drop:'Aussteigen',freight:'Verladen'})[boarding.kind],boarding.elapsed/1000,'#ffdb85']);
    if(ship.turboWait>0&&!ship.turboing)waits.push(['Turbo',1-ship.turboWait/1900,'#65e6da']);
    if(readyAt>time)waits.push([pendingWeapon?'Wechsel':'Nachladen',1-(readyAt-time)/(pendingWeapon?pendingWeapon.duration:3),'#ffd57f']);
    if(ship.refillAt>time)waits.push(['Magazin',1-(ship.refillAt-time)/10,'#ffa568']);
    if(mode==='sinking')waits.push(['Bergung',sinkingElapsed/2600,'#ff8773']);
    if(mode==='victory')waits.push(['Ziel',victoryTime/2100,'#c7ee9a']);
    if(fireHeld)waits.push(['Schusskraft',(time*1000-chargingAt)/1800,'#ffd57f']);
    if(transition)waits.push(['Start',transition.elapsed/transition.duration,'#c7ee9a']);
    const place=timerLayout();
    if(waits.length){
      let [x,y]=place(ship,166,waits.length*19+6);
      rounded(x,y,166,waits.length*19+6,7,'#082b37eb');
      ctx.font='bold 12px system-ui';ctx.textAlign='left';
      for(const [name,value,color] of waits){
        ctx.fillStyle='#fff7da';ctx.fillText(name,x+8,y+16);
        bar(x+82,y+10,75,value,color);y+=19;
      }
    }
    for(const e of enemies)if(e.alive){
      const [x,y]=place(e,48,18);
      bar(x,y,48,1-e.hp/2,'#ff514b');
      if(e.targeting>0)bar(x,y+7,48,1-e.targeting/e.aimDuration,'#ffbd5a');
      else if(e.shotClock>0&&level().n>=11&&time>=7)bar(x,y+7,48,1-e.shotClock/(e.reloadDuration||3000),'#ffdb89');
      if(e.refillAt>time)bar(x,y+14,48,1-(e.refillAt-time)/10,'#f59657');
    }
    ctx.restore();
  }
  function drawCharges(){
    for(const {x,y,spent} of charges){
      if(spent)continue;
      ctx.save();ctx.translate(x,y);
      ctx.strokeStyle='#ffbc70';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(0,0,16+2*Math.sin(anim*.006),0,Math.PI*2);ctx.stroke();
      rounded(-13,-10,26,22,5,'#402a25');
      rounded(-12,-10,24,19,4,'#c83426');
      rounded(-12,-6,24,12,1,'#ffda88');
      ctx.fillStyle='#541d12';ctx.textAlign='center';ctx.font='900 10px system-ui';ctx.fillText('TNT',0,4);
      ctx.restore();
    }
  }
  function drawWildlife(){
    if(mode!=='playing'||harborLight(level())==='night')return;
    Wildlife.birds(ctx,headingView??{x:0,y:0,width:W,height:H},time,performanceLevel);
  }
  function drawSpeedDamage(){
    if(!speedRun||!ship.scars)return;
    ctx.save();ctx.translate(ship.x,ship.y);ctx.rotate(ship.a);
    for(const mark of ship.scars){
      const x=mark.x,y=mark.y;
      ctx.fillStyle='#25201dcc';ctx.beginPath();ctx.ellipse(x,y,5,3,0,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#e2d4b8';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x-4,y-2);ctx.lineTo(x,y+1);ctx.lineTo(x+4,y-3);ctx.stroke();
      const age=(anim-(mark.atAnim??anim))/1000;
      if(mark.burning&&age<12){
        ctx.save();ctx.translate(x,y);ctx.rotate(-ship.a);ctx.globalAlpha=Math.min(1,(12-age)/3);
        ctx.fillStyle='#e64e1d';ctx.beginPath();ctx.moveTo(-5,2);ctx.quadraticCurveTo(-8,-5,0,-15-2*Math.sin(anim*.02));ctx.quadraticCurveTo(8,-5,5,2);ctx.fill();
        ctx.fillStyle='#ffdc63';ctx.beginPath();ctx.moveTo(-3,2);ctx.lineTo(0,-8);ctx.lineTo(3,2);ctx.fill();ctx.restore();
      }
    }
    ctx.restore();
  }
  function drawArmament(){
    drawSpeedDamage();
    drawRepairCrew();
    if(!armedPort())return;
    drawAim();drawPorts(ship);
    ctx.save();ctx.translate(ship.x,ship.y);ctx.rotate(ship.a);
    const scale=playerWeaponScale();
    ctx.scale(scale,scale);drawCannon(ship,playerCannonMount(),weaponAngle-ship.a);ctx.restore();
    drawCombat();
  }
  function drawCombat(){
    for(const p of projectiles){
      if(p.kind==='torpedo'){drawTorpedo(p);continue;}
      const speed=Math.hypot(p.vx,p.vy);
      ctx.save();
      for(let i=1;i<=22;i++){
        const d=i*speed*.022;
        if(d>p.travel)break;
        const h=Math.sin(Math.PI*(p.travel-d)/p.range)*(35+65*p.power);
        ctx.globalAlpha=.18*(1-i/23);
        ctx.fillStyle='#e7e5df';ctx.beginPath();
        ctx.arc(p.x-p.vx*d/speed,p.y-p.vy*d/speed-h-i*.36,2+i*.34,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
      const arc=Math.sin(Math.PI*p.travel/p.range)*(35+65*p.power);
      ctx.fillStyle='rgba(7,37,43,.4)';ctx.beginPath();ctx.ellipse(p.x,p.y,5,3,0,0,Math.PI*2);ctx.fill();
      const g=ctx.createRadialGradient(p.x-2,p.y-arc-2,1,p.x,p.y-arc,7);g.addColorStop(0,'#fff6d0');g.addColorStop(.4,'#79828a');g.addColorStop(1,'#121b27');ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y-arc,6,0,Math.PI*2);ctx.fill();}

    for(const f of effects){const t=1-f.life/(f.kind==='debris'?1600:700),r=(8+t*36)*f.power;ctx.save();ctx.globalAlpha=Math.max(0,1-t*.8);if(f.kind==='blast'||f.kind==='splash'){
        const wet=f.kind==='splash';
        ctx.strokeStyle='#e8fffe';ctx.lineWidth=1.5;
        ctx.beginPath();ctx.ellipse(f.x,f.y,r,r*.48,0,0,Math.PI*2);ctx.stroke();
        for(let i=0;i<24;i++){
          const a=i*2.4,d=r*(.45+i%7*.17),lift=4*t*(1-t)*(15+i%5*7);
          ctx.fillStyle=wet?'#dcffff':i%3?'#ffc565':'#544b47';
          ctx.beginPath();ctx.arc(f.x+Math.cos(a)*d,f.y+Math.sin(a)*d*.55-lift,1+i%3*.55,0,Math.PI*2);ctx.fill();
        }
      }
      if(f.kind==='splash'){ctx.strokeStyle='#d7fff1';ctx.lineWidth=3;for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ctx.beginPath();ctx.moveTo(f.x,f.y);ctx.quadraticCurveTo(f.x+Math.cos(a)*r*.35,f.y+Math.sin(a)*r*.35-16,f.x+Math.cos(a)*r*.55,f.y+Math.sin(a)*r*.55);ctx.stroke();}ctx.fillStyle='rgba(156,230,224,.38)';ctx.beginPath();ctx.ellipse(f.x,f.y+3,r*.85,r*.35,0,0,Math.PI*2);ctx.fill();}else if(f.kind==='debris'){for(let i=0;i<10;i++){const a=i*2.399,dist=(r*.6)+(t*30*(i%3+1));ctx.fillStyle=i%2?'#b67852':'#d7c194';ctx.save();ctx.translate(f.x+Math.cos(a)*dist,f.y+Math.sin(a)*dist-t*16);ctx.rotate(a+t*4);ctx.fillRect(-3,-2,6,4);ctx.restore();}}else{
        const fire=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,r);
        fire.addColorStop(0,'#fff6ca');fire.addColorStop(.38,'#ff912a');fire.addColorStop(1,'#c5430900');
        ctx.globalAlpha=Math.max(0,1-t*1.6);ctx.fillStyle=fire;ctx.fillRect(f.x-r,f.y-r,2*r,2*r);
        ctx.globalAlpha=.42*Math.sin(Math.PI*t);ctx.fillStyle='#494748';
        for(let i=0;i<7;i++){
          ctx.beginPath();ctx.arc(f.x+Math.cos(i*3)*r*.42,f.y-t*32+Math.sin(i*3)*r*.27,r*.33,0,Math.PI*2);ctx.fill();
        }
      }ctx.restore();}}
  function trajectory(power,angle=weaponAngle,tube=0){
    const scale=playerWeaponScale(),dx=Math.cos(angle),dy=Math.sin(angle),offset=playerCannonMount()*scale;
    const pose=cannonPose(ship);
    const x=pose.x+Math.cos(pose.a)*offset+dx*cannonLength*scale-dy*tube*scale;
    const y=pose.y+Math.sin(pose.a)*offset+dy*cannonLength*scale+dx*tube*scale;
    const edge=(pos,dir,max)=>dir===0?Infinity:((dir>0?max-14:14)-pos)/dir;
    const range=Math.max(.01,Math.min(24+power*576,edge(x,dx,speedRun?.route.width??marina?.width??W),edge(y,dy,speedRun?.route.height??marina?.height??H)));
    return {x,y,dx,dy,range};
  }

  function drawAim(){
    if(!weaponAvailable('cannon')||mode!=='playing'||(!fireHeld&&time*1000>aimVisibleUntil))return;
    const power=fireHeld?Math.min(1,(time*1000-chargingAt)/1800):.25;
    const {dx,dy,range}=trajectory(power),{x,y}=weaponMode==='torpedo'?portAt(ship,weaponAngle):trajectory(power),reach=weaponMode==='torpedo'?245:range;
    const tx=x+dx*reach,ty=y+dy*reach;
    ctx.save();ctx.strokeStyle=weaponMode==='torpedo'?'#9df4dd':'#ffe19a';ctx.lineWidth=1.6;
    ctx.setLineDash([6,5]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty);ctx.stroke();
    ctx.setLineDash([]);ctx.beginPath();ctx.arc(tx,ty,9,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle=ctx.strokeStyle;ctx.fillRect(tx-2,ty-2,4,4);ctx.restore();
  }
  const introduced=new Set();
  let highlights=[],highlightStart=0;
  function pulseControls(selector){
    for(const element of document.querySelectorAll(selector)){
      element.animate?.([
        {boxShadow:'0 0 0 0 transparent'},
        {boxShadow:'0 0 14px 3px #79ffe6, inset 0 0 0 2px #fff8cc',offset:.38},
        {boxShadow:'0 0 0 0 transparent'}
      ],{duration:1550,easing:'ease-in-out'});
    }
  }
  function introduceFeatures(){
    const l=level(),labels=[],selectors=[];
    const ring=(object,radius)=>highlights.push({object,radius});
    function first(feature,available,label,selector,show){
      if(!available||introduced.has(feature))return;
      introduced.add(feature);
      labels.push(label);
      if(selector)selectors.push(selector);
      show?.();
    }
    const patrol=()=>enemies.forEach(e=>ring(e,52));
    first('reefs',l.n>=1,'Felsriffe','',()=>l.rocks.forEach(([x,y,r])=>ring({x,y},r+5)));
    first('tnt',charges.length,'TNT','',()=>charges.forEach(b=>ring(b,23)));
    first('jets',l.n>=3,'Bug- und Heckstrahl','#bow-button,#stern-button,#right-stick',()=>ring(ship,62));
    first('gun',l.n>=4,'Deckkanone','#pick-cannon,#aim-stick,#fire-button',()=>{
      l.bases.forEach(b=>ring({x:b.x+27,y:b.y+14},34));
    });
    first('torpedoes',l.n>=7,'Torpedos und Gegner','#pick-torpedo,#weapon-button',()=>{
      sonar();ring(ship,68);patrol();
    });
    first('current',l.currents&&channelLength,'Strömung','',()=>{
      for(const f of [.25,.5,.75])ring(sampleChannel(channelLength*f),32);
    });
    first('freight',l.freight,'Fracht und Laderaum','#load',()=>l.docks.forEach(d=>ring({x:d[0],y:d[1]-30},44)));
    first('via',l.via,'Zwischenstopp B','',()=>ring({x:l.via[0],y:l.via[1]-20},47));
    first('fire',l.n>=11,'Gegnerisches Feuer','',patrol);
    first('enemyTorpedo',l.n>=13,'Feindtorpedos','',patrol);
    first('heavy',l.n>=14,'Schwerer Torpedo','#pick-torpedo,#weapon-button');
    first('waves',l.n>=15,'Angriffswellen','',patrol);
    if(!labels.length)return;
    highlightStart=performance.now();
    if(selectors.length)pulseControls(selectors.join(','));
    message('Neu · '+(labels.length>3?labels.slice(-3):labels).join(' · '));
  }
  function drawHighlights(){
    if(!highlights.length||mode!=='playing'||transition)return;
    const t=(performance.now()-highlightStart)/1550;
    if(t>=1){highlights=[];return;}
    ctx.save();ctx.globalAlpha=Math.sin(t*Math.PI);
    ctx.strokeStyle='#adfff0';ctx.lineWidth=3;
    ctx.shadowColor='#12ffde';ctx.shadowBlur=9;
    const marked=new Set();
    for(const {object,radius} of highlights){
      if(marked.has(object))continue;
      marked.add(object);
      ctx.beginPath();ctx.arc(object.x,object.y,radius+12*t,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
  }
  function drawTransition(){
    if(!transition)return;
    const progress=Math.min(1,transition.elapsed/transition.duration);
    const p=progress*progress*(3-2*progress);
    if(transition.sailing){
      ctx.save();
      const depth=Math.sin(Math.PI*progress);
      ctx.globalAlpha=depth**4;
      ctx.fillStyle='#17576a';ctx.fillRect(0,0,W,H);
      ctx.restore();return;
    }
    const edge=W*(1-p),fold=Math.min(W*.25,edge,W*p)*.95;
    ctx.save();
    ctx.beginPath();ctx.rect(0,0,edge,H);ctx.clip();
    ctx.drawImage(transition.image,0,0,W,H);
    ctx.restore();
    if(fold>0){
      const shade=ctx.createLinearGradient(edge-fold,0,edge+fold,0);
      shade.addColorStop(0,'rgba(0,0,0,0)');shade.addColorStop(.5,'rgba(0,0,0,.42)');shade.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=shade;ctx.fillRect(edge-fold,0,fold*2,H);
      const paper=ctx.createLinearGradient(edge-fold,0,edge,0);
      paper.addColorStop(0,'#a69b83');paper.addColorStop(.4,'#eee4c9');paper.addColorStop(1,'#fff6dd');
      ctx.beginPath();ctx.moveTo(edge,0);ctx.quadraticCurveTo(edge-fold*.65,H*.25,edge-fold,H*.55);ctx.quadraticCurveTo(edge-fold*.6,H*.85,edge,H);ctx.closePath();
      ctx.fillStyle=paper;ctx.fill();
    }
  }
  let zoomMode=0,cameraX=W/2,cameraY=H/2,zoomPreview=null;
  let savedLevelZoom=null;try{const value=localStorage.getItem('harbor.levelZoom');if(value!==null)savedLevelZoom=Number(value);}catch{}
  const smoothZoomStates=new WeakMap();
  let autoZoomMin=68,autoZoomMax=136,autoZoomDynamics=50,autoZoomScale=1,autoZoomTime=0,autoZoomNear=false,autoZoomSample=0;
  let autoZoomMotion=0;
  try{
    const saved=localStorage.getItem('harbor-auto-zoom');
    const minimum=localStorage.getItem('harbor-auto-zoom-min'),maximum=localStorage.getItem('harbor-auto-zoom-max');
    if(saved!==null){
      const strength=saved==='off'?0:saved==='on'?50:saved==='dynamic'?100:Math.max(0,Math.min(100,Number(saved)||0));
      autoZoomMin=Math.round(100-strength*.65);autoZoomMax=Math.round(100+strength*.72);
    }
    if(minimum!==null&&Number.isFinite(Number(minimum)))autoZoomMin=Speedboats.clamp(Number(minimum),35,100);
    if(maximum!==null&&Number.isFinite(Number(maximum)))autoZoomMax=Speedboats.clamp(Number(maximum),35,400);
    autoZoomMin=Math.min(autoZoomMin,autoZoomMax);
    const dynamics=localStorage.getItem('harbor-auto-zoom-dynamics');
    if(dynamics!==null&&Number.isFinite(Number(dynamics)))autoZoomDynamics=Speedboats.clamp(Number(dynamics),0,100);
  }catch{}
  const autoZoomMinControl=$('#auto-zoom-min'),autoZoomMaxControl=$('#auto-zoom-max'),autoZoomDynamicsControl=$('#auto-zoom-dynamics');
  function zoomLimits(){
    return {min:autoZoomMin/100,max:autoZoomMax/100};
  }
  function syncAutoZoomControl(){
    for(const [control,value,label] of [[autoZoomMinControl,autoZoomMin,'Min'],[autoZoomMaxControl,autoZoomMax,'Max'],[autoZoomDynamicsControl,autoZoomDynamics,'Dynamik']]){
      control.value=value;
      control.style.setProperty('--zoom-strength',100*(value-Number(control.min))/(Number(control.max)-Number(control.min))+'%');
      control.previousElementSibling.textContent=label+' '+value+' %';
      control.setAttribute('aria-valuetext',value+' Prozent');
    }
  }
  syncAutoZoomControl();
  for(const control of [autoZoomMinControl,autoZoomMaxControl,autoZoomDynamicsControl])control.addEventListener('input',()=>{
    autoZoomMin=Number(autoZoomMinControl.value);autoZoomMax=Number(autoZoomMaxControl.value);
    if(autoZoomMin>autoZoomMax){
      if(control===autoZoomMaxControl)autoZoomMin=autoZoomMax;
      else autoZoomMax=autoZoomMin;
    }
    autoZoomDynamics=Number(autoZoomDynamicsControl.value);
    syncAutoZoomControl();
    try{
      localStorage.setItem('harbor-auto-zoom-min',String(autoZoomMin));
      localStorage.setItem('harbor-auto-zoom-max',String(autoZoomMax));
      localStorage.setItem('harbor-auto-zoom-dynamics',String(autoZoomDynamics));
    }catch{}
  });
  // A tap selects the current setting. Drag relative to the starting value,
  // even when the finger leaves the small slider.
  for(const control of [autoZoomMinControl,autoZoomMaxControl,autoZoomDynamicsControl,...document.querySelectorAll('.settings-popup input[id$="-volume"]')]){
    const label=control.parentElement;
    let drag=null;
    label.addEventListener('pointerdown',e=>{
      if(drag||e.button!==0)return;
      e.preventDefault();control.focus({preventScroll:true});
      drag={id:e.pointerId,x:e.clientX,value:Number(control.value)};
      label.setPointerCapture(e.pointerId);
      label.classList.add('adjusting');
    });
    label.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId)return;
      control.value=Math.round(drag.value+(e.clientX-drag.x)/2.4);
      control.dispatchEvent(new Event('input',{bubbles:true}));
    });
    for(const name of ['pointerup','pointercancel','lostpointercapture'])label.addEventListener(name,e=>{
      if(drag?.id!==e.pointerId)return;
      drag=null;label.classList.remove('adjusting');
    });
  }
  function updateAutoZoom(){
    const now=performance.now(),dt=Math.min(.1,Math.max(0,(now-(autoZoomTime||now))/1000));
    autoZoomTime=now;
    const eligible=(autoZoomMin!==100||autoZoomMax!==100)&&mode==='playing'&&!pedestrian&&!transition;
    const speed=Math.hypot(ship.v||0,ship.sway||0)/Math.max(.1,normalTopSpeed());
    if(eligible&&marina?.ground&&now-autoZoomSample>180){
      autoZoomSample=now;
      const ground=nearestGround(ship.x,ship.y,marina.zoomGround??marina.ground);
      const berth=marina.mooring??(!marina.harbour?.waiting?marina.harbour?.target:null);
      const berthDistance=berth?Math.hypot(ship.x-berth.x,ship.y-(berth.y??berth.edge)):Infinity;
      const range=Math.max(42,marina.type[3]*.63);
      const distance=Math.min(ground.distance,berthDistance);
      autoZoomNear=autoZoomNear?distance<range+28&&speed<.4:distance<range&&speed<.28;
    }else if(eligible&&!marina&&!speedRun&&!zoomPreview){
      const range=boatSize().halfL+(autoZoomNear?54:32);
      autoZoomNear=speed<(autoZoomNear?.4:.28)&&level().docks.some(d=>distance(d)<range);
    }else if(!eligible||!marina)autoZoomNear=false;
    let target=1;
    if(eligible){
      const {min,max}=zoomLimits();
      const start=Math.max(min,Math.min(max,1));
      const throttle=Math.max(0,ship.thrust??0,ship.propellerDrive??0);
      const motion=Math.min(1,Math.max(speed*1.35,Math.abs(ship.thrust??0)*.62,throttle*.62));
      target=autoZoomNear?max:start+(min-start)*Math.pow(motion,.85);
      if(!autoZoomNear&&motion>.25&&motion>=autoZoomMotion-.002)target=Math.min(target,autoZoomScale);
      autoZoomMotion=motion;
    }else autoZoomMotion=0;
    autoZoomScale+=(target-autoZoomScale)*(1-Math.exp(-dt*(target<autoZoomScale?3.2+autoZoomDynamics*.12:1.2+autoZoomDynamics*.086)));
    if(target===1&&Math.abs(autoZoomScale-1)<.001)autoZoomScale=1;
  }
  const walkingZoomWidths=[900,720,600,480,400,320,280,240];
  let walkingZoom=3;
  let boatZoomBeforeWalking=null;
  const zoomButton=$('#zoom-button');
  const perspectiveButton=$('#perspective-button');
  let headingUp=false,headingView=null;
  let boatInfoTimer,selectedBoatInfo;
  const boatInfo=$('#boat-info');
  function openBoatSpecs(){
    if(!selectedBoatInfo||mode!=='playing')return;
    clearTimeout(boatInfoTimer);boatInfo.hidden=true;
    if(selectedBoatInfo.own){openOwnBoat();return;}
    const dialog=$('#traffic-specs-dialog'),container=$('#traffic-specs-content');
    Marinas.catalogDetails(container,selectedBoatInfo.type);
    const infoButton=container.querySelector('.catalog-info');
    if(infoButton.getAttribute('aria-expanded')!=='true')infoButton.click();
    releaseControls();mode='paused';dialog.showModal();
  }
  boatInfo.addEventListener('click',openBoatSpecs);
  $('#traffic-specs-dialog').addEventListener('close',()=>{if(mode==='paused'){mode='playing';last=performance.now();}});
  function showBoatInfo(info){
    const panel=$('#boat-info');clearTimeout(boatInfoTimer);
    panel.hidden=!info;selectedBoatInfo=info;
    if(!info?.type){panel.hidden=true;return;}
    const type=info.type;
    $('#boat-info-name').textContent=type.name??type[1];
    $('#boat-info-type').textContent=(type.category??type[2])+' · '+info.status;
    $('#boat-info-specs').textContent='Tippen für technische Daten';
    boatInfoTimer=setTimeout(()=>panel.hidden=true,8000);
  }
  try{headingUp=localStorage.getItem('harbor.headingUp')==='1';}catch{}
  function headingFollowsShip(){
    if(!headingUp||pedestrian)return false;
    if(speedRun)return speedMapFactor()>Math.max(W/speedRun.route.width,H/speedRun.route.height)+.0001;
    if(marina)return marinaMagnification()>1.0001;
    return localZoomFactor()>1.0001;
  }
  function headingAngle(){return headingFollowsShip()?-Math.PI/2-ship.a:0;}
  function updatePerspectiveButton(){
    perspectiveButton.setAttribute('aria-pressed',String(headingUp));
    const text=headingUp?'Nord oben (feste Karte)':'Bug nach oben (drehende Karte)';
    perspectiveButton.title=text;perspectiveButton.setAttribute('aria-label',text);
  }
  perspectiveButton.addEventListener('click',()=>{
    headingUp=!headingUp;headingView=null;
    cameraX=ship.x;cameraY=ship.y;
    try{localStorage.setItem('harbor.headingUp',headingUp?'1':'0');}catch{}
    updatePerspectiveButton();updateCamera();draw();
  });
  updatePerspectiveButton();
  function rotatedView(width,height){
    return {x:ship.x-width/2,y:ship.y-height/2,width,height,angle:headingAngle(),heading:true};
  }
  function applyHeadingTransform(c,view){
    c.save();c.fillStyle='#26727b';c.fillRect(0,0,W,H);
    c.translate(W/2,H/2);c.scale(W/view.width,H/view.height);c.rotate(view.angle);
    c.translate(-ship.x,-ship.y);
    headingView=view;
  }
  function inputBearing(y,x){return Math.atan2(y,x)-headingAngle();}
  function mapPointer(e){
    const r=canvas.getBoundingClientRect(),scale=Math.min(r.width/W,r.height/H);
    const x=(e.clientX-r.left-(r.width-W*scale)/2)/scale;
    const y=(e.clientY-r.top-(r.height-H*scale)/2)/scale;
    if(!(headingUp||marina||speedRun)||!headingView)return {x,y};
    const v=headingView,dx=(x-W/2)*v.width/W,dy=(y-H/2)*v.height/H;
    const cos=Math.cos(v.angle??0),sin=Math.sin(v.angle??0);
    return {x:v.x+v.width/2+dx*cos+dy*sin,y:v.y+v.height/2-dx*sin+dy*cos};
  }
  function largeMap(){return !!(speedRun||marina?.width>W||marina?.height>H);}
  function deckDetailLevel(){
    if(performanceLevel>=2)return 0;
    if(pedestrian)return Math.max(0,walkingZoom-walkingZoomWidths.length+4);
    return Math.max(0,Math.min(3,zoomMode-maxZoomStage()+3));
  }
  function smoothZoom(target,owner){
    const now=performance.now();
    let state=smoothZoomStates.get(owner);
    if(!state){state={value:target,time:now};smoothZoomStates.set(owner,state);return target;}
    const dt=Math.max(0,Math.min(.1,(now-state.time)/1000));
    state.time=now;
    state.value+=(target-state.value)*(1-Math.exp(-dt*10));
    if(Math.abs(state.value-target)<.0001)state.value=target;
    return state.value;
  }
  const zoomStep=1.28;
  function speedMapMinimum(){return Math.max(W/speedRun.route.width,H/speedRun.route.height);}
  function maxZoomStage(){
    const maximum=marina?Math.max(4,marina.width/240):speedRun?Math.max(4,speedRun.route.width/240):4;
    return Math.max(1,Math.floor(Math.log(maximum)/Math.log(zoomStep)));
  }
  function zoomStageFor(factor){
    return Math.min(maxZoomStage(),Math.max(0,Math.round(Math.log(factor)/Math.log(zoomStep))));
  }
  function referenceZoom(){return zoomStep**Math.min(zoomMode,maxZoomStage());}
  function localZoomFactor(){
    const close=autoZoomNear?1+Math.min(1,(autoZoomMax-100)/36)*1.25:1;
    return smoothZoom(Math.max(close,referenceZoom()*autoZoomScale),level());
  }
  function speedMapFactor(){
    const minimum=speedMapMinimum();
    return smoothZoom(minimum*Math.max(1,referenceZoom()*autoZoomScale),speedRun);
  }
  function marinaMagnification(){
    let target=pedestrian?Math.max(1,marina.width/walkingZoomWidths[walkingZoom]):Math.max(1,referenceZoom()*autoZoomScale);
    // Keep the entire vessel and neighbouring fingers in frame when manoeuvring.
    if(autoZoomNear&&!pedestrian&&autoZoomMax>100&&!(marina.gates&&zoomMode===0)){
      const close=marina.width/Math.max(185,marina.type[3]*2.65);
      const blend=Math.min(1,(autoZoomMax-100)/36);
      target=Math.max(referenceZoom(),Math.min(close,Math.max(target,referenceZoom()+(close-referenceZoom())*blend)));
    }
    return smoothZoom(target,marina);
  }
  const overviewButton=$('#overview-button'),overviewMap=$('#overview-map');
  const overviewContext=overviewMap.getContext('2d');
  let overviewEnabled=false;
  try{overviewEnabled=localStorage.getItem('harbor.overview')==='1';}catch{}
  overviewButton.addEventListener('click',()=>{
    overviewEnabled=!overviewEnabled;
    try{localStorage.setItem('harbor.overview',overviewEnabled?'1':'0');}catch{}
    updateOverviewButton();
  });
  function updateOverviewButton(){
    const available=!!(pedestrian||zoomMode||autoZoomScale>1.001||headingUp||((mallorcaJob||seaRescue)&&marina?.gates))&&mode!=='title';
    if(overviewButton.hidden===available)overviewButton.hidden=!available;
    const hide=!available||!overviewEnabled;
    if(overviewMap.hidden!==hide){overviewMap.hidden=hide;overviewPaint=null;}
    const label=overviewEnabled?'Übersicht ausblenden':'Übersicht einblenden';
    if(overviewButton.title!==label){
      overviewButton.setAttribute('aria-pressed',String(overviewEnabled));
      overviewButton.setAttribute('aria-label',label);
      overviewButton.title=label;
    }
  }
  const speedGauge=$('#speed-gauge'),speedMeter=$('#speed-meter'),speedFill=$('#speed-fill'),
    speedValue=$('#speed-value'),speedCaption=$('#speed-caption'),liftMarker=$('#lift-marker');
  const speedboatTurboFactor=1.35;
  function normalTopSpeed(){
    const type=speedRun?.type??marina?.speedboat;
    return type?.max??(marina?Marinas.calibratedSpeed(marina.type,marina.topSpeed??1.55):ship.sport?4.35:level().n>=3?4.2:3.28);
  }
  function turboTopSpeed(){
    if(speedRun||marina?.speedboat)return normalTopSpeed()*speedboatTurboFactor*energy.power;
    return Math.max(normalTopSpeed()*1.3,marina?(marina.turboSpeed??2.3):4.73)*energy.power;
  }
  // Game distances are stylized; these reference speeds calibrate the display for each boat.
  function normalSpeedKnots(){
    const type=speedRun?.type??marina?.speedboat;
    if(type)return Marinas.dataFor(type)[2];
    if(marina){
      return Marinas.dataFor(marina.type)?.[2]??18;
    }
    return ship.sport?30:level().n>=7?18:level().n>=3?16:22;
  }
  // Approximate full-load fuel use in litres per hour for the game fleet.
  const fuelRates={taxi:48,rib:85,launch:0,tug:120,sail:7,ferry:250,yacht:330,liner:650,
    riva:145,ocean:560,grande:950,cruise:9800,sun100:900,pred65:340,hawk55:270,
    marauder:1050,shadow:320,liberty:38,pzero:155,l63:850,
    pershing:1050,princess:190,wally:380,aurora:1500,patrol:220,assault:310,
    sport:120,offshore:260,glider:210};
  const fuelGauge=$('#fuel-gauge'),fuelValue=$('#fuel-value'),fuelFill=$('#fuel-fill'),fuelMeter=$('#fuel-meter');
  let fuelSample=null;
  const fuelTotal=$('#fuel-total'),fuelTotalValue=$('#fuel-total-value');
  const fuelTotals={diesel:0,petrol:0,electric:0};
  try{const saved=JSON.parse(localStorage.getItem('harbor-fuel-totals')||'{}');for(const key of Object.keys(fuelTotals))if(Number.isFinite(saved[key])&&saved[key]>=0)fuelTotals[key]=saved[key];}catch{}
  let fuelSaveElapsed=0;
  function saveFuelTotals(){try{localStorage.setItem('harbor-fuel-totals',JSON.stringify(fuelTotals));}catch{}}
  function fuelConsumption(){
    const boat=ownBoatModel();
    const id=boat?.tow?'tow':motorId(boat);
    const kind=id==='launch'?'electric':['rib','mini','classic','wally','marauder','shadow','sport','offshore','ski','tow'].includes(id)?'petrol':'diesel';
    const full=kind==='electric'?25:id==='ski'?35:id==='tow'?85:fuelRates[id]??80;
    const demand=Math.max(0,Math.min(1,Math.max(ship.thrust??0,(ship.propellerDrive??0)*.75,
      Math.abs(ship.sideJet??0)*.35,Math.abs(ship.bowJet??0)*.25)));
    const speed=Math.min(1.35,Math.abs(ship.v)/normalTopSpeed());
    const active=!pedestrian&&!ship.anchor&&(demand>.015||speed>.045);
    const idle=kind==='electric'?0:Math.max(.4,full*.025);
    const target=active?idle+(full-idle)*Math.pow(demand,1.65)*(.72+.28*Math.min(1,speed))*(ship.turboing?1.38:1):0;
    return {kind,full,target};
  }
  const tankLevels=new Map();
  let tankWarning=false,tankEmptyWarning=false,fuelService=null;
  const fuelAction=$('#fuel-action'),fuelDialog=$('#fuel-dialog');
  function tankKey(){return ship;}
  function tankCapacity(){
    const boat=marina?.speedboat??speedRun?.type??marina?.type;
    return Math.max(50,Marinas.dataFor(boat)[0]*32);
  }
  function tankFraction(){return ship.fuelOwnedId?CaptainProfile.fuel(ship.fuelOwnedId):tankLevels.get(tankKey())??1;}
  function engineHasFuel(){return !ship.fuelOwnedId||tankFraction()>0;}
  function setTankFraction(value){
    value=Math.max(0,Math.min(1,value));
    if(ship.fuelOwnedId)CaptainProfile.adjustFuel(ship.fuelOwnedId,value-tankFraction());
    else tankLevels.set(tankKey(),value);
  }
  function nearbyFuel(){
    if(!marina?.fuelStations||pedestrian||transition||Math.hypot(ship.v,ship.sway)>.35)return null;
    return marina.fuelStations.find(station=>Math.hypot(ship.x-station.stopX,ship.y-station.stopY)<Math.max(58,marina.type[3]*.8));
  }
  fuelAction.onclick=()=>{
    const station=nearbyFuel();if(!station)return;
    fuelService={station,source:marina,phase:'choice',initial:tankFraction(),elapsed:0,premium:false};
    $('#fuel-message').textContent=station.attended?'Ein Tankwart erwartet dich.':'Selbstbedienung · Du steigst zum Tanken aus.';
    const full=fuelService.initial>=.999;
    $('#fuel-fill-up').hidden=full;
    $('#fuel-premium').hidden=!station.attended;
    $('#fuel-premium').textContent=full?'Premium-Paket · Bootwäsche & Verpflegung':'Volltanken & Premium-Paket';
    if(full&&!station.attended)$('#fuel-message').textContent='Tank voll · Premium-Paket an einer bedienten Tankstelle erhältlich.';
    $('#fuel-choices').hidden=false;$('#fuel-progress').hidden=true;$('#fuel-payment').hidden=true;
    releaseControls();ship.v=ship.sway=ship.thrust=0;fuelDialog.showModal();
  };
  $('#fuel-cancel').onclick=()=>{fuelService=null;fuelDialog.close();};
  fuelDialog.addEventListener('close',()=>{if(!fuelDialog.open)fuelService=null;});
  function beginFuel(premium){
    if(!fuelService||premium&&!fuelService.station.attended||!premium&&fuelService.initial>=.999)return;
    fuelService.phase='fuel';fuelService.premium=premium;fuelService.elapsed=0;fuelService.nextSound=0;
    tone(480,.12,'sine',.04,620);
    $('#fuel-choices').hidden=true;$('#fuel-progress').hidden=false;
  }
  $('#fuel-fill-up').onclick=()=>beginFuel(false);
  $('#fuel-premium').onclick=()=>beginFuel(true);
  function confirmFuelPayment(method){
    if(!fuelService||fuelService.phase!=='payment')return;
    if(method==='cash'&&fuelService.amount>=1000){
      fuelService.phase='cash';fuelService.elapsed=0;
      $('#fuel-payment').hidden=true;$('#fuel-progress').hidden=false;
      $('#fuel-status').textContent='Der Koffer mit Bargeld wird übergeben …';
    }else{if(soundOn&&enableAudio()){voice(780,.1,'sine',.06,1100);voice(1100,.16,'sine',.045,1300,.12);}fuelService=null;fuelDialog.close();message('Tankvorgang bestätigt · '+(method==='cash'?'Bargeld':'Kreditkarte'));}
  }
  $('#fuel-card').onclick=()=>confirmFuelPayment('card');
  $('#fuel-cash').onclick=()=>confirmFuelPayment('cash');
  fuelDialog.addEventListener('cancel',e=>{if(fuelService?.phase!=='choice')e.preventDefault();else fuelService=null;});
  function tickFuelService(dt){
    if(!fuelService||fuelService.phase==='choice'||fuelService.phase==='payment')return;
    const service=fuelService;service.elapsed+=dt/1000;
    if(service.phase==='cash'){
      if(service.elapsed>=2.5){if(soundOn&&enableAudio()){voice(780,.1,'sine',.06,1100);voice(1100,.16,'sine',.045,1300,.12);}fuelService=null;fuelDialog.close();message('Bargeld übergeben · Tankvorgang bestätigt');}
      return;
    }
    const progress=Math.min(1,service.elapsed/(service.premium?9:5));
    if(service.elapsed>=service.nextSound){service.nextSound=service.elapsed+.45;if(soundOn&&enableAudio())spray(850,.20,.035);}
    setTankFraction(service.initial+(1-service.initial)*progress);
    $('#fuel-progress progress').value=progress*100;
    $('#fuel-status').textContent=service.premium?(service.initial>=.999?'Bootwäsche und Verpflegung · ':'Tanken, Bootwäsche und Verpflegung · ')+Math.round(progress*100)+' %':(service.station.attended?'Der Tankwart betankt dein Boot · ':'Du betankst dein Boot · ')+Math.round(progress*100)+' %';
    if(progress>=1){
      service.phase='payment';service.amount=Math.round((1-service.initial)*tankCapacity()*1.8+(service.premium?180:0));
      if(service.premium)ship.cleanUntil=time+120;
      tankWarning=false;tankEmptyWarning=false;$('#fuel-progress').hidden=true;$('#fuel-payment').hidden=false;
      $('#fuel-bill').textContent='Spielbetrag · '+service.amount.toLocaleString('de-DE')+' € · Bitte bestätigen';
    }
  }
  function drawCleanHull(){
    const hull=localHull();
    ctx.save();ctx.translate(ship.x,ship.y);ctx.rotate(ship.a);
    for(let i=0;i<hull.length;i++){
      const phase=(time*.65+i*.371)%1,glint=Math.max(0,1-Math.abs(phase-.5)*8);
      if(!glint)continue;
      const [x,y]=hull[i],r=2+glint*3;
      ctx.save();ctx.translate(x*1.025,y*1.12);ctx.rotate(Math.atan2(y,x));
      ctx.globalAlpha=glint*.8*Math.min(1,(ship.cleanUntil-time)/8);
      ctx.fillStyle='#f4ffff';ctx.beginPath();ctx.moveTo(r*1.8,0);ctx.quadraticCurveTo(.5,.4,0,r*.65);ctx.quadraticCurveTo(-.5,.4,-r*.6,0);ctx.quadraticCurveTo(-.5,-.4,0,-r*.65);ctx.quadraticCurveTo(.5,-.4,r*1.8,0);ctx.fill();ctx.restore();
    }
    ctx.restore();
  }
  function drawFuelStations(){
    for(const station of marina.fuelStations??[]){
      if(!Luxury.visible(station.x,station.y,160))continue;
      ctx.save();ctx.translate(station.x,station.y);
      ctx.fillStyle='#153d4a';ctx.fillRect(-18,-16,36,13);
      ctx.fillStyle='#ffdc78';ctx.font='bold 9px system-ui';ctx.textAlign='center';ctx.fillText('TANK',0,-6);
      for(const x of [-10,2]){ctx.fillStyle='#e7e5d7';ctx.fillRect(x,0,9,13);ctx.fillStyle='#3580a3';ctx.fillRect(x+1,2,7,5);ctx.strokeStyle='#253c43';ctx.beginPath();ctx.moveTo(x+8,4);ctx.quadraticCurveTo(x+15,7,x+12,14);ctx.stroke();}
      if(station.attended)BoatCrew.guest(ctx,20,10,0,time,12,'look',3);
      ctx.restore();
    }
    const service=fuelService;
    if(service?.source!==marina||!['fuel','cash'].includes(service.phase))return;
    const {station,elapsed,premium,phase}=service;
    const f=Math.min(1,elapsed/1.3);
    const x=station.x+(ship.x-station.x)*f,y=station.y+(ship.y-station.y)*f;
    BoatCrew.guest(ctx,x,y,Math.atan2(ship.y-station.y,ship.x-station.x),time,3,'walk',4);
    if(phase==='fuel'){
      ctx.save();ctx.strokeStyle='#263c3c';ctx.lineWidth=2;if(service.initial<.999){ctx.beginPath();ctx.moveTo(station.x,station.y);ctx.quadraticCurveTo(x,y+12,ship.x,ship.y);ctx.stroke();}
      if(premium){
        const q=(Math.sin(elapsed*1.1)+1)/2,cx=station.x+(ship.x-station.x)*q,cy=station.y+(ship.y-station.y)*q;
        ctx.fillStyle='#e7ba6a';ctx.fillRect(cx-6,cy-4,12,8);BoatCrew.guest(ctx,cx-7,cy,0,time,9,'walk',3);}
      if(premium){
        ctx.save();ctx.translate(ship.x,ship.y);ctx.rotate(ship.a);
        const length=marina.type[3],beam=marina.speedboat?.width??length*.26;
        for(let i=0;i<(length<65?2:4);i++){
          const along=Math.sin(elapsed*.55+i*1.7)*length*.28,side=(i%2?1:-1)*beam*.23;
          BoatCrew.guest(ctx,along,side,Math.sin(elapsed*3+i)*.3,elapsed,i+20,'walk',Math.max(2.5,Math.min(4,length*.045)));
          const nozzleX=along+4,nozzleY=side,edgeY=(i%2?1:-1)*beam*.49;
          ctx.strokeStyle='#475c60';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(along,side);ctx.lineTo(nozzleX,nozzleY);ctx.stroke();
          for(let j=0;j<12;j++){
            const p=(elapsed*2.7+j/12)%1,spread=Math.sin(j*19+i)*p*3.5;
            ctx.globalAlpha=(1-p)*.62;ctx.fillStyle='#e0f7ff';ctx.beginPath();
            ctx.ellipse(nozzleX+p*2+spread,nozzleY+(edgeY-nozzleY)*p,.48+p*.48,.38,0,0,Math.PI*2);ctx.fill();
          }
          ctx.globalAlpha=.6;ctx.fillStyle='#f2fbf8';
          for(let j=0;j<5;j++){const p=(elapsed*.8+j/5)%1;ctx.beginPath();ctx.ellipse(along+4+j*2,edgeY+p*3*(i%2?1:-1),1.7-p,.8,0,0,Math.PI*2);ctx.fill();}
          ctx.globalAlpha=1;
        }
        const hull=marina.hull(),side=elapsed<4.5?1:-1;
        const along=length*.12*Math.sin(elapsed*.65);
        const edge=side*Daylight.hullEdge(hull,along,beam*.5);
        const spread=Math.max(2.6,Math.min(5,length*.049));
        const projection=Math.max(3,Math.min(8,length*.07));
        const ladderTime=elapsed%4.5;
        const deploy=Math.min(1,Math.max(0,(ladderTime-.35)/.8),Math.max(0,(4.5-ladderTime)/.7));
        const end=edge+side*projection*deploy;
        const metallic=(x,y,X,Y)=>{
          ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);
          ctx.strokeStyle='#18333f';ctx.lineWidth=1.65;ctx.stroke();
          ctx.strokeStyle='#81959a';ctx.lineWidth=1.04;ctx.stroke();
          ctx.strokeStyle='#d5dad5';ctx.lineWidth=.37;ctx.stroke();
        };
        if(deploy>.01){
          ctx.save();ctx.globalAlpha=.88;
          for(const d of [-1,1]){
            const u=along+d*spread/2;
            metallic(u,edge-side*1.6,u,edge);
            metallic(u,edge,u+d*.3,end);
          }
          for(let j=1;j<=4;j++){
            const p=j/5,y=edge+side*projection*deploy*p;
            metallic(along-spread/2-.3*p,y,along+spread/2+.3*p,y);
          }
          ctx.restore();
          const workerY=edge+side*projection*deploy*.64;
          BoatCrew.guest(ctx,along,workerY,-side*Math.PI/2,elapsed,31,'repair',Math.min(3.2,length*.055));
          for(let i=0;i<8;i++){
            const p=(elapsed*3+i/8)%1;
            ctx.globalAlpha=(1-p)*.67;ctx.fillStyle='#dcf3ef';
            ctx.beginPath();ctx.ellipse(along+Math.sin(i*4+elapsed*5)*2.8*p,edge+side*p*projection,.45+.6*p,.35,0,0,Math.PI*2);ctx.fill();
          }
          ctx.globalAlpha=1;
        }
        ctx.restore();
      }
      ctx.restore();
    }else{ctx.fillStyle='#98713b';ctx.fillRect(x-4,y-3,8,6);}
  }
  function addFuelUsage(dt){
    const {kind,target}=fuelConsumption();
    const used=target*dt/3600000;
    if(used<=0)return;
    fuelTotals[kind]+=used;
    logStats.fuel[kind]=(logStats.fuel[kind]||0)+used;
    fuelSaveElapsed+=dt;
    if(fuelSaveElapsed>=1000){fuelSaveElapsed=0;saveFuelTotals();}
    // The compressed Mallorca chart represents a longer real voyage than its travel time.
    if(!marina&&!speedRun)return;
    const distanceScale=marina?.gates?6:1;
    const fraction=Math.max(0,tankFraction()-used*distanceScale/tankCapacity());setTankFraction(fraction);
    if(ship.fuelOwnedId&&fraction<=0&&!tankEmptyWarning){tankEmptyWarning=true;message('Tank leer · Der Motor ist ausgegangen. Bitte tanken.',6000);}
    if(fraction>0)tankEmptyWarning=false;
    if(fraction<.1&&!tankWarning){tankWarning=true;message('Tank unter 10 % · Bitte eine Tankstelle anfahren.',5000);}
  }
  function formatFuelTotal(kind,amount){
    const fmt=n=>n.toLocaleString('de-DE',{maximumFractionDigits:2});
    if(kind==='electric')return amount>=1000?fmt(amount/1000)+' MWh':fmt(amount)+' kWh';
    const mass=amount*(kind==='diesel'?.835:.745);
    return mass>=1000?fmt(mass/1000)+' t':fmt(amount)+' l';
  }
  function showFuelTotals(){
    const visible=mode!=='title'&&!!(marina||speedRun);
    fuelTotal.hidden=!visible;
    const current=visible?fuelConsumption().kind:'diesel';
    const names={diesel:'Diesel',petrol:'Benzin',electric:'Strom'};
    const text=Object.keys(fuelTotals).filter(k=>fuelTotals[k]>0||k===current).map(k=>names[k]+' '+formatFuelTotal(k,fuelTotals[k])).join(' · ');
    if(fuelTotalValue.textContent!==text)fuelTotalValue.textContent=text;
  }
  $('#reset-fuel-total').onclick=()=>{
    for(const key of Object.keys(fuelTotals))fuelTotals[key]=0;
    saveFuelTotals();showFuelTotals();message('Verbrauchszähler zurückgesetzt');
  };
  window.addEventListener('pagehide',saveFuelTotals);
  function updateFuelGauge(now){
    showFuelTotals();
    const visible=mode!=='title'&&!!(marina||speedRun);
    if(fuelGauge.hidden===visible)fuelGauge.hidden=!visible;
    if(!visible){fuelSample=null;return;}
    const {kind,full,target}=fuelConsumption(),source=marina??speedRun;
    if(fuelSample?.source!==source||fuelSample.kind!==kind){
      fuelSample={source,kind,last:now,shown:now,average:target};
    }else{
      const elapsed=Math.min(250,Math.max(0,now-fuelSample.last));
      fuelSample.last=now;
      if(mode==='playing')fuelSample.average+=(target-fuelSample.average)*(1-Math.exp(-elapsed/1400));
      if(now-fuelSample.shown<1100)return;
      fuelSample.shown=now;
    }
    const litres=Math.max(0,Math.round(fuelSample.average));
    const text='≈ '+litres.toLocaleString('de-DE')+(kind==='electric'?' kW':' l/h');
    if(fuelValue.textContent!==text)fuelValue.textContent=text;
    const percent=full?Math.min(100,fuelSample.average/(full*1.38)*100):0;
    fuelFill.style.width=percent.toFixed(1)+'%';
    fuelMeter.setAttribute('aria-valuemax',String(Math.ceil(full*1.38)||1));
    fuelMeter.setAttribute('aria-valuenow',String(Math.min(litres,Math.ceil(full*1.38)||1)));
    fuelMeter.setAttribute('aria-valuetext',text);
  }
  let gaugePaint={};
  function updateSpeedGauge(force=false){
    const source=marina??speedRun??level(),now=performance.now();
    if(!force&&gaugePaint.source===source&&gaugePaint.mode===mode&&now-gaugePaint.now<65)return;
    gaugePaint={source,mode,now};
    updateFuelGauge(now);
    const warning=$('#curve-warning'),zone=speedRun?.warning(ship.x);
    warning.hidden=!zone||mode!=='playing';
    if(zone&&!warning.hidden){
      const active=ship.x>=zone.from&&ship.x<=zone.to,overspeed=active&&Math.max(0,ship.v)/speedRun.type.max>zone.limit;
      warning.classList.toggle('overspeed',overspeed);
      warning.textContent=(active?'⚠ Langsamfahrt':'⚠ Kurve voraus')+' · max. '+(zone.limit*normalSpeedKnots()).toLocaleString('de-DE',{maximumFractionDigits:1})+' kn';
    }
    const chaseGauge=$('#chase-gauge');
    const chasing=!!speedRun?.chase&&mode!=='title';
    chaseGauge.hidden=!chasing;
    if(chasing){
      const gap=speedRun.gap(ship),limit=speedRun.limit,max=limit*3;
      $('#chase-value').textContent=gap?Math.round(gap)+' m':'Voraus';
      $('#chase-fill').style.width=Math.min(100,gap/max*100)+'%';
      $('#chase-meter').setAttribute('aria-valuemax',String(max));
      $('#chase-meter').setAttribute('aria-valuenow',String(Math.min(max,Math.round(gap))));
      chaseGauge.classList.toggle('within-limit',gap<=limit);
    }
    const large=mode!=='title'&&(speedRun||marina||level().mapScale<1);
    speedGauge.hidden=!large;
    if(!large)return;
    const type=speedRun?.type??marina?.speedboat;
    const normal=normalTopSpeed(),max=turboTopSpeed();
    const speed=Math.hypot(ship.v,ship.sway);
    const pct=Math.round(speed/normal*100);
    const knots=speed/normal*normalSpeedKnots();
    if(mode==='playing'){logStats.peak=Math.max(logStats.peak,knots);logStats.sum+=knots;logStats.samples++;}
    const maxKnots=max/normal*normalSpeedKnots();
    speedValue.textContent=knots.toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1})+' kn';
    speedMeter.setAttribute('aria-valuetext',speedValue.textContent);
    speedFill.style.width=Math.min(100,speed/max*100)+'%';
    speedMeter.setAttribute('aria-valuemax',maxKnots.toFixed(1));
    speedMeter.setAttribute('aria-valuenow',Math.min(maxKnots,knots).toFixed(1));
    $('#normal-speed-marker').style.left=(normal/max*100)+'%';
    liftMarker.style.left=(normal/max*40)+'%';
    liftMarker.hidden=!type?.glider;
    speedGauge.classList.toggle('boosting',pct>100);
    const lifted=!!type?.glider&&ship.lift>.12;
    speedGauge.classList.toggle('gliding',lifted);
    speedCaption.textContent=pct>100?'TURBO':type?.glider?(ship.lift>.85?'GLEITFAHRT':ship.lift>.05?'HEBT AB':'TEMPO · AB 20,8 kn'):'TEMPO';
    const collection=speedRun?.collection,minimum=$('#collection-speed-marker');
    minimum.hidden=!collection;
    speedGauge.classList.toggle('collecting',!!collection&&collection.eligible(ship));
    speedGauge.classList.toggle('too-slow',!!collection&&!collection.eligible(ship));
    if(collection){
      minimum.style.left=collection.minSpeed(ship)/max*100+'%';
      const minKnots=(collection.minSpeed(ship)/normal*normalSpeedKnots()).toLocaleString('de-DE',{maximumFractionDigits:1});
      speedCaption.textContent=collection.eligible(ship)?'SAMMELTEMPO':'ZU LANGSAM';
      speedMeter.setAttribute('aria-valuetext',speedValue.textContent+' · Mindesttempo '+minKnots+' kn');
      minimum.title='Mindesttempo '+minKnots+' kn';
    }
  }
  function drawLocalOverview(c){
    const l=level();
    c.fillStyle='#98ad72';
    for(const {edge,points} of l.shores){
      c.beginPath();c.moveTo(0,edge);
      points.forEach(([x,y])=>c.lineTo(x,y));
      c.lineTo(W,edge);c.closePath();c.fill();
    }
    for(const [x,y,r] of [...l.rocks,...l.buoys]){
      c.fillStyle='#b9ae98';c.beginPath();c.arc(x,y,r||6,0,Math.PI*2);c.fill();
    }
    for(const [x,y] of l.docks){
      c.fillStyle='#ffe184';c.beginPath();c.arc(x,y,10,0,Math.PI*2);c.fill();
    }
  }
  let overviewPaint=null;
  function drawOverview(view,worldWidth,worldHeight){
    if(overviewMap.hidden){overviewPaint=null;return;}
    const source=marina??speedRun??level(),now=performance.now();
    const viewZoom=pedestrian?`walk-${walkingZoom}`:zoomMode;
    if(overviewPaint?.source===source&&overviewPaint.zoom===viewZoom&&overviewPaint.heading===headingUp&&now-overviewPaint.now<90*(performanceLevel+1))return;
    overviewPaint={source,zoom:viewZoom,heading:headingUp,now};
    const c=overviewContext,w=overviewMap.width,h=overviewMap.height;
    const scale=Math.min(w/worldWidth,h/worldHeight);
    c.fillStyle='#174653';c.fillRect(0,0,w,h);
    c.save();c.scale(scale,scale);
    if(speedRun)speedRun.overview(c);
    else if(marina){
      marina.overview(c);
      const mark=Harbour.target(marina);
      if(mark){
        c.beginPath();c.arc(mark.x,mark.y,worldWidth*.018,0,Math.PI*2);
        c.strokeStyle='#ffcb34';c.lineWidth=worldWidth*.007;c.stroke();
      }
    }
    else drawLocalOverview(c);
    drawMallorcaJob(c,true);
    c.restore();
    c.strokeStyle='#e7fff0';c.lineWidth=1.5;
    c.save();c.translate((view.x+view.width/2)*scale,(view.y+view.height/2)*scale);
    c.rotate(-(view.angle??0));
    c.strokeRect(-view.width*scale/2,-view.height*scale/2,view.width*scale,view.height*scale);c.restore();
    const focus=pedestrian??ship;
    c.save();c.translate(focus.x*scale,focus.y*scale);c.rotate(focus.a);
    c.beginPath();c.moveTo(8,0);c.lineTo(-5,-5);c.lineTo(-3,0);c.lineTo(-5,5);c.closePath();
    c.fillStyle='#fffbec';c.strokeStyle='#102c38';c.lineWidth=2.5;c.stroke();c.fill();c.restore();
    if(marina?.endless){c.fillStyle='#fff3c6';c.font='bold 10px system-ui';c.fillText('↔ Kartenrand verbindet sich ↕',4,h-4);}
    // Choose the corner furthest from the boat in the current camera view.
    // The top strip is reserved for zoom and overview controls.
    const wrapElement=overviewMap.parentElement,wrap=wrapElement.getBoundingClientRect();
    const bounds=canvas.getBoundingClientRect();
    const size=Math.min(bounds.width/W,bounds.height/H);
    const screenView=speedRun||marina||headingUp?view:{x:0,y:0,width:W,height:H};
    const sx=bounds.left-wrap.left+(bounds.width-W*size)/2+(focus.x-screenView.x)/screenView.width*W*size;
    const sy=bounds.top-wrap.top+(bounds.height-H*size)/2+(focus.y-screenView.y)/screenView.height*H*size;
    const mapW=overviewMap.offsetWidth,mapH=overviewMap.offsetHeight;
    const topInset=wrapElement.querySelector('.map-toolbar').offsetHeight+16;
    const obstacles=[...wrapElement.querySelectorAll('.map-notices > :not([hidden]), #shore-action:not([hidden]), #invite-action:not([hidden]), #take-wheel:not([hidden]), #fps:not([hidden])')]
      .filter(el=>el.getClientRects().length&&(!el.matches('#toast')||el.classList.contains('show')))
      .map(el=>{const r=el.getBoundingClientRect();return {x:r.left-wrap.left,y:r.top-wrap.top,w:r.width,h:r.height};});
    const corners=[
      ['top-left',10,topInset],['top-right',wrap.width-mapW-10,topInset],
      ['bottom-left',10,wrap.height-mapH-10],['bottom-right',wrap.width-mapW-10,wrap.height-mapH-10]
    ];
    const portraitTouch=matchMedia('(pointer: coarse) and (orientation: portrait)').matches;
    let best=null,bestScore=-Infinity;
    for(const [name,x,y] of corners){
      if(y<0||y+mapH>wrap.height||x<0)continue;
      const dx=Math.max(x-sx,0,sx-x-mapW),dy=Math.max(y-sy,0,sy-y-mapH);
      const overlap=obstacles.reduce((sum,r)=>sum+Math.max(0,Math.min(x+mapW,r.x+r.w)-Math.max(x,r.x))*Math.max(0,Math.min(y+mapH,r.y+r.h)-Math.max(y,r.y)),0);
      const preference=portraitTouch?(name==='top-left'?wrap.width*2:name==='top-right'?wrap.width:0):0;
      const score=Math.hypot(dx,dy)+preference+(name===overviewMap.dataset.corner?24:0)-overlap*2;
      if(score>bestScore){bestScore=score;best=name;}
    }
    overviewMap.dataset.corner=best??'top-left';
  }
  zoomButton.setAttribute('aria-pressed','false');
  let zoomExplained=false;
  try{zoomExplained=localStorage.getItem('hafen-taxi-zoom-explained')==='1';}catch{}
  const seaCamera=$('#sea-camera'),seaLight=$('#sea-light');
  let seaZoom=5,seaRenderer,seaLoading;
  let anchored3D=false,anchorRun=null,free3D=false;
  function inSeaView(){return !!(free3D||anchored3D||(speedRun?.route.sea&&seaCamera.selectedIndex>0));}
  const freeView={angle:Math.PI,elevation:.22,waveMotion:true};
  const cameraWaveToggle=$('#camera-wave-toggle');
  try{freeView.waveMotion=localStorage.getItem('harbor.cameraWaves')!=='0';}catch{}
  function updateCameraWaveButton(){
    cameraWaveToggle.hidden=!inSeaView()||(!free3D&&!anchored3D&&seaCamera.selectedIndex===7);
    cameraWaveToggle.setAttribute('aria-pressed',String(freeView.waveMotion));
    cameraWaveToggle.textContent='Kamera-Wellen '+(freeView.waveMotion?'an':'aus');
  }
  cameraWaveToggle.addEventListener('click',()=>{
    freeView.waveMotion=!freeView.waveMotion;
    try{localStorage.setItem('harbor.cameraWaves',freeView.waveMotion?'1':'0');}catch{}
    updateCameraWaveButton();cameraWaveToggle.blur();
  });
  let dragView=null,viewHint=false;
  canvas.addEventListener('pointerdown',e=>{
    if(!inSeaView()||(!free3D&&!anchored3D&&seaCamera.selectedIndex!==9)||dragView||mode!=='playing')return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    dragView={id:e.pointerId,x:e.clientX,y:e.clientY,...freeView};
  });
  canvas.addEventListener('pointermove',e=>{
    if(dragView?.id!==e.pointerId)return;
    const rect=canvas.getBoundingClientRect();
    freeView.angle=dragView.angle-(e.clientX-dragView.x)*Math.PI*2/rect.width;
    freeView.elevation=Speedboats.clamp(dragView.elevation+(e.clientY-dragView.y)*2/rect.height,.02,1.56);
  });
  canvas.addEventListener('lostpointercapture',e=>{if(dragView?.id===e.pointerId)dragView=null;});
  function bowSlap(power){
    if(!soundOn||!enableAudio())return;
    voice(135,.16,'sine',.09*power,46);
    spray(580,.22,.40*power);
    spray(2450,.28,.14*power,.018);
  }
  function anchorSound(raising){
    if(!soundOn||!enableAudio())return;
    if(raising){
      voice(92,1.25,'triangle',.022,125);
      for(let i=0;i<8;i++){
        const delay=i*.155;
        voice(760+(i%3)*130,.07,'triangle',.012,420,delay);
        spray(1750,.075,.035,delay);
      }
      voice(185,.22,'sine',.032,110,1.15);
    }else{
      voice(180,.18,'triangle',.035,85);
      for(let i=0;i<10;i++){
        const delay=.06+i*.095;
        voice(1100-(i%4)*125,.045,'triangle',.014,520,delay);
        spray(2350,.055,.05,delay);
      }
      spray(1100,.55,.18,.72);
      voice(120,.24,'sine',.04,48,.78);
    }
  }
  const anchor3dButton=$('#anchor-3d');
  const menu3d=$('#menu-3d');
  function seaEnvironment(){
    if(marina){
      marina.prepareQuays?.();
      const island=!!marina.gates;
      const labels=island?marina.gates.map(g=>({...marina.portPosition(g.name)??g,height:24,name:g.name==='Porto Cristo'?Mallorca.homeHarborName():g.name})):[{x:marina.width*.76,y:marina.height*.18,name:marina.name}];
      return {
        buildings:marina.walkingObstacles??[],hills:marina.hills,labels,port:marina,traffic:()=>seaRescue?.guard&&marina.gates?[...marina.traffic,seaRescue.guard]:marina.traffic};
    }
    if(speedRun){
      const {route,leader}=speedRun;
      return {labels:[{x:route.goal[0],y:route.goal[1],name:'Ziel'}],traffic:()=>leader?[{...leader,speedboat:{...Speedboats.boats[1],color:'#b8ee7b'}}]:[]};
    }
    const l=level();
    return {
      buildings:l.houses.map(h=>[[h.x,h.y],[h.x+35,h.y],[h.x+35,h.y+22],[h.x,h.y+22]]),
      buoys:l.buoys,labels:l.docks.map(([x,y],i)=>({x,y,name:i===0?'Abholen':i===l.docks.length-1?'Ziel':'Zwischenstopp'})),
      traffic:()=>[...traffic.filter(v=>v.kind!=='swimmer'),...enemies.filter(v=>v.alive)]};
  }
  function makeFreeSeaRun(){
    const model=speedRun?.type??marina?.speedboat,kind=marina?.type,shape=localHull();
    const length=model?.length??kind?.[3]??boatSize().halfL*2;
    const beam=model?.width??Math.max(8,Math.max(...shape.map(p=>Math.abs(p[1])))*2);
    const missionId=ship.sport?undefined:level().n>=7?'assault':level().n>=3?'pilot':'taxi';
    const type=model??(kind?Marinas.seaModel(kind):{name:'Boot',yacht:missionId,length,width:beam,meters:12,max:normalTopSpeed(),color:missionId==='assault'?'#52676f':'#e89d52'});
    const sceneScale=kind?Marinas.largeVesselScale(model??kind):type.sceneScale??1;
    const route=speedRun?.route??{width:marina?.width??W,height:marina?.height??H,obstacles:marina?[]:level().rocks??[],goal:[ship.x,ship.y]};
    return {type:{...type,sceneScale},difficulty:selectedDifficulty,anchoredView:true,weather:marina?.weather,route,
      environment:seaEnvironment(),source:marina??speedRun??level(),sourceType:kind??model??shipScale};
  }
  function toggleFree3D(){
    if(pedestrian){message('Steige zuerst in ein Boot ein.');return;}
    if(free3D||anchored3D||(speedRun?.route.sea&&seaCamera.selectedIndex>0)){
      free3D=anchored3D=false;anchorRun=null;
      if(speedRun?.route.sea)seaCamera.selectedIndex=0;
    }else{
      try{anchorRun=makeFreeSeaRun();}
      catch(error){
        console.error('3D-Ansicht',error);
        message('3D konnte nicht gestartet werden. Die 2D-Ansicht bleibt aktiv.',5000);
        return;
      }
      free3D=true;seaZoom=3;freeView.angle=Math.PI;freeView.elevation=.32;
      loadSea();
      message('3D-Ansicht · Ziehe über die Karte, um die Kamera zu drehen.',5000);
    }
    updateZoomButton();
    view3d.hidden=inSeaView()||!!pedestrian||!anchor3dButton.hidden||mode!=='playing';
    requestAnimationFrame(positionViewPanel);
  }
  $('#return-2d').addEventListener('click',()=>{
    if(inSeaView())toggleFree3D();
    else if(marina?.gates&&islandView!=='2d')chooseIslandView('2d');
    $('#return-2d').blur();
  });
  function loadGraphicsModule(){return import('./sea.bundle.js?v=48');}
  function loadSea(){
    if(!seaLoading)seaLoading=loadGraphicsModule().then(module=>{
      seaRenderer=module.createSea();
    }).catch(error=>{
      console.error(error);seaLoading=null;free3D=anchored3D=false;anchorRun=null;seaCamera.selectedIndex=0;
      updateZoomButton();message('3D konnte nicht starten. Bitte WebGL 2 prüfen.');
    });
    return seaLoading;
  }
  anchor3dButton.addEventListener('click',()=>{
    if(!ship.anchor||ship.anchor.hauling||!marina)return;
    anchored3D=!anchored3D;anchor3dButton.blur();
    if(anchored3D){
      try{anchorRun=makeFreeSeaRun();}
      catch(error){
        console.error('3D-Ansicht',error);
        anchored3D=false;anchorRun=null;
        message('3D konnte nicht gestartet werden. Die 2D-Ansicht bleibt aktiv.',5000);
        return;
      }
      freeView.angle=Math.PI;freeView.elevation=.18;
      loadSea();
      message('3D-Ansicht · Ziehe über die Karte, um die Kamera zu drehen.',5000);
    }else anchorRun=null;
    updateZoomButton();
  });
  const anchorButton=$('#anchor-toggle');
  function canAnchor(){
    return mode==='playing'&&!raceCountdown&&!transition&&!pedestrian&&!pilotPath&&(marina||speedRun?.route.sea);
  }
  function anchorDrop(preferredSide){
    const hull=localHull(),length=Math.max(...hull.map(([x])=>Math.abs(x))),beam=Math.max(...hull.map(([,y])=>Math.abs(y)));
    const x=length*.25,c=Math.cos(ship.a),s=Math.sin(ship.a);
    for(const side of preferredSide?[preferredSide]:[1,-1]){
      const edge=beam*side,reach=(beam+Math.max(14,length*.2))*side;
      const area=[[x-5,edge],[x+5,edge],[x+5,reach+side*7],[x-5,reach+side*7]].map(([u,v])=>[ship.x+u*c-v*s,ship.y+u*s+v*c]);
      if(marina&&!marina.endless&&area.some(([u,v])=>u<0||v<0||u>marina.width||v>marina.height))continue;
      if(!(marina??speedRun).collision(area,contact))return {side,localX:x,edge,reach};
    }
    return null;
  }
  function anchorReady(){
    const weather=marina?.weather;
    const wind=weather?Math.hypot(weather.windX,weather.windY):0;
    const exposure=Math.max(0,Math.min(1,ship.weatherExposure??0));
    const drift=Math.min(1,wind/34)*exposure;
    const forwardLimit=.3+drift*.45;
    const lateralLimit=.3+drift*.95;
    return !ship.turboing&&(ship.propellerDrive??0)<.08&&
      Math.abs(ship.v)<=forwardLimit&&Math.abs(ship.sway)<=lateralLimit&&!!anchorDrop();
  }
  anchorButton.onclick=()=>{
    anchorButton.blur();
    if(!canAnchor())return;
    if(ship.anchor){
      ship.anchor.hauling=true;anchored3D=false;if(!free3D)anchorRun=null;
      anchorSound(true);
      message('Anker wird eingeholt');
    }else if(anchorReady()){
      releaseControls();
      ship.anchor={x:ship.x,y:ship.y,a:ship.a,depth:0,elapsed:0,...anchorDrop()};
      anchorSound(false);
      Object.assign(ship,{v:0,sway:0,turn:0,thrust:0,propellerDrive:0,sideJet:0,bowJet:0,sternJet:0,turboing:false});
      ship.hop=ship.hopVelocity=0;
      message('Anker fällt');
    }
  };
  function rideAtAnchor(dt){
    const hold=ship.anchor;
    hold.elapsed+=dt/1000;
    hold.depth=Speedboats.clamp(hold.depth+dt*(hold.hauling?-1:1)/1400,0,1);
    const sway=Math.sin(hold.elapsed*.77)*hold.depth;
    ship.x=hold.x-Math.sin(hold.a)*sway*1.6;
    ship.y=hold.y+Math.cos(hold.a)*sway*1.6;
    ship.a=hold.a+.026*sway;
    if(collisionInfo()||!anchorDrop(hold.side))Object.assign(ship,{x:hold.x,y:hold.y,a:hold.a});
    if(hold.hauling&&!hold.depth){delete ship.anchor;message('Anker an Bord');}
  }
  seaCamera.onchange=()=>{
    dragView=null;
    if(seaCamera.selectedIndex===9&&!viewHint){
      let showHint=true;
      try{
        showHint=!localStorage.getItem('sea-free-hint');
        localStorage.setItem('sea-free-hint','1');
      }catch{}
      if(showHint)message('Freie Wahl · Ziehe mit dem Finger auf der Karte, um die Kamera frei zu drehen und zu neigen.',7500);
      viewHint=true;
    }
    if(inSeaView())loadSea();
    updateZoomButton();
    seaCamera.blur();
  };
  seaLight.onchange=()=>{
    seaDaylightTransition=null;
    if(free3D||anchored3D){
      daylightTransition=null;
      daylightStart=['Mittag','Abend','Nacht'][seaLight.selectedIndex];
      daylightElapsed=0;
      lastHud='';
    }
    seaLight.blur();
  };
  const seaScales=Array.from({length:16},(_,i)=>.30*1.16**i);
  const seaZoomControl=$('#sea-zoom-control'),seaZoomRange=$('#sea-zoom-range'),seaZoomValue=$('#sea-zoom-value');
  seaZoomRange.addEventListener('input',()=>{seaZoom=Number(seaZoomRange.value);updateZoomButton();});
  function changeZoom(direction,cycle=false){
    const next=(current,max)=>cycle?(current+1)%(max+1):Math.max(0,Math.min(max,current+direction));
    if(inSeaView()){
      seaZoom=next(seaZoom,seaScales.length-1);
      updateZoomButton();return;
    }
    if(pedestrian){
      walkingZoom=next(walkingZoom,walkingZoomWidths.length-1);
      updateZoomButton();return;
    }
    if(cycle&&!zoomExplained){
      message('Die Lupe folgt dem Schiff. Mit + und − wechselst du die Vergrößerung.');
      zoomExplained=true;
      try{localStorage.setItem('hafen-taxi-zoom-explained','1');}catch{}
    }
    zoomPreview=null;
    zoomMode=next(zoomMode,maxZoomStage());
    if(!marina&&!speedRun){savedLevelZoom=zoomMode;try{localStorage.setItem('harbor.levelZoom',String(zoomMode));}catch{}}
    cameraX=ship.x;cameraY=ship.y;
    updateZoomButton();
    updateCamera();
  }
  zoomButton.addEventListener('click',()=>changeZoom(1,true));
  $('#zoom-minus').onclick=()=>changeZoom(-1);
  $('#zoom-plus').onclick=()=>changeZoom(1);
  function updateZoomButton(){
    const stage=inSeaView()?seaZoom:pedestrian?walkingZoom:zoomMode;
    const max=inSeaView()?seaScales.length-1:pedestrian?walkingZoomWidths.length-1:maxZoomStage();
    $('#zoom-minus').disabled=stage<=0;$('#zoom-plus').disabled=stage>=max;
    $('#zoom-amount').textContent=(inSeaView()?Math.round(seaScales[seaZoom]*100)+' %':pedestrian?Math.round(walkingZoomWidths[0]/walkingZoomWidths[walkingZoom]*100)+' %':Math.round(referenceZoom()*100)+' %');
    if(inSeaView()){
      seaZoomRange.value=String(seaZoom);
      seaZoomValue.textContent=Math.round(seaScales[seaZoom]*100)+' %';
      zoomButton.textContent='🔍 '+Math.round(seaScales[seaZoom]*100)+'%';
      zoomButton.title='3D-Zoom wechseln';
      zoomButton.setAttribute('aria-label',zoomButton.title);
      zoomButton.setAttribute('aria-pressed',String(seaZoom!==0));return;
    }
    if(pedestrian){
      const label=`Fußgängeransicht · ${walkingZoomWidths[walkingZoom]} Karteneinheiten breit`;
      zoomButton.setAttribute('aria-label',label);zoomButton.title=label;
      zoomButton.setAttribute('aria-pressed',String(walkingZoom!==0));
      zoomButton.textContent=`🔍 ${walkingZoom+1}/${walkingZoomWidths.length}`;
      updateOverviewButton();return;
    }
    const percent=Math.round(referenceZoom()*100);
    const label=zoomMode===0?'Gesamte Karte · Zoom 100 %':'Zoom '+percent+' % · folgt dem Schiff';
    zoomButton.setAttribute('aria-label',label);zoomButton.title=label;
    zoomButton.setAttribute('aria-pressed',String(zoomMode!==0));
    zoomButton.textContent=zoomMode===0?'🔍 Karte':'🔍 '+percent+' %';
    updateOverviewButton();
  }
  function updateCamera(){
    if(headingFollowsShip()||speedRun||marina){if(canvas.style.transform)canvas.style.transform='';return;}
    const factor=localZoomFactor(),halfW=W/(2*factor),halfH=H/(2*factor);
    if(factor<=1.0001){canvas.style.transform='';return;}
    cameraX=ship.x;cameraY=ship.y;
    cameraX=Math.max(halfW,Math.min(W-halfW,cameraX));cameraY=Math.max(halfH,Math.min(H-halfH,cameraY));
    canvas.style.transform='scale('+factor+') translate('+((W/2-cameraX)/W*100)+'%, '+((H/2-cameraY)/H*100)+'%)';
  }
  function harborLight(l){
    const current=activeDaylight();
    return current.dark>.49?'night':current.lamps>.14?'dusk':'day';
  }
  function baseHarborLight(l){
    if(l.light)return l.light;
    if(l.course!==undefined)return 'day';
    const number=l.n+1;
    if([2,10,14,18].includes(number))return 'dusk';
    return [12,16,19,20].includes(number)?'night':'day';
  }

  // Reuse soft halos so the little lamps only need a sprite draw per frame.
  const halos=new Map();
  function harborLamp(x,y,color,radius,phase,shimmer=false){
    if(!halos.has(color)){
      const tile=document.createElement('canvas');
      tile.width=tile.height=64;
      const c=tile.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);
      g.addColorStop(0,color+'90');g.addColorStop(.32,color+'55');
      g.addColorStop(.7,color+'20');g.addColorStop(1,color+'00');
      c.fillStyle=g;c.fillRect(0,0,64,64);halos.set(color,tile);
    }
    const t=anim*.001;
    const strength=activeDaylight().lamps;
    ctx.globalAlpha=strength*(phase===null?1:.79+.21*Math.sin(t*(.8+.45*Math.cos(phase))+phase));
    ctx.drawImage(halos.get(color),x-radius,y-radius,radius*2,radius*2);
    ctx.fillStyle='#e8dbc1';ctx.fillRect(x-.6,y-.6,1.2,1.2);
    if(shimmer){
      ctx.fillStyle=color;
      for(let j=1;j<=9;j++){
        const wave=Math.sin(t*1.9+j*2.7+x);
        ctx.globalAlpha=strength*.25*(1-j/10);
        ctx.fillRect(x-2+wave*2,y+4+j*2.8,5+wave*2,1.3);
      }
    }
    ctx.globalAlpha=1;
  }

  function drawHarborLights(l,houses,light,strength){
    if(strength<=.005)return;
    for(const [x,y] of l.docks){
      Daylight.groundLight(ctx,x-14,y-43,0,85,54,strength*.55);
      Daylight.groundLight(ctx,x+14,y-43,Math.PI,85,54,strength*.55);
    }
    ctx.save();
    ctx.globalCompositeOperation='screen';
    for(const {x,y,damage=0} of houses){
      if(damage>=.7||l.bases.some(b=>b.x===x&&b.y===y&&!b.alive))continue;
      ctx.save();
      if(!l.bases.some(b=>b.x===x&&b.y===y)){
        ctx.translate(x+27,y+9);
        ctx.scale(.68,.68);
        ctx.translate(-x-27,-y-9);
      }
      harborLamp(x+12,y+15,'#ffb148',24,null);
      ctx.globalAlpha=strength;ctx.fillStyle='#ffcf79';
      for(const dx of [9,13])for(const dy of [11,16])ctx.fillRect(x+dx,y+dy,3,4);
      for(let i=0;i<9;i++)harborLamp(x+3+i*6,y+2,i%3?'#ffc365':'#ff9951',8,i%2?null:x+i*2);
      harborLamp(x+45,y+22,'#ffb852',14,x);
      ctx.restore();
    }
    for(const [x,y] of l.docks){
      for(let i=-4;i<=4;i++)harborLamp(x+i*9,y-59,'#ffbf57',10,i%3?null:x+i);
      for(const dx of [-33,-12,12,33])harborLamp(x+dx,y-12,'#ffc471',15,null,light!=='night');
    }
    l.buoys.forEach(([x,y],i)=>harborLamp(x,y-4,i%2?'#64ffd5':'#ff7154',12,null,false));
    for(const b of traffic)if(!['canoe','swimmer'].includes(b.kind))harborLamp(b.x,b.y,'#ffde91',11,null);
    ctx.restore();
  }

  const partyOptions=document.querySelectorAll('[data-deck-party]');
  let deckParty=false;
  try{deckParty=localStorage.getItem('harbor.deckParty')==='1';}catch{}
  for(const control of partyOptions){
    control.checked=deckParty;
    control.addEventListener('change',()=>{
      deckParty=control.checked;
      for(const other of partyOptions)other.checked=deckParty;
      try{localStorage.setItem('harbor.deckParty',deckParty?'1':'0');}catch{}
    });
  }
  function draw(){
    activeBoatHit=null;
    weatherFrameMs=0;
    const weatherDetail=effectiveWeatherQuality();
    Luxury.setPerformance(performanceLevel);
    updateAutoZoom();
    updateCamera();
    perspectiveButton.querySelector('.compass-needle').setAttribute('transform',`rotate(${headingAngle()*180/Math.PI} 20 20)`);
    updateOverviewButton();
    updateSpeedGauge();
    if((!ship.anchor||ship.anchor.hauling||!marina||pedestrian)&&anchored3D){anchored3D=false;anchorRun=null;}
    anchor3dButton.hidden=free3D||!(canAnchor()&&marina&&ship.anchor&&!ship.anchor.hauling);
    anchor3dButton.setAttribute('aria-pressed',String(anchored3D));
    anchorButton.hidden=!canAnchor()||(!ship.anchor&&!anchorReady());
    if(!anchorButton.hidden){
      const label=ship.anchor?.hauling?'⚓ Einholen …':ship.anchor?'⚓ Lichten':'⚓ Ankern';
      if(anchorButton.textContent!==label)anchorButton.textContent=label;
      anchorButton.disabled=!!ship.anchor?.hauling||(!ship.anchor&&!anchorReady());
      anchorButton.setAttribute('aria-pressed',String(!!ship.anchor));
    }
    seaCamera.hidden=!speedRun?.route.sea||!!speedRun?.type.armed;
    view3d.hidden=inSeaView()||!!pedestrian||!anchor3dButton.hidden||mode!=='playing';
    updateCameraWaveButton();
    seaLight.hidden=!inSeaView();
    $('#return-2d').hidden=!inSeaView()&&!(marina?.gates&&islandView!=='2d');
    seaZoomControl.hidden=!inSeaView();
    perspectiveButton.hidden=!!speedRun?.route.sea;
    const vessel=marina?.speedboat??marina?.type??speedRun?.type;
    ship.driverManaged=true;
    ship.driverPresent=!pedestrian&&!transportAnimation&&mode!=='sinking'&&mode!=='sunk';
    ship.deckLayout=marina?Hulls.driverModel(marina.type,marina.speedboat):null;
    if(marina)YachtDealer.celebrate(ship,ship.fuelOwnedId,time);
    ship.deckOccupied=!pedestrian||!!(ship.deckPassengers||ship.socialGuests?.length)||BoatCrew.hasCompanions(ship.deckLayout);
    ship.disco=deckParty&&ship.deckOccupied;
    ship.polish=Math.min(1,Math.max(0,((ship.cleanUntil??0)-time)/8));
    ship.deckMoored=!!(pedestrian||ship.shoreMooring||ship.anchor||marina?.mooring);
    ship.lightPackage=!!vessel&&CaptainProfile.hasExtra(Marinas.lightId(vessel));
    const daylight=activeDaylight(),cloud=marina?.weather?.cloud??0;
    const lightCycle=cloud?{...daylight,warm:daylight.warm*(1-cloud),dark:daylight.dark+(1-daylight.dark)*cloud*.65}:daylight;
    Hulls.frame(canvas,lightCycle,performanceLevel,anim*.001,ship);
    const length=speedRun?.type.length??marina?.speedboat?.length??marina?.originalLength??marina?.type[3]??(level().n>=7?120:level().n>=3?112:78);
    updateOcean();
    Luxury.updatePitch(ship,marina?.type[3]??length,normalTopSpeed(),anim*.001,
      ship.weatherRough,ship.weatherPhase,speedRun||marina?Marinas.dataFor(speedRun?.type??marina.speedboat??marina.type)[0]:12);
    if(ship.bowSoundPending){
      if(mode==='playing'&&soundOn&&!document.hidden)bowSlap(ship.bowSoundPending);
      ship.bowSoundPending=0;
    }
    if((anchored3D||free3D)&&anchorRun&&seaRenderer){
      try{
        if(anchorRun.source!==(marina??speedRun??level())||anchorRun.sourceType!==(marina?.type??speedRun?.type??shipScale))anchorRun=makeFreeSeaRun();
        anchorRun.water=waterField;
        anchorRun.faunaTime=time;
        anchorRun.openSea=openSea();
        anchorRun.crateLid=crateLid;
        anchorRun.weatherCrates=weatherDebrisMap===marina?weatherDebris:[];
        anchorRun.rescuePeople=marina?.gates&&seaRescue?seaRescue.people.map(p=>({...p,...swimmerPosition(p)})):[];
        anchorRun.washing=fuelService?.phase==='fuel'&&fuelService.premium?fuelService.elapsed:null;
        const light=lightCycle.dark>.45?2:lightCycle.dark>.12?1:0;
        const phase=daylight.name==='Nacht'?2:daylight.name==='Abend'?1:0;
        if(seaLight.selectedIndex!==phase)seaLight.selectedIndex=phase;
        anchorRun.weatherQuality=weatherDetail;
        anchorRun.daylight=lightCycle;
        seaRenderer(ctx,anchorRun,ship,anim*.001,9,light,smoothZoom(seaScales[seaZoom]*autoZoomScale,anchorRun),undefined,freeView,bowSlap);
      }catch(error){
        console.error('3D-Ansicht',error);
        free3D=anchored3D=false;anchorRun=null;seaRenderer=null;seaLoading=null;
        updateZoomButton();message('3D konnte nicht angezeigt werden. Die 2D-Ansicht ist wieder aktiv.',5000);
        return;
      }
      if(cloud){ctx.save();ctx.globalAlpha=cloud*.6;ctx.fillStyle='#314152';ctx.fillRect(0,0,W,H);ctx.restore();}
      const weatherBegin=performance.now();
      if(marina?.weather)MallorcaWeather.drawAtmosphere(ctx,marina.weather,W,H,weatherDetail,ship.a,1-activeDaylight().dark);
      weatherFrameMs+=performance.now()-weatherBegin;
      activeBoatHit=anchorRun.hitBoat;
      drawOverview({x:ship.x-240,y:ship.y-150,width:480,height:300},marina?.width??speedRun?.route.width??W,marina?.height??speedRun?.route.height??H);
      drawTransition();
      return;
    }
    if(speedRun){
      const factor=speedMapFactor();
      const width=Math.min(speedRun.route.width,W/factor),height=Math.min(speedRun.route.height,H/factor);
      cameraX=ship.x;cameraY=ship.y;
      const x=Speedboats.clamp(cameraX-width/2,0,speedRun.route.width-width);
      const y=Speedboats.clamp(cameraY-height/2,0,speedRun.route.height-height);
      const view=headingFollowsShip()?rotatedView(width,height):{x,y,width,height};
      headingView=view;
      Luxury.setView(view,deckDetailLevel());
      if(inSeaView()&&seaRenderer&&mode==='playing'){
        speedRun.water=waterField;
        speedRun.faunaTime=time;speedRun.openSea=openSea();
        speedRun.weatherQuality=performanceLevel;
        let fade;
        if(seaDaylightTransition){
          const p=Math.min(1,(performance.now()-seaDaylightTransition.started)/15000);
          fade={to:seaDaylightTransition.to,amount:p*p*(3-2*p)};
          if(p>=1){seaLight.selectedIndex=fade.to;seaDaylightTransition=null;fade=undefined;}
        }
        try{
          seaRenderer(ctx,speedRun,ship,anim*.001,seaCamera.selectedIndex,seaLight.selectedIndex,smoothZoom(seaScales[seaZoom]*autoZoomScale,seaCamera),fade,freeView,bowSlap);
        }catch(error){
          console.error('3D-Ansicht',error);
          seaRenderer=null;seaLoading=null;seaCamera.selectedIndex=0;
          updateZoomButton();message('3D konnte nicht angezeigt werden. Die 2D-Ansicht ist wieder aktiv.',5000);
          return;
        }
        activeBoatHit=speedRun.hitBoat;
      }else speedRun.draw(ctx,ship,view,drawWake,mode==='victory'||mode==='won',drawArmament,mode==='sinking'?Math.min(1,sinkingElapsed/2600):mode==='sunk'?1:0,lightCycle,paintSurface);
      if(speedRun.collection&&mode==='playing'){
        const run=speedRun.collection,ready=run.eligible(ship);
        const max=turboTopSpeed(),speed=Math.max(0,ship.v);
        const x=320,y=508,width=320,height=70,barX=x+16,barY=y+38,barW=width-32;
        const marker=barX+barW*Math.min(1,run.minSpeed(ship)/max);
        const pulse=.5+.5*Math.sin(anim*.008);
        ctx.save();ctx.fillStyle='#082c39e8';ctx.strokeStyle=ready?'#8affb7':'#ffc0a3';ctx.lineWidth=2;
        ctx.beginPath();ctx.roundRect(x,y,width,height,12);ctx.fill();ctx.stroke();
        ctx.font='bold 17px system-ui';ctx.textAlign='left';ctx.fillStyle=ready?'#b8ffd0':'#ffd1bd';
        ctx.fillText(ready?'✦ MÜNZEN SAMMELN':'ZU LANGSAM',x+16,y+25);
        ctx.textAlign='right';ctx.fillStyle='#fff';
        ctx.fillText((speed/normalTopSpeed()*normalSpeedKnots()).toLocaleString('de-DE',{maximumFractionDigits:1})+' kn',x+width-16,y+25);
        ctx.fillStyle='#163e47';ctx.beginPath();ctx.roundRect(barX,barY,barW,16,8);ctx.fill();
        ctx.fillStyle=ready?'#55e89b':'#ed7660';ctx.beginPath();ctx.roundRect(barX,barY,Math.max(0,Math.min(barW,barW*speed/max)),16,8);ctx.fill();
        if(ready){ctx.shadowColor='#8effac';ctx.shadowBlur=8+pulse*10;ctx.strokeStyle='#c2ffdb';ctx.lineWidth=2;ctx.stroke();ctx.shadowBlur=0;}
        ctx.strokeStyle='#fff4a8';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(marker,barY-5);ctx.lineTo(marker,barY+21);ctx.stroke();
        ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff4a8';ctx.fillText('MIN',marker,barY+30);
        ctx.restore();
      }
      drawOverview(view,speedRun.route.width,speedRun.route.height);
      if(mode==='victory')Marinas.firework(ctx,{x:480,y:235,age:victoryTime/1000});
      return;
    }
    if(marina){
      if(marina.name!=='Mallorca'&&!marina.practice)drawClassicWater();
      const islandOverview=marina.name==='Mallorca'&&zoomMode===0;
      const magnification=marinaMagnification();
      const viewW=marina.width/magnification,viewH=marina.height/magnification;
      cameraX=pedestrian?.x??ship.x;cameraY=pedestrian?.y??ship.y;
      const wrapView=marina.endless&&marina.practice;
      const left=wrapView?cameraX-viewW/2:Speedboats.clamp(cameraX-viewW/2,0,marina.width-viewW);
      const top=wrapView?cameraY-viewH/2:Speedboats.clamp(cameraY-viewH/2,0,marina.height-viewH);
      const useHeading=headingFollowsShip();
      const view=useHeading?rotatedView(viewW,viewH):{x:left,y:top,width:viewW,height:viewH};
      headingView=view;
      Luxury.setView(view,deckDetailLevel());
      if(useHeading){
        applyHeadingTransform(ctx,view);
        if(!marina.endless)MapEdges.outside(ctx,view,marina.width,marina.height,marina.exterior);
      }
      else {ctx.save();ctx.scale(W/viewW,H/viewH);ctx.translate(-left,-top);}
      // Mallorca redraws the water with its chart, so paint wakes on top of it.
      if(marina.name!=='Mallorca'&&!marina.practice){if(!performanceLevel)Luxury.waterMotion(ctx,view,anim*.001);drawWake();}
      const renderIsland=marina.gates&&islandView!=='2d'&&islandRenderer;
      const opacity=passageOpacity();
      let spatial=false;
      const drawModels=renderIsland?()=>{
        try{
          renderIsland(ctx,marina,ship,view,performanceLevel,opacity,islandView,lightCycle);
          activeBoatHit=marina.hitBoat;spatial=true;
        }catch(error){islandFallback(error);}
        return spatial;
      }:null;
      marina.draw(ctx,ship,time,!pedestrian&&(!zoomMode||islandOverview),drawWake,view,performanceLevel,opacity,drawModels,waterField);
      drawFuelStations();
      for(const mark of ship.scars??[]){
        const age=time-mark.at;
        if(!mark.burning||age<0||age>=5)continue;
        const x=ship.x+mark.x*Math.cos(ship.a)-mark.y*Math.sin(ship.a);
        const y=ship.y+mark.x*Math.sin(ship.a)+mark.y*Math.cos(ship.a);
        const heat=1-age/5;
        ctx.save();ctx.translate(x,y);ctx.globalAlpha=heat;
        ctx.fillStyle='#ed5421';ctx.beginPath();ctx.moveTo(-5,3);ctx.quadraticCurveTo(-9,-5,0,-16-3*Math.sin(anim*.02));ctx.quadraticCurveTo(9,-5,5,3);ctx.fill();
        ctx.fillStyle='#ffd35b';ctx.beginPath();ctx.moveTo(-3,3);ctx.quadraticCurveTo(-4,-2,0,-9);ctx.quadraticCurveTo(4,-2,3,3);ctx.fill();ctx.restore();
      }
      if(!pedestrian)drawArmament();
      if(useHeading&&!marina.endless)MapEdges.boundary(ctx,view,marina.width,marina.height);
      Daylight.shade(ctx,view,lightCycle,pedestrian||marina.mooring?null:ship,marina.type[3],Marinas.headlightQuality(marina.speedboat??marina.type));
      Hulls.illuminate(ctx);
      marina.drawLighting?.(ctx,time,lightCycle,islandOverview||!zoomMode,performanceLevel);
      for(const boat of marina.traffic){
        const length=boat.drawType?.[3]??boat.type?.[3]??boat.speedboat?.length??45;
        if(!Luxury.visible(boat.x,boat.y,length)){boat.visit?.draw(ctx,time);continue;}
        if(boat.ownedId){
          YachtDealer.celebrate(boat,boat.ownedId,time);
          boat.polish=Math.min(1,Math.max(0,((boat.cleanUntil??0)-time)/8));
          YachtDealer.highlight(ctx,boat,length,time);
        }
        const parked=!!boat.fueling||!!marina.available?.(boat);
        boat.deckOccupied=!parked||!!boat.fueling||!!boat.visit?.aboard;
        const activity=parked&&boat.visit?boat.visit.light*Math.max(0,Math.min(1,(lightCycle.lamps-.3)/.35)):0;
        const model=boat.drawType??boat.type;
        const outline=boat.speedboat?Speedboats.hull(boat.speedboat):Marinas.hullFor(model);
        boat.portBeam??=2*Math.max(...outline.map(p=>Math.abs(p[1])));
        const paint=()=>boat.speedboat?Speedboats.drawBoat(ctx,boat,boat.speedboat,boat.lift??0):marina.paintTrafficBoat?marina.paintTrafficBoat(ctx,boat,performanceLevel):Marinas.boat(ctx,boat,model);
        Daylight.boat(ctx,boat,length,lightCycle,parked,1,activity,!spatial&&performanceLevel<2?paint:undefined,outline,performanceLevel);
        if(!spatial&&performanceLevel<3)Marinas.markings(ctx,boat,outline,lightCycle);
        if(boat.damage>0){
          ctx.save();ctx.translate(boat.x,boat.y);ctx.rotate(boat.a);
          const beam=Math.max(...outline.map(p=>Math.abs(p[1])));
          ctx.strokeStyle='#513736';ctx.globalAlpha=Math.min(.9,.25+boat.damage);ctx.lineWidth=1.5;
          ctx.beginPath();ctx.moveTo(-length*.27,beam*.88);ctx.lineTo(length*.13,beam*.82);ctx.stroke();ctx.restore();
        }
        if(boat.visit)boat.visit.draw(ctx,time);
      }
      const paintShip=()=>{
        if(marina.speedboat){
          ctx.save();ctx.translate(ship.x,ship.y);ctx.scale(marina.type[3]/marina.speedboat.length,marina.type[3]/marina.speedboat.length);
          Speedboats.drawBoat(ctx,{...ship,x:0,y:0,crewOwner:ship},marina.speedboat,ship.lift??0);ctx.restore();
        }else Marinas.boat(ctx,ship,marina.type);
      };
      ctx.save();ctx.globalAlpha*=opacity;
      Daylight.boat(ctx,ship,marina.type[3],lightCycle,ship.deckMoored,pedestrian?Math.max(0,Math.min(1,1-(performance.now()-pedestrian.leftAt-3000)/700)):1,0,spatial?undefined:paintShip,marina.hull(),performanceLevel,Marinas.headlightQuality(marina.speedboat??marina.type));
      YachtDealer.highlight(ctx,ship,marina.type[3],time);
      if(ship.polish&&!spatial&&Hulls.style!=='enthusiast')drawCleanHull();
      BoatCrew.atAnchor(ctx,ship,marina.type[3]);
      ctx.restore();
      Harbour.draw(ctx,marina,ship,lightCycle,time,performanceLevel);
      drawSocialGuests();
      if(transportAnimation){
        BoatCrew.drawTransfer(ctx,transportAnimation,time);
      }else if(pedestrian)drawWalker();
      if(!spatial||ship.deckPassengers||ship.passengerTransfer)BoatCrew.passengers(ctx,ship,marina.type[3],time);
      if(ship.rescuedGuests&&!pedestrian)ship.rescuedGuests.slice(-3).forEach((p,i)=>{
        const u=-marina.type[3]*(.28-i*.1);
        BoatCrew.guest(ctx,ship.x+u*Math.cos(ship.a),ship.y+u*Math.sin(ship.a),ship.a,time,p.id+44,'look',3.3);
      });
      if(marina.weather&&!ship.anchor&&!pedestrian&&!islandOverview){
        const weatherBegin=performance.now();
        MallorcaWeather.drawSpray(ctx,marina.weather,ship,marina.type[3],Math.abs(ship.v)/normalTopSpeed(),weatherDetail);
        weatherFrameMs+=performance.now()-weatherBegin;
      }
      drawMallorcaJob(ctx);
      if(lightCycle.dark<.5&&mode==='playing')Wildlife.birds(ctx,view,time,performanceLevel);
      ctx.restore();
      if(marina.weather){
        const weatherBegin=performance.now();
        MallorcaWeather.drawAtmosphere(ctx,marina.weather,W,H,weatherDetail,view.angle??0,1-lightCycle.dark);
        weatherFrameMs+=performance.now()-weatherBegin;
      }
      drawOverview(view,marina.width,marina.height);
      drawTransition();return;
    }
    Luxury.setView(null);
    const useHeading=headingFollowsShip();
    if(useHeading){
      const factor=localZoomFactor(),view=rotatedView(W/factor,H/factor);
      applyHeadingTransform(ctx,view);
      const shores=level().shores;
      const bank=(x,side)=>{
        const points=shores[side<0?0:1].points;
        const px=Speedboats.clamp(x,0,W),i=Math.min(points.length-2,Math.floor(px/8));
        const y=points[i][1]+(points[i+1][1]-points[i][1])*(px/8-i);
        return y+Math.sin((x-px)*.018)*12;
      };
      MapEdges.outside(ctx,view,W,H,{bank,land:'#8d9f72',water:'#26727b'});
      drawOverview(view,W,H);
    }else headingView=null;
    drawWater();
    const l=level(),light=harborLight(l);
    if(localZoomFactor()>1.0001&&!useHeading){
      const factor=localZoomFactor();
      drawOverview({x:cameraX-W/2/factor,y:cameraY-H/2/factor,width:W/factor,height:H/factor},W,H);
    }
    drawTraffic();l.docks.forEach((d,i)=>{const target=mode!=='victory'&&!lostPassengers.length&&(l.freight?freightDockActive(i):routeStage===0?i===0:l.via?(routeStage===1?i===1:i===2):i===1),label=l.freight?freightDockLabel(i):i===0?'ABHOLEN':l.via&&i===1?'STOPP B':l.via?'ZIEL C':'ZIEL';drawDock(d[0],d[1],target,label);});l.buoys.forEach(([x,y],i)=>drawBuoy(x,y,i));l.rocks.forEach(r=>drawRock(...r));
    drawCharges();
    drawLandScars(ctx,l);
    if(l.lock)drawLock(ctx,l.lock,ship,anim);
    for(const h of l.houses){
      const base=l.bases.find(b=>b.x===h.x&&b.y===h.y);
      const damage=Math.max(h.damage??0,base?1-base.hp/2:0);
      if(damage<1){
        ctx.save();
        if(!base){
          ctx.translate(h.x+27,h.y+9);
          ctx.scale(.68,.68);
          ctx.translate(-h.x-27,-h.y-9);
        }
        if(!base&&h===l.houses[2])drawBarn(ctx,h.x,h.y,light!=='day');
        else drawBuilding(h.x,h.y,h.color,base);
        ctx.restore();
      }
      if(damage>0)drawLandRubble(ctx,h.x+27,h.y+9,26,19,damage);
    }
    drawVillage(ctx,l,ship,traffic,anim,light,time,fleeingPosition,mode==='victory'||anim<landCheerUntil);
    drawCoastLife(ctx,l,light,time,anim);
    drawLandFires(ctx,l,time,anim);
    for(const enemy of enemies)if(enemy.alive||time-enemy.sunkAt<2.6)drawEnemy(enemy);if(!l.freight&&routeStage===0&&!boarding){for(let i=0;i<l.count;i++){const [x,y]=personPosition(l.pickup,i);drawShorePerson(x,y,i);}}
    drawAim();drawPorts(ship);drawShip();drawPassengers();drawRepairCrew();if(time<(ship.panicUntil||0)&&(passengerCount||freightOnboard().some(item=>item.person))){ctx.save();ctx.font="bold 12px system-ui";ctx.textAlign="center";ctx.fillStyle="#fff2bd";ctx.strokeStyle="#17313a";ctx.lineWidth=3;const cry="Hilfe!";ctx.strokeText(cry,ship.x,ship.y-42);ctx.fillText(cry,ship.x,ship.y-42);ctx.restore();}drawDockGuide();drawRescue();drawCombat();drawWildlife();Daylight.shade(ctx,headingView??{x:0,y:0,width:W,height:H},lightCycle,ship,length*effectiveShipScale(),Marinas.headlightQuality(level().n>=7?['assault']:level().n>=3?['patrol']:['taxi']));Hulls.illuminate(ctx);drawHarborLights(l,l.houses,light,lightCycle.lamps);for(const vessel of traffic)if(!['canoe','swimmer'].includes(vessel.kind))Daylight.boat(ctx,vessel,45,lightCycle);for(const enemy of enemies)if(enemy.alive)Daylight.boat(ctx,enemy,110,lightCycle);Daylight.boat(ctx,ship,length*effectiveShipScale(),lightCycle,false,1,0,()=>drawShip(),localHull(),performanceLevel,Marinas.headlightQuality(level().n>=7?['assault']:level().n>=3?['patrol']:['taxi']));drawHighlights();if(useHeading){MapEdges.boundary(ctx,headingView,W,H);drawTimers();ctx.restore();}if(mode==='victory')drawVictory();drawTransition();if(!useHeading)drawTimers();
  }
  let readyAt=0,pendingWeapon=null,pendingSalvo=null,victoryTime=0,landCheerUntil=0;
  function doubleWeapon(name){return weaponAvailable(name)&&CaptainProfile.hasExtra(name==='cannon'?'doubleCannon':'doubleTorpedo');}
  function armedPort(){if(pedestrian)return false;return !!marina?.speedboat?.armed||!!speedRun?.type.armed||!!marina&&['patrol','assault'].includes(marina.type[0]);}
  function weaponAvailable(name){
    if(marina||speedRun)return armedPort()&&(name==='cannon'||(speedRun?.type.armed??marina?.speedboat?.armed??marina?.type[0])==='assault');
    return !speedRun&&level().n>=(name==='cannon'?4:7);
  }
  function selectWeapon(name,special=false){
    const unlock=name==='cannon'?4:7;
    if(mode!=='playing'||boarding||transition||fireHeld||time<readyAt||pendingWeapon||!weaponAvailable(name))return;
    if(name===weaponMode&&special===weaponSpecial)return;
    if(special&&!specialAmmo[name])return;
    const duration=name===weaponMode?1:3;
    pendingSalvo=null;
    pendingWeapon={name,special,duration};
    readyAt=time+duration;
    updateHud();
  }
  function cycleWeapon(){
    if(!weaponAvailable('torpedo')){
      if(weaponAvailable('cannon')&&(specialAmmo.cannon||weaponSpecial))selectWeapon('cannon',!weaponSpecial);
      else message('Torpedos gibt es ab Level 8.');
      return;
    }
    selectWeapon(weaponMode==='cannon'?'torpedo':'cannon');
  }
  for(const name of ['cannon','torpedo'])for(const special of [false,true]){
    const button=$('#pick-'+name+(special?'-special':''));
    button.addEventListener('click',e=>{selectWeapon(name,special);e.currentTarget.blur();});
  }
  function completeSwitch(){
    weaponMode=pendingWeapon.name;weaponSpecial=pendingWeapon.special;
    pendingWeapon=null;
    aimVisibleUntil=time*1000+1450;
    if(weaponMode==='torpedo'){
      if(ammoCount('torpedo')>0)sonar();
    }else tone(540,.1);
  }
  function weaponHud(){
    for(const name of ['cannon','torpedo'])for(const special of [false,true]){
      const button=$('#pick-'+name+(special?'-special':''));
      const unlock=name==='cannon'?5:8,locked=!weaponAvailable(name);
      const selected=name===weaponMode&&special===weaponSpecial;
      const count=ammoCount(name,special);
      button.hidden=special&&!count&&!selected;
      button.disabled=locked||time<readyAt||mode!=='playing'||!!boarding||fireHeld||(special&&!count);
      button.setAttribute('aria-pressed',String(!locked&&selected));
      button.querySelector('b').textContent=locked?'Lv. '+unlock:!special&&name==='cannon'&&ship.refillAt?Math.ceil(ship.refillAt-time)+' s':count;
    }
    const wait=Math.max(0,readyAt-time);
    const second=!!pendingSalvo&&pendingSalvo.ship===ship&&pendingSalvo.world===(marina??speedRun??level())&&pendingSalvo.name===weaponMode&&!weaponSpecial;
    $('#weapon-clock').textContent=wait?(pendingWeapon?'Wechsel ':second?'2. Schuss in ':'Laden ')+(Math.ceil(wait*10)/10).toFixed(1).replace('.',',')+' s':
      !weaponAvailable('cannon')?'Ab Level 5':fireHeld?'Schusskraft':ammoCount(weaponMode)?(second?'2. Schuss bereit':!weaponSpecial&&doubleWeapon(weaponMode)&&ammoCount(weaponMode)>=2?'2 geladen':'Bereit'):'Leer';
  }

  function coast(dt,drag){
    const c=Math.cos(ship.a),s=Math.sin(ship.a),step=dt*.057;
    moveHull((c*ship.v-s*ship.sway)*step,(s*ship.v+c*ship.sway)*step,step);
    const decay=Math.exp(-dt/drag);
    ship.v*=decay;ship.sway*=decay;
    updateWake(dt);
  }
  function drawVictory(){
    Marinas.firework(ctx,{x:ship.x,y:ship.y,age:victoryTime/1000});
    const t=victoryTime/2100;
    ctx.save();
    ctx.globalAlpha=Math.min(1,t*7,(1-t)*5);
    ctx.translate(ship.x,ship.y);
    for(let i=0;i<80;i++){
      const a=i*2.4,r=(1-(1-t)**3)*(48+i%7*13);
      ctx.save();
      ctx.translate(Math.cos(a)*r,Math.sin(a)*r-66*t+100*t*t);
      ctx.rotate(a+t*9);
      ctx.fillStyle=['#ffe39a','#f7fff0','#65efd6','#ff9273'][i%4];
      ctx.fillRect(-2,-4,4,8);ctx.restore();
    }
    ctx.restore();
    ctx.save();
    ctx.globalAlpha=Math.min(1,t*6,(1-t)*5);
    rounded(W/2-132,52,264,62,20,'#10353def');
    ctx.textAlign='center';ctx.font='bold 19px system-ui';ctx.fillStyle='#ffeaac';
    ctx.fillText('★  Ziel erreicht!  ★',W/2,77);
    ctx.font='bold 14px system-ui';ctx.fillText(speedRun?.timeTrial?'Bestzeit wird ausgewertet':('+'+coinReward()+' Goldmünzen'),W/2,99);
    ctx.restore();
  }
  function aimBy(delta){if(!weaponAvailable('cannon'))return;weaponAngle+=delta;aimVisibleUntil=time*1000+1450;updateHud();}
  function beginFire(){if(transition||pendingWeapon||time<readyAt||mode!=='playing'||boarding||!weaponAvailable('cannon'))return;if(weaponMode==='torpedo'){fireWeapon(0);return;}if(ammoCount("cannon")<1){message(weaponSpecial?'Keine Panzergranaten mehr. Wähle die normale Kanone.':'Magazin leer – Nachschub unterwegs.');return;}if(!fireHeld){fireHeld=true;chargingAt=time*1000;tone(170,.08,'sine',.018,240);}}
  function releaseFire(){if(!fireHeld)return;const power=Math.min(1,(time*1000-chargingAt)/1800);fireHeld=false;chargingAt=0;if(mode==='playing')fireWeapon(power);}
  function fireWeapon(power){
    const name=weaponMode;
    if(!weaponAvailable(name)||boarding||pendingWeapon||time<readyAt)return;
    const available=ammoCount(name);
    if(available<1){message(weaponSpecial?'Spezialmunition leer.':'Magazin leer.');return;}
    const special=weaponSpecial,world=marina??speedRun??level();
    const second=!special&&pendingSalvo?.ship===ship&&pendingSalvo.world===world&&pendingSalvo.name===name;
    const first=!special&&!second&&doubleWeapon(name)&&available>=2;
    const tube=second?5:first?-5:0;
    if(special)takeSpecial(name);
    else{
      ship[name]--;
      if(name==='cannon'&&!ship.cannon)ship.refillAt=time+10;
    }
    const angle=weaponAngle;
    if(name==='cannon'){
      fireCannonRecoil(ship,angle);
      launchCannon(trajectory(power,angle,tube),power,false,special);
    }else launchTorpedo(ship,angle,special,tube);
    if(first){
      pendingSalvo={ship,world,name};
      readyAt=time+1;
      message(name==='cannon'?'Erster Kanonenschuss · Zweiter Schuss in 1 s':'Erster Torpedo · Zweiter Torpedo in 1 s');
    }else{
      pendingSalvo=null;
      readyAt=time+3;
      message(second?(name==='cannon'?'Zweiter Kanonenschuss abgefeuert!':'Zweiter Torpedo läuft!'):name==='cannon'?'Kanone abgefeuert · Kraft '+Math.round(power*100)+'%':'Torpedo läuft!');
    }
    updateHud();
  }
  function launchCannon({x,y,dx,dy,range},power,hostile=false,special=false){
    const speed=(370+power*250)*.7*.6*.7;
    projectiles.push({kind:'cannon',hostile,special,x,y,vx:dx*speed,vy:dy*speed,travel:0,range,power});
    jingle('cannon');
  }
  const torpedoOpening=420,torpedoEjection=1260,torpedoClosing=420;
  const torpedoReleased=torpedoOpening+torpedoEjection;

  function portAt(boat,angle,index=null){
    const pose=cannonPose(boat),c=Math.cos(pose.a),s=Math.sin(pose.a);
    const shape=boat===ship?localHull():patrolShapes[boat.type],roll=boat===ship?(ship.roll||0):0;
    const hull=shape.map(([x,y])=>{
      const offset=y*(1-.08*Math.abs(roll))+x*roll*.027+(boat===ship?effectiveShipScale()*roll*2.4:0);
      return [pose.x+x*c-offset*s,pose.y+x*s+offset*c];
    });
    let best=null,bestScore=-Infinity;
    for(let i=0;i<hull.length;i++){
      if(index!==null&&i!==index)continue;
      const [x,y]=hull[i],[u,v]=hull[(i+1)%hull.length];
      const length=Math.hypot(u-x,v-y);
      if(length<.1)continue;
      const tx=(u-x)/length,ty=(v-y)/length;
      const px=(x+u)/2,py=(y+v)/2;
      let nx=-ty,ny=tx;
      if(nx*(px-boat.x)+ny*(py-boat.y)<0){nx=-nx;ny=-ny;}
      const normal=Math.atan2(ny,nx);
      // Favour a straight part of the actual hull pointing toward the target.
      const score=Math.cos(angle-normal)+.12*Math.min(1,length/18);
      if(score>bestScore){
        bestScore=score;
        best={x:px,y:py,normal,index:i,length};
      }
    }
    return best;
  }

  function drawPorts(boat){
    const hatch=boat.hatch;
    if(!hatch&&(boat===ship?!weaponAvailable("torpedo"):level().n<13))return;
    const age=hatch?(time-hatch.at)*1000:Infinity;
    const active=age>=0&&age<torpedoReleased+torpedoClosing;
    const size=hatch?.size??(level().n>=14?1.04:.77);
    const bearing=boat===ship?ship.a:boat.angle??Math.sin(boat.phase)*.28;
    const ports=new Map();
    for(let i=0;i<8;i++){
      const port=portAt(boat,bearing+i*Math.PI/4);
      ports.set(port.index,port);
    }
    if(active)ports.set(hatch.index,portAt(boat,0,hatch.index));
    for(const port of ports.values()){
      const open=active&&port.index===hatch.index?Math.max(0,Math.min(1,age/torpedoOpening,(torpedoReleased+torpedoClosing-age)/torpedoClosing)):0;
      const eased=open*open*(3-2*open),halfWidth=Math.min(port.length/2,7*size);
      const length=8*size,depth=2.2*size+length*eased;
      ctx.save();ctx.translate(port.x,port.y);ctx.rotate(port.normal);
      // Draw the submerged hardware outside the deck silhouette, with 60% water coverage.
      ctx.globalAlpha=.4;
      ctx.fillStyle='#183f4a';ctx.beginPath();
      ctx.roundRect(-.5,-halfWidth,depth+1,2*halfWidth,1.3);ctx.fill();
      const hinge=depth*eased*.65;
      const cover=ctx.createLinearGradient(hinge,0,Math.max(hinge+.1,depth),0);
      cover.addColorStop(0,'#536f78');cover.addColorStop(.4,'#bad0c5');cover.addColorStop(1,'#426b74');
      ctx.fillStyle=cover;ctx.beginPath();ctx.moveTo(hinge,-halfWidth+.5);
      ctx.lineTo(depth,-halfWidth*.8);ctx.lineTo(depth,halfWidth*.8);ctx.lineTo(hinge,halfWidth-.5);ctx.closePath();ctx.fill();
      ctx.strokeStyle='#c9e6d9';ctx.lineWidth=.9;
      ctx.beginPath();ctx.moveTo(depth,-halfWidth*.8);ctx.lineTo(depth,halfWidth*.8);ctx.stroke();
      if(boat===ship&&doubleWeapon('torpedo')){ctx.strokeStyle='#31484f';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(hinge,0);ctx.lineTo(depth,0);ctx.stroke();}
      if(eased>.05){
        ctx.globalAlpha=.24*eased;ctx.strokeStyle='#d5fff3';ctx.beginPath();
        ctx.ellipse(depth*.8,0,length*.75,halfWidth+2,0,-1.3,1.3);ctx.stroke();
      }
      ctx.restore();
    }
  }

  function torpedoExit(p,port){
    const incidence=Math.min(1,Math.max(.35,Math.cos(Math.atan2(p.vy,p.vx)-port.normal)));
    return (46+8*Math.sqrt(1-incidence*incidence)/incidence)*p.size;
  }
  function positionTorpedo(p){
    const boat=p.launcher,bearing=boat===ship?ship.a:boat.angle??Math.sin(boat.phase)*.28;
    const angle=bearing+p.launchAngle;
    p.vx=Math.cos(angle)*p.speed;p.vy=Math.sin(angle)*p.speed;
    const port=portAt(boat,angle,p.portIndex);
    const progress=Math.min(1,Math.max(0,(p.age-torpedoOpening)/torpedoEjection));
    const extension=progress*torpedoExit(p,port);
    p.x=port.x+Math.cos(angle)*(extension-21*p.size)-Math.sin(angle)*(p.tube??0);
    p.y=port.y+Math.sin(angle)*(extension-21*p.size)+Math.cos(angle)*(p.tube??0);
    return port;
  }
  function launchTorpedo(launcher,angle,special=false,tube=0){
    const hostile=launcher!==ship,port=portAt(launcher,angle);
    const bearing=hostile?(launcher.angle??Math.sin(launcher.phase)*.28):launcher.a;
    const heavy=level().n>=14,speed=(heavy?209:175)*.7*(special?1.45:1),size=heavy?1.04:.77;
    const p={kind:'torpedo',launcher,hostile,special,x:port.x,y:port.y,
      portIndex:port.index,launchAngle:angle-bearing,tube,speed,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
      travel:0,range:(heavy?650:520)*(special?1.35:1),power:heavy?1.4:1,age:0,size,spin:0,rpm:0,
      nextBubble:torpedoReleased+700+Math.random()*1800};
    launcher.hatch={index:port.index,at:time,size};
    positionTorpedo(p);
    projectiles.push(p);
    if(soundOn&&enableAudio())torpedoIgnition(p);
  }
  const torpedoVoices=new Map();
  function torpedoDistance(p){
    return 1/(1+Math.hypot(ship.x-p.x,ship.y-p.y)/220);
  }
  function torpedoIgnition(p){
    const bus=audio.createGain();bus.gain.value=torpedoDistance(p)*.75;bus.connect(soundBus);
    // Metallic tube release, compressed water and accelerating underwater propulsion.
    voice(112,.32,'triangle',.13,42,0,bus);
    spray(1900,.18,.17,.025,bus);
    voice(380,.23,'triangle',.055,135,.04,bus);
    spray(480,.62,.20,.32,bus);
    voice(52,1.25,'triangle',.095,155,.42,bus);
    spray(1050,1.35,.17,.43,bus);
    setTimeout(()=>bus.disconnect(),2100);
  }
  function createTorpedoVoice(){
    const bus=audio.createGain(),filter=audio.createBiquadFilter(),noise=audio.createBufferSource();
    const rotor=audio.createOscillator(),rotorGain=audio.createGain(),whine=audio.createOscillator(),whineGain=audio.createGain();
    bus.gain.value=0;bus.connect(soundBus);
    noise.buffer=waves;noise.loop=true;filter.type='lowpass';filter.frequency.value=650;filter.Q.value=.75;
    noise.connect(filter).connect(bus);
    rotor.type='triangle';rotor.frequency.value=55;rotorGain.gain.value=.38;rotor.connect(rotorGain).connect(bus);
    whine.type='sine';whine.frequency.value=169;whineGain.gain.value=.17;whine.connect(whineGain).connect(bus);
    noise.start();rotor.start();whine.start();
    return {bus,filter,noise,rotor,whine};
  }
  function torpedoSounds(){
    const now=audio.currentTime,active=soundOn&&mode==='playing'&&!document.hidden&&!guide.open&&!transition;
    const flying=active?projectiles.filter(p=>p.kind==='torpedo'&&!p.dead&&p.age>=torpedoOpening):[];
    for(const [p,v] of torpedoVoices){
      if(flying.includes(p))continue;
      v.bus.gain.setTargetAtTime(0,now,.035);
      for(const source of [v.noise,v.rotor,v.whine])source.stop(now+.23);
      setTimeout(()=>v.bus.disconnect(),250);torpedoVoices.delete(p);
    }
    for(const p of flying){
      let v=torpedoVoices.get(p);
      if(!v){v=createTorpedoVoice();torpedoVoices.set(p,v);}
      const rpm=Math.max(.12,p.rpm||Math.min(.35,(p.age-torpedoOpening)/torpedoEjection*.35));
      const motor=(p.special?1.2:1)*(41+105*rpm);
      v.rotor.frequency.setTargetAtTime(motor,now,.075);
      v.whine.frequency.setTargetAtTime(motor*3.07,now,.09);
      v.filter.frequency.setTargetAtTime(360+1300*rpm,now,.1);
      v.noise.playbackRate.setTargetAtTime(.68+.55*rpm,now,.1);
      v.bus.gain.setTargetAtTime((.07+.15*rpm)*torpedoDistance(p),now,.08);
    }
  }
  function torpedoExplosion(x,y,power){
    if(!soundOn||!enableAudio())return;
    const bus=audio.createGain(),limiter=audio.createDynamicsCompressor();
    bus.gain.value=Math.min(1,.75+power*.18)*torpedoDistance({x,y});
    limiter.threshold.value=-12;limiter.knee.value=9;limiter.ratio.value=8;
    limiter.attack.value=.003;limiter.release.value=.24;
    bus.connect(limiter).connect(soundBus);
    // A sharp pressure front, low-frequency hull impact, then a long foaming water tail.
    spray(2700,.16,.52,0,bus);spray(850,.46,.58,.008,bus);
    voice(94,.58,'triangle',.38,29,0,bus);
    voice(54,1.05,'sine',.34,25,.03,bus);
    spray(225,1.42,.48,.025,bus);
    spray(3650,.72,.28,.09,bus);spray(780,1.65,.24,.18,bus);
    setTimeout(()=>{bus.disconnect();limiter.disconnect();},2200);
  }
  const torpedoBubble=new Audio('./torpedo-bubbles.wav');
  function playTorpedoBubble(p){
    if(!soundOn||document.hidden||!vehicleSoundVisible(p)||!torpedoBubble.paused)return;
    const distance=Math.hypot(ship.x-p.x,ship.y-p.y);
    torpedoBubble.volume=soundVolume*.13/(1+distance/150);
    torpedoBubble.currentTime=0;
    torpedoBubble.play().catch(()=>{});
  }
  function blast(x,y,kind='blast',power=1,shot=null){effects.push({x,y,kind,life:kind==='debris'?1500:700,power});if(kind==='blast'&&shot?.kind==='torpedo')torpedoExplosion(x,y,power);else jingle(kind==='splash'?'splash':'impact');}
  function hitBuilding(base,shot){
    if(!base.alive)return;
    const house=level().houses.find(h=>h.x===base.x&&h.y===base.y);
    if(house)house.smokeUntil=Math.max(house.smokeUntil??0,time+18);
    base.hp=Math.max(0,base.hp-(shot.kind==='torpedo'||shot.power>=.68?2:1));
    if(base.hp<=0){
      base.alive=false;
      effects.push({x:base.x+27,y:base.y+8,kind:'debris',life:1600,power:1});
      if(!shot.hostile){changeScore(250);message('Feindliches Gebäude zerstört · +250 Punkte');}
    }else if(!shot.hostile){changeScore(40);message('Gebäude getroffen · noch ein Treffer!');}
    updateHud();
  }
  function cannonLandImpact(p,x,y){
    const l=level(),targets=landTargets(l);
    if(!onLand(l,x,y)&&!targets.some(t=>targetDistance(t,x,y)<=3))return false;
    const radius=30+32*p.power;
    const impact={x,y,radius,at:time,dangerUntil:time+12};
    l.landImpacts.push(impact);
    if(l.landImpacts.length>48)l.landImpacts.shift();
    blast(x,y,'blast',1.25+p.power*.85);
    effects.push({x,y,kind:'debris',life:1600,power:1+p.power*.6});
    for(const t of targets){
      const {object,base}=t,d=targetDistance(t,x,y);
      if(d>=radius||object.damage>=1||(base&&!base.alive))continue;
      const direct=d<=4;
      const damage=direct?.65+.75*p.power:(.35+.4*p.power)*(1-d/radius);
      const previous=object.damage??0;
      object.smokeUntil=time+18;
      object.damage=Math.min(1,previous+damage);
      if(base&&base.alive&&(damage>=.28||object.damage>=1)){
        hitBuilding(base,{...p,power:object.damage>=1?.68:0});
        object.damage=Math.max(object.damage,1-base.hp/2);
      }
      if(object.damage>=1&&previous<1)object.destroyedAt=time;
      const flammable=object.kind!==3;
      if(flammable&&Math.random()<(direct?.38+.3*p.power:.18*damage)){
        object.burnUntil=Math.max(object.burnUntil??0,time+16+Math.random()*14);
        object.smokeUntil=object.burnUntil+20;
        impact.dangerUntil=Math.max(impact.dangerUntil,object.burnUntil+2);
      }
    }
    return true;
  }
  // Both hull types have two health units. Measure the blast from the nearest edge.
  function hullDistance(hull,x,y){
    let best=Infinity;
    for(let i=0;i<hull.length;i++){
      const [a,b]=hull[i],[c,d]=hull[(i+1)%hull.length],dx=c-a,dy=d-b;
      const u=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));
      best=Math.min(best,Math.hypot(x-a-u*dx,y-b-u*dy));
    }
    return best;
  }
  function directDamage(p,boat,hull,x,y){
    if(p.kind==='cannon'){
      // A landing inside the hull is a full hit. The outer four pixels graze it.
      const centreHit=contact([[x-1,y-1],[x+1,y-1],[x+1,y+1],[x-1,y+1]],hull);
      return (centreHit ? .5 : .25)*(p.special?1.6:1);
    }
    // A torpedo touches the hull nose first. Use its course to detect glancing hits.
    const across=([a,b])=>(a-boat.x)*p.vy-(b-boat.y)*p.vx;
    const offset=across([x,y]),extent=Math.max(...hull.map(q=>Math.abs(across(q))));
    const quality=Math.min(1,Math.max(0,(1-Math.abs(offset)/extent)*3));
    return .4+.4*quality;
  }
  const reactions={cheer:new Audio('./cheer.wav'),panic:new Audio('./panic.wav')};
  function react(kind){
    if(!passengerCount&&!freightOnboard().some(item=>item.person))return;
    if(!soundOn)return;
    for(const clip of Object.values(reactions))clip.pause();
    const clip=reactions[kind];
    clip.currentTime=0;clip.volume=.38*soundVolume;clip.play().catch(()=>{});
  }
  function weaponHit(boat,point,amount,credit){
    if(boat===ship){
      if(mode!=='playing')return;
      navigator.vibrate?.([90,45,130]);
      hurt(ship,amount,point);jingle('hit');
      effects.push({x:ship.x,y:ship.y,kind:'hit',life:480,power:1});
      if(ship.energy)message('Getroffen · '+Math.round((2-ship.energy)*50)+' % Rumpfschaden');
    }else{
      const wasStopped=boat.targeting>0||Math.hypot(boat.v,boat.sway)<.15;
      hurt(boat,amount,point);
      if(boat.alive&&wasStopped){
        boat.targeting=0;
        boat.hitEscapeUntil=time+4;
        boat.hitEscapeAngle=Math.atan2(boat.y-ship.y,boat.x-ship.x);
        boat.shotClock=Math.max(boat.shotClock,4000);
      }
      if(credit){
        ship.cheerUntil=time+2;ship.panicUntil=0;react('cheer');changeScore(boat.alive?25:150);
        if(mode==='playing')message(boat.alive?'Gegnerboot getroffen!':'Gegnerboot versenkt · +150 Punkte');
      }
    }
    updateHud();
  }
  function coastImpact(p,x,y,r){
    const l=level();
    const nose=[[x-r,y-r],[x+r,y-r],[x+r,y+r],[x-r,y+r]];
    const first=Math.max(0,Math.floor((x-r)/8)),last=Math.min(119,Math.floor((x+r)/8));
    for(let i=first;i<=last;i++)for(const offset of [0,120]){
      if(!contact(nose,l.strips[offset+i]))continue;
      p.dead=true;
      blast(x,y,'blast',1.9,p);
      effects.push({x,y,kind:'splash',life:700,power:1.55});
      for(const boat of [ship,...enemies.filter(e=>e.alive)]){
        const distance=hullDistance(boat===ship?boatHull():enemyHull(boat),x,y);
        if(distance<80)weaponHit(boat,{x,y},Math.max(.01,.2*(1-distance/80)),!p.hostile);
      }
      return true;
    }
    return false;
  }
  function insidePolygon(x,y,poly){
    let inside=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const [ax,ay]=poly[i],[bx,by]=poly[j];
      if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
    }
    return inside;
  }
  function mapLand(x,y){
    const map=marina??speedRun;
    if(map?.shorelines?.some(poly=>insidePolygon(x,y,poly)))return true;
    if(speedRun?.shoreBank&&(y<speedRun.shoreBank(x,-1)||y>speedRun.shoreBank(x,1)))return true;
    return false;
  }
  function guideTorpedo(p,seconds){
    if(!p.special||p.hostile||p.age<torpedoReleased)return;
    const candidates=marina?marina.traffic:speedRun?(speedRun.leader?[speedRun.leader]:[]):enemies.filter(e=>e.alive);
    const heading=Math.atan2(p.vy,p.vx);
    let target=null,best=260;
    for(const boat of candidates){
      if(boat===p.launcher||boat.alive===false)continue;
      const dx=boat.x-p.x,dy=boat.y-p.y,d=Math.hypot(dx,dy);
      const diff=Math.atan2(Math.sin(Math.atan2(dy,dx)-heading),Math.cos(Math.atan2(dy,dx)-heading));
      if(d<best&&Math.abs(diff)<.65){best=d;target=diff;}
    }
    if(target===null)return;
    const turn=Math.max(-.35*seconds,Math.min(.35*seconds,target));
    const speed=Math.hypot(p.vx,p.vy);
    p.vx=Math.cos(heading+turn)*speed;p.vy=Math.sin(heading+turn)*speed;
  }
  function updateProjectiles(dt){
    if(pendingSalvo&&(pendingSalvo.ship!==ship||pendingSalvo.world!==(marina??speedRun??level())))pendingSalvo=null;
    for(const p of projectiles){
      if(mode==='repair-offer')break;
      const torpedo=p.kind==='torpedo';
      let step=dt/1000;
      if(torpedo){
        const previousAge=p.age;
        p.age+=dt;
        if(previousAge<torpedoReleased){
          if(p.launcher!==ship&&!p.launcher.alive){p.dead=true;continue;}
          const port=positionTorpedo(p);
          p.spin+=dt*.003;
          if(p.age<=torpedoOpening)continue;
          step=Math.max(0,p.age-torpedoReleased)/1000;
          p.exitRate=torpedoExit(p,port)/(torpedoEjection/1000)/p.speed;
        }
        if(p.age>=torpedoReleased){
          const t=Math.min(1,(p.age-torpedoReleased)/(p.special?720:1100));
          const start=Math.min(.65,p.exitRate??.3);
          p.rpm=start+(1-start)*t*t*(3-2*t);
          p.spin+=step*(8+29*p.rpm);
          step*=p.rpm;
          if(p.age>=p.nextBubble){
            p.nextBubble=p.age+2300+Math.random()*2400;
            playTorpedoBubble(p);
          }
        }
      }
      if(torpedo)guideTorpedo(p,step);
      const speed=Math.hypot(p.vx,p.vy),distance=Math.min(p.range-p.travel,speed*step);
      p.x+=p.vx/speed*distance;p.y+=p.vy/speed*distance;p.travel+=distance;
      if(!torpedo&&p.travel<p.range-1e-6)continue;
      const tip=torpedo?21*p.size/speed:0,r=torpedo?6*p.size:4;
      const x=p.x+p.vx*tip,y=p.y+p.vy*tip;
      if(marina||speedRun){
        const footprint=[[x-r,y-r],[x+r,y-r],[x+r,y+r],[x-r,y+r]];
        const hit=(marina??speedRun).collision(footprint,contact);
        const width=speedRun?.route.width??marina.width,height=speedRun?.route.height??marina.height;
        if(hit||!torpedo||p.travel>=p.range||x<14||x>width-14||y<14||y>height-14){
          blast(x,y,hit||(!torpedo&&mapLand(x,y))?'blast':'splash',Math.max(.65,p.power),p);p.dead=true;
        }
        continue;
      }
      if(torpedo&&coastImpact(p,x,y,r))continue;
      const footprint=[[x-r,y-r],[x+r,y-r],[x+r,y+r],[x-r,y+r]];
      if(torpedo&&level().lock&&lockGates(level().lock).some(gate=>contact(footprint,gate))){
        blast(x,y,'blast',1.4,p);
        p.dead=true;
        continue;
      }
      if(!torpedo&&cannonLandImpact(p,x,y)){p.dead=true;continue;}
      if(p.hostile){
        const hull=boatHull();
        if(contact(footprint,hull)){
          weaponHit(ship,{x,y},directDamage(p,ship,hull,x,y),false);
          blast(x,y,'blast',.8,p);p.dead=true;
        }else if(!torpedo||p.travel>=p.range||x<14||x>W-14||y<14||y>H-14){
          blast(x,y,'splash',.7);p.dead=true;
        }
        continue;
      }
      let struck=false;
      for(const base of level().bases){
        if(base.alive&&p.x>=base.x-2&&p.x<=base.x+56&&p.y>=base.y-13&&p.y<=base.y+30){
          hitBuilding(base,p);blast(p.x,p.y,'blast',Math.max(.7,p.power),p);struck=true;break;
        }
      }
      if(!struck&&p.kind==='cannon'){const rockIndex=level().rocks.findIndex(([x,y,r])=>Math.hypot(p.x-x,p.y-y)<r+7);if(rockIndex>=0){const [x,y]=level().rocks.splice(rockIndex,1)[0];effects.push({x,y,kind:'debris',life:1100,power:.8});changeScore(35);message('Felsen gesprengt · +35 Punkte');jingle('impact');struck=true;}if(!struck){const buoyIndex=level().buoys.findIndex(([x,y])=>Math.hypot(p.x-x,p.y-y)<13);if(buoyIndex>=0){const [x,y]=level().buoys.splice(buoyIndex,1)[0];effects.push({x,y,kind:'splash',life:750,power:.8});changeScore(20);message('Boje zerstört · +20 Punkte');struck=true;}}}
      if(!struck)for(const enemy of enemies){
        if(!enemy.alive)continue;
        const hull=enemyHull(enemy);
        if(contact(footprint,hull)){
          weaponHit(enemy,{x,y},directDamage(p,enemy,hull,x,y),true);
          blast(x,y,'blast',Math.max(.65,p.power),p);struck=true;break;
        }
      }
      if(struck||!torpedo||p.travel>=p.range||p.x<14||p.x>W-14||p.y<14||p.y>H-14){
        const land=onLand(level(),p.x,p.y);
        if(!struck)blast(p.x,p.y,land?'blast':'splash',Math.max(.65,p.power),p);
        p.dead=true;
      }
    }
    projectiles=projectiles.filter(p=>!p.dead);

    for(const fx of effects)fx.life-=dt;effects=effects.filter(f=>f.life>0);}
  function placeEnemies(){
    for(const enemy of enemies){
      const {x,y}=enemy;
      if(!collisionInfo(enemy))continue;
      // Search outward from the planned patrol until the whole hull fits.
      search: for(let r=10;r<=Math.hypot(W,H);r+=10){
        for(let a=0;a<2*Math.PI;a+=10/r){
          enemy.x=x+r*Math.cos(a);
          enemy.y=y+r*Math.sin(a);
          if(!collisionInfo(enemy))break search;
        }
      }
    }
  }

  function enemyAim(enemy,torpedo){
    const probability=(enemy.cannonShots??0)===0?.5:.2;
    if(torpedo||Math.random()>=probability)return {aimX:ship.x,aimY:ship.y};
    const bearing=Math.atan2(ship.y-enemy.y,ship.x-enemy.x);
    const miss=(boatSize().halfL+24+Math.random()*32)*(Math.random()<.5?-1:1);
    return {aimX:ship.x-Math.sin(bearing)*miss,aimY:ship.y+Math.cos(bearing)*miss};
  }
  function enemyCourseClear(enemy,heading,sign,distance){
    const saved={x:enemy.x,y:enemy.y,angle:enemy.angle};
    const dx=Math.cos(heading)*sign,dy=Math.sin(heading)*sign;
    try{
      enemy.angle=heading;
      for(const range of [0,Math.min(18,distance),distance*.65,distance]){
        enemy.x=saved.x+dx*range;enemy.y=saved.y+dy*range;
        if(collisionInfo(enemy))return false;
        if(range>0&&charges.some(b=>!b.spent&&Math.hypot(b.x-enemy.x,b.y-enemy.y)<44&&Math.hypot(b.x-enemy.x,b.y-enemy.y)<Math.hypot(b.x-saved.x,b.y-saved.y)-.1))return false;
      }
      return true;
    }finally{Object.assign(enemy,saved);}
  }
  function enemyPatrolGoal(enemy){
    let best=null,bestScore=-Infinity;
    for(let i=0;i<32;i++){
      const x=75+Math.random()*(W-150),y=75+Math.random()*(H-150);
      if(!clearWater(x,y,28))continue;
      const distance=Math.hypot(x-enemy.x,y-enemy.y);
      if(distance<90||distance>400)continue;
      const angle=Math.atan2(y-enemy.y,x-enemy.x);
      const score=Math.min(distance,260)+65*Math.cos(angle-enemy.angle)+Math.random()*40;
      if(score>bestScore){best={x,y};bestScore=score;}
    }
    return best||{x:enemy.x+Math.cos(enemy.angle)*100,y:enemy.y+Math.sin(enemy.angle)*100};
  }
  function enemyNavigation(enemy,escaping){
    const angle=enemy.angle??Math.sin(enemy.phase)*.28;
    if(enemy.nav&&time<enemy.nav.until&&enemy.nav.escaping===escaping)return enemy.nav;
    if(!enemy.patrolGoal||Math.hypot(enemy.patrolGoal.x-enemy.x,enemy.patrolGoal.y-enemy.y)<45||time>=enemy.goalUntil){
      enemy.patrolGoal=enemyPatrolGoal(enemy);enemy.goalUntil=time+12+Math.random()*8;
    }
    if(!enemy.progress||Math.hypot(enemy.x-enemy.progress.x,enemy.y-enemy.progress.y)>24)enemy.progress={x:enemy.x,y:enemy.y,at:time};
    if(time-enemy.progress.at>4){enemy.patrolGoal=enemyPatrolGoal(enemy);enemy.progress={x:enemy.x,y:enemy.y,at:time};}
    const goal=escaping?{x:enemy.x+Math.cos(enemy.hitEscapeAngle)*180,y:enemy.y+Math.sin(enemy.hitEscapeAngle)*180}:enemy.patrolGoal;
    const desired=Math.atan2(goal.y-enemy.y,goal.x-enemy.x),distance=Math.hypot(goal.x-enemy.x,goal.y-enemy.y);
    let best={heading:angle,speed:0},bestScore=-Infinity;
    for(const sign of [1,-1])for(const offset of [0,.38,-.38,.8,-.8,1.35,-1.35]){
      const heading=angle+offset,travel=heading+(sign<0?Math.PI:0),look=sign>0?70:48;
      if(!enemyCourseClear(enemy,heading,sign,look))continue;
      const remaining=Math.hypot(goal.x-enemy.x-Math.cos(travel)*look,goal.y-enemy.y-Math.sin(travel)*look);
      const score=(distance-remaining)*1.5+22*Math.cos(travel-desired)-Math.abs(offset)*20-(sign<0?9:0);
      if(score>bestScore){bestScore=score;best={heading,speed:sign*(escaping?.86:sign<0?.45:.76)};}
    }
    if(best.speed===0){
      for(const sign of [-1,1]){
        if(enemyCourseClear(enemy,angle,sign,16)){best={heading:angle,speed:sign*.3};break;}
      }
      if(!best.speed){
        for(const offset of [.45,-.45,.9,-.9])if(enemyCourseClear(enemy,angle+offset,1,0)){best={heading:angle+offset,speed:0};break;}
      }
    }
    enemy.nav={...best,until:time+.55,escaping};return enemy.nav;
  }
  function updateEnemies(dt){for(const enemy of enemies){if(mode==='repair-offer')break;if(!enemy.alive)continue;
      const {x,y,angle=Math.sin(enemy.phase)*.28}=enemy;
      enemy.angle=angle;
      const escaping=time<(enemy.hitEscapeUntil||0);
      const aiming=enemy.targeting>0;
      const plan=aiming&&!escaping?{heading:angle,speed:0}:enemyNavigation(enemy,escaping);
      const target=plan.heading;
      const error=Math.atan2(Math.sin(target-angle),Math.cos(target-angle));
      const turn=Math.max(-1,Math.min(1,error*3)),response=Math.min(1,dt/120);
      const control=enemy.rudderDamage?.28:1;
      enemy.bowJet+=(turn-enemy.bowJet)*response;
      enemy.sternJet+=(-turn-enemy.sternJet)*response;
      enemy.sideJet+=(0-enemy.sideJet)*response;
      enemy.angle=angle+control*dt*(turn*.00062+(enemy.bowJet-enemy.sternJet)*.00016);
      const drive=plan.speed*Math.max(.2,Math.cos(error));
      enemy.v+=(drive-enemy.v)*dt/420;
      enemy.sway+=(enemy.sideJet*.48*control-enemy.sway)*dt/230;
      const c=Math.cos(enemy.angle),s=Math.sin(enemy.angle);
      const drift=currentAt(enemy.x,enemy.y);
      enemy.x+=drift.x*dt/1000;enemy.y+=drift.y*dt/1000;
      enemy.x+=(c*enemy.v-s*enemy.sway)*dt*.057;
      enemy.y+=(s*enemy.v+c*enemy.sway)*dt*.057;
      const hit=collisionInfo(enemy);
      if(hit){
        Object.assign(enemy,{x,y,angle});
        const impact=Math.hypot(enemy.v,enemy.sway);
        if(impact>.045){
          bump(enemy,{x:x-hit.nx*40,y:y-hit.ny*40},impact);
          if(hit.other)bump(hit.other,enemy,impact);
          if(!enemy.alive)continue;
        }
        enemy.v=enemy.sway=0;
        const away=hit.nx*Math.cos(angle)+hit.ny*Math.sin(angle);
        const sign=away>=0?1:-1;
        enemy.nav=enemyCourseClear(enemy,angle,sign,22)?{heading:angle,speed:sign*.42,until:time+1.1,escaping}:null;
        if(!enemy.nav)enemy.goalUntil=0;
      }
      const n=level().n;
      if(escaping||n<11||time<7)continue;
      if(enemy.refillAt&&time>=enemy.refillAt){
        enemy.cannon=6+Math.floor(n/2);enemy.refillAt=0;
      }
      enemy.shotClock-=dt*[1,1.22,1.5][selectedDifficulty];
      if(enemy.shotClock>0)continue;
      const next=n>=13&&enemy.torpedo&&enemy.rounds>=2?'torpedo':'cannon';
      if(next!==enemy.weapon){
        enemy.weapon=next;enemy.reloadDuration=enemy.shotClock=3000;continue;
      }
      const torpedo=next==='torpedo';
      if(!enemy[next])continue;
      if(enemy.targeting<=0){
        const distance=Math.hypot(ship.x-enemy.x,ship.y-enemy.y);
        if(distance>(torpedo?(n>=14?650:520):630))continue;
        if(time<enemyAttackReadyAt||projectiles.some(p=>p.hostile&&!p.dead)||
          enemies.some(other=>other!==enemy&&other.alive&&other.targeting>0))continue;
        if(enemy===lastAttackingEnemy&&enemies.some(other=>other!==enemy&&other.alive&&
          other.targeting<=0&&other.shotClock<=0&&
          time>=(other.hitEscapeUntil||0)&&other[other.weapon]>0&&
          Math.hypot(ship.x-other.x,ship.y-other.y)<(other.weapon==='torpedo'?(n>=14?650:520):630)))continue;
        Object.assign(enemy,enemyAim(enemy,torpedo));
        enemy.power=Math.max(0,Math.min(1,(distance-54)/576));
        enemy.aimDuration=enemy.targeting=900+(torpedo?0:1800*enemy.power);
        jingle('alarm');message(torpedo?(enemy.specialTorpedo?'Schnelltorpedo im Anflug – ausweichen!':'Torpedo im Anflug – ausweichen!'):(enemy.specialCannon?'Gegner lädt eine Panzergranate!':'Gegner nimmt dich ins Visier!'));
        continue;
      }
      enemy.targeting-=dt*[1,1.15,1.3][selectedDifficulty];
      if(enemy.targeting>0)continue;
      const a=Math.atan2(enemy.aimY-enemy.y,enemy.aimX-enemy.x),dx=Math.cos(a),dy=Math.sin(a);
      enemyAttackReadyAt=time+2.5;
      lastAttackingEnemy=enemy;
      enemy[next]--;enemy.reloadDuration=enemy.shotClock=3000;
      if(torpedo){
        const special=enemy.specialTorpedo>0;
        if(special)enemy.specialTorpedo--;
        launchTorpedo(enemy,a,special);enemy.rounds=0;
      }else{
        const power=enemy.power;
        const pose=cannonPose(enemy),offset=enemyCannonMount(enemy);
        const baseX=pose.x+Math.cos(pose.a)*offset,baseY=pose.y+Math.sin(pose.a)*offset;
        const aimAngle=Math.atan2(enemy.aimY-baseY,enemy.aimX-baseX);
        const aimX=Math.cos(aimAngle),aimY=Math.sin(aimAngle),length=cannonLength*.82;
        const x=baseX+aimX*length,y=baseY+aimY*length;
        const range=Math.max(.01,Math.min(600,Math.hypot(enemy.aimX-x,enemy.aimY-y)));
        fireCannonRecoil(enemy,aimAngle);
        const special=enemy.specialCannon>0;
        if(special)enemy.specialCannon--;
        launchCannon({x,y,dx:aimX,dy:aimY,range},power,true,special);
        enemy.cannonShots=(enemy.cannonShots??0)+1;
        enemy.rounds++;
        if(!enemy.cannon)enemy.refillAt=time+10;
      }
    }
  }

  const ownBoatDialog=$('#own-boat-dialog');
  const displayNumber=(v,digits=0)=>Number(v).toLocaleString('de-DE',{maximumFractionDigits:digits});
  function detailCard(label,value,note='',percent=null){
    const card=document.createElement('div');card.className='detail-card';
    const title=document.createElement('span');title.textContent=label;
    const amount=document.createElement('b');amount.textContent=value;
    card.append(title,amount);
    if(percent!==null){
      const meter=document.createElement('meter');meter.min=0;meter.max=100;meter.low=30;meter.high=65;meter.optimum=100;meter.value=Math.max(0,Math.min(100,percent));meter.setAttribute('aria-label',label);
      card.append(meter);
    }
    if(note){const small=document.createElement('small');small.textContent=note;card.append(small);}
    return card;
  }
  function ownBoatModel(){
    if(speedRun)return speedRun.type;
    if(marina)return marina.speedboat??marina.type;
    if(ship.sport)return Speedboats.boats[0];
    const id=level().n>=7?'assault':level().n>=3?'patrol':'taxi';
    return Marinas.fleet.find(type=>type[0]===id);
  }
  function openOwnBoat(){
    if(mode!=='playing'||pedestrian||ownBoatDialog.open)return;
    const type=ownBoatModel(),name=type.name??type[1],category=type.category??type[2];
    const [length,drive,knots,mass,real]=Marinas.dataFor(type);
    const health=Math.max(0,Math.min(100,ship.energy*50));
    const speed=Math.hypot(ship.v,ship.sway)/normalTopSpeed()*normalSpeedKnots();
    $('#own-boat-title').textContent=name;
    $('#own-boat-category').textContent=category+' · '+(marina?.name??speedRun?.route.name??level().name);
    const status=$('#own-boat-status');status.textContent=health>=85&&!ship.rudderDamage?'Fahrbereit':health>=40?'Beschädigt':'Kritischer Zustand';
    status.dataset.health=health>=85&&!ship.rudderDamage?'good':health>=40?'warn':'bad';
    const preview=$('#own-boat-preview'),paint=preview.getContext('2d'),size=Array.isArray(type)?type[3]:type.length;
    paint.clearRect(0,0,320,160);paint.save();paint.translate(160,80);paint.scale(Math.min(2.4,260/size),Math.min(2.4,260/size));
    if(Array.isArray(type))Marinas.boat(paint,{x:0,y:0,a:0},type);
    else Speedboats.drawBoat(paint,{x:0,y:0,a:0},type);
    paint.restore();
    const condition=$('#own-boat-condition');
    condition.replaceChildren(detailCard('Rumpf',Math.round(health)+' %','Integrität',health),
      detailCard('Ruder',ship.rudderDamage?'Defekt':'Intakt','Manövrierfähigkeit',ship.rudderDamage?0:100),
      detailCard('Tempo',displayNumber(speed,1)+' kn','Aktuelle Geschwindigkeit'),
      detailCard('Turbo',Math.round(ship.turbo)+' %','Verfügbarer Schub',ship.turbo));
    if(marina||speedRun){
      const fuel=fuelConsumption(),tank=tankFraction()*100;
      condition.append(detailCard(fuel.kind==='electric'?'Akku':'Tank',Math.round(tank)+' %','Füllstand',tank),
        detailCard('Verbrauch','≈ '+displayNumber(fuel.target,1)+(fuel.kind==='electric'?' kW':' l/h'),'Momentan'));
    }
    const specs=$('#own-boat-specs');specs.replaceChildren();
    for(const [label,value] of [['Länge',displayNumber(length,2)+' m'],['Antrieb',drive],['Höchsttempo',displayNumber(normalSpeedKnots(),1)+' kn'],['Verdrängung',mass==null?'—':displayNumber(mass,2)+' t'],['Typdaten',real?'Herstellerdaten':'Spielwerte']]){
      const term=document.createElement('dt'),description=document.createElement('dd');term.textContent=label;description.textContent=value;specs.append(term,description);
    }
    const armed=$('#own-boat-armament'),weapons=$('#own-boat-weapons');
    armed.hidden=!weaponAvailable('cannon');weapons.replaceChildren();
    if(weaponAvailable('cannon'))weapons.append(detailCard('Kanone',String(ammoCount('cannon',false)),doubleWeapon('cannon')?'Doppelkanone · freigeschaltet':'Munition'));
    if(weaponAvailable('torpedo'))weapons.append(detailCard('Torpedos',String(ammoCount('torpedo',false)),doubleWeapon('torpedo')?'Doppeltorpedorohr · freigeschaltet':'Munition'));
    releaseControls();mode='paused';ownBoatDialog.showModal();
  }
  $('#own-boat-resume').onclick=()=>ownBoatDialog.close();
  ownBoatDialog.addEventListener('close',()=>{if(mode==='paused'){mode='playing';last=performance.now();lastHud='';updateHud();}});

  let playTimePending=0;
  function playTimeKey(){return 'harbor.playTime.'+encodeURIComponent(CaptainProfile.currentName());}
  function savePlayTime(){
    if(playTimePending<=0)return;
    try{const key=playTimeKey();localStorage.setItem(key,String((Number(localStorage.getItem(key))||0)+playTimePending));playTimePending=0;}catch{}
  }
  window.addEventListener('pagehide',savePlayTime);
  let scenarioSession=null;
  function recordScenario(elapsed){
    const current=level();
    const title=marina?.name??speedRun?.route.name??current.name;
    const kind=marina?'marina':speedRun?'speed':current.mission!==undefined?'mission':current.course!==undefined?'course':'level';
    const key=kind+':'+(kind==='level'?current.difficulty+':'+current.n:title);
    if(!scenarioSession||scenarioSession.key!==key||scenarioSession.captain!==CaptainProfile.currentName()){
      scenarioSession={key,captain:CaptainProfile.currentName(),elapsed:0,saved:false};
    }
    if(scenarioSession.saved)return;
    scenarioSession.elapsed+=elapsed;
    const extensive=!!marina||!!(speedRun&&(speedRun.route.sea||speedRun.route.coinRun));
    if(extensive&&scenarioSession.elapsed<300)return;
    const entry=CaptainProfile.progress();
    if(!Object.hasOwn(entry.scenarios,key))CaptainProfile.recordProgress({scenarios:{[key]:{name:title,date:new Date().toISOString()}}});
    scenarioSession.saved=true;
  }
  function recordProgress(){
    const entry=CaptainProfile.progress(),current=level();
    entry.levels??={};entry.log??=[];
    const tour=!marina&&!speedRun && current.mission===undefined && current.course===undefined && current.n>=0 && current.n<20;
    if(tour)entry.levels[current.difficulty+':'+current.n]=true;
    const scenarioName=marina?.name??speedRun?.route.name??current.name;
    const scenarioKind=marina?'marina':speedRun?'speed':current.mission!==undefined?'mission':current.course!==undefined?'course':'level';
    const scenarioKey=scenarioKind+':'+(tour?current.difficulty+':'+current.n:scenarioName);
    entry.scenarios??={};
    const scenario=entry.scenarios[scenarioKey]??={name:scenarioName,date:new Date().toISOString()};
    scenario.bestDifficulty=Math.max(Number.isInteger(scenario.bestDifficulty)?scenario.bestDifficulty:-1,tour?current.difficulty:selectedDifficulty);
    entry.log.unshift({id:crypto.randomUUID(),date:new Date().toISOString(),name:marina?.name??speedRun?.route.name??current.name,boat:ownBoatModel().name??ownBoatModel()[1],difficulty:difficultyNames[selectedDifficulty],level:tour?current.n+1:undefined,code:tour?levelCode(current):undefined,seconds:Math.round(time),peak:logStats.peak,average:logStats.samples?logStats.sum/logStats.samples:0,fuel:{...logStats.fuel},skill:Math.max(0,Math.min(10,10-(logStats.damage??0)*5))});
    entry.log=entry.log.slice(0,100);
    CaptainProfile.recordProgress(entry);
  }
  function progressLevelAvailable(levels,difficulty,index){
    return index>=0&&index<20&&(index===0||!!levels[difficulty+':'+index]||!!levels[difficulty+':'+(index-1)]);
  }
  function startProgressLevel(difficulty,index){
    if(!progressLevelAvailable(CaptainProfile.progress().levels??{},difficulty,index))return;
    const label=difficultyNames[difficulty],code=levelCode({difficulty,n:index});
    if(!window.confirm(label+' · Level '+(index+1)+' · '+code+'\nJetzt direkt starten?'))return;
    $('#progress-dialog').close();
    harborChoice=null;speedChoice=null;selectedDifficulty=difficulty;syncDifficulty();
    picker.value='l'+index;picker.onchange();startScenario();
  }
  function renderProgress(){
    const entry=CaptainProfile.progress(),balance=CaptainProfile.balance();
    const levels=entry.levels??{},events=Array.isArray(entry.log)?entry.log:[];
    const completed=Object.keys(levels).filter(key=>levels[key]&&/^[0-2]:(?:[0-9]|1[0-9])$/.test(key)).length;
    savePlayTime();
    const captain=CaptainProfile.currentName();
    let totalSeconds=0;try{totalSeconds=Number(localStorage.getItem(playTimeKey()))||0;}catch{}
    const scored=events.filter(event=>Number.isFinite(event.skill));
    const skill=scored.length?scored.reduce((sum,event)=>sum+event.skill,0)/scored.length:null;
    $('#progress-title').textContent=captain+(/s$/i.test(captain)?'': 's')+' Spielstand';
    $('#progress-summary').replaceChildren(
      detailCard('Goldmünzen',displayNumber(balance.coins),'Kontostand'),
      detailCard('Punkte',displayNumber(balance.points),'Gesamtwertung'),
      detailCard('Hafentour',completed+' / 60','Abgeschlossene Level',completed/60*100),
      detailCard('Logbuch',String(events.length),'Gespeicherte Fahrten'),
      detailCard('Gesamtspielzeit',Math.floor(totalSeconds/3600)+' h '+Math.floor(totalSeconds%3600/60)+' min','Auf diesem Gerät'),
      detailCard('Fahrfähigkeit',skill===null?'–':displayNumber(skill,1)+' / 10','Abgeschlossene Fahrten · weniger Schaden erhöht den Wert'));
    const container=$('#progress-levels');container.replaceChildren();
    ['Entspannt','Geübt','Profi'].forEach((label,difficulty)=>{
      const section=document.createElement('section');section.className='progress-level-row';
      const count=Array.from({length:20},(_,i)=>!!levels[difficulty+':'+i]).filter(Boolean).length;
      const header=document.createElement('div');header.className='progress-level-header';
      const title=document.createElement('strong');title.textContent=label;
      const detail=document.createElement('span');detail.textContent=count+' von 20';header.append(title,detail);
      const meter=document.createElement('meter');meter.min=0;meter.max=20;meter.value=count;meter.setAttribute('aria-label',label+' abgeschlossene Level');
      const grid=document.createElement('div');grid.className='progress-level-grid';
      for(let i=0;i<20;i++){
        const done=!!levels[difficulty+':'+i],cell=document.createElement('button');
        cell.disabled=!progressLevelAvailable(levels,difficulty,i);
        cell.type='button';
        cell.className=done?'complete':'';cell.textContent=done?'✓ '+(i+1):String(i+1);cell.title=done?'Abgeschlossen · Level öffnen':cell.disabled?'Gesperrt':'Verfügbar · Level öffnen';cell.setAttribute('aria-label',label+' Level '+(i+1)+', '+cell.title);
        if(done){
          const best=[2,1,0].find(d=>levels[d+':'+i]);
          cell.dataset.difficulty=best;
          cell.title='Höchster Abschluss: '+difficultyNames[best]+' · Level öffnen';
          cell.setAttribute('aria-label',label+' Level '+(i+1)+', '+cell.title);
        }
        const gifts=Marinas.fleet.filter(type=>type[6]===i+1).map(type=>type[1]);
        if(gifts.length){
          const gift=document.createElement('span');gift.className='level-gift';gift.textContent='🎁';gift.setAttribute('aria-hidden','true');cell.append(gift);
          cell.title+=' · Geschenk: '+gifts.join(', ');
          cell.setAttribute('aria-label',label+' Level '+(i+1)+', '+cell.title);
        }
        cell.addEventListener('click',()=>startProgressLevel(difficulty,i));
        grid.append(cell);
      }
      section.append(header,meter,grid);container.append(section);
    });
    const scenarios=$('#progress-scenarios');scenarios.replaceChildren();
    const played=Object.values(entry.scenarios??{}).filter(item=>item&&typeof item.name==='string').map(item=>({...item}));
    for(const event of events){
      if(!event.name)continue;
      let item=played.find(item=>item.name===event.name);
      if(!item){item={name:event.name};played.push(item);}
      const difficulty=difficultyNames.indexOf(event.difficulty);
      if(difficulty>=0)item.bestDifficulty=Math.max(item.bestDifficulty??-1,difficulty);
    }
    played.sort((a,b)=>a.name.localeCompare(b.name,'de'));
    if(!played.length){const item=document.createElement('li');item.textContent='Noch keine Szenarien aufgezeichnet.';scenarios.append(item);}
    for(const scenario of played){
      const item=document.createElement('li'),name=document.createElement('span'),badge=document.createElement('strong');
      const best=scenario.bestDifficulty;
      name.textContent=scenario.name;
      badge.className='difficulty-badge';
      if(Number.isInteger(best)&&best>=0&&best<3){item.dataset.difficulty=best;badge.textContent='✓ '+difficultyNames[best];}
      else badge.textContent='Gespielt';
      item.append(name,badge);scenarios.append(item);
    }
    const log=$('#progress-log');log.replaceChildren();
    $('#progress-log-count').textContent=events.length===1?'1 aufgezeichnete Fahrt':events.length+' aufgezeichnete Fahrten';
    if(!events.length){const item=document.createElement('li');item.className='progress-empty';item.textContent='Noch keine abgeschlossenen Fahrten aufgezeichnet.';log.append(item);}
    for(const event of events){
      const item=document.createElement('li');item.className='progress-entry';
      const date=document.createElement('time');date.dateTime=event.date;date.textContent=new Date(event.date).toLocaleString('de-DE',{dateStyle:'medium',timeStyle:'short'});
      const title=document.createElement('strong');title.textContent=event.name??'Fahrt';
      const subtitle=document.createElement('p');subtitle.textContent=[event.boat,event.difficulty].filter(Boolean).join(' · ');
      const duration=Math.max(0,Number(event.seconds)||0),metrics=document.createElement('div');metrics.className='detail-grid log-metrics';
      metrics.append(detailCard('Fahrzeit',Math.floor(duration/60)+':'+String(Math.floor(duration%60)).padStart(2,'0')+' min'));
      if(Number.isFinite(event.average))metrics.append(detailCard('Ø Tempo',displayNumber(event.average,1)+' kn'));
      if(Number.isFinite(event.peak))metrics.append(detailCard('Spitze',displayNumber(event.peak,1)+' kn'));
      if(Number.isFinite(event.skill))metrics.append(detailCard('Fahrfähigkeit',displayNumber(event.skill,1)+' / 10'));
      for(const [kind,value] of Object.entries(event.fuel??{}))if(Number.isFinite(value))metrics.append(detailCard(kind==='electric'?'Stromverbrauch':kind==='diesel'?'Dieselverbrauch':'Benzinverbrauch',(value>0&&value<.01?'< 0,01':displayNumber(value,2))+(kind==='electric'?' kWh':' l')));
      item.append(date,title);if(subtitle.textContent)item.append(subtitle);
      if(event.code){
        const button=document.createElement('button');button.type='button';button.className='progress-code-button';button.textContent='✓ Level '+event.level+' · Level öffnen';
        button.addEventListener('click',()=>{const match=event.code.match(/^HT-([EGP])-(0[1-9]|1[0-9]|20)$/);if(match)startProgressLevel('EGP'.indexOf(match[1]),Number(match[2])-1);});
        item.append(button);
      }
      item.append(metrics);log.append(item);
    }
  }
  $('#progress-open').addEventListener('click',()=>{
    CaptainProfile.select();renderProgress();$('#progress-dialog').showModal();
    const captain=CaptainProfile.currentName(),status=$('#progress-sync');
    status.textContent='Spielstand wird abgeglichen …';
    CaptainProfile.syncProgress().then(ok=>{
      if(CaptainProfile.currentName()===captain&&$('#progress-dialog').open)status.textContent=ok?'Mit Kapitänskonto synchronisiert':'Lokal gespeichert · Synchronisierung folgt';
    });
  });
  window.addEventListener('captain-progress',()=>{if($('#progress-dialog').open)renderProgress();updateStartButton();});
  $('#captain-name').addEventListener('change',updateStartButton);

  function completeLevel(){
    if(mode!=='playing')return;
    recordProgress();
    takeWheel();
    if(runTicket)awardFleet(runTicket,level().n+1);
    passengerCount=0;mode='victory';victoryTime=0;releaseControls();
    projectiles=[];effects=[];jingle('arrival');
    if(speedRun?.timeTrial){
      const driveMillis=Math.round(time*1000),penalty=Math.round(speedRun.penalty*1000);
      raceFinish={driveMillis,penalty,millis:driveMillis+penalty,ticketPromise:raceTicket};
      submitRace(raceFinish);
    }else if(speedRun?.collection){score+=speedRun.collection.points;CaptainProfile.add(speedRun.collection.points,speedRun.collection.coins);}
    else {changeCoins(coinReward());if(!speedRun)changeScore((level().n+1)*25);}
    const wallet=$('#coin-wallet');
    wallet.classList.remove('coin-award');void wallet.offsetWidth;wallet.classList.add('coin-award');
    message(speedRun?.collection?'Ausfahrt erreicht · '+speedRun.collection.coins+' Münzen gesichert!':speedRun?.timeTrial?'Ziel erreicht! Bestzeit wird gespeichert.':(speedRun?'Ziel erreicht!':level().freight?'Alle Aufträge geliefert!':'Alle sicher angekommen!')+' · +'+coinReward()+' Goldmünzen');
    updateHud();$('#objective').textContent='Fahrt abgeschlossen';
  }
  function finishBoarding(){
    const b=boarding,kind=b.kind;
    boarding=null;awaitDeparture();
    if(kind==='freight'){
      b.unload.forEach((item,i)=>{const [x,y]=freightShorePosition(level().docks[b.dockIndex],freightWaiting(b.dockIndex).length+i);landed.push({x,y,item,index:item.id,at:anim});item.status='delivered';});
      for(const item of b.load)item.status='aboard';
      if(b.unload.length){landCheerUntil=anim+4000;jingle('unload');}
      if(b.load.length)jingle('load');
      if(freight.every(item=>item.status==='delivered'))return completeLevel();
      message('Steg '+dockName(b.dockIndex)+' · '+b.unload.length+' geliefert, '+b.load.length+' aufgenommen');
    }else if(kind==='pickup'){
      passengerCount=level().count;routeStage=1;jingle('load');
      message(passengerCount+' Fahrgäste an Bord. Ab zum '+(level().via?'Zwischenstopp B':'Zielsteg')+'!');
    }else if(kind==='transfer'){
      routeStage=2;landCheerUntil=anim+4000;jingle('unload');message('Zwischenstopp B erledigt · weiter zu C.');
    }else{
      for(let i=0;i<level().count;i++){const [x,y]=personPosition(dockFor(kind),i);landed.push({x,y,index:i,at:anim});}
      jingle('unload');return completeLevel();
    }
    updateHud();
  }
  function damageDrift(){
    return ship.energy<=1 ? .12*Math.min(1,Math.abs(ship.v)/1.5)*(ship.v<0?-1:1) : 0;
  }
  function reverseStick(x,y){
    return y>.23&&Math.abs(x)<Math.max(.28,y*.68);
  }
  function reverseThrust(current,throttle,seconds,maxReverse,meters,inertia=1){
    const target=-maxReverse*Math.min(1,Math.abs(throttle));
    const response=(current>0?.52+meters*.025:.65+meters*.018)*Math.sqrt(inertia);
    return target+(current-target)*Math.exp(-seconds/response);
  }
  function updateWaveJump(type,dt,fraction,rough){
    const meters=Marinas.dataFor(type)[0];
    if(meters>16||type.tow||type.special==='hovercraft'||type.special==='waterbike'||ship.anchor||ship.lift>.65){
      ship.hop=0;ship.hopVelocity=0;return;
    }
    const agility=Math.min(1,Math.sqrt(4/meters));
    const crest=Math.cos(ship.weatherPhase??0);
    const previous=ship.waveCrest??crest;
    ship.waveCrest=crest;
    if((ship.hop??0)>0){
      ship.hopVelocity-=dt*7;
      ship.hop+=ship.hopVelocity*dt;
      if(ship.hop<=0){
        const impact=Math.min(1,Math.abs(ship.hopVelocity)/4);
        const skid=(ship.turn??0)*.06+(ship.weatherRoll??0)*.32+(Math.random()-.5)*.11;
        turnHull(skid*impact*agility);
        ship.sway+=skid*impact*2;
        ship.waterImpact=Math.max(ship.waterImpact??0,impact*.65);
        ship.hop=ship.hopVelocity=0;ship.nextHop=time+.6;
      }
    }else if(time>=(ship.nextHop??0)&&fraction>.32&&rough>.13&&previous<.72&&crest>=.72){
      ship.hop=.012;
      ship.hopVelocity=(.65+2.7*fraction*rough)*agility;
    }
  }
  function updateSpeed(dt){
    const type=speedRun?.type??marina.speedboat,seconds=dt/1000;
    if(speedRun?.route.chase)speedRun.tick(seconds,ship);
    const axis=(positive,negative)=>Number(positive.some(k=>keys.has(k)))-Number(negative.some(k=>keys.has(k)));
    const beginner=!!speedRun?.collection&&selectedDifficulty===0;
    const kx=axis(['ArrowRight','d'],['ArrowLeft','a']),ky=axis(['ArrowDown','s'],['ArrowUp','w']);
    const x=kx+joystick.x,y=ky+joystick.y;
    if(beginner&&engineHasFuel()){
      const course=speedRun.collection;
      const target=type.max*course.beginnerSpeed(ship.x);
      ship.v+=Speedboats.clamp(target-ship.v,-type.accel*seconds,type.accel*seconds);
      ship.thrust=1;ship.propellerDrive=1;ship.engineDir=1;ship.turboing=false;
      const sideInput=Speedboats.clamp(rightStick.x+axis(['e'],['q']),-1,1);
      ship.sideJet=sideInput;ship.bowJet=ship.sternJet=0;
      ship.waveTime=(ship.waveTime??0)+seconds;
      const input=Speedboats.clamp(x,-1,1);
      const oldAngle=ship.a;
      const slope=(course.center(ship.x+10)-course.center(ship.x-10))/20;
      const direction=Math.atan2(slope,1);
      const heading=Speedboats.angleDiff(ship.a,0);
      const offset=ship.y-course.center(ship.x);
      const halfWidth=Math.abs(course.bank(ship.x,Math.sign(offset)||1)-course.center(ship.x));
      // Brief assistance in pronounced bends, close to the bank.
      const assist=Math.abs(slope)>.55&&Math.abs(offset)>halfWidth*.58&&Math.abs(input)<.12
        ?Speedboats.clamp(Speedboats.angleDiff(direction,ship.a)*.65,-.32,.32):0;
      const desired=input+assist;
      ship.turn=(ship.turn??0)+(desired-(ship.turn??0))*(1-Math.exp(-seconds*7));
      const delta=Speedboats.clamp(heading+ship.turn*type.turn*.66*seconds,-1.15,1.15)-heading;
      turnHull(delta);
      const angle=oldAngle-ship.a,oldV=ship.v,oldSway=ship.sway;
      ship.v=oldV*Math.cos(angle)-oldSway*Math.sin(angle);
      const lateral=oldV*Math.sin(angle)+oldSway*Math.cos(angle);
      ship.sway=lateral+(sideInput*1.5-lateral)*(1-Math.exp(-seconds*3));
    }else{
    const lever=throttleMode&&!pedestrian&&Number(throttleRange.value)!==0;
    const magnitude=Math.hypot(x,y),direct=kidsMode&&!lever&&magnitude>.08;
    const directReverse=direct&&!type.tow&&Math.abs(Speedboats.angleDiff(inputBearing(y,x),ship.a))>Math.PI*.78;
    let throttle=kidsMode?(direct?Math.min(1,(Math.hypot(kx,ky)>0?magnitude:magnitude/1.5)**2):0):Speedboats.clamp(-y,-1,1);
    if(directReverse)throttle=-throttle;
    if(lever)throttle=leverThrottle(x,y);
    const rx=rightStick.x,ry=rightStick.y;
    const reverse=reverseStick(rx,ry);
    const braking=type.tow&&reverse;
    if(reverse&&!type.tow)throttle=-Math.min(1,ry);
    const turbo=engineHasFuel()&&!type.tow&&!braking&&throttle>=0&&(keys.has(' ')||turboHeld||(ry<-.55&&Math.abs(rx)<.22))&&ship.turbo>0&&!energy.refilling;
    if(braking&&kidsMode)throttle=-Math.min(1,ry);
    if(turbo)throttle=ry<-.55&&Math.abs(rx)<.22?1:Math.max(.85,throttle);
    let turn=kidsMode&&!lever?0:Speedboats.clamp(x,-1,1);
    if(marina?.ski){
      const command=marina.ski.control(ship,seconds,Speedboats.clamp(x,-1,1),lever?throttle:-y,braking||!lever&&y>.3,(text,ready)=>{
        message(text,3000);
        if(ready){tone(880,.18);setTimeout(()=>tone(1320,.22),220);}
      });
      throttle=command.gas;
      turn=command.turn;
    }
    if(!engineHasFuel())throttle=0;
    const bow=ry<-.12&&!turbo&&!braking?rx:0;
    const side=ry>=-.12&&!reverse&&!braking?rx:0;
    const bowInput=type.tow||!engineHasFuel()?0:Speedboats.clamp(bow+axis(['x'],['y']),-1,1);
    const sideInput=type.tow||!engineHasFuel()?0:Speedboats.clamp(side+axis(['e'],['q']),-1,1);
    ship.turn=turn;ship.turboing=turbo;
    ship.bowJet=bowInput;ship.sternJet=-bowInput;ship.sideJet=sideInput;
    const fraction=Math.max(0,ship.v)/type.max;
    const liftTarget=type.glider?Speedboats.clamp((fraction-.40)/.10,0,1):0;
    ship.lift+=(liftTarget-ship.lift)*(1-Math.exp(-seconds*9));
    if(liftTarget===1&&ship.lift>.98)ship.lift=1;
    ship.waveTime=(ship.waveTime??0)+seconds;
    const rough=(speedRun?.waveAt(ship.x,ship.y)??marina?.waveAt?.(ship.x,ship.y)??0)*(1-.94*ship.lift);
    ship.waveRoll=Speedboats.clamp((ship.weatherRoll??0)/.32,-1,1);
    updateWaveJump(type,seconds,fraction,Math.max(rough,ship.weatherRough??0));
    const slow=speedRun?.slowLimit(ship.x);
    const excess=slow?Math.max(0,fraction-slow):0;
    const grip=(1+.22*ship.lift)*(1-.48*rough)*(1-Math.min(.48,excess*.85));
    const oldAngle=ship.a;
    const steering=!type.tow&&direct&&!reverse&&!braking
      ?Speedboats.clamp(Speedboats.angleDiff(inputBearing(y,x)+(directReverse?Math.PI:0),ship.a)*1.7,-1,1)
      :turn;
    turnHull((steering*type.turn*grip*(.32+.68*Math.min(1,Math.abs(ship.v)/2.5))+bowInput*.66+ship.waveRoll*.48+damageDrift())*seconds);
    const angle=oldAngle-ship.a,oldV=ship.v,oldSway=ship.sway;
    ship.v=oldV*Math.cos(angle)-oldSway*Math.sin(angle);
    ship.sway=oldV*Math.sin(angle)+oldSway*Math.cos(angle);
    ship.engineDir=throttle<0?-1:1;
    const demand=braking&&!kidsMode?0:Math.abs(throttle);
    ship.propellerDrive=demand;
    ship.thrust+=(demand-ship.thrust)*(1-Math.exp(-seconds/(kidsMode?.75:.38)));
    const meters=Marinas.dataFor(type)[0];
    const acceleration=type.accel*Math.max(.28,Math.min(1,Math.sqrt(9/meters)))*(1+.45*ship.lift)*(turbo?1.22*energy.power:1);
    const max=turbo?turboTopSpeed():normalTopSpeed();
    const roughPenalty=.28*(1-Speedboats.clamp((meters-8)/7,0,1)*.86);
    const seaDrag=marina?.weather?rough*.55+(ship.weatherHeadSea??0)*.45:rough;
    const target=throttle<0?-2.8*Math.abs(throttle):max*Math.max(0,throttle)*(1-roughPenalty*seaDrag);
    if(throttle<0&&!braking){
      ship.v=reverseThrust(ship.v,throttle,seconds,2.8,meters);
    }else{
      const difference=target-ship.v;
      const maxChange=(difference<0?acceleration*1.35:acceleration)*seconds;
      ship.v+=Speedboats.clamp(difference,-maxChange,maxChange)*Math.max(.15,ship.thrust);
    }
    if(!throttle&&!turbo)ship.v*=Math.exp(-seconds*(.31-.16*ship.lift));
    const lateralResponse=type.special==='hovercraft'?.65:1.6-.7*ship.lift;
    ship.sway+=(sideInput*1.25+ship.waveRoll*1.6-ship.sway)*(1-Math.exp(-seconds*lateralResponse));
    if(braking&&!kidsMode){
      const decay=Math.exp(-seconds*2.6);ship.v*=decay;ship.sway*=decay;
    }
    if(marina?.weather&&!marina.isDocked())marina.weather.windForce(ship,meters,ship.weatherExposure??1,seconds);
    energy.update(ship,turbo,dt,28);
    }
    const c=Math.cos(ship.a),s=Math.sin(ship.a),step=dt*.057;
    // Keep individual collision steps short even at maximum speed.
    const steps=Math.max(1,Math.ceil(Math.hypot(ship.v,ship.sway)*step/18));
    for(let i=0;i<steps&&mode==='playing';i++){
      const from={x:ship.x,y:ship.y};
      moveHull((c*ship.v-s*ship.sway)*step/steps,(s*ship.v+c*ship.sway)*step/steps,step/steps);
      if(speedRun?.collection&&mode==='playing'){
        for(const event of speedRun.collection.advance(ship,from,ship.waveTime,contact,boatHull())){
          if(event.kind==='exit'){
            completeLevel();return;
          }
          if(event.kind==='tnt'){
            ship.v*=.55;ship.sway*=.55;
            tone(120,.35,'sawtooth',.06,45);
            navigator.vibrate?.(160);message('TNT! −'+event.amount+' Münzen',2300);
          }else{
            tone(event.kind==='km'?1100:850,.12,'triangle',.04,1400);
            if(event.kind==='km')message('+ '+event.amount+' Münze · Kilometerbonus');
          }
        }
      }
      if(speedRun?.collection&&mode==='playing'&&ship.x>=speedRun.route.goal[0]-200){
        const previous=speedRun.collection,oldCenter=previous.center(ship.x);
        const offset=ship.y-oldCenter,angle=ship.a-Math.atan2(previous.center(ship.x+1)-previous.center(ship.x-1),2);
        speedRun=Speedboats.create(speedChoice.index,speedChoice.type,selectedDifficulty,false,previous);
        ship.x=speedRun.start.x;ship.y=speedRun.start.y+Speedboats.clamp(offset,-65,65);ship.a=speedRun.start.a+angle;
        cameraX=ship.x;cameraY=ship.y;lastHud='';message('Nächster Kanal · Weiter sammeln!');
        break;
      }
      if(speedRun&&!speedRun.collection&&mode==='playing'&&speedRun.distance(ship)<=(speedRun.route.chase?0:100)){
        if(speedRun.chase&&speedRun.gap(ship)>speedRun.limit){
          const gap=Math.round(speedRun.gap(ship));
          mode='lost';releaseControls();ship.v=ship.sway=ship.thrust=0;
          setOverlay('SCHLUCHT-JAGD · VERLOREN','Das Boot ist entkommen',
            'Abstand am Ziel '+gap+' m · erlaubt sind '+speedRun.limit+' m.',
            'Erneut versuchen',()=>chooseSpeed(speedChoice.index,Speedboats.boats.indexOf(speedChoice.type)),'⚡');
          updateHud();return;
        }
        completeLevel();return;
      }
    }
    if(marina)tickMarina(dt);
    if(armedPort())updateProjectiles(dt);
    updateWake(dt);updateHud();
  }
  function tickMarina(dt){
    preparePassage();
    if(!pedestrian)updateSocialGuests();
    if(marina.waveAt&&!marina.speedboat){
      const meters=Marinas.dataFor(marina.type)[0];
      const rough=marina.weather?(ship.weatherRough??0)*.55+(ship.weatherHeadSea??0)*.45:marina.waveAt(ship.x,ship.y);
      const drag=rough*(1-.88*Speedboats.clamp((meters-8)/7,0,1));
      ship.v*=Math.exp(-dt*.00036*drag);
    }
    marina.tick(dt/1000,ship,()=>{
      changeCoins(1);changeScore(10);tone(740,.12);message('+1 Münze · '+marina.task);
    },pedestrian,resolveTraffic,Harbour.demand(marina,activeDaylight()));
    Harbour.tick(marina,ship,dt/1000,radioAudio);
  }
  function drawRepairCrew(){
    if(!ship.repairCrew||pedestrian)return;
    const length=speedRun?.type.length??marina?.type[3]??78;
    ctx.save();ctx.translate(ship.x,ship.y);ctx.rotate(ship.a);
    for(const side of [-1,1]){
      const x=-length*.12+Math.sin(anim*.008+side)*1.5,y=side*Math.min(6,length*.08);
      BoatCrew.guest(ctx,x,y,side*.88,anim*.001,side===1?2:4,'repair',4.1);
    }
    ctx.restore();
  }
  function updateRepairCrew(dt){
    if(pedestrian||ship.energy<=0||ship.energy>=2||weaponAvailable('cannon')){ship.repairCrew=false;return;}
    if(time-(ship.lastDamageAt??time)<4)return;
    ship.repairCrew=true;
    ship.energy=Math.min(2,ship.energy+dt/1000*.008);
    if(ship.energy>=2){ship.repairCrew=false;ship.rudderDamage=false;ship.scars=[];message('Reparatur abgeschlossen.');}
  }
  function update(dt){if(mallorcaJobDialog.open)return;if(fuelService&&fuelDialog.open){anim+=dt;time+=dt/1000;tickFuelService(dt);return;}if($('#speed-dialog').open)return;anim+=dt;if(transition?.sailing){sailThrough(dt);return;}if(transition){transition.elapsed+=dt;if(transition.elapsed>=transition.duration){
      transition=null;if(!marina&&!speedRun)introduceFeatures();
    }else return;}
    if(mode==='sinking'){sinkingElapsed+=dt;for(const fx of effects)fx.life-=dt;effects=effects.filter(f=>f.life>0);if(sinkingElapsed>=2600){mode='sunk';setOverlay('SCHIFF GESUNKEN','Noch eine Runde?',`Der Hafen ist gefährlich. Du sammelst ${score} Punkte. Repariert und neu gestartet geht es weiter.`,'Level neu starten',()=>{if(speedRun){chooseSpeed(speedChoice.index,Speedboats.boats.indexOf(speedChoice.type),undefined,!!speedChoice.timeTrial);return;}beginTransition();$('#overlay').classList.add('hidden');mode='playing';time=0;resetLevel();message('Boot repariert. Pass auf die Zielmarkierung auf!');},'⚓');if(speedRun){const choice=$('#replay-level');choice.hidden=false;choice.textContent='Zur Startseite';choice.onclick=()=>$('#back-menu').click();}}return;}
    if(mode==='victory'){
      victoryTime+=dt;
      if(speedRun){ship.v=ship.sway=ship.thrust=0;}else coast(dt,480);
      if(victoryTime>=2100){ship.v=ship.sway=0;nextLevel();}
      return;
    }
    if(mode!=='playing'||raceCountdown>0)return;time+=dt/1000;
    if(marina?.weather||marina?.connected){
      updateWeatherDebris();
      const welcoming=mallorcaWeather.welcomeRemaining>0;
      if(welcoming)mallorcaWeather.limitWelcome(CaptainProfile.harborWelcomeRemaining());
      mallorcaWeather.advance(dt/1000,dt/1000/gameSpeed());
      if(welcoming)CaptainProfile.updateHarborWelcome(mallorcaWeather.welcomeRemaining);
      if(mallorcaWeather.thunderPending){
        mallorcaWeather.thunderPending=false;
        if(marina.weather&&soundOn&&audio?.state==='running'){
          spray(170,1.8,.22);spray(420,1.25,.13,.15);voice(55,1.6,'sine',.055,29,.12);
        }
      }
    }
    tickMallorcaJob();
    tickSeaRescue(dt);
    addFuelUsage(dt);
    updateRepairCrew(dt);
    if(transportAnimation){
      transportAnimation.elapsed+=dt/1000;
      if(transportAnimation.elapsed>=transportAnimation.duration){const target=transportAnimation.target;transportAnimation=null;enterTransport(target,true);}
      if(marina)tickMarina(dt);return;
    }
    if(ship.passengerTransfer){
      ship.passengerTransfer.elapsed+=dt/1000;
      if(ship.passengerTransfer.elapsed>=ship.passengerTransfer.duration)delete ship.passengerTransfer;
      if(marina)tickMarina(dt);return;
    }
    if(ship.anchor){
      rideAtAnchor(dt);
      if(marina)tickMarina(dt);
      if(pedestrian)walk(dt);
      if(armedPort())updateProjectiles(dt);
      updateWake(dt);updateHud();return;
    }
    if(pedestrian){tickMarina(dt);return walk(dt);}
    if(marina&&ship.socialGuests?.some(g=>time-g.joined<3)){ship.v=ship.sway=ship.thrust=0;tickMarina(dt);updateWake(dt);return;}
    if(pilotPath&&marina)return cruiseHarbour(dt);
    if(pilotPath)steerPilot();
    if((marina||speedRun)&&energy.collect(boatHull(),time,contact,ship)){
      if(soundOn&&enableAudio()){spray(4200,.52,.34);spray(1650,.36,.25,.06);voice(360,.3,'sine',.055,1350);}
      message('⚡ Spezialbooster · 100 % Turbo und +50 % Schub');
    }
    const from={x:ship.x,y:ship.y};
    if(speedRun||marina?.speedboat){updateSpeed(dt);checkPassage(from);return;}
    const lock=level().lock;
    if(lock){
      if(lock.elapsed!==null){
        lock.elapsed+=dt;
        ship.v=ship.sway=ship.thrust=0;
        if(lock.elapsed>=6000){
          lock.low=!lock.low;
          lock.elapsed=null;
          tone(740,.5);
          message(lock.low?'Untertor offen · nach rechts ausfahren':'Obertor offen · nach links ausfahren');
        }
        updateHud();
        return;
      }
    }
    if(!emptyTrip(level()))emptyTripMs=0;
    else if(Math.hypot(ship.v,ship.sway)>.12)emptyTripMs+=dt;
    if(ship.refillAt&&time>=ship.refillAt){
      ship.refillAt=0;ship.cannon=6+Math.floor(level().n/2);
      tone(620,.16);message('Kanonenmagazin aufgefüllt.');
    }
    const axis=(positive,negative)=>Number(positive.some(k=>keys.has(k)))-Number(negative.some(k=>keys.has(k)));
    const x=axis(['ArrowRight','d'],['ArrowLeft','a'])+joystick.x;
    const y=axis(['ArrowDown','s'],['ArrowUp','w'])+joystick.y;
    const lever=throttleMode&&!pedestrian&&Number(throttleRange.value)!==0;
    const magnitude=Math.hypot(x,y),direct=kidsMode&&!lever&&magnitude>.08;
    const turn=kidsMode&&!lever?0:Math.max(-1,Math.min(1,x));
    const directReverse=!!marina&&direct&&Math.abs(Speedboats.angleDiff(inputBearing(y,x),ship.a))>Math.PI*.78;
    let throttle=kidsMode?(direct?Math.min(1,Math.pow(magnitude/1.5,2)):0):Math.max(-1,Math.min(1,-y));
    if(directReverse)throttle=-throttle;
    if(lever)throttle=leverThrottle(x,y);
    if(aimInput)aimBy(Math.sign(aimInput)*Math.pow(Math.abs(aimInput),2)*dt*.0025);
    const big=!!marina||level().n>=3,oldAngle=ship.a,oldV=ship.v,oldSway=ship.sway;
    const rx=rightStick.x,ry=rightStick.y,stickPower=Math.hypot(rx,ry);
    const stickTurbo=ry<-.55&&Math.abs(rx)<.22;
    const reverse=reverseStick(rx,ry);
    const braking=false;
    if(reverse)throttle=-Math.min(1,ry);
    const turboRequested=engineHasFuel()&&(keys.has(' ')||turboHeld||stickTurbo)&&ship.turbo>0&&!energy.refilling;
    const turbo=turboRequested&&throttle>=0&&!braking;
    if(turbo&&stickTurbo)throttle=1;
    if(!engineHasFuel()){throttle=0;ship.thrust=0;}
    let side=0,bow=0;
    if(stickPower>.16&&!stickTurbo&&!reverse&&!braking){
      if((big||kidsMode)&&ry<-.12){bow=rx;}
      else{side=rx;}
    }
    const sideInput=!engineHasFuel()?0:Math.max(-1,Math.min(1,axis(['e'],['q'])+side));
    const bowInput=!engineHasFuel()?0:Math.max(-1,Math.min(1,axis(['x'],['y'])+bow));
    ship.turn=turn;ship.steerPower=turn?Math.min(1.8,(ship.steerPower??0)+dt*.00072):Math.max(0,(ship.steerPower??0)-dt*.0018);ship.sideJet+=(sideInput-ship.sideJet)*Math.min(1,dt/120);ship.bowJet+=((big||kidsMode?bowInput:0)-ship.bowJet)*Math.min(1,dt/120);ship.sternJet+=((big||kidsMode?-bowInput:0)-ship.sternJet)*Math.min(1,dt/120);ship.throttle=throttle;ship.turboing=turbo;
    const inertia=marina?Marinas.inertia(marina.originalLength??marina.type[3]):1;
    const agility=(marina?marina.type[4]:ship.sport?1.55:1)/Math.sqrt(inertia);
    const steer=turn*agility*(1+ship.steerPower);
    const rudder=(big ? .00145 : .0025)+Math.sign(ship.v)*(big ? .00031 : .00038)*Math.min(Math.abs(ship.v),2);
    const worldBearing=inputBearing(y,x);
    const bearing=worldBearing-ship.a+(directReverse?Math.PI:0);
    const error=Math.atan2(Math.sin(bearing),Math.cos(bearing));
    const delta=direct&&!reverse?dt*.00115*agility*Math.tanh(error*2):steer*rudder*dt*.06;
    const swell=marina?0:level().depth.at(ship.x,ship.y)*swellStrength();
    ship.roll=swell*Speedboats.clamp((ship.weatherRoll??0)*3,-1,1);
    const jetBoost=marina?1+.7*(1-Math.min(1,Math.abs(ship.v)/2)):1;
    const weatherYaw=marina?.weather&&!marina.isDocked()?(ship.weatherRoll??0)*dt*.00017:0;
    const rotation=(delta+(ship.bowJet-ship.sternJet)*.00016*dt*agility*jetBoost)*(1-.24*swell)
      -dt*.0002*swell*(ship.weatherPitch??0)+weatherYaw;
    if(rotation||damageDrift())turnHull(rotation*(ship.rudderDamage?.28:1)+damageDrift()*dt/1000);

    const driveTarget=braking&&!kidsMode?0:throttle!==0?Math.abs(throttle):(turbo?.68:0),ramp=kidsMode?1400:ship.sport?220:big?680:290;ship.engineDir=throttle<0?-1:1;ship.thrust+=(driveTarget-ship.thrust)*Math.min(1,dt/(ramp*inertia));
    ship.propellerDrive=driveTarget;
    if(ship.thrust>.005&&!(marina&&throttle<0)){ship.v+=ship.engineDir*(ship.sport?.00116:big?.00053:.00094)*dt*ship.thrust/inertia*(turbo?2.45*energy.power:ship.engineDir<0?.65:1);}
    if(!turbo||ship.thrust>.005)energy.update(ship,turbo,dt,30);
    ship.sway+=(ship.rudderDamage?.32:1)*(ship.sideJet*agility*(big?.00072:.00062)*jetBoost+(ship.bowJet+ship.sternJet)*.00031)*dt;ship.sway*=Math.pow(.9968,dt/(16*inertia));ship.v*=Math.pow(big?.9987:.9974,dt/(16*inertia));
    const topSpeed=turbo?turboTopSpeed():normalTopSpeed();
    if(marina&&throttle<0){
      ship.v=reverseThrust(oldV,throttle,dt/1000,1.9,Marinas.dataFor(marina.type)[0],inertia);
    }else if(direct&&!reverse&&!braking){
      // Preserve world momentum while the hull turns.
      const response=1-Math.exp(-dt/((kidsMode?1800:ship.rudderDamage?1100:ship.sport?370:530)*(1+.55*swell)*inertia));
      const heading=worldBearing-ship.a,angle=oldAngle-ship.a;
      const forward=oldV*Math.cos(angle)-oldSway*Math.sin(angle);
      const lateralSpeed=oldV*Math.sin(angle)+oldSway*Math.cos(angle);
      const speed=braking?0:topSpeed*throttle;
      ship.v=forward+(speed*Math.cos(heading)-forward)*response;
      ship.sway=lateralSpeed+(speed*Math.sin(heading)+ship.sideJet*(ship.rudderDamage?.32:1)*jetBoost-lateralSpeed)*response;
    }else if(marina&&normalTopSpeed()>5&&throttle>0&&!braking){
      // Large performance yachts build up speed progressively over open water.
      const target=topSpeed*throttle;
      const meters=Marinas.dataFor(marina.type)[0];
      const response=7500+Math.max(0,meters-8)*380;
      ship.v=Math.min(topSpeed,oldV+(target-oldV)*(1-Math.exp(-dt/(response*inertia))));
    }else if(ship.v>topSpeed){
      ship.v=topSpeed+Math.max(0,oldV-topSpeed)*Math.exp(-dt/(850*inertia));
    }else if(ship.v< -1.55){
      ship.v=-1.55+Math.min(0,oldV+1.55)*Math.exp(-dt/350);
    }
    if(!marina&&throttle<-.05&&oldV>0){
      const size=marina?Marinas.dataFor(marina.type)[0]:12;
      const stopTime=Math.max(650,Math.min(1700,650+size*25));
      ship.v=Math.min(ship.v,oldV*Math.exp(-dt*Math.abs(throttle)/stopTime));
      if(ship.v<.06)ship.v=0;
    }
    if(braking&&!kidsMode){const braking=Math.exp(-dt/(450*inertia));ship.v*=braking;ship.sway*=braking;ship.thrust*=braking;}
    if(marina?.weather&&!marina.isDocked())marina.weather.windForce(ship,Marinas.dataFor(marina.type)[0],ship.weatherExposure??1,dt/1000);
    if(marina)updateWaveJump(marina.type,dt/1000,Math.max(0,ship.v)/normalTopSpeed(),ship.weatherRough??0);
    let moveX=(Math.cos(ship.a)*ship.v-Math.sin(ship.a)*ship.sway)*dt*.057,moveY=(Math.sin(ship.a)*ship.v+Math.cos(ship.a)*ship.sway)*dt*.057;
    const drift=currentAt(ship.x,ship.y);
    moveX+=drift.x*dt/1000;moveY+=drift.y*dt/1000;
    // Ease to a stop when the controls are released alongside a dock.
    if(!throttle&&!turbo&&!sideInput&&!bowInput&&level().docks.some(d=>distance(d)<100)){
      const brake=Math.exp(-dt/((kidsMode?2400:460)*inertia));
      ship.v*=brake;ship.sway*=brake;ship.thrust*=brake;
    }
    moveX-=Math.sin(ship.a)*ship.roll*dt*.009;
    moveY+=Math.cos(ship.a)*ship.roll*dt*.009;
    const mapScale=level().mapScale??1;
    const travelSteps=Math.max(1,Math.ceil(Math.hypot(moveX,moveY)*mapScale/16));
    for(let i=0;i<travelSteps;i++)moveHull(moveX*mapScale/travelSteps,moveY*mapScale/travelSteps,dt*.057*mapScale/travelSteps);
    if(marina){
      checkPassage(from);if(transition)return;
      tickMarina(dt);
      if(!throttle&&!sideInput&&!bowInput&&!turbo){
        const decay=Math.exp(-dt/(310*inertia));
        ship.v*=decay;ship.sway*=decay;ship.thrust*=decay;
      }
      if(armedPort())updateProjectiles(dt);
      updateWake(dt);updateHud();return;
    }
    if(level().training&&distance(level().drop)<35){completeLevel();return;}

    if(mode==='playing')updateEnemies(dt);
    if(mode==='playing')checkCharges();
    if(mode==='playing')updateProjectiles(dt);
    if(mode==='playing')updateRescue(dt);
    if(mode==='playing')updateTraffic(dt);
    if(mode==='playing')updateBoarding(dt/gameSpeed());
    if(mode!=='playing'){updateHud();return;}
    updateWake(dt);updateHud();
  }
  let tempo=1;
  const gameSpeed=()=>speedRun?.timeTrial ? .75 : .75*tempo;
  function showTempo(){
    const fixed=!!speedRun?.timeTrial;
    const label=(fixed?1:tempo).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:2})+'×';
    $('#tempo-value').textContent=label;
    $('#tempo-down').disabled=fixed||tempo<=.5;
    $('#tempo-up').disabled=fixed||tempo>=2;
  }
  function changeTempo(delta){
    if(speedRun?.timeTrial)return;
    tempo=Math.min(2,Math.max(.5,tempo+delta));
    showTempo();
  }
  $('#tempo-down').addEventListener('click',()=>{changeTempo(-.25);$('#tempo-down').blur();});
  $('#tempo-up').addEventListener('click',()=>{changeTempo(.25);$('#tempo-up').blur();});
  showTempo();
  let sampleAt=0,frames=0,work=0,weatherWork=0,lastPaint=-Infinity,turboStickShown=false;
  function loop(now){
    const realDelta=Math.max(0,now-last);
    const dt=Math.min(100,realDelta);last=now;
    updateAdaptivePerformance(now,mode==='playing'&&!transition&&!helm&&!document.hidden&&!document.querySelector('dialog[open]'));
    if(helm){
      if(!document.hidden){
        helm.elapsed+=dt;
        helm.totalElapsed+=realDelta;
      }
      if(helm.totalElapsed>=helmTimeLimit){
        finishHelm(false);message('Zeit abgelaufen · Versuche die Ruderprobe erneut.');
        requestAnimationFrame(loop);return;
      }
      $('#helm-time').textContent=Math.ceil((helmTimeLimit-helm.totalElapsed)/1000)+' s';
      helm.position=1-Math.abs(1-(helm.elapsed/(1450-helm.hits*160))%2);
      $('#helm-needle').style.left=helm.position*100+'%';
      requestAnimationFrame(loop);return;
    }
    if(mode==='repair-play'){
      engineSound();
      if(!document.hidden)updateRepair(realDelta/1000);
      requestAnimationFrame(loop);return;
    }
    const active=mode==='playing'||mode==='victory'||mode==='sinking'||transition;
    if(document.hidden||(!active&&now-lastPaint<100)){requestAnimationFrame(loop);return;}
    const begin=performance.now();
    if(zoomPreview&&mode==='playing'&&!transition&&!guide.open&&!document.querySelector('dialog[open]')){zoomPreview.remaining-=dt;if(zoomPreview.remaining<=0){zoomMode=zoomPreview.target;zoomPreview=null;updateZoomButton();}}
    if(mode==='playing'&&!transition&&!guide.open&&!document.querySelector('dialog[open]')&&updateRaceStart(dt)){draw();requestAnimationFrame(loop);return;}
    if(mode==='playing'&&!transition&&!guide.open&&!document.hidden&&!document.querySelector('dialog[open]')){playTimePending+=dt/1000;if(playTimePending>=10)savePlayTime();recordScenario(dt/1000);}
    if(mode==='playing'&&!transition&&!guide.open&&!$('#speed-dialog').open)daylightElapsed+=dt/1000;
    engineSound();
    if(!guide.open){
      const elapsed=dt*gameSpeed(),steps=Math.ceil(elapsed/40);
      for(let i=0;i<steps;i++){
        update(elapsed/steps);
        updateOcean();
      }
      departureTip();
      const showTurbo=ship.turboing&&rightStick.y<-.55&&Math.abs(rightStick.x)<.22;
      if(showTurbo){
        const radius=stick.getBoundingClientRect().width*.34;
        const steering=kidsMode?0:Math.max(-1,Math.min(1,joystick.x));
        $('#joystick-knob').style.transform='translate(calc(-50% + '+steering*radius+'px),calc(-50% - '+radius+'px))';
      }else if(turboStickShown)showPilotStick();
      turboStickShown=showTurbo;
      if(dockedActions&&(dockedActions.map!==marina||Math.hypot(ship.x-dockedActions.x,ship.y-dockedActions.y)>75))dockedActions=null;
      const docked=!!dockedActions&&mode==='playing';
      const station=nearbyFuel();fuelAction.hidden=!station||!!fuelService;
      const berth=marina?.harbour?.target;
      const canDock=marina?.harbour?berth&&!marina.harbour.waiting&&Math.hypot(ship.x-berth.x,ship.y-berth.y)<55:marina?.atPort?.(ship)??true;
      $('#game-frame').classList.toggle('hide-dock',!!marina&&(!canDock||!!pedestrian||Math.hypot(ship.v,ship.sway)>.5));
      fuelAction.disabled=!station;
      fuelAction.title=station?'Tanken':'Zum Tanken die Tankstelle anfahren';
      const tank=$("#tank-indicator");tank.hidden=!marina;
      if(marina){const value=tankFraction();$("#tank-value").textContent=Math.round(value*100)+" %";$("#tank-needle").style.transform='rotate('+(-78+166*value+Math.max(0,value-.95)*100)+'deg)';tank.dataset.fuelLevel=value<.15?'red':value<.4?'yellow':'green';tank.classList.toggle("low",value<.15);}
      const action=shoreAction();
      dealerAction.hidden=!nearDealer();
      shoreButton.hidden=!action;
      shoreButton.disabled=!action;
      invitedCandidate=action&&!pedestrian&&(ship.socialGuests?.length??0)+(ship.deckPassengers??0)<Math.max(0,Marinas.passengerCapacity(marina.speedboat??marina.type)-1)?harborGuests().find(g=>Math.hypot(g.x-action.x,g.y-action.y)<65):null;
      inviteButton.hidden=!invitedCandidate;
      refreshJobStatus();
      if(action){
        const label=pedestrian?'Einsteigen · '+(action===ship?marina.type:action.type)[1]:'Aussteigen';
        if(shoreButton.textContent!==label)shoreButton.textContent=label;
      }
      else if(docked)shoreButton.textContent=pedestrian?'Einsteigen':'Aussteigen';
      draw();lastPaint=now;
    }
    const showFps=mode!=='title'&&(fpsBox.checked||performanceLevel>0||hasWeatherEffects()&&weatherQuality.mode==='auto'&&weatherQuality.level>0);
    if(fps.hidden===showFps){fps.hidden=!showFps;sampleAt=now;frames=work=weatherWork=0;}
    if(!fps.hidden){
      if(!active||guide.open){sampleAt=now;frames=work=weatherWork=0;}
      else{
        frames++;work+=performance.now()-begin;weatherWork+=weatherFrameMs;
        const span=now-sampleAt;
        if(span>=750){
          const weatherLabel=marina?.weather?' · Wetter '+(hasWeatherEffects()?MallorcaWeather.qualityNames[effectiveWeatherQuality()]+' ('+(weatherWork/frames).toFixed(2)+' ms JS)':'aus'):'';
          fps.textContent=((inSeaView()&&seaRenderer)||(marina?.gates&&islandView!=='2d'&&islandRenderer)?'3D':gpuActive&&!marina&&!speedRun?'WebGL 2':'2D')+' · '+Math.round(frames*1000/span)+' FPS · '+canvas.width+' × '+canvas.height+' · '+(work/frames).toFixed(1)+' ms JS'+(performanceLevel?' · FPS-Optimierung '+performanceLevel:'')+weatherLabel;
          sampleAt=now;frames=work=weatherWork=0;
        }
      }
    }
    requestAnimationFrame(loop);
  }
  window.addEventListener('keydown',e=>{
    if(raceCountdown>0&&mode==='playing'&&e.key!=='Escape'&&e.key.toLowerCase()!=='p'){blockedRaceKeys.add(e.code);e.preventDefault();return;}
    if(blockedRaceKeys.has(e.code)){e.preventDefault();return;}
    if(e.key==='Escape'&&$('#view-panel').matches(':popover-open')){
      e.preventDefault();$('#view-panel').hidePopover();return;
    }
    if(helm){
      if(e.key===' '||e.key==='Enter'){
        if(e.repeat)e.preventDefault();
        else if(e.target!==$('#helm-cancel')){e.preventDefault();hitHelm();}
      }
      return;
    }
    if(mode==='repair-play'){
      const key=e.key.length===1?e.key.toLowerCase():e.key;
      if(key===' '&&!e.repeat){e.preventDefault();jumpRepair();return;}
      if(['ArrowUp','ArrowDown','w','s'].includes(key)){
        e.preventDefault();keys.add(key);
      }
      return;
    }
    if(weatherCrateDialog.open||repairDialog.open||guide.open||mallorcaJobDialog.open||$('#cargo-dialog').open||$('#restart-dialog').open||$('#own-boat-dialog').open||$('#progress-dialog').open)return;
    if(e.key.toLowerCase()==='p'&&!e.repeat&&e.target.tagName!=='INPUT'&&(mode==='playing'||mode==='paused')){e.preventDefault();$('#pause-button').click();return;}
    if(e.target.matches?.('button:focus-visible')&&e.key==='Enter')return;
    if(e.code==='KeyF'&&!e.repeat&&e.target.tagName!=='INPUT'&&shoreAction()){e.preventDefault();changeTransport();return;}
    if(e.key==='Escape'&&document.body.classList.contains('fullscreen-fallback')){toggleFullscreen();return;}if(e.target.tagName==='INPUT'||mode!=='playing')return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Enter'].includes(e.key))e.preventDefault();const k=e.key===' '?' ':e.key.length===1?e.key.toLowerCase():e.key;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','q','e','x','y',' '].includes(k))takeWheel();keys.add(k);if((k===','||k==='.')&&!e.repeat)interact();if(k==='Enter'&&!e.repeat)beginFire();if(k==='ö'&&!e.repeat)aimBy(-.14);if(k==='ä'&&!e.repeat)aimBy(.14);if(k==='1'&&!e.repeat)selectWeapon('cannon');if(k==='2'&&!e.repeat)selectWeapon('torpedo');if(k==='Escape'&&mode==='playing'){mode='paused';setOverlay('KURZE PAUSE','Einmal durchatmen.','Dein Boot treibt ganz gemütlich im Hafen. Wenn du bereit bist, geht es weiter.','Weiterfahren',()=>{mode='playing';$('#overlay').classList.add('hidden');},'Ⅱ');}});
  window.addEventListener('keyup',e=>{blockedRaceKeys.delete(e.code);const k=e.key===' '?' ':e.key.length===1?e.key.toLowerCase():e.key;keys.delete(k);if(k==='Enter')releaseFire();});
  const restartDialog=$('#restart-dialog');
  const tasks=$('#berth-tasks');
  try{tasks.checked=localStorage.getItem('harbor.berthTasks')!=='off';}catch{}
  tasks.onchange=()=>{
    try{localStorage.setItem('harbor.berthTasks',tasks.checked?'on':'off');}catch{}
    if(!tasks.checked)marina?.harbour?.release();
    if(marina?.harbour)$('#status-message').textContent=marina.task;
    lastHud='';overviewPaint=null;
  };
  const steering=document.createElement('fieldset');
  steering.className='menu-group';
  steering.innerHTML='<legend>Steuerung</legend><div class="menu-button-grid"></div>';
  steering.querySelector('div').append($('#kids'),$('#dual'));
  $('#game-difficulty-options').before(steering);
  $('#map-options').before(anchorButton);
  const views=$('#view-panel');
  const view3d=document.createElement('button');
  view3d.type='button';view3d.textContent='3D-Ansicht';
  views.prepend(view3d);
  view3d.onclick=toggleFree3D;
  function positionViewPanel(){
    if(!views.matches(':popover-open'))return;
    const rect=$('#map-options').getBoundingClientRect();
    const below=innerHeight-rect.bottom-12,above=rect.top-12;
    const placeAbove=below<160&&above>below;
    const available=Math.max(40,placeAbove?above:below);
    views.style.maxHeight=Math.min(innerHeight*.64,available)+'px';
    views.style.top=placeAbove?'auto':(rect.bottom+5)+'px';
    views.style.bottom=placeAbove?(innerHeight-rect.top+5)+'px':'auto';
    views.style.right=Math.max(6,Math.min(innerWidth-300,innerWidth-rect.right))+'px';
  }
  views.addEventListener('beforetoggle',event=>{
    if(event.newState!=='open')return;
    view3d.hidden=inSeaView()||!!pedestrian||!anchor3dButton.hidden||mode!=='playing';
    requestAnimationFrame(positionViewPanel);
  });
  window.addEventListener('resize',positionViewPanel);
  document.addEventListener('fullscreenchange',()=>requestAnimationFrame(positionViewPanel));
  let restartPreviousMode=null;
  function closeRestart(){
    restartDialog.close();
    if(restartPreviousMode==='playing')mode='playing';
    restartPreviousMode=null;
    last=performance.now();
  }
  function openRestart(){
    if(mode==='title'||restartDialog.open||repairDialog.open)return;
    tasks.parentElement.hidden=!(marina?.harbour||marina?.gates);
    releaseControls();
    restartPreviousMode=mode;
    menu3d.textContent=inSeaView()?'2D-Ansicht einschalten':'3D-Ansicht einschalten';
    menu3d.disabled=mode!=='playing'||!!pedestrian;
    if(mode==='playing')mode='paused';
    syncDifficulty();
    $('#restart-screen').textContent=full()?'Vollbild verlassen':'Vollbild öffnen';
    $('#difficulty-change-info').textContent='Kollisionsschäden und Gegner reagieren sofort. Neue Strecken und Aufträge gelten ab dem nächsten Level oder bei Neustart.';
    updateWeaponShop();
    const repairButton=$('#menu-repair');
    repairButton.disabled=restartPreviousMode!=='playing'||ship.energy>=2||coins<repairPrice();
    repairButton.textContent='Reparaturspiel · '+repairPrice()+' Münzen';
    Marinas.showInertia(restartDialog,marina&&!marina.speedboat?(marina.originalLength??marina.type[3]):0);
    $('#weather-menu-setting').hidden=!marina?.weather;
    $('#weather-quality-menu-setting').hidden=!marina?.weather;
    Harbour.menu(marina,ship);
    $('#menu-extras').hidden=!marina&&!speedRun;
    restartDialog.showModal();
  }
  function radioAudio(text,volume,noise){
    if(noise&&soundOn&&enableAudio()){
      spray(1700,.17,.025*volume);
      voice(1050,.06,'sine',.018*volume,900,.09);
    }
    if(!restartDialog.open)message(text,5200);
    return soundOn?soundVolume:0;
  }
  $('#menu-extras').onclick=()=>Marinas.showExtras(marina?.speedboat??marina?.type??speedRun.type);
  for(const button of document.querySelectorAll('[data-call]')){
    button.onclick=()=>{
      const reply=Harbour.call(marina,ship,button.dataset.call);
      Harbour.transmit(reply,false,radioAudio);
      lastHud='';
    };
  }
  $('#next-daylight').addEventListener('click',()=>{
    const from=activeDaylight(),to=Daylight.next(from.name);
    const started=performance.now();
    daylightTransition={from,to,started};
    if(speedRun?.route.sea)seaDaylightTransition={to:to.name==='Nacht'?2:to.name==='Abend'?1:0,started};
    closeRestart();message(to.name+' beginnt in 15 Sekunden.',3500);
  });
  function updateWeaponShop(){
    for(const [name,price] of [['cannon',3],['torpedo',5]]){
      const button=$('#buy-'+name);
      button.disabled=coins<price;
      button.textContent=(name==='cannon'?'Panzergranate':'Schnelltorpedo')+' · '+price+' Münzen · Vorrat '+specialAmmo[name];
    }
    $('#weapon-shop-coins').textContent=coins+' Münzen verfügbar';
  }
  for(const [name,price] of [['cannon',3],['torpedo',5]]){
    $('#buy-'+name).addEventListener('click',()=>{
      if(coins<price)return;
      changeCoins(-price);specialAmmo[name]++;saveAmmo();updateWeaponShop();updateHud();
    });
  }
  $('#menu-repair').addEventListener('click',()=>{
    if(restartPreviousMode!=='playing'||ship.energy>=2||coins<repairPrice())return;
    closeRestart();
    offerRepair();
  });
  $('#restart-button').addEventListener('click',openRestart);
  $('#game-difficulty').addEventListener('click',openRestart);
  menu3d.addEventListener('click',()=>{
    closeRestart();
    toggleFree3D();
  });
  document.querySelectorAll('[data-game-difficulty]').forEach(b=>b.addEventListener('click',()=>{
    selectedDifficulty=Number(b.dataset.gameDifficulty);
    syncDifficulty();updateHud();
    $('#difficulty-change-info').textContent=difficultyNames[selectedDifficulty]+' aktiv. '+(level().difficulty===selectedDifficulty?'Das aktuelle Level passt bereits zur Auswahl.':'Die bestehende Karte und Ladung bleiben bis zum nächsten Level oder Neustart erhalten.');
  }));
  const scaleButton=$('#ship-scale');
  function showShipScale(){scaleButton.textContent='Schiffsgröße '+shipScale.toLocaleString('de-DE',{minimumFractionDigits:2})+'×';}
  showShipScale();
  scaleButton.addEventListener('click',()=>{
    const previous=shipScale,choices=[.5,.75,1,1.25];
    shipScale=choices[(choices.indexOf(shipScale)+1)%choices.length];
    if(shipScale>previous&&collisionInfo(ship)){
      shipScale=previous;
      $('#difficulty-change-info').textContent='Hier ist zu wenig Platz für ein größeres Schiff. Fahre zuerst in freies Wasser.';
    }else{
      try{localStorage.setItem('harbor.shipScale',String(shipScale));}catch{}
      $('#difficulty-change-info').textContent='Schiffsgröße geändert. Die Einstellung bleibt auch für weitere Level erhalten.';
    }
    showShipScale();
  });
  $('#restart-screen').addEventListener('click',()=>{closeRestart();toggleFullscreen();});
  $('#restart-cancel').addEventListener('click',closeRestart);
  restartDialog.addEventListener('cancel',e=>{e.preventDefault();closeRestart();});
  $('#restart-level').addEventListener('click',()=>{
    closeRestart();
    if(speedRun){
      releaseControls();
      chooseSpeed(speedChoice.index,Speedboats.boats.indexOf(speedChoice.type),undefined,!!speedChoice.timeTrial);
      return;
    }
    transition=null;
    mode='playing';
    levelIndex=difficultyLevelIndex(level(),selectedDifficulty);
    resetLevel();updateHud();
    $('#overlay').classList.add('hidden');
    last=performance.now();
    message(speedRun?'Fahre zum markierten Ziel.':marina?marina.task:level().text);
  });
  $('#restart-game').addEventListener('click',()=>{
    closeRestart();
    $('#back-menu').click();
    last=performance.now();
  });
  $('#pause-button').addEventListener('click',()=>{if(mode==='playing'){mode='paused';setOverlay('KURZE PAUSE','Einmal durchatmen.','Dein Boot treibt ganz gemütlich im Hafen. Wenn du bereit bist, geht es weiter.','Weiterfahren',()=>{mode='playing';$('#overlay').classList.add('hidden');},'Ⅱ');}else if(mode==='paused'){mode='playing';$('#overlay').classList.add('hidden');}});
  $('#sound-toggle').addEventListener('click',e=>{soundOn=!soundOn;e.currentTarget.setAttribute("aria-pressed",String(soundOn));e.currentTarget.innerHTML=(soundOn?'♫':'♪')+' <span>'+(soundOn?'TON AN':'TON AUS')+'</span>';if(!soundOn){fadeOpening();fanfare.pause();if(introPending)startBackgroundAfterIntro();}else {audioPlaybackFailed=false;enableAudio();if(firstDeparture&&!introPlayed)tryIntro();else tone(650,.1);if(musicOn){resetMusic();musicNote();}}});
  $('#music-toggle').addEventListener('click',e=>{
    if(!enableAudio())return;
    musicOn=!musicOn;
    if(musicOn){introPending=false;clearTimeout(introDelay);}
    e.currentTarget.setAttribute('aria-pressed',String(musicOn));
    e.currentTarget.innerHTML=(musicOn?'♫':'♪')+' <span>'+(musicOn?'MUSIK AN':'MUSIK AUS')+'</span>';
    musicBus.gain.setTargetAtTime(musicOn ? .52*musicVolume : 0,audio.currentTime,.40);
    if(musicOn){fadeOpening();resetMusic();clearInterval(musicTimer);musicNote();musicTimer=setInterval(musicNote,350);}
    else {clearInterval(musicTimer);stopMusic();}
  });
  for(const id of ['sound','music','starter','idle','sea']){
    const key=id+'Volume';
    const slider=$('#'+id+'-volume');
    if(id in motorVolume)try{
      const saved=localStorage.getItem('harbor.'+key);
      if(saved!==null&&Number.isFinite(Number(saved)))motorVolume[id]=Math.max(0,Math.min(1,Number(saved)));
    }catch{}
    slider.value=Math.round((id==='sound'?soundVolume:id==='music'?musicVolume:motorVolume[id])*100);
    const display=()=>slider.parentElement.querySelector('output').textContent=slider.value==='0'?'Aus':slider.value+' %';
    display();
    slider.addEventListener('input',()=>{
      display();
      const value=Number(slider.value)/100;
      if(id==='sound'){soundVolume=value;if(soundBus)soundBus.gain.setTargetAtTime(value,audio.currentTime,.05);}
      else if(id==='music'){musicVolume=value;if(musicBus)musicBus.gain.setTargetAtTime(musicOn?.52*value:0,audio.currentTime,.05);}
      else {
        motorVolume[id]=value;
        if(id==='sea'&&coastalAudio)coastalAudio.seaBus.gain.setTargetAtTime(value,audio.currentTime,.05);
      }
      try{localStorage.setItem('harbor.'+key,String(value));}catch{}
    });
  }
  const settingsPopups=[['auto-zoom-button','auto-zoom-popup'],['sound-volume-button','sound-volume-wrap'],['music-volume-button','music-volume-wrap']].map(([button,popup])=>({button:$('#'+button),popup:$('#'+popup)}));
  function closeSettings(){for(const item of settingsPopups){item.popup.hidden=true;item.button.setAttribute('aria-expanded','false');}}
  for(const item of settingsPopups)item.button.addEventListener('click',()=>{
    const opening=item.popup.hidden;closeSettings();item.popup.hidden=!opening;item.button.setAttribute('aria-expanded',String(opening));
  });
  document.addEventListener('pointerdown',e=>{if(!settingsPopups.some(item=>item.button.contains(e.target)||item.popup.contains(e.target)))closeSettings();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSettings();});
  document.querySelectorAll('[data-difficulty]').forEach(button=>button.addEventListener('click',()=>{selectedDifficulty=Number(button.dataset.difficulty);updateStartButton();document.querySelectorAll('[data-difficulty]').forEach(b=>b.classList.toggle('selected',b===button));$('#level-code-input').value='';$('#code-feedback').textContent='Code nach einem Levelaufstieg notieren und hier eingeben.';$('#code-feedback').classList.remove('error');}));
  // Analog touch joystick: up/down throttle, left/right steering.
  const stopHolds=[];
  const stick=$('#joystick');
  const stickLock=$('#joystick-lock');
  const throttleToggle=$('#throttle-toggle'),throttleLever=$('#throttle-lever'),throttleRange=$('#throttle-range');
  let throttleMode=false;
  function leverThrottle(x,y){
    const setting=Number(throttleRange.value)/100;
    if(setting===0)return Math.max(-1,Math.min(1,-y));
    return y>.45&&Math.abs(x)<.22?-Math.min(1,y):setting;
  }
  function setThrottleMode(active){
    throttleMode=active;throttleLever.hidden=!active;throttleToggle.setAttribute('aria-pressed',String(active));
    throttleRange.value=0;
    showLever();
    if(active)resetLeftStick();
  }
  for(const name of ['pointerdown','pointermove','pointerup','pointercancel','click'])throttleLever.addEventListener(name,event=>event.stopPropagation());
  let leverDrag=null,lastLeverTap=0,previousLeverValue=0;
  function showLever(){
    const value=Number(throttleRange.value);
    throttleLever.style.setProperty('--lever-position',`${50-value*.36}%`);
    $('#throttle-value').textContent=(value>0?'+':'')+value+' %';
    stick.classList.toggle('lever-steering',throttleMode&&value!==0);
    if(throttleMode&&value===0&&previousLeverValue!==0&&stickLocked)resetLeftStick();
    previousLeverValue=value;
  }
  throttleRange.addEventListener('input',showLever);
  throttleLever.addEventListener('pointerdown',event=>{
    if(event.button!==0)return;
    event.preventDefault();leverDrag={id:event.pointerId,y:event.clientY,value:Number(throttleRange.value),time:event.timeStamp,moved:false};
    throttleLever.setPointerCapture(event.pointerId);
  });
  throttleLever.addEventListener('pointermove',event=>{
    if(!leverDrag||event.pointerId!==leverDrag.id)return;
    event.preventDefault();
    if(Math.abs(leverDrag.y-event.clientY)>6)leverDrag.moved=true;
    if(leverDrag.moved){
      throttleRange.value=Math.round(Math.max(-100,Math.min(100,leverDrag.value+(leverDrag.y-event.clientY)*.5)));showLever();
    }
  });
  throttleLever.addEventListener('pointerup',event=>{
    if(leverDrag?.id!==event.pointerId)return;
    if(!leverDrag.moved&&event.timeStamp-leverDrag.time<400){
      if(lastLeverTap&&event.timeStamp-lastLeverTap<400){throttleRange.value=0;showLever();lastLeverTap=0;}
      else{
        const bounds=throttleLever.getBoundingClientRect();
        const position=(event.clientY-bounds.top)/bounds.height;
        // Reverse to forward passes through neutral on a quick tap.
        throttleRange.value=position<.33?(leverDrag.value<0?0:100):position>.67?-100:0;
        showLever();lastLeverTap=event.timeStamp;
      }
    }else lastLeverTap=0;
    leverDrag=null;
  });
  for(const name of ['pointercancel','lostpointercapture'])throttleLever.addEventListener(name,event=>{if(leverDrag?.id===event.pointerId)leverDrag=null;});
  throttleToggle.addEventListener('pointerdown',event=>event.stopPropagation());
  throttleToggle.addEventListener('click',event=>{
    event.stopPropagation();
    if(mode==='playing'&&!pedestrian)setThrottleMode(!throttleMode);
  });
  let stickLocked=false,resetLeftStick=()=>{};
  function setStickLock(active){stickLocked=active;stickLock.setAttribute('aria-pressed',String(active));stickLock.setAttribute('aria-label',active?'Joystick-Feststellung lösen':'Joystick feststellen');}
  stickLock.addEventListener('pointerdown',e=>e.stopPropagation());
  stickLock.addEventListener('click',e=>{e.stopPropagation();if(pedestrian&&mode==='playing'){if(!pedestrian.jump)pedestrian.jump={x:pedestrian.x,y:pedestrian.y,angle:pedestrian.a,elapsed:0,distance:70};stickLock.blur();return;}setStickLock(!stickLocked);if(!stickLocked)resetLeftStick();stickLock.blur();});
  const kidsButton=$('#kids'),normalStickLabel=stick.getAttribute('aria-label');
  let kidsMode=false;
  function setKidsMode(active){
    kidsMode=active;lastHud='';
    kidsButton.setAttribute('aria-pressed',String(active));
    stick.setAttribute('aria-label',active?'Direkt fahren: oben Norden, rechts Osten, unten Süden, links Westen':normalStickLabel);
    stick.classList.toggle('compass',active);
    stick.querySelectorAll('.joystick-axis').forEach((el,i)=>el.textContent=(active?['N','S','W','O']:['▲','RÜCK','◀','▶'])[i]);
  }
  try{setKidsMode(localStorage.getItem('harbor.kids')==='1');}catch{}
  kidsButton.addEventListener('click',()=>{
    releaseControls();setKidsMode(!kidsMode);kidsButton.blur();
    try{localStorage.setItem('harbor.kids',kidsMode?'1':'0');}catch{}
    message(kidsMode?'Kindermodus an · Rechts fährt nach Osten.':'Normale Steuerung · Links und rechts lenken.');
  });
  const rightStick={x:0,y:0,pointerId:null};
  const hornButton=$('#horn-button');
  const swapOptions=document.querySelectorAll('[data-swap-throttle]');
  const menuSwap=swapOptions[0].closest('label').cloneNode(true);
  steering.append(menuSwap);
  function setSwapControls(swap){
    const right=$('#right-stick');
    (swap?right:stick).append(throttleToggle,throttleLever);
    (swap?stick:right).append(hornButton);
    $('#game-frame').classList.toggle('swapped-controls',swap);
    document.querySelectorAll('[data-swap-throttle]').forEach(input=>input.checked=swap);
    try{localStorage.setItem('harbor.swapThrottle',swap?'yes':'no');}catch{}
  }
  document.querySelectorAll('[data-swap-throttle]').forEach(input=>input.addEventListener('change',()=>setSwapControls(input.checked)));
  let swapControls=false;try{swapControls=localStorage.getItem('harbor.swapThrottle')==='yes';}catch{}
  setSwapControls(swapControls);
  let hornPress=null;
  function finishHorn(cancelled=false){
    if(!hornPress)return;
    const press=hornPress;hornPress=null;
    clearTimeout(press.timer);
    hornButton.setAttribute('aria-pressed','false');
    if(hornButton.hasPointerCapture(press.id))hornButton.releasePointerCapture(press.id);
    if(!cancelled&&!press.long)reactToHorn(false);
    if(press.sound){
      const remaining=cancelled?0:Math.max(0,160-(performance.now()-press.started));
      setTimeout(()=>press.sound.stop(),remaining);
    }
  }
  hornButton.addEventListener('pointerdown',event=>{
    event.stopPropagation();event.preventDefault();
    if(mode!=='playing'||pedestrian||transition||hornPress||event.button!==0)return;
    hornButton.setPointerCapture(event.pointerId);
    hornButton.setAttribute('aria-pressed','true');
    const press={id:event.pointerId,started:performance.now(),long:false,sound:startPlayerHorn()};
    hornPress=press;
    reactToHorn(false,false);
    press.timer=setTimeout(()=>{
      if(hornPress!==press||mode!=='playing')return;
      press.long=true;press.sound?.warn();reactToHorn(true);
    },650);
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])hornButton.addEventListener(name,event=>{
    event.stopPropagation();
    if(hornPress?.id===event.pointerId)finishHorn(name!=='pointerup');
  });
  hornButton.addEventListener('click',event=>{
    event.stopPropagation();
    if(event.detail===0&&mode==='playing'&&!pedestrian&&!transition&&!hornPress){
      const sound=startPlayerHorn();
      reactToHorn(false);
      if(sound)setTimeout(()=>sound.stop(),180);
    }
  });
  stopHolds.push(()=>finishHorn(true));
  // A new touch on a control with an unfinished touch clears the old input.
  const activeTouchControls=new Map();
  document.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='touch')return;
    const control=e.target.closest?.('.touch-action');
    if(!control)return;
    if(activeTouchControls.has(control)){
      activeTouchControls.delete(control);
      releaseControls();
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    activeTouchControls.set(control,e.pointerId);
  },true);
  for(const name of ['pointerup','pointercancel','lostpointercapture']){
    document.addEventListener(name,e=>{
      for(const [control,id] of activeTouchControls)if(id===e.pointerId)activeTouchControls.delete(control);
    },true);
  }
  function bindStick(element,state,activeMode='playing'){
    const handle=element.querySelector('.joystick-knob');
    let press=null,lastTap=-Infinity;
    function move(e){
      if(state.pointerId!==e.pointerId)return;
      const r=element.getBoundingClientRect(),radius=r.width*.34;
      if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>14)press.moved=true;
      const dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;
      const travel=Math.hypot(dx,dy),visual=radius/Math.max(radius,travel);
      const scale=state===joystick&&kidsMode?Math.max(radius,travel/1.5):Math.max(radius,travel);
      state.x=dx/scale;state.y=dy/scale;
      if(state===joystick&&throttleMode&&!pedestrian&&Number(throttleRange.value)!==0){
        if(!(state.y>.45&&Math.abs(state.x)<.22))state.y=0;
        else state.x=0;
        showPilotStick();
      }else
      handle.style.transform='translate(calc(-50% + '+dx*visual+'px),calc(-50% + '+dy*visual+'px))';
      element.classList.toggle('boost',state===rightStick&&(state.y<-.55&&Math.abs(state.x)<.22));
    }
    function reset(){
      if(state===joystick)setStickLock(false);
      const id=state.pointerId;
      state.pointerId=null;state.x=state.y=0;
      press=null;lastTap=-Infinity;
      if(id!==null&&element.hasPointerCapture(id))element.releasePointerCapture(id);
      element.classList.remove('active','boost');
      handle.style.transform='translate(-50%,-50%)';
    }
    if(state===joystick)resetLeftStick=reset;
    element.addEventListener('pointerdown',e=>{
      if(mode!==activeMode)return;
      if(activeMode==='playing')takeWheel();
      e.preventDefault();
      const now=performance.now();
      if(state.pointerId!==null){
        // A new contact can recover even when the previous touch-end was lost.
        reset();lastTap=now;return;
      }
      if(now-lastTap<=360){
        reset();return;
      }
      element.setPointerCapture(e.pointerId);
      press={at:now,x:e.clientX,y:e.clientY,moved:false};
      state.pointerId=e.pointerId;element.classList.add('active');move(e);
    });
    element.addEventListener('pointermove',move);
    for(const name of ['pointerup','pointercancel','lostpointercapture']){
      element.addEventListener(name,e=>{
        if(state.pointerId!==e.pointerId)return;
        if(state===joystick&&stickLocked&&name==='pointerup'&&!(throttleMode&&!pedestrian&&Number(throttleRange.value)===0)){
          state.pointerId=null;press=null;lastTap=-Infinity;
          if(element.hasPointerCapture(e.pointerId))element.releasePointerCapture(e.pointerId);
          return;
        }
        const now=performance.now();
        const tap=name==='pointerup'&&press&&!press.moved&&now-press.at<=300;
        const rect=element.getBoundingClientRect();
        const centerTap=tap&&state===joystick&&pedestrian&&Math.hypot(press.x-rect.left-rect.width/2,press.y-rect.top-rect.height/2)<rect.width*.2;
        if(centerTap&&!pedestrian.jump)pedestrian.jump={x:pedestrian.x,y:pedestrian.y,angle:pedestrian.a,elapsed:0,distance:70};
        reset();
        if(tap)lastTap=now;
      });
    }
    stopHolds.push(reset);
  }
  bindStick(stick,joystick);
  bindStick($('#right-stick'),rightStick);
  bindStick($('#repair-stick'),repairStick,'repair-play');
  $('#repair-jump').addEventListener('pointerdown',e=>{e.preventDefault();jumpRepair();});
  $('#repair-jump').addEventListener('click',e=>{if(e.detail===0)jumpRepair();});
  $('#repair-accept').addEventListener('click',()=>{
    if(mode==='repair-offer')beginRepair();
    else if(mode==='repair-result'){
      if(!repairWon&&coins>=repairPrice())beginRepair();
      else resumeAfterRepair();
    }
  });
  $('#repair-decline').addEventListener('click',resumeAfterRepair);
  repairDialog.addEventListener('cancel',e=>e.preventDefault());
  const dualButton=$('#dual');
  function setDual(active){
    $('.touch-controls').classList.toggle('dual',active);
    dualButton.setAttribute('aria-pressed',String(active));
  }
  setDual(true);
  try{setDual(localStorage.getItem('harbor.dual')!=='0');}catch{}
  dualButton.addEventListener('click',()=>{
    const active=dualButton.getAttribute('aria-pressed')!=='true';
    releaseControls();setDual(active);dualButton.blur();
    try{localStorage.setItem('harbor.dual',active?'1':'0');}catch{}
    message(active?'Rechts: ◀ ▶ seitlich · ▲ Turbo · ↙ ↘ drehen ab Level 4':'Manövertasten aktiv');
  });
  $('#dock-button').addEventListener('click',interact);
  $('#port-task').addEventListener('click',interact);
  function bindJetButton(id,key){const button=$(id),down=e=>{e.preventDefault();if(mode!=='playing')return;keys.add(key);button.setPointerCapture(e.pointerId);},up=()=>keys.delete(key);button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointercancel',up);button.addEventListener('lostpointercapture',up);}
  bindJetButton('#port-button','q');bindJetButton('#starboard-button','e');bindJetButton('#bow-button','y');bindJetButton('#stern-button','x');
  const turboButton=$('#turbo-button');turboButton.addEventListener('pointerdown',e=>{e.preventDefault();if(mode!=='playing')return;turboHeld=true;turboButton.setPointerCapture(e.pointerId);});const releaseTurbo=()=>{turboHeld=false;};turboButton.addEventListener('pointerup',releaseTurbo);turboButton.addEventListener('pointercancel',releaseTurbo);turboButton.addEventListener('lostpointercapture',releaseTurbo);
  let aimInput=0,aimPointer=null;
  const aimStick=$('#aim-stick'),aimHandle=aimStick.querySelector('i');
  function resetAim(){const id=aimPointer;aimPointer=null;aimInput=0;aimHandle.style.left='50%';if(id!==null&&aimStick.hasPointerCapture(id))aimStick.releasePointerCapture(id);}
  function moveAim(e){if(e.pointerId!==aimPointer)return;const r=aimStick.getBoundingClientRect();aimInput=Math.max(-1,Math.min(1,(e.clientX-r.left-r.width/2)/(r.width*.42)));aimHandle.style.left=(50+aimInput*35)+'%';}
  aimStick.addEventListener('pointerdown',e=>{if(mode!=='playing'||aimStick.disabled||aimPointer!==null)return;e.preventDefault();aimPointer=e.pointerId;aimStick.setPointerCapture(e.pointerId);moveAim(e);});
  aimStick.addEventListener('pointermove',moveAim);
  for(const name of ['pointerup','pointercancel','lostpointercapture'])aimStick.addEventListener(name,e=>{if(e.pointerId===aimPointer)resetAim();});
  stopHolds.push(resetAim);
  let mapAimPointer=null;
  function aimAtMap(e){if(!kidsMode||mode!=='playing'||!weaponAvailable('cannon'))return;const {x,y}=mapPointer(e),pose=cannonPose(ship),offset=playerCannonMount()*shipScale;if(x<0||x>(speedRun?.route.width??marina?.width??W)||y<0||y>(speedRun?.route.height??marina?.height??H))return;weaponAngle=Math.atan2(y-pose.y-Math.sin(pose.a)*offset,x-pose.x-Math.cos(pose.a)*offset);aimVisibleUntil=time*1000+1450;}
  canvas.addEventListener('pointerdown',e=>{if(ownBoatTap?.id===e.pointerId||e.pointerType!=='touch'||!kidsMode||mode!=='playing'||!weaponAvailable('cannon')||mapAimPointer!==null)return;mapAimPointer=e.pointerId;canvas.setPointerCapture(e.pointerId);aimAtMap(e);});
  canvas.addEventListener('pointermove',e=>{if(e.pointerId===mapAimPointer)aimAtMap(e);});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{if(e.pointerId===mapAimPointer)mapAimPointer=null;});
  stopHolds.push(()=>{const id=mapAimPointer;mapAimPointer=null;if(id!==null&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);});
  $('#weapon-button').addEventListener('click',e=>{e.preventDefault();cycleWeapon();});
  const fireButton=$('#fire-button');fireButton.addEventListener('pointerdown',e=>{e.preventDefault();fireButton.setPointerCapture(e.pointerId);beginFire();});fireButton.addEventListener('pointerup',releaseFire);fireButton.addEventListener('pointercancel',()=>{fireHeld=false;chargingAt=0;});fireButton.addEventListener('lostpointercapture',releaseFire);
  const frame=$('#game-frame'),fullscreenButton=$('#fullscreen-button'),fullscreenHudButton=$('#fullscreen-hud-button');
  const compactScreen=matchMedia('(pointer:coarse) and (orientation:landscape)');
  function syncFullscreen(){
    const active=!!document.fullscreenElement||document.body.classList.contains('fullscreen-fallback');
    document.documentElement.classList.toggle('game-full',active);
    const mobile=matchMedia('(pointer:coarse)').matches;
    const label=mode!=='title'?'Optionen öffnen':active?'Vollbild verlassen':'Vollbild öffnen';
    fullscreenHudButton.setAttribute('aria-label',label);
    fullscreenButton.setAttribute('aria-label',label);
    fullscreenButton.innerHTML=(mode!=='title'?'☰':active?'⤢':'⛶')+' <span>'+(mode!=='title'?'OPTIONEN':active?'BEENDEN':'VOLLBILD')+'</span>';
    $('#screen-button').textContent=mode!=='title'?'☰ Optionen':active?'⤢ Beenden':'⛶ Vollbild';
    fullscreenHudButton.textContent=mode!=='title'?'☰':active?'⤢':'⛶';
    const target=active||compactScreen.matches?$('#screen-audio'):$('.top-actions');
    target.append($('#sound-toggle'),$('#sound-volume-button'),$('#sound-volume-wrap'),$('#music-toggle'),$('#music-volume-button'),$('#music-volume-wrap'));
    $('#sound-toggle').setAttribute('aria-pressed',String(soundOn));
    $('#music-toggle').setAttribute('aria-pressed',String(musicOn));
  }
  compactScreen.addEventListener('change',syncFullscreen);
  syncFullscreen();
  async function toggleFullscreen(){const active=!!document.fullscreenElement||document.body.classList.contains('fullscreen-fallback');try{if(active){if(document.fullscreenElement)await document.exitFullscreen();else document.body.classList.remove('fullscreen-fallback');}else if(matchMedia('(pointer:coarse)').matches){document.body.classList.add('fullscreen-fallback');}else if(frame.requestFullscreen){await frame.requestFullscreen();}else document.body.classList.add('fullscreen-fallback');}catch(_){document.body.classList.toggle('fullscreen-fallback',!active&&!document.fullscreenElement);}syncFullscreen();}
  function planHarbourParking(){
    const berth=marina.demoBerth(pilotPath.index++);
    const outward=berth.a, fairway=berth.fairwayY;
    const departure=pilotPath.berth;
    const steps=[];
    if(departure)steps.push({x:departure.x,y:fairway,a:departure.a,speed:30});
    const direction=berth.x>=ship.x?1:-1;
    const offset=Math.min(34,Math.abs(berth.x-ship.x)*.18)*direction;
    const approach=[berth.x-offset,fairway];
    const route=Luxury.roundedRoute([[ship.x,ship.y],...steps.map(p=>[p.x,p.y]),approach,[berth.x,fairway]],45).slice(1);
    steps.length=0;
    for(const [x,y] of route)steps.push({x,y,speed:45});
    const sign=pilotPath.index%2?1:-1;
    const shortY=berth.y+Math.sin(outward)*Math.min(24,Math.abs(fairway-berth.y)*.25);
    steps.push({x:berth.x+sign*5,y:shortY,a:outward+sign*.085,speed:17,reverse:true});
    steps.push({x:berth.x,y:berth.y,a:outward,speed:11,reverse:true});
    steps.push({x:berth.x,y:berth.y,a:outward,pause:3});
    pilotPath.berth=berth;
    pilotPath.steps=steps;
    lastHud='';
  }
  function cruiseHarbour(dt){
    if(!pilotPath.steps.length)planHarbourParking();
    const step=pilotPath.steps[0],seconds=dt/1000;
    const distance=Math.hypot(step.x-ship.x,step.y-ship.y);
    const before=ship.a;
    ship.thrust=ship.throttle=0;
    if(step.pause!==undefined){
      ship.v=ship.sway=ship.turn=0;
      step.pause-=seconds;if(step.pause<=0)pilotPath.steps.shift();
    }else{
      const target=step.a??Math.atan2(step.y-ship.y,step.x-ship.x);
      const next=Luxury.steerTraffic(ship,step.x,step.y,seconds,step.speed,target);
      const dx=next.x-ship.x,dy=next.y-ship.y;
      ship.x=next.x;ship.y=next.y;
      ship.v=(step.reverse?-1:1)*Math.hypot(dx,dy)/Math.max(.001,seconds)/57;
      ship.sway=0;ship.turn=Math.max(-1,Math.min(1,Speedboats.angleDiff(ship.a,before)/Math.max(.001,seconds)));
      ship.thrust=ship.throttle=Math.abs(ship.v)*.7;
      if(next.reached&&(!step.reverse||Math.abs(Speedboats.angleDiff(target,ship.a))<.035))pilotPath.steps.shift();
    }
    ship.propellerDrive=ship.throttle;
    ship.engineDir=ship.v<0?-1:1;
    updateWake(dt);
    const angle=ship.a+headingAngle()+(ship.v<0?Math.PI:0);
    joystick.x=kidsMode?Math.cos(angle)*ship.throttle:ship.turn;
    joystick.y=kidsMode?Math.sin(angle)*ship.throttle:-Math.sign(ship.v)*ship.throttle;
    showPilotStick();
    updateHud();
  }
  function startScenario(auto=false){
    if(!document.fullscreenElement&&!document.body.classList.contains('fullscreen-fallback'))toggleFullscreen();
    start();
    if(auto&&!raceCountdown){
      releaseControls();
      $('#take-wheel').hidden=false;
      if(marina){
        pilotPath={index:0,steps:[]};
        marina.setDemo(true,ship);
        lastHud='';
        cruiseHarbour(0);
        message(marina.task);
        return;
      }
      pilotPath=speedRun?[[900,2350],[1600,2200],[2220,2020],[2750,1670],[3250,1210],[3760,900],speedRun.route.goal]:[level().drop];
    }
  }

  const full=()=>document.documentElement.classList.contains('game-full');
  for(const name of ['wheel','gesturestart','gesturechange','touchmove']){
    document.addEventListener(name,e=>{
      if(!full())return;
      if(name==='touchmove'&&e.target.closest?.('.settings-popup,#sea-zoom-control')&&e.touches.length===1)return;
      if(e.target.closest?.('.overlay,#destinations,#mallorca-dialog,#fleet-dialog,#speed-dialog,#boat-extras,#weather-crate-dialog,#own-boat-dialog,#progress-dialog,#keys-dialog,#cargo-dialog,#restart-dialog,#helm-dialog,#repair-dialog:not(:has(#repair-stick.active))')&&!e.ctrlKey&&!name.startsWith('gesture')&&!(e.touches?.length>1))return;
      e.preventDefault();
    },{passive:false});
  }
  window.addEventListener('keydown',e=>{
    if(full()&&((e.ctrlKey||e.metaKey)&&['+','-','=','0'].includes(e.key)||['PageDown','PageUp','Home','End'].includes(e.key)))e.preventDefault();
  });
  function screenControl(){
    if(mode!=='title')openRestart();
    else toggleFullscreen();
  }
  fullscreenButton.addEventListener('click',screenControl);fullscreenHudButton.addEventListener('click',screenControl);document.addEventListener('fullscreenchange',syncFullscreen);
  const guide=$('#keys-dialog'), controls=$('.touch-controls'), viewport=$('.canvas-wrap');
  function releaseControls(){
    activeTouchControls.clear();
    keys.clear();
    turboHeld=fireHeld=false;
    chargingAt=0;
    throttleRange.value=0;
    showLever();
    stopHolds.forEach(stop=>stop());
  }
  $('#keys-button').addEventListener('click',()=>{
    releaseControls();
    guide.showModal();guide.scrollTop=0;
  });
  $('#close-keys').addEventListener('click',()=>guide.close());
  guide.addEventListener('close',()=>{last=performance.now();$('#keys-button').blur();});
  window.addEventListener('blur',releaseControls);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){resetQualitySample();releaseControls();engineSound();}});
  $('#screen-button').addEventListener('click',screenControl);
  function sizeControls(repaint=true){
    const width=viewport.clientWidth,height=viewport.clientHeight;
    const scale=Math.min(width/W,height/H);
    if(!scale)return;
    const physicalScale=scale*(window.devicePixelRatio||1);
    // On very large displays start at a lower internal resolution and scale the canvas.
    if(autoResolution===null||Math.abs(lastPhysicalScale-physicalScale)>.35){
      autoResolution=physicalScale>=2.4?1.25:Math.max(1,Math.min(1.75,Math.ceil(physicalScale*4)/4));
      resetQualitySample();lastPhysicalScale=physicalScale;
    }
    const resolution=(renderQuality==='auto'?autoResolution:Number(renderQuality))*performanceScales[performanceLevel];
    if(canvas.width!==Math.round(W*resolution)){
      canvas.width=Math.round(W*resolution);canvas.height=Math.round(H*resolution);
      ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
      patterns.water=patterns.grass=patterns.wood=null;
      if(repaint!==false)draw();
    }

  }
  const layoutObserver=new ResizeObserver(sizeControls);
  layoutObserver.observe(viewport);
  layoutObserver.observe(controls);
  window.addEventListener('resize',sizeControls);
  showCoins();resetLevel();updateHud();setOverlay('WILLKOMMEN IM HAFEN','Hafen-Taxi','Dein Boot wartet schon. Nimm deine Fahrgäste am markierten Steg auf und bring sie sicher ans andere Ufer.','Leinen los',start,'⚓');initIntro();requestAnimationFrame(loop);
})();
