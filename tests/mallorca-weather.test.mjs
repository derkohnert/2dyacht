import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source=readFileSync(new URL('../public/mallorca-weather.js',import.meta.url),'utf8');
const weather=vm.runInNewContext(source+'\nMallorcaWeather');
const random=()=>.5;

test('new captains stay in sunny weather for five playing minutes even with a storm selected',()=>{
  const state=weather.create('storm',random,['storm','rain'],300);
  assert.equal(state.id,'sunny');
  state.advance(400,200);
  assert.equal(state.welcomeRemaining,100);
  state.setMode('rain');
  state.setAllowed(['storm','rain']);
  assert.equal(state.chooseCrateWeather('storm'),false);
  state.advance(198,99);
  assert.equal(state.id,'sunny');
  assert.equal(state.rain,0);
  state.advance(2,1);
  assert.equal(state.id,'sunny');
  assert.equal(state.welcomeRemaining,0);
  state.advance(12);
  assert.equal(state.id,'rain');
});

test('automatic weather respects enabled types and can be turned off',()=>{
  const state=weather.create('auto',random,['rain','fog']);
  assert.equal(state.id,'rain');
  state.advance(200);
  state.advance(22);
  assert.equal(state.id,'fog');
  state.setAllowed(['storm']);
  state.advance(12);
  assert.equal(state.id,'storm');
  state.setMode('off');
  assert.equal(state.id,'off');
  assert.equal(state.sea+state.rain+state.fog+state.windX+state.windY,0);
  assert.equal(state.thunderPending,false);
  state.setMode('auto');
  state.advance(12);
  assert.equal(state.id,'storm');
  state.setAllowed([]);
  state.advance(12);
  assert.equal(state.id,'off');
});

test('weather changes interpolate and lightning precedes thunder',()=>{
  const state=weather.create('sunny',random);
  state.setMode('storm');
  assert.equal(state.rain,0);
  state.advance(6);
  assert.ok(state.rain>0&&state.rain<1);
  assert.ok(state.flash>0);
  assert.equal(state.thunderPending,false);
  state.advance(2);
  assert.equal(state.thunderPending,true);
  state.advance(4);
  assert.equal(state.id,'storm');
  assert.equal(state.rain,1);
  state.setMode('off');
  state.advance(40);
  assert.equal(state.flash,0);
  assert.equal(state.thunderPending,false);
});

test('coastal shelter and boat size affect motion; wind drift is bounded',()=>{
  const coast=[[[400,400],[1000,400],[1000,1000],[400,1000]]];
  const port={x:1000,y:700};
  const exposure=weather.createExposure(1800,1800,coast,[port]);
  const open=exposure(1600,1600);
  const sheltered=exposure(port.x,port.y);
  assert.ok(open>.9&&sheltered<.25);
  const storm=weather.create('storm',()=>0);
  const small=storm.sample(1320,1250,Math.PI/2,7,28,0,open);
  const yacht=storm.sample(1320,1250,Math.PI/2,50,82,0,open);
  const inPort=storm.sample(port.x,port.y,Math.PI/2,7,28,0,sheltered);
  assert.ok(small.rough>4*inPort.rough);
  assert.ok(Math.hypot(small.roll,small.pitch,small.heave)>2*Math.hypot(yacht.roll,yacht.pitch,yacht.heave));
  const boat={x:1300,y:1200,a:Math.PI/2,v:0,sway:0};
  for(let i=0;i<600;i++)storm.windForce(boat,8,1,1/60);
  assert.ok(boat.sway<-.2&&Math.abs(boat.sway)<=1.1);
});

test('adaptive weather detail degrades quickly, recovers slowly and supports manual presets',()=>{
  const quality=weather.createQuality();
  assert.equal(quality.sample(38),false);
  assert.equal(quality.sample(38),true);
  assert.equal(quality.level,1);
  assert.equal(quality.sample(26),true);
  assert.equal(quality.level,2);
  quality.sample(12);
  assert.equal(quality.level,4);
  for(let i=0;i<7;i++)quality.sample(58);
  assert.equal(quality.level,4);
  quality.sample(58);
  assert.equal(quality.level,3);
  quality.sample(10,false);
  assert.equal(quality.level,3);
  quality.setMode('balanced');
  assert.equal(quality.level,1);
  quality.sample(12);
  assert.equal(quality.level,1);
  assert.equal(quality.effective(3),3);
  quality.setMode('minimal');
  assert.equal(quality.effective(0),4);
  quality.setMode('auto');
  assert.equal(quality.level,0);
});

test('graphics adaptation leaves the weather physics independent of the detail tier',()=>{
  const state=weather.create('storm',random);
  const quality=weather.createQuality();
  const before=state.sample(1600,1600,1.2,12,60,0,1);
  for(let i=0;i<5;i++)quality.sample(14);
  assert.equal(quality.level,4);
  const after=state.sample(1600,1600,1.2,12,60,0,1);
  assert.deepEqual(after,before);
  const high=weather.waveDetail(0),minimal=weather.waveDetail(4);
  assert.ok(high.lines*high.segments>minimal.lines*minimal.segments*5);
  assert.equal(high.secondary,true);
  assert.equal(minimal.secondary,false);
});

function countingCanvas(){
  const counts={lines:0,fills:0,gradients:0};
  const context={canvas:{width:960,height:600},save(){},restore(){},translate(){},rotate(){},beginPath(){},
    moveTo(){},lineTo(){counts.lines++;},stroke(){},fillRect(){counts.fills++;},
    createRadialGradient(){counts.gradients++;return {addColorStop(){}};}};
  return {context,counts};
}

test('low graphics reduces rain and spray while fog and lightning remain visible',()=>{
  const state=weather.create('storm',random);
  state.advance(.05);
  const high=countingCanvas(),minimal=countingCanvas();
  weather.drawAtmosphere(high.context,state,960,600,0,0);
  weather.drawAtmosphere(minimal.context,state,960,600,4,0);
  assert.ok(high.counts.lines>minimal.counts.lines*5);
  assert.equal(minimal.counts.fills,1);
  const fog=weather.create('fog',random);
  weather.drawAtmosphere(minimal.context,fog,960,600,4,0);
  weather.drawAtmosphere(minimal.context,fog,960,600,4,0);
  assert.equal(minimal.counts.gradients,1);
  assert.equal(minimal.counts.fills,3);
  minimal.context.canvas.width=1440;
  weather.drawAtmosphere(minimal.context,fog,960,600,4,0);
  assert.equal(minimal.counts.gradients,2);
  const ship={x:0,y:0,a:0,weatherRough:1,bowImpact:1};
  const previous=high.counts.lines;
  weather.drawSpray(high.context,state,ship,60,1,0);
  assert.ok(high.counts.lines>previous);
  const before=minimal.counts.lines;
  weather.drawSpray(minimal.context,state,ship,60,1,4);
  assert.equal(minimal.counts.lines,before);
  state.setMode('off');
  weather.drawAtmosphere(minimal.context,state,960,600,4,0);
  assert.equal(minimal.counts.lines,before);
});
