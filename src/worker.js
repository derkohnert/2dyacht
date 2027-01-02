import { giftResponse } from './gift.js';
import '../public/progress.js';

const rewards = {10:'ferry',12:'hawk55',15:'yacht',19:'pershing',20:'liner'};
const premium = {ferry:[85,10],yacht:[125,15],liner:[170,20],ocean:[210,15],grande:[295,15],cruise:[425,20],
  sun100:[380,20],pred65:[275,15],hawk55:[190,12],pershing:[340,19],aurora:[480,20],princess:[170],wally:[230],marauder:[285],shadow:[195],liberty:[95],pzero:[165],l63:[325]};
const extraPrices={doubleCannon:180,doubleTorpedo:240,light:60};
const raceTargets=[22,26,32,38];
const raceBoats=['Sportboot','Offshore-Racer','Hydro-Gleiter'];
const json = (body,status=200) => Response.json(body,{status,headers:{'Cache-Control':'no-store'}});

export class Fleet {
  constructor(state,env) {
    this.storage=state.storage;
    this.db=state.storage.sql;
    this.env=env;
    this.db.exec('CREATE TABLE IF NOT EXISTS boats (id TEXT PRIMARY KEY)');
    this.db.exec('CREATE TABLE IF NOT EXISTS runs (ticket TEXT PRIMARY KEY, level INTEGER, started INTEGER)');
    this.db.exec('CREATE TABLE IF NOT EXISTS captain_boats (name TEXT NOT NULL, id TEXT NOT NULL, PRIMARY KEY(name,id))');
    this.db.exec('CREATE TABLE IF NOT EXISTS captain_runs (ticket TEXT PRIMARY KEY, name TEXT NOT NULL, level INTEGER NOT NULL, started INTEGER NOT NULL)');
    this.db.exec('CREATE TABLE IF NOT EXISTS captain_extras (name TEXT NOT NULL, id TEXT NOT NULL, PRIMARY KEY(name,id))');
    this.db.exec('CREATE TABLE IF NOT EXISTS captain_purchases (name TEXT NOT NULL, id TEXT NOT NULL, PRIMARY KEY(name,id))');
    this.db.exec('CREATE TABLE IF NOT EXISTS captain_offers (name TEXT NOT NULL, id TEXT NOT NULL, price INTEGER NOT NULL, PRIMARY KEY(name,id))');
    this.db.exec('CREATE TABLE IF NOT EXISTS captains (name TEXT PRIMARY KEY, points INTEGER NOT NULL, coins INTEGER NOT NULL)');
    this.db.exec('CREATE TABLE IF NOT EXISTS captain_progress (name TEXT PRIMARY KEY, snapshot TEXT NOT NULL)');
    this.db.exec('CREATE TABLE IF NOT EXISTS captain_harbor_welcome (name TEXT PRIMARY KEY, remaining REAL NOT NULL)');
    this.db.exec('CREATE TABLE IF NOT EXISTS captain_events (name TEXT, id TEXT, PRIMARY KEY(name,id))');
    this.db.exec('CREATE TABLE IF NOT EXISTS captain_fuel (name TEXT NOT NULL, boat TEXT NOT NULL, fraction REAL NOT NULL, PRIMARY KEY(name,boat))');
    this.db.exec('CREATE TABLE IF NOT EXISTS captain_fuel_events (name TEXT NOT NULL, id TEXT NOT NULL, PRIMARY KEY(name,id))');
    this.db.exec('CREATE TABLE IF NOT EXISTS canyon_times (track INTEGER,difficulty INTEGER,name TEXT,boat TEXT,millis INTEGER,PRIMARY KEY(track,difficulty,name))');
    this.db.exec('CREATE TABLE IF NOT EXISTS canyon_runs (ticket TEXT PRIMARY KEY,track INTEGER,difficulty INTEGER,name TEXT,boat TEXT,started INTEGER,millis INTEGER,reward INTEGER)');
  }
  async canyonRace(request){
    const url=new URL(request.url),data=request.method==='GET'?Object.fromEntries(url.searchParams):await request.json().catch(()=>null);
    if(!data)return json({},400);
    const track=Number(data.track),difficulty=Number(data.difficulty);
    if(!Number.isInteger(track)||!raceTargets[track]||!Number.isInteger(difficulty)||difficulty<0||difficulty>2)return json({},400);
    const rankings=()=>this.db.exec('SELECT name,boat,millis FROM canyon_times WHERE track=? AND difficulty=? ORDER BY millis,name LIMIT 10',track,difficulty).toArray();
    if(request.method==='GET')return json({times:rankings()});
    const name=typeof data.name==='string'?data.name.trim().normalize('NFC').toLocaleLowerCase('de'):'';
    if(!validCaptainName(name))return json({},400);
    if(data.action==='start'){
      if(!raceBoats.includes(data.boat))return json({},400);
      const ticket=crypto.randomUUID();
      this.db.exec('DELETE FROM canyon_runs WHERE started<?',Date.now()-86400000*7);
      this.db.exec('INSERT INTO canyon_runs (ticket,track,difficulty,name,boat,started) VALUES (?,?,?,?,?,?)',ticket,track,difficulty,name,data.boat,Date.now());
      return json({ticket});
    }
    if(data.action!=='finish'||typeof data.ticket!=='string'||!Number.isInteger(data.millis)||data.millis<7000||data.millis>3600000||
      !Number.isInteger(data.driveMillis)||data.driveMillis<7000||data.driveMillis>data.millis)return json({error:'Ungültige Fahrzeit.'},400);
    return this.storage.transactionSync(()=>{
      const run=this.db.exec('SELECT * FROM canyon_runs WHERE ticket=? AND name=? AND track=? AND difficulty=?',data.ticket,name,track,difficulty).toArray()[0];
      if(!run||Date.now()-run.started<data.driveMillis-4000)return json({error:'Fahrt konnte nicht bestätigt werden.'},403);
      if(run.millis===null){
        const reward=Math.max(3,Math.min(60,Math.floor(20*raceTargets[track]*1000/data.millis)));
        this.db.exec('INSERT INTO canyon_times VALUES (?,?,?,?,?) ON CONFLICT(track,difficulty,name) DO UPDATE SET boat=excluded.boat,millis=excluded.millis WHERE excluded.millis<canyon_times.millis',track,difficulty,name,run.boat,data.millis);
        this.db.exec('INSERT OR IGNORE INTO captains VALUES (?,0,0)',name);
        this.db.exec('UPDATE captains SET coins=MIN(9007199254740991,coins+?) WHERE name=?',reward,name);
        this.db.exec('UPDATE canyon_runs SET millis=?,reward=? WHERE ticket=?',data.millis,reward,data.ticket);
        run.millis=data.millis;run.reward=reward;
      }
      const wallet=this.db.exec('SELECT points,coins FROM captains WHERE name=?',name).one();
      const best=this.db.exec('SELECT millis FROM canyon_times WHERE track=? AND difficulty=? AND name=?',track,difficulty,name).one().millis;
      return json({...wallet,millis:run.millis,reward:run.reward,best,times:rankings()});
    });
  }
  async fetch(request) {
    if(new URL(request.url).pathname==='/api/canyon-race')return this.canyonRace(request);
    if(new URL(request.url).pathname==='/api/fuel'){
      const data=await request.json().catch(()=>null);
      const name=typeof data?.name==='string'?data.name.trim().normalize('NFC').toLocaleLowerCase('de'):'';
      if(!validCaptainName(name)||typeof data.boat!=='string'||!/^[a-z0-9_-]{1,32}$/.test(data.boat)||
        !Number.isFinite(data.initial)||data.initial<0||data.initial>1)return json({error:'Ungültiger Tankstand.'},400);
      if(data.id!==undefined&&(typeof data.id!=='string'||data.id.length>64||!Number.isFinite(data.delta)||Math.abs(data.delta)>1))return json({error:'Ungültige Tankänderung.'},400);
      return this.storage.transactionSync(()=>{
        this.db.exec('INSERT OR IGNORE INTO captain_fuel VALUES (?,?,?)',name,data.boat,data.initial);
        if(data.id!==undefined){
          const exists=this.db.exec('SELECT id FROM captain_fuel_events WHERE name=? AND id=?',name,data.id).toArray().length;
          if(!exists){
            this.db.exec('UPDATE captain_fuel SET fraction=MAX(0,MIN(1,fraction+?)) WHERE name=? AND boat=?',data.delta,name,data.boat);
            this.db.exec('INSERT INTO captain_fuel_events VALUES (?,?)',name,data.id);
          }
        }
        return json({fraction:this.db.exec('SELECT fraction FROM captain_fuel WHERE name=? AND boat=?',name,data.boat).one().fraction});
      });
    }
    if(new URL(request.url).pathname==='/api/captain'){
      const data=await request.json().catch(()=>null);
      if(!data||typeof data.name!=='string')return json({},400);
      const name=data.name.trim().normalize('NFC').toLocaleLowerCase('de');
      if(!name||name.length>24)return json({},400);
      const valid=n=>Number.isSafeInteger(n)&&Math.abs(n)<=1000000000;
      const seed=valid(data.seed)&&data.seed>=0?data.seed:0;
      this.db.exec('INSERT OR IGNORE INTO captains VALUES (?,0,?)',name,seed);
      if(data.id!==undefined){
        if(typeof data.id!=='string'||data.id.length>64||!valid(data.points)||data.points<0||!valid(data.coins))return json({},400);
        const duplicate=this.db.exec('SELECT id FROM captain_events WHERE name=? AND id=?',name,data.id).toArray().length;
        if(!duplicate){
          this.db.exec('UPDATE captains SET points=MIN(9007199254740991,points+?), coins=MAX(0,MIN(9007199254740991,coins+?)) WHERE name=?',data.points,data.coins,name);
          this.db.exec('INSERT INTO captain_events VALUES (?,?)',name,data.id);
        }
      }
      const remaining=data.harborWelcomeRemaining;
      if(Number.isFinite(remaining)&&remaining>=0&&remaining<=300){
        this.db.exec('INSERT INTO captain_harbor_welcome VALUES (?,?) ON CONFLICT(name) DO UPDATE SET remaining=MIN(remaining,excluded.remaining)',name,remaining);
      }
      const harborWelcomeRemaining=this.db.exec('SELECT remaining FROM captain_harbor_welcome WHERE name=?',name).toArray()[0]?.remaining??null;
      const progress=this.storage.transactionSync(()=>{
        const stored=this.db.exec('SELECT snapshot FROM captain_progress WHERE name=?',name).toArray()[0]?.snapshot;
        const old=stored?JSON.parse(stored):null;
        if(!data.progress||typeof data.progress!=='object')return old;
        const snapshot=HarborProgress.merge(old,data.progress);
        this.db.exec('INSERT INTO captain_progress VALUES (?,?) ON CONFLICT(name) DO UPDATE SET snapshot=excluded.snapshot',name,JSON.stringify(snapshot));
        return snapshot;
      });
      const extras=this.db.exec('SELECT id FROM captain_extras WHERE name=?',name).toArray().map(row=>row.id);
      return json({...this.db.exec('SELECT points,coins FROM captains WHERE name=?',name).one(),extras,harborWelcomeRemaining,progress});
    }
    const url=new URL(request.url);
    const data=request.method==='GET'?null:await request.json().catch(()=>null);
    const raw=request.method==='GET'?url.searchParams.get('name'):data?.name;
    if(typeof raw!=='string')return json({error:'Vorname fehlt.'},400);
    const name=raw.trim().normalize('NFC').toLocaleLowerCase('de');
    if(!name||name.length>24)return json({error:'Ungültiger Vorname.'},400);
    const list=()=>this.db.exec('SELECT id FROM captain_boats WHERE name=?',name).toArray().map(row=>row.id);
    const purchased=()=>this.db.exec('SELECT id FROM captain_purchases WHERE name=?',name).toArray().map(row=>row.id);
    const prices=Object.fromEntries(Object.entries(premium).map(([id,[price]])=>[id,price]));
    const extras=()=>this.db.exec('SELECT id FROM captain_extras WHERE name=?',name).toArray().map(row=>row.id);
    const fleet=()=>({boats:list(),purchased:purchased(),prices,extras:extras(),extraPrices});
    if(request.method==='GET')return json(fleet());
    if(!data)return json({},400);
    if(data.action==='buyExtra'){
      const id=data.extra;
      const light=typeof id==='string'&&/^light:[\p{L}\p{N} .·’'_-]{1,80}$/u.test(id);
      if(!light&&id!=='doubleCannon'&&id!=='doubleTorpedo')return json({error:'Dieses Extra ist nicht verfügbar.'},400);
      const price=light?extraPrices.light:extraPrices[id];
      return this.storage.transactionSync(()=>{
        const wallet=()=>this.db.exec('SELECT points,coins FROM captains WHERE name=?',name).toArray()[0]||{points:0,coins:0};
        if(extras().includes(id))return json({...fleet(),...wallet(),added:[]});
        if(wallet().coins<price)return json({error:'Nicht genug Goldmünzen.'},409);
        this.db.exec('UPDATE captains SET coins=coins-? WHERE name=?',price,name);
        this.db.exec('INSERT INTO captain_extras VALUES (?,?)',name,id);
        return json({...fleet(),...wallet(),added:[id]});
      });
    }
    if(data.action==='offer'){
      const id=data.boat,answers=data.answers;
      if(typeof id!=='string'||!Object.hasOwn(premium,id)||!Array.isArray(answers)||answers.length!==3||!answers.every(a=>Number.isInteger(a)&&a>=-1&&a<=3))return json({error:'Ungültige Verhandlung.'},400);
      return this.storage.transactionSync(()=>{
        const existing=this.db.exec('SELECT price FROM captain_offers WHERE name=? AND id=?',name,id).toArray()[0];
        if(existing)return json({price:existing.price});
        const score=answers.reduce((sum,a,i)=>sum+(a===-1?0:[[2,0,1,0],[0,2,0,1],[1,0,2,0]][i][a]),0);
        const discount=Math.min(.18,score*(.018+Math.random()*.012)+(score?Math.random()*.025:0));
        const price=Math.max(1,Math.round(premium[id][0]*(1-discount)));
        this.db.exec('INSERT INTO captain_offers VALUES (?,?,?)',name,id,price);
        return json({price});
      });
    }
    if(data.action==='buy'){
      const id=data.boat;
      if(typeof id!=='string'||!Object.hasOwn(premium,id))return json({error:'Dieses Boot kann nicht gekauft werden.'},400);
      const [basePrice,level]=premium[id];
      return this.storage.transactionSync(()=>{
        const wallet=()=>this.db.exec('SELECT points,coins FROM captains WHERE name=?',name).toArray()[0]||{points:0,coins:0};
        if(list().includes(rewards[level])||purchased().includes(id))return json({...fleet(),...wallet(),added:[]});
        const offer=this.db.exec('SELECT price FROM captain_offers WHERE name=? AND id=?',name,id).toArray()[0];
        const price=offer?.price??basePrice;
        if(wallet().coins<price)return json({error:'Nicht genug Goldmünzen.'},409);
        this.db.exec('UPDATE captains SET coins=coins-? WHERE name=?',price,name);
        this.db.exec('INSERT INTO captain_purchases VALUES (?,?)',name,id);
        this.db.exec('DELETE FROM captain_offers WHERE name=? AND id=?',name,id);
        return json({...fleet(),...wallet(),added:[id]});
      });
    }
    const now=Date.now();
    {
      if(!Number.isInteger(data.level)||!rewards[data.level])return json({},400);
      const id=rewards[data.level];
      if(list().includes(id))return json({...fleet(),added:[]});
      if(data.action==='start'){
        const ticket=crypto.randomUUID();
        this.db.exec('DELETE FROM captain_runs WHERE started < ?',now-86400000);
        this.db.exec('INSERT INTO captain_runs VALUES (?,?,?,?)',ticket,name,data.level,now);
        return json({ticket});
      }
      if(data.action!=='win'||typeof data.ticket!=='string')return json({},400);
      const run=this.db.exec('SELECT started FROM captain_runs WHERE ticket=? AND name=? AND level=?',data.ticket,name,data.level).toArray()[0];
      if(!run||now-run.started<5000||now-run.started>86400000)return json({},403);
      this.db.exec('DELETE FROM captain_runs WHERE ticket=?',data.ticket);
      this.db.exec('INSERT OR IGNORE INTO captain_boats VALUES (?,?)',name,id);
      return json({...fleet(),added:[id]});
    }
  }
}

function validCaptainName(value){
  return value&&value.length<=24&&/^[\p{L}\p{M}][\p{L}\p{M} '\u2019-]*$/u.test(value);
}
function captainIcon(name){
  const normalized=name.toLocaleLowerCase('de');
  return ['alfred','klaus','christian','erhard'].includes(normalized)?normalized:'app-icon';
}
export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    if(url.pathname==='/api/manifest'){
      const name=(url.searchParams.get('name')||'').trim().normalize('NFC');
      if(!validCaptainName(name))return json({error:'Ungültiger Vorname'},400);
      const start='/'+encodeURIComponent(name);
      const normalized=name.toLocaleLowerCase('de');
      const icon=captainIcon(name);
      return Response.json({
        name:'Hafen-Taxi',short_name:'Hafen-Taxi',lang:'de',
        id:'/'+encodeURIComponent(normalized),start_url:start,scope:'/',display:'standalone',
        background_color:'#102e3a',theme_color:'#102e3a',
        icons:[192,512].map(size=>({src:'/assets/'+icon+'-'+size+'.png',sizes:size+'x'+size,type:'image/png',purpose:'any'}))
      },{headers:{'Content-Type':'application/manifest+json','Cache-Control':'no-store'}});
    }
    if(request.method==='GET'){
      const parts=url.pathname.split('/').filter(Boolean);
      let name='';
      if(parts.length===2&&parts[1].toLowerCase()==='geschenk'){
        try{name=decodeURIComponent(parts[0]).trim().normalize('NFC');}catch{}
        if(!validCaptainName(name))return json({error:'Ungültiger Vorname'},400);
        return giftResponse(request,name,captainIcon(name));
      }
      try{if(parts.length===1)name=decodeURIComponent(parts[0]).trim().normalize('NFC');}catch{}
      if(validCaptainName(name)){
        const home=new URL('/',url);
        const response=await env.ASSETS.fetch(new Request(home,request));
        if(response.ok&&response.headers.get('Content-Type')?.includes('text/html')){
          const icon=captainIcon(name);
          const html=(await response.text())
            .replace(/(<link rel="manifest" href=")[^"]+/, '$1/api/manifest?name='+encodeURIComponent(name))
            .replace(/(<link rel="icon"[^>]*href=")[^"]+/, '$1/assets/'+icon+'-48.png')
            .replace(/(<link rel="apple-touch-icon"[^>]*href=")[^"]+/, '$1/assets/'+icon+'-180.png');
          const headers=new Headers(response.headers);
          for(const header of ['Content-Length','Content-Encoding','ETag','Last-Modified'])headers.delete(header);
          headers.set('Cache-Control','no-store');
          return new Response(html,{status:response.status,headers});
        }
        return response;
      }
    }
    if(!['/api/fleet','/api/captain','/api/canyon-race','/api/fuel'].includes(url.pathname))return env.ASSETS.fetch(request);
    if(request.method!=='GET'&&(request.method!=='POST'||request.headers.get('Origin')!==url.origin||
      request.headers.get('Content-Type')!=='application/json'))return json({},403);
    return env.FLEET.get(env.FLEET.idFromName('global')).fetch(request);
  }
};
