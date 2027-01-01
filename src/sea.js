import * as T from 'three';
import {swimmers,washLadder} from './deck-services.js';
import {marineScene} from './marine-scene.js';
import {seabirds} from './seabirds.js';
import {insignia} from './insignia.js';
import {boat,cabinLights,animateDeckCrew,animateDrive,scaleDeckPeople,hitsBoat} from './boat.js';
import {createSeaEnvironment} from './sea-environment.js';

const palettes=[
  ['#2265ad','#85cff3','#e9f4f3','#74949e','#688594','#466574','#063869','#fffde8'],
  ['#393a75','#db7c80','#ffcd88','#a96968','#735567','#423e59','#193c54','#ffefbc'],
  ['#03091e','#102952','#365177','#223758','#152444','#0a152c','#06172d','#c8ebff']
];
// A cylindrical panorama keeps the coastline fixed as the camera turns.
function panorama(light){
  const c=document.createElement('canvas'),w=c.width=4096,h=c.height=1024;
  const g=c.getContext('2d'),colors=palettes[light];
  let seed=812;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const sky=g.createLinearGradient(0,0,0,900);
  sky.addColorStop(0,colors[0]);sky.addColorStop(.78,colors[1]);sky.addColorStop(1,colors[2]);
  g.fillStyle=sky;g.fillRect(0,0,w,h);
  if(light===2)for(let i=0;i<1400;i++){
    g.fillStyle='rgba(232,246,255,'+rand()+')';g.fillRect(rand()*w,rand()*780,2,2);
  }
  const y=[656,838,761][light],sun=colors[7];
  const glow=g.createRadialGradient(2048,y,14,2048,y,340);
  glow.addColorStop(0,sun+'ef');glow.addColorStop(.25,sun+'48');glow.addColorStop(1,sun+'00');
  g.fillStyle=glow;g.fillRect(1700,400,700,600);
  g.fillStyle=sun;g.beginPath();g.arc(2048,y,19,0,Math.PI*2);g.fill();

  for(let i=0;i<64;i++){
    const x=rand()*w,b=300+rand()*520;
    g.fillStyle=['#ffffff36','#61457328','#080e2426'][light];
    for(let j=0;j<15;j++){
      g.beginPath();g.ellipse(x+rand()*220,b-rand()*23,18+rand()*62,3+rand()*16,0,0,Math.PI*2);g.fill();
    }
  }

  const softened=document.createElement('canvas');
  softened.width=w;softened.height=h;
  const output=softened.getContext('2d');
  output.filter='blur(1.5px)';output.drawImage(c,0,0);
  const texture=new T.CanvasTexture(softened);texture.wrapS=T.RepeatWrapping;
  return texture;
}

