const rewards = {10:'ferry',15:'yacht',20:'liner'};
const json = (body,status=200) => Response.json(body,{status,headers:{'Cache-Control':'no-store'}});

export class Fleet {
  constructor(state,env) {
    this.db=state.storage.sql;
    this.env=env;
    this.db.exec('CREATE TABLE IF NOT EXISTS boats (id TEXT PRIMARY KEY)');
    this.db.exec('CREATE TABLE IF NOT EXISTS runs (ticket TEXT PRIMARY KEY, level INTEGER, started INTEGER)');
  }
  async fetch(request) {
    const list=()=>this.db.exec('SELECT id FROM boats').toArray().map(row=>row.id);
    if(request.method==='GET')return json({boats:list()});
    const data=await request.json().catch(()=>null);
    if(!data)return json({},400);
    const now=Date.now();
    let ids;
    if(data.action==='code'){
      if(!this.env.FLEET_CODE)return json({error:'Kein Flottencode hinterlegt.'},503);
      if(data.code!==this.env.FLEET_CODE)return json({error:'Ungültiger Code.'},403);
      ids=Object.values(rewards);
    }else{
      if(!Number.isInteger(data.level)||!rewards[data.level])return json({},400);
      const id=rewards[data.level];
      if(list().includes(id))return json({boats:list(),added:[]});
      if(data.action==='start'){
        const ticket=crypto.randomUUID();
        this.db.exec('DELETE FROM runs WHERE started < ?',now-86400000);
        this.db.exec('INSERT INTO runs VALUES (?,?,?)',ticket,data.level,now);
        return json({ticket});
      }
      if(data.action!=='win'||typeof data.ticket!=='string')return json({},400);
      const run=this.db.exec('SELECT started FROM runs WHERE ticket=? AND level=?',data.ticket,data.level).toArray()[0];
      if(!run||now-run.started<5000||now-run.started>86400000)return json({},403);
      this.db.exec('DELETE FROM runs WHERE level=?',data.level);
      ids=[id];
    }
    const before=list(),added=ids.filter(id=>!before.includes(id));
    for(const id of added)this.db.exec('INSERT INTO boats VALUES (?)',id);
    return json({boats:list(),added});
  }
}

export default {
  fetch(request,env) {
    const url=new URL(request.url);
    if(url.pathname!=='/api/fleet')return env.ASSETS.fetch(request);
    if(request.method!=='GET'&&(request.method!=='POST'||request.headers.get('Origin')!==url.origin||
      request.headers.get('Content-Type')!=='application/json'))return json({},403);
    return env.FLEET.get(env.FLEET.idFromName('global')).fetch(request);
  }
};
