import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createCanvas,loadImage,Path2D} from '@napi-rs/canvas';
import {makeCrew,animateOnboard} from '../src/onboard.js';
import {boat,animateDeckCrew} from '../src/boat.js';

const source=name=>readFileSync(new URL('../public/'+name+'.js',import.meta.url),'utf8');
const image=await loadImage(new URL('../public/assets/enthusiast/fleet.webp',import.meta.url));
const atlas=createCanvas(image.width,image.height);
atlas.getContext('2d').drawImage(image,0,0);
const modules=['hull-data','harbor-data','enthusiast-data','hulls','crew','luxury','marinas','watersports','speedboats'];
const env={
  document:{querySelectorAll:()=>[],createElement:()=>createCanvas(1,1)},
  Image:class {constructor(){return atlas;}},performance,Path2D,
  Marine:{decorate(){}},Daylight:{lamp(){}}
};
const {Hulls,BoatCrew,Marinas,WaterSports,HullData}=runInNewContext(
  modules.map(source).join('\n')+'\n;({Hulls,BoatCrew,Marinas,WaterSports,HullData})',env);
atlas.onload();

test('all helm coordinates land on opaque parts of the new sprites',()=>{
  const c=createCanvas(atlas.width,atlas.height).getContext('2d');
  c.drawImage(atlas,0,0);
  for(const [id,[x,y]] of Object.entries(HullData)){
    const type=Marinas.fleet.find(m=>m[0]===id)??[id,null,null,44];
    const seat=Hulls.driverModel(type);
    const pixel=c.getImageData(x+Math.floor((seat.x/seat.length+.5)*192),y+Math.floor((seat.y/seat.width+.5)*72),1,1);
    assert.ok(pixel.data[3]>100,id);
  }
});

test('one metre scale for normal boats and increasing lengths for the largest ships',()=>{
  const types=[...Marinas.fleet,...Marinas.localBoats,...WaterSports.choices()];
  let prev=0;
  for(const m of types.sort((a,b)=>Marinas.dataFor(a)[0]-Marinas.dataFor(b)[0])){
    const length=Array.isArray(m)?m[3]:m.length,meters=Marinas.dataFor(m)[0];
    assert.ok(length>=prev&&length<=206,m.name??m[0]);
    if(meters>=3.3&&meters<=35)assert.ok(Math.abs(length-meters*3.65)<.51);
    prev=length;
  }
});

test('boarding reverses the walking route, including the step and the seated pose',()=>{
  const points=[{x:10,y:15},{x:10,y:26},{x:36,y:26},{x:36,y:33}];
  const seat={size:3.2,hidden:false};
  const out=BoatCrew.transferRoute(points,seat,.4,true),back=BoatCrew.transferRoute(points,seat,.4,false);
  assert.equal(BoatCrew.transferPose(out).seated,1);
  let step=0;
  for(let i=0;i<=100;i++){
    out.elapsed=i*out.duration/100;back.elapsed=out.duration-out.elapsed;
    const a=BoatCrew.transferPose(out),b=BoatCrew.transferPose(back);
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.00001);
    assert.ok(Number.isFinite(a.a)&&a.alpha===1);
    step=Math.max(step,a.step);
  }
  assert.ok(step>.95);
  back.elapsed=back.duration;
  assert.equal(BoatCrew.transferPose(back).size,seat.size);
  assert.equal(BoatCrew.transferPose(out).size,3);
});

test('passengers use the sun pad, dance at rest and sit down under way',()=>{
  const type=Marinas.fleet.find(m=>m[0]==='pred65');
  const b={x:0,y:0,a:0,v:0,deckLayout:Hulls.driverModel(type)};
  const pose=()=>BoatCrew.deckPosition(b,0,2,0);
  assert.equal(pose().action,'rest');
  assert.ok(pose().x>type[3]*.25);
  b.anchor={elapsed:1};
  assert.ok(Array.from({length:75},(_,t)=>BoatCrew.deckPosition(b,0,t,0).action).includes('wave'));
  b.disco=true;assert.equal(pose().action,'dance');
  b.v=3;assert.equal(pose().action,'sit');
});

// Exercise the actual game handlers without launching the menu, audio and WebGL.
const game=source('game');
function handlers(names,env){
  const code=names.map(name=>{
    const start=game.indexOf('  function '+name+'(');
    assert.ok(start>=0,name);
    return game.slice(start,game.indexOf('\n  }',start)+4);
  }).join('\n');
  return runInNewContext(code+'\n;({'+names.join(',')+'})',env);
}

test('left touch stick accelerates at neutral and leaves a set throttle in control',()=>{
  const joystick={pointerId:1},throttleRange={value:'0'},events={};
  const stick={querySelector:()=>({style:{}}),classList:{toggle(){},remove(){}},
    hasPointerCapture:()=>false,
    getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),
    addEventListener(name,fn){events[name]=fn;}};
  const {bindStick,leverThrottle}=handlers(['bindStick','leverThrottle'],{
    joystick,throttleRange,throttleMode:true,kidsMode:false,pedestrian:null,
    showPilotStick(){},rightStick:{},stopHolds:[],resetLeftStick:null,
    stickLocked:true,setStickLock(){},performance:{now:()=>100}
  });
  bindStick(stick,joystick);
  const push=(clientX,clientY)=>{
    events.pointermove({pointerId:1,clientX,clientY});
    return leverThrottle(joystick.x,joystick.y);
  };
  assert.equal(push(50,16),1);
  assert.ok(push(33,16)>.8&&joystick.x<0);
  throttleRange.value='40';
  assert.equal(push(50,16),.4);
  assert.equal(joystick.y,0);
  assert.equal(push(50,84),-1);
  throttleRange.value='0';
  push(50,16);
  events.pointerup({pointerId:1});
  assert.equal(joystick.y,0);
  assert.equal(joystick.pointerId,null);
});

