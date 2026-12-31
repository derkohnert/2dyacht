import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import vm from 'node:vm';
import {terrainGeometry} from '../src/sea-environment.js';

const source=['coast','ocean','mallorca-weather','harbour-plans','luxury','marinas','speedboats']
  .map(name=>readFileSync(new URL('../public/'+name+'.js',import.meta.url),'utf8')).join('\n');
const {Coast,Ocean,MallorcaWeather,HarbourPlans,Speedboats}=vm.runInNewContext(
  source+'\n({Coast,Ocean,MallorcaWeather,HarbourPlans,Speedboats})',
  {Math,document:{querySelectorAll:()=>[],createElement:()=>({getContext:()=>({})})}}
);
const box=[[0,0],[300,0],[300,300],[0,300]];
const ship=()=>({x:-42,y:140,a:0,v:0});
function water(mode='strong',direction=0){
  const hull=Ocean.hull([[-20,-6],[10,-6],[20,0],[10,6],[-20,6]],7,3);
  const field=Ocean.create(hull,()=>.4,()=>1,MallorcaWeather.create(mode,()=>direction),1,Coast.build({ground:[box]}));
  field.step(ship(),0,8);
  return field;
}

test('shore normals, contacts and bathymetry agree for both windings',()=>{
  for(const polygon of [box,box.slice().reverse()]){
    const coast=Coast.build({ground:[polygon]});
    const edge=coast.sample(-2,140);
    assert.equal(edge.nx,-1);
    assert.equal(edge.distance,2);
    assert.ok(edge.depth<coast.sample(-20,140).depth);
    assert.equal(coast.sample(-120,140).depth,1);
    for(const {poly} of Coast.contactStrips(polygon)){
      for(const [x,y] of poly)assert.ok(x>=0&&x<=300&&y>=0&&y<=300);
      assert.equal(Math.abs(coast.sample(...poly[0]).distance),0);
    }
  }
});

test('overlapping quay polygons mask their union and leave the channel open',()=>{
  const coast=Coast.build({ground:[box,box.map(([x,y])=>[x+200,y])]});
  const mask=new Uint8Array(64);
  coast.landMask(mask,8,-100,-100,100);
  assert.deepEqual([...mask.slice(16,24)],[0,1,1,1,1,1,0,0]);
  const field=water();
  field.tile(150,150,360);
  const index=(Ocean.cells**2+Ocean.cells)/2;
  assert.equal(field.chart[index*2+1],0);
  assert.equal(field.coastChart[index*4],0);
  field.tile(151,151,360);
  assert.equal(field.version,1);
  field.tile(1200,1200,360);
  assert.equal(field.version,2);
  assert.equal(field.chart[index*2],255);
});

test('windward rocks reflect more than sand and calm water produces no spray',()=>{
  const wind=water(),lee=water('strong',.5),off=water('off');
  const g=wind.terrain(0,140,{});
  const wave=wind.breaker(0,140,g,{});
  assert.ok(wave.height>wind.breaker(0,140,{...g,hard:0},{}).height);
  assert.ok(wave.foam>lee.breaker(0,140,g,{}).foam);
  assert.equal(off.height(-1,140),0);
  const count=(field,q)=>{
    let n=0;
    field.spray({x:-20,y:10,width:40,height:280},q,(x,y,z,alpha)=>{
      assert.ok(Number.isFinite(x+y+z+alpha)&&z>=0);
      n++;
    });
    return n;
  };
  assert.ok(count(wind,0)>count(wind,2));
  assert.equal(count(wind,4),0);
  assert.equal(count(off,0),0);
});

test('a passing boat kicks up spray against the quay even in otherwise still water',()=>{
  const field=water('off'),boat={x:-14,y:25,a:Math.PI/2,v:6};
  const visible={x:-35,y:1,width:70,height:280};
  let count=0;
  for(let i=1;i<75;i++){
    boat.y+=2;
    field.step(boat,i/30,8);
    field.spray(visible,1,()=>count++);
  }
  assert.ok(count>0);
  boat.v=0;
  for(let i=75;i<300;i++)field.step(boat,i/30,8);
  field.spray(visible,1,()=>assert.fail('spray outlived wake'));
});

test('race island collision fan and mesh follow the same indented shoreline',()=>{
  const race=Speedboats.create(0,Speedboats.boats[0],2);
  const coast=Coast.build(race);
  const points=race.shorelines[0],edge=points[0];
  let i=0;
  race.collision([edge],(_,poly)=>{
    assert.deepEqual(poly[0],points[i]);
    assert.deepEqual(poly[1],points[(i+1)%points.length]);
    i++;
  });
  assert.equal(i,points.length);
  assert.equal(coast.paths[0].points,points);
  const mesh=terrainGeometry([],coast.paths);
  assert.ok(mesh.attributes.position.array.every(Number.isFinite));
  assert.ok(mesh.attributes.normal.array.every(Number.isFinite));
  mesh.dispose();
});

test('river bend and harbour use only the exposed sides of the collision strips',()=>{
  const race=Speedboats.create(5,Speedboats.boats[0],1);
  const river=Coast.build(race),x=707.5,y=race.shoreBank(x,-1);
  assert.ok(Math.abs(river.sample(x,y).distance)<1e-6);
  assert.ok(race.collision([[x,y-1]],()=>null));
  assert.equal(race.collision([[x,y+1]],()=>null),null);
  const walls=[],plan=HarbourPlans.build('soller',walls,50);
  const harbor=Coast.build({ground:walls,height:1200,shorePlan:plan.shoreline});
  assert.ok(harbor.edges.some(e=>e.kind==='cliff'));
  assert.ok(harbor.edges.some(e=>e.kind==='beach'));
  assert.ok(harbor.edges.some(e=>e.kind==='wall'));
  assert.equal(harbor.paths[0].edges.length,plan.shoreline.shores[0].length-1);
});
