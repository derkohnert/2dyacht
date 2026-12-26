const rewards = {10:'ferry',15:'yacht',20:'liner'};
const json = (body,status=200) => Response.json(body,{status,headers:{'Cache-Control':'no-store'}});

export class Fleet {
  constructor(state,env) {
    this.db=state.storage.sql;
    this.env=env;
    this.db.exec('CREATE TABLE IF NOT EXISTS boats (id TEXT PRIMARY KEY)');
    this.db.exec('CREATE TABLE IF NOT EXISTS runs (ticket TEXT PRIMARY KEY, level INTEGER, started INTEGER)');
    this.db.exec('CREATE TABLE IF NOT EXISTS captain_boats (name TEXT NOT NULL, id TEXT NOT NULL, PRIMARY KEY(name,id))');
    this.db.exec('CREATE TABLE IF NOT EXISTS captain_runs (ticket TEXT PRIMARY KEY, name TEXT NOT NULL, level INTEGER NOT NULL, started INTEGER NOT NULL)');
    this.db.exec('CREATE TABLE IF NOT EXISTS captains (name TEXT PRIMARY KEY, points INTEGER NOT NULL, coins INTEGER NOT NULL)');
    this.db.exec('CREATE TABLE IF NOT EXISTS captain_events (name TEXT, id TEXT, PRIMARY KEY(name,id))');
  }
  async fetch(request) {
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
      return json(this.db.exec('SELECT points,coins FROM captains WHERE name=?',name).one());
    }
    const url=new URL(request.url);
    const data=request.method==='GET'?null:await request.json().catch(()=>null);
    const raw=request.method==='GET'?url.searchParams.get('name'):data?.name;
    if(typeof raw!=='string')return json({error:'Vorname fehlt.'},400);
    const name=raw.trim().normalize('NFC').toLocaleLowerCase('de');
    if(!name||name.length>24)return json({error:'Ungültiger Vorname.'},400);
    const list=()=>this.db.exec('SELECT id FROM captain_boats WHERE name=?',name).toArray().map(row=>row.id);
    if(request.method==='GET')return json({boats:list()});
    if(!data)return json({},400);
    const now=Date.now();
    {
      if(!Number.isInteger(data.level)||!rewards[data.level])return json({},400);
      const id=rewards[data.level];
      if(list().includes(id))return json({boats:list(),added:[]});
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
      return json({boats:list(),added:[id]});
    }
  }
}

function validCaptainName(value){
  return value&&value.length<=24&&/^[\p{L}\p{M}][\p{L}\p{M} '\u2019-]*$/u.test(value);
}
function captainIcon(name){
  const normalized=name.toLocaleLowerCase('de');
  return ['alfred','klaus','christian'].includes(normalized)?normalized:'app-icon';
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
    if(url.pathname!=='/api/fleet'&&url.pathname!=='/api/captain')return env.ASSETS.fetch(request);
    if(request.method!=='GET'&&(request.method!=='POST'||request.headers.get('Origin')!==url.origin||
      request.headers.get('Content-Type')!=='application/json'))return json({},403);
    return env.FLEET.get(env.FLEET.idFromName('global')).fetch(request);
  }
};
