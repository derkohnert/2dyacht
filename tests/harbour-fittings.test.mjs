import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const daylight=readFileSync(new URL('../public/daylight.js',import.meta.url),'utf8');
const harbour=readFileSync(new URL('../public/harbour.js',import.meta.url),'utf8');
const controls=['speech','density','noise','volume'].map(name=>({id:'vhf-'+name,type:'checkbox'}));
const context={document:{querySelector:()=>({querySelector:()=>({}),querySelectorAll:()=>controls})},window:{}};
const {Harbour}=vm.runInNewContext(daylight+'\n'+harbour+'\n({Harbour})',context);

test('fenders follow the actual hull edge and lines stay attached to the fixed dock',()=>{
  const hull=[[50,0],[20,12],[-50,9],[-50,-9],[20,-12]];
  const slot={x:100,edge:20,a:Math.PI/2,gap:36};
  const boat={x:100,y:55,a:Math.PI/2,slot};
  function equipment(pose){
    const items=[];
    Harbour.fittings(pose,100,24,true,slot,(...args)=>items.push(args),hull);
    return items;
  }
  const before=equipment(boat);
  const fenders=before.filter(item=>item[0]==='fender');
  assert.equal(fenders.length,4);
  for(const [,x,y,,,angle,side] of fenders){
    const localX=(x-boat.x)*Math.cos(boat.a)+(y-boat.y)*Math.sin(boat.a);
    const localY=-(x-boat.x)*Math.sin(boat.a)+(y-boat.y)*Math.cos(boat.a);
    const edge=9+(localX+50)*3/70;
    assert.ok(Math.abs(localY-side*edge)<1e-8);
    assert.equal(angle,boat.a);
  }
  const moved={...boat,x:boat.x+.5,y:boat.y+.3,a:boat.a+.01};
  const after=equipment(moved);
  const oldLines=before.filter(item=>item[0]==='rope');
  const newLines=after.filter(item=>item[0]==='rope');
  for(let i=0;i<2;i++){
    assert.notDeepEqual(oldLines[i].slice(1,3),newLines[i].slice(1,3));
    assert.deepEqual(oldLines[i].slice(5,7),newLines[i].slice(5,7));
  }
});

test('visual berth motion remains bounded and does not change the simulated boat',()=>{
  const slot={x:100,edge:20,a:Math.PI/2,gap:36};
  const boat={x:100,y:55,a:Math.PI/2,slot};
  const poses=Array.from({length:200},(_,i)=>Harbour.mooredPose(boat,i*.1,true));
  assert.ok(poses.some(pose=>pose!==boat));
  for(const pose of poses){
    assert.ok(Math.hypot(pose.x-boat.x,pose.y-boat.y)<.7);
    assert.ok(Math.abs(pose.a-boat.a)<=.012);
  }
  assert.equal(Harbour.mooredPose(boat,12,false),boat);
  assert.equal(boat.x,100);
  assert.equal(boat.y,55);
});


test('mooring equipment deploys and retracts progressively',()=>{
  const slot={x:100,edge:20,a:Math.PI/2,gap:36};
  const boat={x:100,y:55,a:Math.PI/2,v:0};
  function equipment(parked,t){
    const items=[];
    Harbour.fittings(boat,100,24,parked,parked?slot:null,(...args)=>items.push(args),undefined,undefined,t);
    return items;
  }
  assert.equal(equipment(false,0).filter(i=>i[0]==='fender').length,0);
  const midway=equipment(true,.2).find(i=>i[0]==='fender');
  assert.ok(midway[7].amount>0&&midway[7].amount<1);
  for(let i=2;i<=9;i++)equipment(true,i*.2);
  assert.equal(equipment(true,2).find(i=>i[0]==='fender')[7].amount,1);
  boat.v=.2;
  assert.ok(equipment(true,2.2).find(i=>i[0]==='fender')[7].amount<1);
  for(let i=12;i<=20;i++)equipment(false,i*.2);
  assert.equal(equipment(false,4.2).filter(i=>i[0]==='fender'||i[0]==='rope').length,0);
});

test('fenders keep their finish through berth motion and lift in staggered order',()=>{
  const slot={x:100,edge:20,a:Math.PI/2,gap:36};
  const owner={x:100,y:55,a:slot.a,v:0,slot};
  function draw(t,moored){
    const details=[];
    const pose={...owner,x:owner.x+.2*Math.sin(t),crewOwner:owner};
    Harbour.fittings(pose,100,24,moored,moored?slot:null,(kind,...args)=>{
      if(kind==='fender')details.push(args.at(-1));
    },undefined,undefined,t);
    return details;
  }
  const fixed=draw(0,true);
  assert.equal(fixed.length,4);
  assert.ok(fixed.every(d=>d.f===1));
  assert.ok(new Set(fixed.map(d=>d.variant)).size>1);
  draw(.2,false);
  const lifting=draw(.4,false);
  assert.deepEqual(lifting.map(d=>[d.variant,d.radius]),fixed.map(d=>[d.variant,d.radius]));
  assert.ok(new Set(lifting.map(d=>d.f)).size>1);
  assert.ok(lifting.every(d=>d.f>0&&d.f<1));
});

test('disembarking without a reserved berth animates the lines to the actual shore',()=>{
  const boat={x:100,y:55,a:0,v:0,shoreMooring:{
    x:100,edge:20,a:0,side:-1,lines:[
      {along:-24,across:-10,x:76,y:20},{along:24,across:-10,x:124,y:20}
    ]
  }};
  Harbour.beginMooring(boat,0);
  function lines(t){
    const items=[];
    Harbour.fittings(boat,70,20,false,null,(...args)=>{if(args[0]==='rope')items.push(args);},undefined,undefined,t);
    return items;
  }
  assert.equal(lines(0).length,0);
  lines(.18);
  lines(.36);
  const mid=lines(.55);
  assert.ok(mid.some(item=>item[7].progress<1));
  let attached;
  for(let i=1;i<=12;i++)attached=lines(.55+i*.16);
  assert.equal(attached.length,2);
  assert.ok(attached.every(item=>item[7].progress===1));
  assert.deepEqual(attached.map(item=>item.slice(5,7)),[[76,20],[124,20]]);
  delete boat.shoreMooring;
  lines(2.6);
  const leaving=lines(2.8);
  assert.ok(leaving.every(item=>item[7].progress<1));
  boat.x+=300;boat.v=.5;
  assert.equal(lines(3).length,0);
});
