(() => {
  const key = 'hafen-taxi-captain';
  const field = document.getElementById('captain-name');
  const normal = name => (name.trim() || 'Klaus').normalize('NFC').toLocaleLowerCase('de');
  let savedName='Klaus', pathName='';
  try { savedName=localStorage.getItem(key)?.trim() || 'Klaus'; } catch {}
  try {
    const parts=location.pathname.split('/').filter(Boolean);
    if(parts.length===1){
      const candidate=decodeURIComponent(parts[0]).trim().normalize('NFC');
      if(candidate.length<=24&&/^[\p{L}\p{M}][\p{L}\p{M} '\u2019-]*$/u.test(candidate))pathName=candidate;
    }
  } catch {}
  const display = value => value ? value[0].toLocaleUpperCase('de')+value.slice(1) : 'Klaus';
  field.value=display(pathName||savedName);

  function showCaptain() {
    const name=normal(field.value), klaus=name==='klaus', alfred=name==='alfred', christian=name==='christian', erhard=name==='erhard';
    document.documentElement.classList.toggle('classic', !klaus&&!alfred&&!christian&&!erhard);
    document.documentElement.classList.toggle('alfred', alfred);
    document.documentElement.classList.toggle('christian', christian);
    document.documentElement.classList.toggle('erhard', erhard);
    const icon = klaus ? 'klaus' : alfred ? 'alfred' : christian ? 'christian' : erhard ? 'erhard' : 'app-icon';
    document.querySelector('link[rel="icon"]').href = './assets/' + icon + '-48.png';
    document.querySelector('link[rel="apple-touch-icon"]').href = './assets/' + icon + '-180.png';
    const displayName=(field.value.trim()||'Klaus').normalize('NFC');
    const validName=displayName.length<=24&&/^[\p{L}\p{M}][\p{L}\p{M} '\u2019-]*$/u.test(displayName);
    document.querySelector('link[rel="manifest"]').href = validName
      ? '/api/manifest?name='+encodeURIComponent(displayName)
      : './classic.webmanifest';
  }

  let name=normal(field.value), profiles={};
  try { profiles=JSON.parse(localStorage.getItem('harbor.captains')||'{}'); } catch {}
  const busy=new Map();
  const progressKey='harbor.progress.v1';
  const uploadedProgress=new Map(),progressCache=new Map();
  function localProgress(n){
    let data={};
    try{data=JSON.parse(localStorage.getItem(progressKey)||'{}')||{};}catch{}
    return HarborProgress.merge(progressCache.get(n),...Object.entries(data).filter(([key])=>normal(key)===n).map(([,entry])=>entry));
  }
  function mergeProgress(n,incoming){
    const previous=localProgress(n),next=HarborProgress.merge(previous,incoming);
    progressCache.set(n,next);
    try{
      const data=JSON.parse(localStorage.getItem(progressKey)||'{}')||{};
      Object.defineProperty(data,n,{value:next,enumerable:true,writable:true,configurable:true});
      localStorage.setItem(progressKey,JSON.stringify(data));
    }catch{}
    if(n===name&&JSON.stringify(previous)!==JSON.stringify(next))window.dispatchEvent(new Event('captain-progress'));
    return next;
  }
  function recordProgress(snapshot){
    mergeProgress(name,snapshot);
    sync(name);
  }
  const fuelBusy=new Map(),fuelLoaded=new Set(),fuelTimers=new Map();
  const clampFuel=v=>Math.max(0,Math.min(1,v));
  function fuelState(n,boat){
    const p=profile(n);p.fuel??={};
    return p.fuel[boat]??=( {initial:.3+Math.random()*.65,base:null,pending:[],buffer:0} );
  }
  function fuelValue(s){return clampFuel(s.pending.reduce((v,e)=>clampFuel(v+e.delta),s.base??s.initial)+(s.buffer||0));}
  function flushFuel(n,boat){
    const s=fuelState(n,boat);
    if(s.buffer){s.pending.push({id:crypto.randomUUID(),delta:s.buffer});s.buffer=0;save();}
    syncFuel(n,boat);
  }
  function syncFuel(n,boat){
    const key=n+'\0'+boat;if(fuelBusy.has(key))return;
    const s=fuelState(n,boat);
    const task=(async()=>{try{
      do{
        const event=s.pending[0];
        const res=await fetch('/api/fuel',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:n,boat,initial:s.initial,...event}),keepalive:true});
        if(!res.ok)throw Error('Tankstand offline');
        const result=await res.json();if(!Number.isFinite(result.fraction))throw Error('Ungültiger Tankstand');
        s.base=clampFuel(result.fraction);if(event&&s.pending[0]?.id===event.id)s.pending.shift();
        fuelLoaded.add(key);save();
      }while(s.pending.length);
    }catch{}finally{fuelBusy.delete(key);}})();
    fuelBusy.set(key,task);
  }
  function fuel(boat){const s=fuelState(name,boat),key=name+'\0'+boat;if(!fuelLoaded.has(key)&&!fuelBusy.has(key)){save();syncFuel(name,boat);}return fuelValue(s);}
  function adjustFuel(boat,delta){
    const n=name,s=fuelState(n,boat),before=fuelValue(s);
    const change=clampFuel(before+delta)-before;if(!change)return;
    s.buffer=(s.buffer||0)+change;
    const key=n+'\0'+boat;
    if(!fuelTimers.has(key))fuelTimers.set(key,setTimeout(()=>{fuelTimers.delete(key);flushFuel(n,boat);},1000));
  }
  function profile(n){
    if(!Object.hasOwn(profiles,n))Object.defineProperty(profiles,n,{value:{points:0,coins:0,pending:[]},enumerable:true,writable:true});
    return profiles[n];
  }
  try{
    const legacy=Number(localStorage.getItem('harbor.coins'));
    const legacyName=normal(savedName);
    if(!Object.hasOwn(profiles,legacyName)&&Number.isSafeInteger(legacy)&&legacy>0){
      const p=profile(legacyName);p.seed=legacy;p.coins=legacy;
    }
  }catch{}
  function save(){
    try{localStorage.setItem('harbor.captains',JSON.stringify(profiles));localStorage.removeItem('harbor.coins');}catch{}
  }
  function balance(){
    const p=profile(name);
    return p.pending.reduce((b,e)=>({points:b.points+e.points,coins:Math.max(0,b.coins+e.coins)}),{points:p.points,coins:p.coins});
  }
  function notify(){
    const b=balance();
    document.getElementById('captain-balance').textContent=b.points.toLocaleString('de-DE')+' Punkte · '+b.coins.toLocaleString('de-DE')+' Münzen';
    window.dispatchEvent(new CustomEvent('captain-balance',{detail:b}));
  }
  function sync(n){
    if(busy.has(n))return busy.get(n);
    const task=syncProfile(n).finally(()=>busy.delete(n));
    busy.set(n,task);
    return task;
  }
  async function syncProfile(n){
    const p=profile(n);
    try{
      do{
        const event=p.pending[0];
        const progress=localProgress(n),serialized=JSON.stringify(progress);
        const body=JSON.stringify({name:n,seed:p.seed??0,harborWelcomeRemaining:p.harborWelcomeRemaining,
          progress:uploadedProgress.get(n)===serialized?undefined:progress,...event});
        const res=await fetch('/api/captain',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:body.length<30000});
        if(!res.ok)throw Error('Spielstand offline');
        const b=await res.json();
        if(!Number.isSafeInteger(b.points)||!Number.isSafeInteger(b.coins))throw Error('Ungültiger Spielstand');
        p.points=b.points;p.coins=b.coins;if(Array.isArray(b.extras))p.extras=b.extras;delete p.seed;
        if(Number.isFinite(b.harborWelcomeRemaining))p.harborWelcomeRemaining=Math.min(p.harborWelcomeRemaining??300,b.harborWelcomeRemaining);
        if(event)p.pending.shift();
        if(b.progress){
          const merged=mergeProgress(n,b.progress);
          uploadedProgress.set(n,JSON.stringify(HarborProgress.merge(b.progress)));
          if(JSON.stringify(merged)===uploadedProgress.get(n))progressCache.set(n,merged);
        }else uploadedProgress.set(n,serialized);
        save();if(n===name)notify();
      }while(p.pending.length||uploadedProgress.get(n)!==JSON.stringify(localProgress(n)));
      return true;
    }catch{return false;}
  }
  async function walletAction(path,data,n=name){
    await sync(n);
    const p=profile(n);
    if(p.pending.length)throw Error('Spielstand konnte nicht synchronisiert werden.');
    const task=(async()=>{
      const res=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,name:n}),keepalive:true});
      const result=await res.json();
      if(!res.ok)throw Error(result.error||'Vorgang fehlgeschlagen.');
      p.points=result.points;p.coins=result.coins;if(Array.isArray(result.extras))p.extras=result.extras;save();if(n===name)notify();
      return result;
    })();
    busy.set(n,task.catch(()=>{}));
    try{return await task;}finally{busy.delete(n);if(p.pending.length||uploadedProgress.get(n)!==JSON.stringify(localProgress(n)))sync(n);}
  }
  const buyBoat=boat=>walletAction('/api/fleet',{action:'buy',boat});
  const buyExtra=extra=>walletAction('/api/fleet',{action:'buyExtra',extra});
  const hasExtra=extra=>(profile(name).extras??[]).includes(extra);
  const finishRace=(data,n)=>walletAction('/api/canyon-race',{action:'finish',...data},n);
  function select(){
    field.value=display(field.value.trim());
    const next=normal(field.value);
    if(next!==name){name=next;notify();}
    try{localStorage.setItem(key,field.value.trim()||'Klaus');}catch{}
    const displayName=(field.value.trim()||'Klaus').normalize('NFC');
    if(displayName.length<=24&&/^[\p{L}\p{M}][\p{L}\p{M} '\u2019-]*$/u.test(displayName)){
      const path='/'+encodeURIComponent(displayName);
      if(location.pathname!==path)history.replaceState(history.state,'',path+location.search+location.hash);
    }
    sync(name);
  }
  function harborWelcomeRemaining(playedBefore=false){
    const p=profile(name);
    if(!Number.isFinite(p.harborWelcomeRemaining)){
      p.harborWelcomeRemaining=playedBefore?0:300;
      save();
    }
    return p.harborWelcomeRemaining;
  }
  function updateHarborWelcome(remaining){
    const p=profile(name),previous=p.harborWelcomeRemaining;
    if(!Number.isFinite(previous)||remaining>=previous)return;
    p.harborWelcomeRemaining=Math.max(0,remaining);
    if(Math.ceil(previous/5)!==Math.ceil(remaining/5))save();
    if(remaining===0)sync(name);
  }
  window.addEventListener('pagehide',()=>{save();sync(name);});
  window.CaptainProfile={
    harborWelcomeRemaining,updateHarborWelcome,progress:()=>localProgress(name),recordProgress,syncProgress:()=>sync(name),
    balance,select,currentName:()=>display(name),buyBoat,buyExtra,hasExtra,finishRace,fuel,adjustFuel,
    add(points,coins){
      profile(name).pending.push({id:crypto.randomUUID(),points,coins});
      save();notify();sync(name);
    }
  };
  showCaptain();save();notify();sync(name);
  for(const n of Object.keys(profiles))if(profiles[n].pending.length)sync(n);
  function flushAllFuel(){for(const n of Object.keys(profiles))for(const boat of Object.keys(profiles[n].fuel??{}))flushFuel(n,boat);}
  window.addEventListener('pagehide',flushAllFuel);
  window.addEventListener('online',()=>{for(const n of Object.keys(profiles))sync(n);flushAllFuel();});
  setInterval(()=>{for(const n of Object.keys(profiles))if(n===name||profiles[n].pending.length)sync(n);flushAllFuel();},15000);
  field.addEventListener('focus', () => field.select());
  field.addEventListener('input', showCaptain);
  field.addEventListener('blur', () => { field.value = field.value.trim() || 'Klaus';select(); });
  field.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing){event.preventDefault();field.blur();}
  });
})();
