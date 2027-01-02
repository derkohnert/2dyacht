import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInThisContext,runInNewContext} from 'node:vm';

const source=name=>readFileSync(new URL('../public/'+name+'.js',import.meta.url),'utf8');
const motors=runInThisContext('(()=>{'+source('sport-motors')+';return SportMotors;})()');
let seed=38;
const random=()=>(seed=seed*16807%2147483647)/2147483647;

test('engine takes leave headroom and only selected petrol engines prime or pop',()=>{
  for(const [id,p] of Object.entries(motors.profiles)){
    const petrol=['offshore','marauder','wally','shadow'].includes(id);
    if(!petrol)assert.ok(!p.pump&&!p.pop);
    for(const kind of ['start','idle','stop',...(p.pop?['pop']:[])]){
      const {data,prime,ready}=motors.render(id,kind,random);
      assert.ok(data.every(v=>Math.abs(v)<.8),id+' '+kind);
      assert.ok(data.some(v=>Math.abs(v)>.04));
      if(kind==='start'){
        assert.equal(prime>0,petrol);
        assert.ok(ready>prime&&ready<data.length/motors.rate);
        assert.notEqual(motors.render(id,kind,random).ready,ready);
      }
      if(kind==='idle'){
        const rms=Math.sqrt(data.reduce((sum,v)=>sum+v*v,0)/data.length);
        assert.ok(rms>.025&&rms<.075,id+' '+rms);
      }else assert.equal(Math.abs(data.at(-1)),0);
    }
  }
});

test('pause is silent, disembarking stops once, reboarding restarts and pops stay at idle',()=>{
  const game=source('game'),events=[];
  const noop=()=>{};
  const node=()=>({gain:{setTargetAtTime:noop},connect:noop,disconnect:noop,playbackRate:{setTargetAtTime:noop}});
  const env={SportMotors:motors,nightSounds:noop,vehicleSounds:noop,coastalSounds:noop,torpedoSounds:noop,
    soundBus:node(),audio:{currentTime:0,createGain:node},mode:'playing',soundOn:true,guide:{},document:{},
    transition:null,boarding:null,pedestrian:null,transportAnimation:null,speedRun:null,
    marina:{type:['marauder']},ship:{thrust:0,v:0,sideJet:0,bowJet:0,sternJet:0},
    motorId:type=>type[0],engine:null,engineHasFuel:()=>true,ignitionPending:true,
    motorVolume:{starter:1,idle:.8},motorSize:{marauder:1},normalTopSpeed:()=>10,
    createMotor:id=>({id,profile:[54,310,.11,'sport']}),tuneMotor:noop,setTimeout:noop,
    voice:noop,spray:noop};
  env.sportTake=(id,kind)=>{events.push(kind);return {ready:1,source:node()};};
  const update=runInNewContext(game.slice(game.indexOf('  function igniteMotor('),game.indexOf('  const musicTracks='))+'\nupdateEngineSound',env);
  const tick=t=>{env.audio.currentTime=t;update();};
  tick(0);tick(2);tick(20);
  env.ship.thrust=1;tick(21);tick(50);
  env.mode='paused';tick(51);env.mode='playing';tick(52);
  assert.deepEqual(events,['idle','start','pop']);
  env.transportAnimation={disembark:true};tick(53);tick(54);
  env.transportAnimation=null;tick(55);
  assert.deepEqual(events.slice(3),['stop','idle','start']);
});