const common=`
  uniform sampler2D sky,sky2;
  uniform float skyMix;
  uniform float t, sunHeight;
  uniform vec2 offset, bow;
  varying vec3 pos;
  vec3 horizon(vec3 d){
    vec2 uv=vec2(.5+atan(d.z,d.x)/6.283185,.12+asin(clamp(d.y,-1.,1.))*.88);
    return mix(texture2D(sky,uv).rgb,texture2D(sky2,uv).rgb,skyMix);
  }
`;
const surface=`
  uniform vec3 deep,lifeOrigin;
  uniform sampler2D lifeMap;
  uniform float beam,boatLight,lightRange,lightWidth,scale,halfLength,daylight;
  uniform vec2 lampOrigin,lampDir;
  varying vec4 sea;
  float hash(vec2 p){return fract(sin(dot(mod(p,256.),vec2(41.3,289.1)))*4375.5);}
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  void main(){
    vec2 p=pos.xz+offset;
    float dist=distance(cameraPosition,pos);
    vec2 chart=p/scale;
    float n=noise(chart*.28+t*vec2(-.49,.18));
    float f=noise(chart*.76+t*vec2(.55,.32));
    vec3 normal=normalize(vec3(-sea.x,1.,-sea.y));
    normal.xz+=vec2(n-.5,f-.5)*.138/(1.+dist*.036);
    normal=normalize(normal);
    vec3 v=normalize(cameraPosition-pos),r=reflect(-v,normal);
    vec3 sun=normalize(vec3(1.,sunHeight,0.));
    float spec=pow(max(0.,dot(r,sun)),145.);
    float fresnel=.026+.91*pow(1.-clamp(dot(v,normal),0.,1.),4.5);
    vec3 ray=refract(-v,normal,1./1.333);
    float depth=sea.w;
    float optical=depth/max(.18,-ray.y);
    vec3 transmission=deep;
    if(optical<1.){
      vec2 bed=chart+ray.xz*(2.+depth*12.);
      transmission=seabedColor(deep/daylight,bed,depth,optical,noise(bed*.44),noise(bed*.087))*daylight;
    }
    if(lifeOrigin.z>0.){
      vec2 uv=(chart-lifeOrigin.xy+normal.xz*1.7)*lifeOrigin.z;
      float fade=1.-smoothstep(.39,.5,max(abs(uv.x),abs(uv.y)));
      vec4 life=texture2D(lifeMap,uv+.5);
      transmission=mix(transmission,life.rgb*life.rgb*daylight,life.a*fade*.91);
    }
    transmission*=clamp(.92+normal.x*.84+.14*n+.09*pos.y,.45,1.42);
    vec3 color=mix(transmission,horizon(vec3(r.x,abs(r.y),r.z)),fresnel);
    color+=spec*vec3(1.,.85,.62)*1.15*daylight;
    float x=dot(pos.xz,bow),z=abs(dot(pos.xz,vec2(-bow.y,bow.x)));
    float width=beam*(.9-.76*smoothstep(.16,1.1,x/halfLength));
    float edge=max(abs(x)/halfLength,z/width);
    color*=.27+.73*smoothstep(.84,1.68,edge);
    float froth=smoothstep(.14,.94,sea.z*(.11+n+f));
    float contact=1.-smoothstep(.0,.18,abs(edge-1.02+.1*(n-.5)));
    froth=max(froth,contact*smoothstep(.05,.4,length(sea.xy))*(.2+.65*f));
    color=mix(color,vec3(.87,.97,1.)*daylight,froth);
    vec2 lampDelta=pos.xz-lampOrigin;
    float ahead=dot(lampDelta,lampDir);
    float lightSide=abs(dot(lampDelta,vec2(-lampDir.y,lampDir.x)));
    float reachFactor=lightWidth>1. ? 1.5 : 1.;
    float halfWidth=lightWidth*(1.+max(0.,ahead)*.42/reachFactor);
    float cone=smoothstep(0.,2.,ahead)*(1.-smoothstep(3.,lightRange,ahead))*(1.-smoothstep(.0,1.3,lightSide/halfWidth));
    color+=boatLight*cone*vec3(.25,.21,.13);
    gl_FragColor=vec4(mix(color,horizon(normalize(vec3(-v.x,.001,-v.z))),smoothstep(100.,410.,dist)),1.);
  }`;

function makeCrew(){
  const group=new T.Group(),people=[];
  const skins=[0xe9b18b,0xbc805d].map(color=>new T.MeshPhongMaterial({color})),hairs=[new T.MeshPhongMaterial({color:0xb88b43}),new T.MeshPhongMaterial({color:0x30251e})],
    clothes=[new T.MeshPhongMaterial({color:0xe9eee8}),new T.MeshPhongMaterial({color:0xe66b70})],
    trousers=new T.MeshPhongMaterial({color:0x263e50});
  function part(parent,geometry,material,x,y,z){const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);parent.add(mesh);return mesh;}
  for(let i=0;i<2;i++){
    const skin=skins[i],person=new T.Group();person.position.set(-1.25,.84,i?-.49:.49);group.add(person);
    const torso=new T.Group();person.add(torso);
    const suit=part(torso,new T.CylinderGeometry(.17,.19,.52,14),clothes[i],0,.56,0);
    part(torso,new T.CylinderGeometry(.151,.153,.31,14),skin,0,.54,0);
    part(torso,new T.CylinderGeometry(.184,.19,.14,14),clothes[i],0,.36,0);
    const head=new T.Group();head.position.y=.97;torso.add(head);
    part(head,new T.SphereGeometry(.16,12,10),skin,.025,0,0);
    part(head,new T.SphereGeometry(.145,12,8,0,Math.PI*2,0,Math.PI*.48),hairs[i],.025,.035,0);
    for(const z of [-.11,.11]){const leg=part(person,new T.CylinderGeometry(.075,.07,.45,8),trousers,.18,.18,z);leg.rotation.z=-.75;}
    for(const side of [-1,1]){
      part(head,new T.SphereGeometry(.052,10,8),trousers,.172,.02,side*.063).scale.set(.38,.7,1);
      if(side>0)part(head,new T.SphereGeometry(.025,8,6),skin,.177,-.03,0);
      part(head,new T.SphereGeometry(.034,8,6),skin,.02,-.01,side*.15);
      part(person,new T.SphereGeometry(.091,10,8),clothes[0],.37,.029,side*.11).scale.set(1.42,.65,.82);
    }
    if(i)part(head,new T.SphereGeometry(.126,12,10),hairs[i],-.12,-.1,0).scale.set(.76,1.56,1);
    part(torso,new T.CylinderGeometry(.076,.084,.14,10),skin,0,.83,0);
    part(torso,new T.CylinderGeometry(.19,.194,.06,12),trousers,0,.32,0);
    const arms=[],forearms=[];
    part(torso,new T.CylinderGeometry(.13,.135,.043,12),clothes[0],0,.808,0);
    for(const side of [-1,1]){
      const arm=new T.Group();arm.position.set(0,.76,side*.19);torso.add(arm);
      part(arm,new T.CylinderGeometry(.069,.055,.225,9),clothes[i],0,-.09,0);
      const forearm=new T.Group();forearm.position.y=-.19;arm.add(forearm);forearms.push(forearm);
      part(forearm,new T.CylinderGeometry(.05,.035,.212,9),skin,0,-.099,0);
      part(forearm,new T.SphereGeometry(.052,8,6),skin,0,-.221,0).scale.y=1.28;
      arms.push(arm);
    }
    people.push({person,torso,head,arms,forearms,suit});
  }
  group.visible=false;return {group,people};
}

