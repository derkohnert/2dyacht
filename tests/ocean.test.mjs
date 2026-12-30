import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source=file=>readFileSync(new URL('../public/'+file,import.meta.url),'utf8');
const {Ocean,MallorcaWeather}=vm.runInNewContext(
  source('ocean.js')+'\n'+source('mallorca-weather.js')+'\n({Ocean,MallorcaWeather})',{Math}
);
const open=()=>1;
function hull(length=40,meters=6,mass=1.5){
  const outline=[[.5,0],[.24,.15],[-.5,.15],[-.5,-.15],[.24,-.15]];
  return Ocean.hull(outline.map(([x,y])=>[x*length,y*length]),meters,mass);
}
function simulate({shape=hull(),heading=.58,speed=0,hz=60,depth=1}={}){
  const water=Ocean.create(shape,()=>depth,open);
  const boat={x:1000,y:110,a:heading,v:speed};
  const frames=30*hz;
  let heave=0,pitch=0,roll=0,impact=0;
  for(let i=0;i<frames;i++){
    boat.x+=speed*57*Math.cos(heading)/hz;
    boat.y+=speed*57*Math.sin(heading)/hz;
    water.step(boat,i/hz,9);
    heave+=boat.weatherHeave**2;
    roll+=boat.weatherRoll**2;
    pitch+=boat.weatherPitch**2;
    impact=Math.max(impact,boat.waterImpact);
    assert.ok(Math.abs(boat.weatherPitch)<.39&&Math.abs(boat.weatherRoll)<.52);
  }
  return {heave:Math.sqrt(heave/frames),pitch:Math.sqrt(pitch/frames),roll:Math.sqrt(roll/frames),impact};
}

test('calm weather settles at rest, including during repeated renders',()=>{
  const weather=MallorcaWeather.create('off',()=>0);
  const field=Ocean.create(hull(),open,open,weather);
  const boat={x:0,y:0,a:0,v:0};
  field.step(boat,0,9);
  field.step(boat,0,9);
  assert.equal(boat.weatherHeave,0);
  assert.equal(boat.waterImpact,0);
  assert.equal(field.height(0,0),0);
  assert.ok(field.track.every(value=>value===0));
  weather.setMode('storm');
  weather.advance(6);
  field.step(boat,weather.time,9);
  assert.ok(boat.weatherRough>0&&boat.weatherRough<1);
  assert.ok(Number.isFinite(field.height(0,0)));
});

test('open sea lifts the idle hull, shallow water and large displacement reduce response',()=>{
  const small=simulate(),large=simulate({shape:hull(135,35,180)});
  const shallow=simulate({depth:.08});
  assert.ok(small.heave>3&&small.heave>large.heave*1.6&&small.heave>shallow.heave*1.7);
  assert.ok(small.roll>large.roll&&small.pitch>large.pitch);
  const low=simulate({hz:12});
  for(const key of ['heave','pitch','roll'])assert.ok(Math.abs(low[key]/small[key]-1)<.06);
});

test('beam seas roll a slow boat, head and following seas pitch it, fast travel produces spray',()=>{
  const following=simulate({speed:.5}),head=simulate({speed:.5,heading:.58+Math.PI});
  const beam=simulate({speed:.5,heading:.58+Math.PI/2});
  assert.ok(beam.roll>beam.pitch&&head.pitch>beam.pitch&&following.pitch>beam.pitch);
  const fast=simulate({speed:8});
  assert.ok(fast.impact>.5&&fast.pitch<head.pitch);
});

test('wake survives camera changes, turning, braking and reversing, then dissipates',()=>{
  const water=Ocean.create(hull(),open,open);
  const boat={x:100,y:50,a:0,v:4};
  for(let i=0;i<40;i++){
    boat.a+=.01;boat.x+=3;
    water.step(boat,i/30,9);
  }
  assert.ok(water.pressure[0]>.4&&water.pressure[2]>.1);
  const track=water.track.slice(),pose={...boat};
  water.tile(boat.x,boat.y,900);
  water.tile(boat.x,boat.y,2600);
  water.step(boat,39/30,9);
  assert.deepEqual(boat,pose);
  assert.deepEqual(water.track,track);
  boat.v=-2;
  for(let i=40;i<55;i++){
    boat.x-=2;water.step(boat,i/30,9);
  }
  assert.equal(water.pressure[1],-1);
  assert.ok(water.track[0]>0);
  boat.v=0;
  for(let i=55;i<300;i++)water.step(boat,i/30,9);
  assert.ok(water.pressure[0]<.001);
  assert.ok(water.track.slice(4).every(n=>n===0));
});
