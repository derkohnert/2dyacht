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
  field.value=pathName||savedName;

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
        const res=await fetch('/api/captain',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:n,seed:p.seed??0,...event}),keepalive:true});
        if(!res.ok)throw Error('Spielstand offline');
        const b=await res.json();
        if(!Number.isSafeInteger(b.points)||!Number.isSafeInteger(b.coins))throw Error('Ungültiger Spielstand');
        p.points=b.points;p.coins=b.coins;if(Array.isArray(b.extras))p.extras=b.extras;delete p.seed;
        if(event)p.pending.shift();
        save();if(n===name)notify();
      }while(p.pending.length);
    }catch{}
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
    try{return await task;}finally{busy.delete(n);if(p.pending.length)sync(n);}
  }
  const buyBoat=boat=>walletAction('/api/fleet',{action:'buy',boat});
  const buyExtra=extra=>walletAction('/api/fleet',{action:'buyExtra',extra});
  const hasExtra=extra=>(profile(name).extras??[]).includes(extra);
  const finishRace=(data,n)=>walletAction('/api/canyon-race',{action:'finish',...data},n);
  function select(){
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
  window.CaptainProfile={
    balance,select,currentName:()=>name,buyBoat,buyExtra,hasExtra,finishRace,
    add(points,coins){
      profile(name).pending.push({id:crypto.randomUUID(),points,coins});
      save();notify();sync(name);
    }
  };
  showCaptain();save();notify();sync(name);
  for(const n of Object.keys(profiles))if(profiles[n].pending.length)sync(n);
  window.addEventListener('online',()=>{for(const n of Object.keys(profiles))sync(n);});
  setInterval(()=>{for(const n of Object.keys(profiles))if(n===name||profiles[n].pending.length)sync(n);},15000);
  field.addEventListener('focus', () => field.select());
  field.addEventListener('input', showCaptain);
  field.addEventListener('blur', () => { field.value = field.value.trim() || 'Klaus';select(); });
  field.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing){event.preventDefault();field.blur();}
  });
})();