test('night lights illuminate water beside the stern and medium boat decks, fading during daylight',()=>{
  let now=0;
  const daylight=runInNewContext(source('daylight')+'\nDaylight',{
    performance:{now:()=>now},document:{createElement:()=>createCanvas(1,1)},
    Luxury:{pitchHull(){}}
  });
  const canvas=createCanvas(300,220),c=canvas.getContext('2d');
  const hull=[[-50,-15],[30,-15],[50,0],[30,15],[-50,15]];
  const b={x:150,y:110,a:0,deckOccupied:true};
  const pixel=(x,y)=>c.getImageData(x,y,1,1).data;
  const paint=light=>{
    for(let i=0;i<20;i++){c.clearRect(0,0,300,220);now+=200;
      daylight.boat(c,b,100,light,true,0,0,undefined,hull);}
  };
  paint({lamps:1,dark:.6});
  assert.ok(pixel(116,132)[3]>pixel(116,158)[3]);
  assert.ok(pixel(116,132)[3]>5&&pixel(116,88)[3]>5);
  assert.ok(pixel(126,120)[3]>0);
  paint({lamps:0,dark:0});
  assert.equal(pixel(116,132)[3],0);
});

test('close zoom holds during slow manoeuvres, releases at speed and respects manual mode',()=>{
  let now=0;
  const marina={width:1920,type:['sport',null,null,44],ground:[[[0,0],[100,0],[100,10],[0,10]]]};
  const ship={x:50,y:35,v:1,thrust:1};
  const env={ship,marina,normalTopSpeed:()=>10,mode:'playing',pedestrian:null,transition:null,
    performance:{now:()=>now},autoZoomTime:0,autoZoomSample:0,autoZoomNear:false,autoZoomMotion:0,
    autoZoomMin:68,autoZoomMax:136,autoZoomDynamics:50,autoZoomScale:1,
    referenceZoom:()=>1.8,smoothZoomStates:new WeakMap()};
  const {updateAutoZoom,marinaMagnification}=handlers(
    ['nearestGround','zoomLimits','smoothZoom','updateAutoZoom','marinaMagnification'],env);
  function zoom(){
    let value;
    for(let i=0;i<20;i++){now+=100;updateAutoZoom();value=marinaMagnification();}
    return value;
  }
  assert.ok(zoom()>9);
  ship.y=70;ship.v=3;
  assert.ok(zoom()>9);
  ship.v=5;
  assert.ok(zoom()<2);
  ship.y=270;ship.v=0;ship.thrust=0;
  assert.ok(zoom()<2);
  marina.mooring={x:50,edge:280};
  assert.ok(zoom()>9);
  env.autoZoomMin=env.autoZoomMax=100;
  assert.equal(zoom(),1.8);
});

test('deck lighting and polished finish render on the hull without changing its outline',()=>{
  const canvas=createCanvas(480,240),c=canvas.getContext('2d');
  const b={a:0,v:0,driverPresent:true};
  function render(){
    c.resetTransform();c.clearRect(0,0,480,240);c.translate(240,120);
    Hulls.frame(canvas,{},4,2,b);
    assert.ok(Hulls.draw(c,b,'pred65',400,100));
    return c.getImageData(0,0,480,240).data;
  }
  const base=render();
  for(const key of ['disco','polish']){
    b[key]=1;
    const pixels=render();
    let changes=0;
    for(let i=0;i<pixels.length;i+=4){
      if(base[i+3]===0)assert.ok(pixels[i+3]<8,key+' '+(i/4%480)+' '+Math.floor(i/1920)+' '+pixels[i+3]);
      if(Math.abs(base[i]-pixels[i])>10)changes++;
    }
    assert.ok(changes>100,key);b[key]=0;
  }
});

test('3D helm and deck lighting switch cleanly for open, enclosed and detailed models',()=>{
  globalThis.BoatCrew=BoatCrew;
  try{
    const crew=makeCrew();
    for(const id of ['riva','taxi','shadow','liberty','l63','pred65']){
      const type=Marinas.seaModel(Marinas.fleet.find(m=>m[0]===id)),model=boat(type);
      model.add(crew.group);
      const ship={driverPresent:true,disco:true,polish:1};
      const draw=()=>animateOnboard(crew,model,type,ship,5,.016,0,0,0,1);
      draw();
      const driver=model.getObjectByName('crew')?.children[0]??crew.people[0].person;
      assert.equal(driver.visible,id!=='taxi');
      const shiny=model.children.find(m=>m.material?.name==='metal')?.material;
      if(shiny)assert.ok(shiny.emissiveIntensity>0&&shiny.shininess>100);
      if(model.userData.metric)assert.ok(driver.position.z>0,'helmsman at the starboard wheel');
      if(id==='pred65'){
        assert.ok(driver.position.y>1.55);
        animateDeckCrew(model,5,0,0,0,0,.016,ship.disco);
        assert.ok(model.getObjectByName('deckVisitors').children.every(p=>p.getObjectByName('rightArm').rotation.z>1.5));
      }
      ship.driverPresent=false;ship.disco=false;ship.polish=0;draw();
      assert.equal(driver.visible,false);
      if(shiny)assert.ok(shiny.emissiveIntensity===0&&shiny.shininess===100);
    }
  }finally{delete globalThis.BoatCrew;}
});
