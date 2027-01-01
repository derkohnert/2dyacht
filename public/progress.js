// The same merge runs in the browser and the captain's server-side store.
// Completion is monotonic, even when two devices report older snapshots.
globalThis.HarborProgress=(()=>{
  const levelPattern=/^[0-2]:(?:[0-9]|1[0-9])$/;
  const object=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:{};
  function merge(...snapshots){
    const levels={},scenarios=Object.create(null),events=new Map();
    let ensign;
    for(const snapshot of snapshots){
      const flag=snapshot?.ensign;
      if(typeof flag?.code==='string'&&/^(?:[a-z]{2}|off)$/.test(flag.code)&&
        Number.isSafeInteger(flag.at)&&flag.at>0&&(!ensign||flag.at>ensign.at||
          (flag.at===ensign.at&&flag.code>ensign.code)))ensign={code:flag.code,at:flag.at};
      for(const [key,done] of Object.entries(object(snapshot?.levels))){
        if(done===true&&levelPattern.test(key))levels[key]=true;
      }
      for(const [key,item] of Object.entries(object(snapshot?.scenarios))){
        if(key.length>180||!item||typeof item.name!=='string')continue;
        const old=scenarios[key];
        const difficulty=Number.isInteger(item.bestDifficulty)&&item.bestDifficulty>=0&&item.bestDifficulty<=2?item.bestDifficulty:-1;
        const best=Math.max(old?.bestDifficulty??-1,difficulty);
        const date=[old?.date,item.date].filter(d=>typeof d==='string').sort()[0];
        scenarios[key]={name:[old?.name,item.name.slice(0,160)].filter(Boolean).sort()[0]??''};
        if(date)scenarios[key].date=date.slice(0,32);
        if(best>=0&&best<=2)scenarios[key].bestDifficulty=best;
        if(key.startsWith('level:')&&levelPattern.test(key.slice(6))&&best>=0&&best<=2)levels[key.slice(6)]=true;
      }
      for(const event of Array.isArray(snapshot?.log)?snapshot.log:[]){
        if(!event||typeof event.date!=='string'||typeof event.name!=='string')continue;
        const code=typeof event.code==='string'?event.code.match(/^HT-([EGP])-(0[1-9]|1[0-9]|20)$/):null;
        if(code)levels['EGP'.indexOf(code[1])+':'+(Number(code[2])-1)]=true;
        const clean={date:event.date.slice(0,32),name:event.name.slice(0,160)};
        for(const key of ['boat','difficulty','code'])if(typeof event[key]==='string')clean[key]=event[key].slice(0,160);
        for(const key of ['level','seconds','peak','average','skill'])if(Number.isFinite(event[key]))clean[key]=event[key];
        clean.fuel={};
        for(const kind of ['electric','diesel','petrol','gasoline','benzine'])if(Number.isFinite(event.fuel?.[kind]))clean.fuel[kind]=event.fuel[kind];
        const id=typeof event.id==='string'&&event.id.length<64?event.id:JSON.stringify([clean.date,clean.name,clean.boat,clean.difficulty,clean.code,clean.seconds]);
        const candidate={...clean,...(typeof event.id==='string'&&event.id.length<64?{id:event.id}:{})};
        if(!events.has(id)||JSON.stringify(candidate)>JSON.stringify(events.get(id)))events.set(id,candidate);
      }
    }
    const log=[...events.entries()].sort(([a,x],[b,y])=>y.date.localeCompare(x.date)||a.localeCompare(b)).slice(0,100).map(([,event])=>event);
    function ordered(value){return Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b)));}
    return {levels:ordered(levels),scenarios:ordered(scenarios),log,...(ensign?{ensign}:{})};
  }
  return {merge};
})();