export function createSea(){
  const mobile=matchMedia('(pointer: coarse)').matches;
  const renderer=new T.WebGLRenderer({antialias:!mobile,alpha:false});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1.6,.08,930);
  const skies=[],models=new WeakMap();
  const bathymetry=new T.DataTexture(null,Ocean.cells,Ocean.cells,T.RGFormat);
  bathymetry.magFilter=bathymetry.minFilter=T.LinearFilter;
  const coastMap=new T.DataTexture(null,Ocean.cells,Ocean.cells,T.RGBAFormat);
  coastMap.magFilter=coastMap.minFilter=T.LinearFilter;
  let lastField,tileVersion;
  const uniforms={};
  const marine=marineScene(scene,uniforms),rescueSwimmers=swimmers(scene),washing=washLadder();
  for(const name of ['t','offset','bow','sky','sunHeight','deep','beam','sky2','skyMix','boatLight','lightRange','lightWidth','lampOrigin','lampDir',
    'bathymetry','bands','dispersion','wakePath','pressure','vessel','chartRect','hullSize','scale','halfLength','pose','daylight','meshStep','wind'])uniforms[name]={value:null};
  uniforms.bathymetry.value=bathymetry;
  uniforms.coastMap={value:coastMap};
  uniforms.surf={value:null};
  uniforms.wakeBounds={value:null};
  const dome=new T.Mesh(new T.SphereGeometry(800,48,32),new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,vertexShader:common+`
      void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:common+`void main(){gl_FragColor=vec4(horizon(normalize(pos)),1.);}`
  }));
  scene.add(dome);
  // Concentrate vertices near the hull and spread them out towards the horizon.
  const ocean=new T.Mesh(new T.PlaneGeometry(2,2,180,180),new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,vertexShader:common+Ocean.shader+`
      uniform float scale,halfLength,beam,meshStep;
      uniform vec3 pose;
      varying vec4 sea;
      void main(){
        vec2 p=position.xy*(23.+position.xy*position.xy*440.);
        float depth;
        float spacing=meshStep*(23.+1320.*dot(position.xy,position.xy)*.5);
        vec4 water=oceanSample((p+offset)/scale,spacing/scale,depth);
        float along=dot(p,bow),side=dot(p,vec2(-bow.y,bow.x));
        float taper=1.-.73*smoothstep(.38,1.05,along/halfLength);
        float edge=max(abs(along)/halfLength,abs(side)/(beam*taper));
        float line=pose.x+along*pose.y-side*pose.z;
        float h=water.x*scale*(1.-smoothstep(54.,114.,length(p)));
        // The hull excludes water from its interior. Blend the pressured waterline into the swell.
        float contact=1.-smoothstep(.97,1.61,edge);
        h=mix(h,line+clamp(h-line,-.12,.12),contact);
        water.yz=mix(water.yz,bow*pose.y-vec2(-bow.y,bow.x)*pose.z,contact*.73);
        pos=vec3(p.x,h,p.y);
        sea=vec4(water.yzw,depth);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
      }`,fragmentShader:common+Ocean.seabed+surface
  }));
  ocean.frustumCulled=false;scene.add(ocean);
  const oceanMeshes=new Map([[180,ocean.geometry]]);
  // Wrap a world-space patch around the camera's subject. Fade the edges before recycling drops.
  const caps=new T.BufferGeometry();
  caps.setAttribute('position',new T.BufferAttribute(Float32Array.from({length:3*12000},()=>Math.random()),3));
  const spindrift=new T.Points(caps,new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,vertexShader:common+Ocean.shader+`
      uniform float scale,halfLength;
      uniform vec2 wind;
      varying float opacity;
      void main(){
        float age=fract(t*(1.9+position.x)+position.z);
        vec2 p=mod(position.xy*80.-offset,80.)-40.+wind*age*(1.3+position.y);
        float depth;
        vec4 cap=swellSample((p+offset)/scale,.36/scale,depth);
        float weight=smoothstep(.22,.84,cap.w)*smoothstep(halfLength,halfLength*1.6,length(p));
        float arc=4.*age*(1.-age);
        float lift=arc*weight*(.11+position.z*.44);
        vec3 drop=vec3(p.x,cap.x*scale+lift,p.y);
        opacity=arc*weight*(1.-smoothstep(24.,38.,length(p)))*.64;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(drop,1.);
        gl_PointSize=clamp(30./max(1.,gl_Position.w),1.,3.);
      }`,fragmentShader:`
      uniform float daylight;
      varying float opacity;
      void main(){
        float rim=1.-smoothstep(.15,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(vec3(.86,.97,1.)*daylight,opacity*rim);
      }`
  }));
  spindrift.frustumCulled=false;scene.add(spindrift);
  const ambient=new T.HemisphereLight(0xfffaff,0x829fbf,1.7),key=new T.DirectionalLight(0xffefcf,2);
  scene.add(key,ambient);
  const land=new T.Group();scene.add(land);
  const environment=createSeaEnvironment(scene),birds=seabirds(scene);
  const spray=new T.BufferGeometry(),drops=new Float32Array(3*2400);
  const seeds=Float32Array.from({length:2400*4},()=>Math.random());
  spray.setAttribute('position',new T.BufferAttribute(drops,3));
  const mist=new T.Points(spray,new T.PointsMaterial({color:0xe9fcff,size:.073,transparent:true,opacity:.58,depthWrite:false}));
  mist.frustumCulled=false;scene.add(mist);

  const splashGeometry=new T.BufferGeometry(),splashData=new Float32Array(850*3);
  splashGeometry.setAttribute('position',new T.BufferAttribute(splashData,3).setUsage(T.DynamicDrawUsage));
  const splash=new T.Points(splashGeometry,new T.PointsMaterial({color:0xe6faff,size:.118,transparent:true,opacity:.76,depthWrite:false}));
  splash.frustumCulled=false;scene.add(splash);

  const lamps=new T.Group();
  const deckLights=new T.Group();
  const stripMaterial=new T.MeshBasicMaterial({color:0xe9d9ba,transparent:true});
  const markerMaterial=new T.MeshBasicMaterial({color:0xffe6b6,transparent:true});
  const stripGeometry=new T.BoxGeometry(1,1,1);
  const inwardLights=[];
  const outwardLights=[];
  const markerSpots=[];
  for(const side of [-1,1]){
    const spot=new T.SpotLight(0xffecd0,0,2,.52,.98,1.8);
    const target=new T.Object3D();
    spot.target=target;deckLights.add(spot,target);
    inwardLights.push({side,spot,target});
    const markerSpot=new T.SpotLight(0xffe6bc,0,1.3,.24,.92,2);
    const markerTarget=new T.Object3D();
    markerSpot.target=markerTarget;deckLights.add(markerSpot,markerTarget);
    markerSpots.push({side,spot:markerSpot,target:markerTarget});
  }
  lamps.add(deckLights);
  const searchlight=new T.SpotLight(0xffe6b5,0,100,.52,.94,1.3);
  searchlight.position.set(3.75,.7,0);
  const searchTarget=new T.Object3D();searchTarget.position.set(40,0,0);
  searchlight.target=searchTarget;lamps.add(searchlight,searchTarget);
  const front=new T.Mesh(new T.SphereGeometry(.075,10,8),new T.MeshBasicMaterial({color:0xffe6a8}));
  front.position.set(3.75,.65,0);lamps.add(front);
  const stern=new T.Mesh(new T.SphereGeometry(.065,10,8),new T.MeshBasicMaterial({color:0xfff9de}));
  stern.position.set(-4,.52,0);lamps.add(stern);
  const crew=makeCrew();
  const tackle=new T.Group(),iron=new T.MeshPhongMaterial({color:0x70818e});
  const chain=new T.Mesh(new T.CylinderGeometry(.018,.018,1,8),iron);
  const hook=new T.Group();
  for(const sign of [-1,1]){
    const fluke=new T.Mesh(new T.BoxGeometry(.055,.28,.065),iron);
    fluke.position.z=sign*.1;fluke.rotation.x=sign*.87;hook.add(fluke);
  }
  tackle.add(chain,hook);
  let previous,model,lastTime=0,orbit=0,droneHeading=null,lastView=-1;
  return (ctx,run,ship,t,view,light,zoom,fade,freeView,bowSlap)=>{
    if(renderer.getContext().isContextLost())throw new Error('WebGL context lost');
    const {type,route,water}=run,sceneScale=type.sceneScale??1,scale=8*sceneScale/water.profile.length;
    const meters=type.meters??Marinas.dataFor(type)[0];
    const {x,y,a,lift=0}=ship,cs=Math.cos(a),sn=Math.sin(a);
    const speed=Math.min(1,Math.abs(ship.v)/type.max),drive=ship.v<0?-1:1;
    const dt=Math.max(0,Math.min(.1,t-lastTime));
    if(previous!==run){
      if(model)scene.remove(model);
      if(!models.has(type)){
        const enlarged=boat(type);
        enlarged.scale.multiplyScalar(sceneScale);
        scaleDeckPeople(enlarged,sceneScale);
        models.set(type,enlarged);
      }
      model=models.get(type);scene.add(model);model.add(lamps,crew.group,tackle);
      const metric=model.userData.metric;
      front.position.y=metric?model.userData.deck+.21:.65;
      for(const rear of lamps.children){
        if(rear===front||rear===deckLights||rear===searchlight||rear===searchTarget)continue;
        rear.position.y=metric?model.userData.deck:.52;
        rear.position.z=Math.sign(rear.position.z)*(metric?metric.halfBeam*metric.scale*.65:.72);
      }
      for(const fixture of [...inwardLights,...outwardLights].filter(f=>f.mesh))deckLights.remove(fixture.mesh);
      inwardLights.splice(2);outwardLights.length=0;
      const port=run.environment?.port;
      const length=port?.type[3]??type.length;
      const outline=port?.hull()??Speedboats.hull(type);
      const width=2*Math.max(...outline.map(p=>Math.abs(p[1])));
      const halfBeam=metric?metric.halfBeam*metric.scale:1.36;
      const deck=model.userData.deck??.68;
      for(const f of Daylight.fixtures(length,outline)){
        const x=f.x*8/length,z=f.y*halfBeam*2/width;
        const strip=new T.Mesh(stripGeometry,stripMaterial);
        strip.position.set(x,deck+.065,z);strip.scale.set(f.span*8/length,.022,.035);
        deckLights.add(strip);inwardLights.push({mesh:strip});
        const marker=new T.Mesh(stripGeometry,markerMaterial);
        marker.position.set(x,deck-.10,f.edge*halfBeam*2/width*1.005);
        marker.scale.set(.055,.04,.055);deckLights.add(marker);outwardLights.push({mesh:marker});
      }
      for(const {side,spot,target} of inwardLights.slice(0,2)){
        spot.position.set(-2.2,deck+.15,side*halfBeam*.83);
        target.position.set(-2.2,deck-.04,side*halfBeam*.24);
        spot.distance=halfBeam*.94;
      }
      for(const {side,spot,target} of markerSpots){
        spot.position.set(-1.6,deck-.10,side*halfBeam*1.005);
        target.position.set(-1.6,deck-.35,side*halfBeam*1.45);
        spot.distance=halfBeam*.48;
      }

      previous=run;
      land.children.forEach(o=>{o.geometry.dispose();o.material.dispose();});land.clear();
      if(!run.anchoredView){
        const finish=new T.Mesh(new T.TorusGeometry(9,.45,10,64),new T.MeshBasicMaterial({color:0xffcb43}));
        finish.rotation.y=Math.PI/2;finish.position.set(route.goal[0]*scale,0,route.goal[1]*scale);land.add(finish);
      }

    }
    land.position.set(-x*scale,0,-y*scale);
    lastTime=t;
    const offset=new T.Vector2(x*scale,y*scale),bow=new T.Vector2(cs,sn);
    water.tile(x,y,Math.max(640,76/scale));
    if(lastField!==water||tileVersion!==water.version){
      bathymetry.image.data=water.chart;bathymetry.needsUpdate=true;
      coastMap.image.data=water.coastChart;coastMap.needsUpdate=true;
      tileVersion=water.version;lastField=water;
    }
    const next=fade?.to??light,mix=fade?.amount??0;
    const deep=new T.Color(palettes[light][6]).convertLinearToSRGB().lerp(new T.Color(palettes[next][6]).convertLinearToSRGB(),mix);
    const darkness=run.daylight?.dark??T.MathUtils.lerp([0,.26,.65][light],[0,.26,.65][next],mix);
    const lightState=run.daylight??{dark:darkness,lamps:T.MathUtils.lerp([0,.78,1][light],[0,.78,1][next],mix)};
    const parked=!!(ship.deckMoored||ship.anchor||run.environment?.port?.mooring);
    const illumination=Daylight.boatLights(ship,lightState,parked,ship.deckOccupied!==false);
    const boatLight=illumination.beam;
    const lampQuality=Marinas.headlightQuality(type);
    searchlight.intensity=boatLight*(80+140*lampQuality);
    const rangeFactor=ship.lightPackage?1.5:1,widthFactor=ship.lightPackage?2:1;
    searchlight.distance=(38*lampQuality+28)*rangeFactor;
    searchlight.angle=Math.atan(Math.tan(.52)*widthFactor/rangeFactor);
    stern.visible=!ship.anchor&&!run.environment?.port;
    searchlight.position.copy(front.position);
    searchTarget.position.set(3.75+searchlight.distance*.78,-1.2,0);
    lamps.visible=darkness>.08||illumination.deck>.005||illumination.stand>.005||boatLight>.005;
    front.visible=boatLight>.005;
    stripMaterial.opacity=illumination.deck*.65;
    markerMaterial.opacity=illumination.stand;
    for(const {mesh} of inwardLights.slice(2))mesh.visible=illumination.deck>.005;
    for(const {mesh} of outwardLights)mesh.visible=illumination.stand>.005;
    for(const {spot} of inwardLights.slice(0,2))spot.intensity=illumination.deck*1.1;
    for(const {spot} of markerSpots)spot.intensity=illumination.stand*.12;
    insignia(model,type.yacht??type.armed??type.special??(type.jet?'jet':'sport'),ship,true,t,speed);
    cabinLights(model,ship.deckOccupied===false?0:lightState.lamps);
    const weatherQuality=Math.max(mobile?1:0,run.weatherQuality??0);
    environment.update(run,ship,scale,weatherQuality,t);
    birds(run.faunaTime??t,ship,scale,darkness,weatherQuality);
    marine(run,ship,scale,weatherQuality,darkness);
    rescueSwimmers(run,ship,scale);washing(model,run);
    spindrift.visible=ship.weatherRough>.38&&weatherQuality<3;
    caps.setDrawRange(0,[12000,7800,4200,0,0][weatherQuality]);
    const subdivisions=[180,150,120,96,72][weatherQuality]??180;
    if(!oceanMeshes.has(subdivisions))oceanMeshes.set(subdivisions,new T.PlaneGeometry(2,2,subdivisions,subdivisions));
    ocean.geometry=oceanMeshes.get(subdivisions);
    const settings={t:water.clock,surf:water.surf,wakeBounds:water.wakeBounds,offset,bow,wind:new T.Vector2(Math.cos(water.heading),Math.sin(water.heading)),
      sky:(skies[light]??=panorama(light)),sky2:(skies[next]??=panorama(next)),skyMix:mix,deep,
      scale,beam:type.width*sceneScale*4/type.length,halfLength:sceneScale*4,daylight:1-darkness,meshStep:2/subdivisions,
      bands:water.spectrum,dispersion:water.dispersion,wakePath:water.track,pressure:water.pressure,vessel:water.vessel,chartRect:water.bounds,
      hullSize:new T.Vector4(water.profile.length,water.profile.beam,Ocean.tuning.breakSlope,ship.waterImpact??0),
      boatLight,lightWidth:widthFactor,lightRange:40*type.length/70*lampQuality*rangeFactor,sunHeight:T.MathUtils.lerp([.39,.097,.22][light],[.39,.097,.22][next],mix)};
    for(const name in settings)uniforms[name].value=settings[name];
    ambient.intensity=T.MathUtils.lerp([1.94,1.42,.84][light],[1.94,1.42,.84][next],mix);key.intensity=T.MathUtils.lerp([2.1,1.85,.76][light],[2.1,1.85,.76][next],mix);
    key.color.set([0xfffaf3,0xffc284,0x9dbcff][light]).lerp(new T.Color([0xfffaf3,0xffc284,0x9dbcff][next]),mix);key.position.set(-4,7-8*(lightState.warm??0),-5);
    tackle.visible=!!ship.anchor;
    if(ship.anchor){
      const drop=ship.anchor.depth*1.85;
      chain.scale.y=drop+.08;
      const z=(ship.anchor.side??1)*type.width/type.length*4.6;
      chain.position.set(1,1-drop/2,z);
      hook.position.set(1,.92-drop,z);
    }
    const heave=ship.weatherHeave*scale,pitch=ship.weatherPitch,bank=ship.turnLean??0;
    const rise=ship.pitchRise??0,impact=ship.bowImpact??0;
    const plane=T.MathUtils.smoothstep(speed,.28,.82);
    const trim=speed*.035+rise*.14*(1-.42*plane)+(ship.launchRise??0)*.20;
    model.rotation.set(ship.weatherRoll+bank*.28,-a,pitch+trim,'YZX');
    model.position.y=heave+lift*.98+rise*.20*(1-.5*plane)+plane*.11+(ship.hop||0)*1.25;
    uniforms.pose.value=new T.Vector3(heave,Math.tan(pitch),Math.tan(ship.weatherRoll));
    model.updateMatrixWorld(true);
    const lightOrigin=front.getWorldPosition(new T.Vector3()),lightDirection=new T.Vector3(1,-.12,0).applyQuaternion(model.quaternion);
    uniforms.lampOrigin.value=new T.Vector2(lightOrigin.x,lightOrigin.z);
    uniforms.lampDir.value=new T.Vector2(lightDirection.x,lightDirection.z).normalize();
    uniforms.lightRange.value*=1+rise*.45;
    const visit=t%58,relaxed=speed<=.30&&visit>12&&visit<23;
    crew.group.visible=!model.userData.metric;
    const helmCrew=model.getObjectByName('crew');
    if(helmCrew?.children[0])helmCrew.children[0].visible=ship.driverPresent!==false;
    for(let i=0;crew.group.visible&&i<crew.people.length;i++){
      const {person,torso,head,arms,forearms,suit}=crew.people[i],waveHand=BoatCrew.waveMotion(t,i+53);
      const target=i===0&&ship.driverPresent===false?0:1;
      person.userData.appear=(person.userData.appear??0)+(target-(person.userData.appear??0))*(1-Math.exp(-dt*2));
      const appear=person.userData.appear;
      person.visible=appear>.025;
      // A seated adult stands approximately 1.25 metres from soles to crown.
      // All hulls use eight scene units from stern to bow.
      const bodyScale=(8/meters)*1.25/1.13*(i?.94:1)/sceneScale;
      const widthScale=(model.scale.z||1)/sceneScale;
      person.scale.set(bodyScale,bodyScale,bodyScale/widthScale);
      person.rotation.z=0;
      person.position.set(-.35+(i&&relaxed?-2.45:-.9)*appear,.84, (i?-.49:.49)*appear);
      person.rotation.y=i&&relaxed?-Math.PI/2:0;
      if(type.yacht){
        const [aft,height]=model.userData.aftCrew??[-2.66,(model.userData.deck??.73)+.21];
        person.position.set(aft,height,i?-.48:.48);
      }
      suit.scale.y=ship.anchor?.34:1;
      suit.position.y=ship.anchor?.73:.56;
      if(ship.anchor){
        const phase=ship.anchor.elapsed%94;
        const kiss=T.MathUtils.smoothstep(phase,48,50)*(1-T.MathUtils.smoothstep(phase,53,55));
        const z=T.MathUtils.lerp(type.yacht?.34:.27,.165*bodyScale,kiss);
        person.position.set(type.yacht?2.16:2.22,model.userData.bow??(type.yacht?1:.91),i?-z:z);
        person.rotation.y=kiss*(i?-1:1)*Math.PI/2;
        person.rotation.z=(1-kiss)*1.45;
      }
      const counterPitch=-pitch*.75+Math.sin(t*3.4+i)*(.016+.034*speed);
      const counterRoll=-model.rotation.x*.68+bank*.12+Math.sin(t*2.7+i)*.015;
      const bodyResponse=1-Math.exp(-dt*5);
      torso.rotation.z+=(counterPitch-torso.rotation.z)*bodyResponse;
      torso.rotation.x+=(counterRoll-torso.rotation.x)*bodyResponse;
      const phase=(t+17*i)%33;
      const look=T.MathUtils.smoothstep(phase,5,7)*(1-T.MathUtils.smoothstep(phase,10,12));
      const point=T.MathUtils.smoothstep(phase,18,19)*(1-T.MathUtils.smoothstep(phase,21,22));
      head.rotation.y=(i?1:-1)*look*.82+.13*Math.sin(t*.92+i);
      head.rotation.z=.034*Math.sin(t*2+i)+point*.12;
      arms[0].rotation.z=.24+point*1.38;
      arms[0].rotation.x=.22+look*.33;
      forearms[0].rotation.z=.53*(1-point);
      forearms[1].rotation.z=.68+.45*waveHand.amount;
      arms[1].rotation.z=T.MathUtils.lerp(.33,2.38+.32*waveHand.swing,waveHand.amount);
      arms[1].rotation.x=T.MathUtils.lerp(.48,.22*waveHand.swing,waveHand.amount);
    }
    animateDeckCrew(model,t,model.rotation.x,pitch,bank,speed,dt);
    animateDrive(model,t,ship.thrust,dt);
    const sprayCount=[2400,1600,800,400,0][weatherQuality]??2400;
    const sprayForce=Math.min(1,(speed+impact*.31)*Math.sqrt(ship.wakePower));
    mist.rotation.y=-a;mist.visible=type.special!=='hovercraft'&&sprayForce>.035&&sprayCount>0;
    mist.position.y=heave+Math.sin(pitch)*drive*sceneScale*2.65;
    if(mist.visible){
      for(let i=0;i<sprayCount;i++){
        const u=(seeds[4*i]+t*(1.65+seeds[4*i+1]*.92))%1,b=seeds[4*i+2],jitter=seeds[4*i+3];
        drops[i*3]=sceneScale*drive*(2.65+impact*.61-u*(4+speed*7)-jitter*1.65);
        drops[i*3+1]=.04+sprayForce*(1.2+b*4.8+impact*4.7)*u*(1-u)-u*.3;
        drops[i*3+2]=sceneScale*(i%2?1:-1)*(settings.beam/sceneScale*.83+u*(1.5+2*b+jitter+impact*2.7)*sprayForce+.32*jitter+lift*.5);
      }
      spray.setDrawRange(0,sprayCount);
      spray.attributes.position.needsUpdate=true;
      mist.material.opacity=Math.min(.83,(.54+.34*impact)*Math.sqrt(sprayForce));
    }
    if(view===8)orbit+=dt*.32;
    if(view===7){
      if(lastView!==7||droneHeading===null)droneHeading=a;
      else droneHeading+=Math.atan2(Math.sin(a-droneHeading),Math.cos(a-droneHeading))*(1-Math.exp(-dt*1.6));
    }
    lastView=view;
    const [angle,elevation,distance]=[[0,0,0],[Math.PI,.205,20],[0,.014,14],
      [-Math.PI/2,.014,14],[Math.PI/2,.014,14],[-.72,.34,15],[2.43,.31,15],
      [Math.PI,.81,26],[orbit,.45+.25*Math.sin(orbit),19],[freeView.angle,freeView.elevation,16]][view];
    const sizeFactor=Math.max(1,Math.sqrt(Math.max(8,meters)/12));
    const cameraDistance=distance*sizeFactor;
    const target=view===7?.75:.75+lift*.88;
    const radius=cameraDistance*Math.cos(elevation),cameraHeading=view===7?droneHeading:a;
    const waveMotion=view!==7&&freeView.waveMotion!==false?heave*.38:0;
    camera.position.set(radius*Math.cos(cameraHeading+angle),target+cameraDistance*Math.sin(elevation)+waveMotion,radius*Math.sin(cameraHeading+angle));
    const surfaceAtEye=water.height(x+camera.position.x/scale,y+camera.position.z/scale)*scale;
    camera.position.y=Math.max(camera.position.y,surfaceAtEye+.32);
    const lead=view===1?8:0;
    camera.lookAt(cs*lead,target+lead*.094+waveMotion,sn*lead);
    camera.fov=view===1?52:42;camera.zoom=zoom;camera.updateProjectionMatrix();dome.position.copy(camera.position);
    let count=0;
    const reach=45/scale;
    water.spray({x:x-reach,y:y-reach,width:2*reach,height:2*reach},weatherQuality,(u,v,h,alpha)=>{
      if(alpha<.09)return;
      splashData[count++]=(u-x)*scale;
      splashData[count++]=(h+water.height(u,v))*scale;
      splashData[count++]=(v-y)*scale;
    });
    splash.visible=count>0;
    if(count){
      splashGeometry.setDrawRange(0,count/3);splashGeometry.attributes.position.needsUpdate=true;
      splash.material.opacity=.8*(1-darkness);
    }
    const width=Math.min([1440,1280,1080,960,800][weatherQuality],ctx.canvas.width);
    if(renderer.domElement.width!==width)renderer.setSize(width,width/1.6,false);
    renderer.render(scene,camera);
    run.hitBoat=(x,y)=>hitsBoat(model,camera,x,y);
    ctx.drawImage(renderer.domElement,0,0,960,600);
    environment.drawLabels(ctx,camera,ship,scale);
    if(ship.anchor){
      const marker=model.localToWorld(new T.Vector3(4.2,.9,0)).project(camera);
      const x=Math.max(26,Math.min(934,(marker.x+1)*480)),y=Math.max(42,Math.min(565,(1-marker.y)*300-16));
      const progress=T.MathUtils.clamp(ship.anchor.depth,0,1);
      ctx.save();ctx.translate(x,y);
      ctx.fillStyle='#0a2638e6';ctx.beginPath();ctx.arc(0,0,19,0,Math.PI*2);ctx.fill();
      ctx.lineWidth=3.5;ctx.lineCap='round';ctx.strokeStyle='#547782';ctx.beginPath();ctx.arc(0,0,22,Math.PI,2*Math.PI);ctx.stroke();
      ctx.strokeStyle=ship.anchor.hauling?'#ffbc62':'#8de6b5';ctx.beginPath();ctx.arc(0,0,22,Math.PI,Math.PI*(1+progress));ctx.stroke();
      ctx.font='bold 20px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff5d5';ctx.fillText('⚓',0,1);ctx.restore();
    }
    if(run.anchoredView)return;
    const bearing=Math.atan2(route.goal[1]-y,route.goal[0]-x)-a;
    const edge=Math.min(x,y,route.width-x,route.height-y);
    ctx.save();ctx.translate(480,555);ctx.fillStyle='#061d31ca';ctx.beginPath();ctx.roundRect(-95,-18,190,36,18);ctx.fill();
    ctx.fillStyle='#ffde71';ctx.font='bold 15px system-ui';ctx.textAlign='center';
    ctx.fillText(edge<380?'Kartenrand!':'Ziel · '+Math.round(run.distance(ship))+' m',14,5);
    ctx.translate(-69,0);ctx.rotate(bearing);ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(8,9);ctx.lineTo(0,5);ctx.lineTo(-8,9);ctx.fill();ctx.restore();
  };
}
export {createIsland} from './island.js';
