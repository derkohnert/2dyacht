import {readFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import vm from 'node:vm';

const source=readFileSync(new URL('../public/mallorca-weather.js',import.meta.url),'utf8');
const context=vm.createContext({console,performance});
vm.runInContext(source+`
  const state=MallorcaWeather.create('storm',()=>.5);
  const exposure=MallorcaWeather.createExposure(4800,3000,[[[1500,1000],[3000,1000],[3000,2000],[1500,2000]]],[{x:1500,y:1500}]);
  const boats=Array.from({length:16},(_,i)=>({x:600+i*110,y:500+i*35,a:i*.4,v:1,sway:0}));
  const iterations=10000;
  for(let i=0;i<500;i++){
    state.advance(1/60);
    for(const boat of boats)state.pose(boat,8,45,exposure(boat.x,boat.y));
  }
  const begin=performance.now();
  for(let i=0;i<iterations;i++){
    state.advance(1/60);
    for(const boat of boats)state.pose(boat,8,45,exposure(boat.x,boat.y));
  }
  console.log('16 boats, storm physics: '+((performance.now()-begin)/iterations).toFixed(3)+' ms per step');
  const ship={x:0,y:0,a:0,weatherRough:1,bowImpact:1};
  for(let quality=0;quality<=4;quality++){
    let lines=0;
    const canvas={canvas:{width:960,height:600},save(){},restore(){},translate(){},rotate(){},beginPath(){},moveTo(){},lineTo(){lines++;},stroke(){},fillRect(){}};
    const start=performance.now();
    for(let i=0;i<iterations;i++){
      MallorcaWeather.drawAtmosphere(canvas,state,960,600,quality,0);
      MallorcaWeather.drawSpray(canvas,state,ship,60,1,quality);
    }
    const mesh=MallorcaWeather.waveDetail(quality);
    console.log(MallorcaWeather.qualityNames[quality]+': '+Math.round(lines/iterations)+' rain/spray segments, '+mesh.lines*mesh.segments*(mesh.secondary?2:1)+' wave grid cells per field, '+((performance.now()-start)/iterations).toFixed(3)+' ms JS on mock canvas');
  }
  console.log('Mock-canvas benchmark excludes Canvas rasterization, WebGL and GPU rendering.');
`,context);
