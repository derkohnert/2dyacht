import assert from 'node:assert/strict';
import test from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {Fleet} from '../src/worker.js';
import {runInNewContext} from 'node:vm';
import {readFileSync} from 'node:fs';
import {createCanvas} from '@napi-rs/canvas';

function database(){
  const db=new DatabaseSync(':memory:');
  const sql={exec(query,...params){
    const statement=db.prepare(query);
    if(/^SELECT/i.test(query))return {toArray:()=>statement.all(...params)};
    statement.run(...params);return {toArray:()=>[]};
  }};
  const storage={sql,transactionSync(fn){
    db.exec('BEGIN');try{const result=fn();db.exec('COMMIT');return result;}catch(e){db.exec('ROLLBACK');throw e;}
  }};
  return {db,fleet:new Fleet({storage},{})};
}

test('negotiated boat offers stay fixed and are charged once at the quoted price',async()=>{
  const {db,fleet}=database();
  db.prepare('INSERT INTO captains VALUES (?,?,?)').run('mate','0',500);
  const call=async(body,name='mate')=>fleet.fetch(new Request('https://game.test/api/fleet',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,...body})
  }));
  const offer={action:'offer',boat:'marauder',answers:[0,1,2]};
  const {price}=await (await call(offer)).json();
  assert.ok(price<285&&price>=Math.round(285*.82));
  assert.equal((await (await call({...offer,answers:[-1,-1,-1]})).json()).price,price);
  const result=await (await call({action:'buy',boat:'marauder'})).json();
  assert.equal(result.coins,500-price);
  assert.ok(result.purchased.includes('marauder'));
  assert.equal((await (await call({action:'buy',boat:'marauder'})).json()).coins,500-price);
  assert.equal((await call({...offer,answers:[0,1,99]})).status,400);
  assert.equal((await call({action:'buy',boat:'l63'},'other')).status,409);
  db.close();
});

test('skipping the three questions gives the original price',async()=>{
  const {db,fleet}=database();
  const response=await fleet.fetch(new Request('https://game.test/api/fleet',{method:'POST',
    body:JSON.stringify({name:'Tester',action:'offer',boat:'l63',answers:[-1,-1,-1]})}));
  assert.deepEqual(await response.json(),{price:325});
  db.close();
});

test('delivery priority and first-look shine are captain-specific and consumed only once',()=>{
  const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  const context={localStorage:storage,CaptainProfile:{currentName:()=> 'Mate'}};
  const source=readFileSync(new URL('../public/dealer.js',import.meta.url),'utf8');
  const dealer=runInNewContext(source+'\n;YachtDealer',context);
  storage.setItem('harbor.newBoats.Mate',JSON.stringify(['l63']));
  storage.setItem('harbor.newBoats.Mate.deliveries',JSON.stringify(['l63']));
  assert.equal(dealer.deliveries()[0],'l63');
  const boat={};dealer.celebrate(boat,'l63',20);
  assert.equal(boat.newBoatUntil,34);
  assert.equal(boat.cleanUntil,140);
  dealer.celebrate(boat,'l63',100);
  assert.equal(boat.newBoatUntil,34);
  assert.equal(dealer.pending().length,0);
});

test('Andratx has a waterfront dealer and the purchased boat appears in Porto Cristo',()=>{
  const files=['coast','ocean','mallorca-weather','harbour-plans','luxury','crew','marinas','speedboats','watersports','dealer'];
  const source=files.map(name=>readFileSync(new URL('../public/'+name+'.js',import.meta.url),'utf8')).join('\n');
  const state={boats:[],purchased:['l63']};
  const context={document:{querySelectorAll:()=>[],querySelector:()=>({checked:false}),createElement:()=>createCanvas(1,1)},
    performance,localStorage:{getItem:k=>k.endsWith('.deliveries')?'["l63"]':'["l63"]'},
    CaptainProfile:{currentName:()=> 'Mate'}};
  const {Marinas}=runInNewContext(source+'\n;({Marinas})',context);
  const voyage={fleetState:state,ownedBoats:new Map()};
  const andratx=Marinas.create(Marinas.islandPort('Port d’Andratx'),Marinas.fleet[0],false,0,undefined,voyage);
  assert.ok(andratx.dealer&&andratx.dealer.doorY<174);
  const home=Marinas.create(Marinas.islandPort('Porto Cristo'),Marinas.fleet[0],false,0,undefined,voyage);
  assert.equal(home.dealer,null);
  assert.ok(home.traffic.some(v=>v.ownedId==='l63'));
});
