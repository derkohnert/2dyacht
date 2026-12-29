import * as T from 'three';
import {boat,animateDeckCrew,scaleDeckPeople,hitsBoat} from './boat.js';

const palettes=[
  ['#2265ad','#85cff3','#e9f4f3','#74949e','#688594','#466574','#09627b','#fffde8'],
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

  for(let k=0;k<2;k++){
    g.fillStyle=colors[3+k];g.beginPath();g.moveTo(0,h);
    for(let x=0;x<=w;x+=4){
      const a=x*2*Math.PI/w;
      g.lineTo(x,899-(.5+.5*Math.cos(a*5))*(68+31*Math.sin(a*16+k)+15*Math.sin(a*43)+rand()*8)*(1-k*.42));
    }
    g.lineTo(w,h);g.fill();
  }
  for(const center of [420,1440,2330,3470]){
    for(let x=center-205;x<center+205;){
      const b=7+rand()*20,d=10+rand()**3*109*(1-Math.abs(center-x)/210);
      g.fillStyle=colors[5];g.fillRect(x,902-d,b,d+10);
      if(d>70)g.fillRect(x+b/2,881-d,2,24);
      g.fillStyle=light===2?'#ffcd79':'#ffdead66';
      for(let j=0;j<d-6;j+=6)for(let i=3;i<b-2;i+=5)if(rand()>.56)g.fillRect(x+i,905-d+j,3,3);
      x+=b+rand()*3;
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
  uniform float t, sunHeight, seaState, seaDetail;
  uniform vec2 offset, bow, seaDirection;
  varying vec3 pos;
  vec3 horizon(vec3 d){
    vec2 uv=vec2(.5+atan(d.z,d.x)/6.283185,.12+asin(clamp(d.y,-1.,1.))*.88);
    return mix(texture2D(sky,uv).rgb,texture2D(sky2,uv).rgb,skyMix);
  }
`;
const waves=`
  float wave(vec2 p){
    p=vec2(dot(p,seaDirection),dot(p,vec2(-seaDirection.y,seaDirection.x)));
    float swell=smoothstep(.22,.91,sin(dot(p,vec2(.019,.011))-t*.21));
    float height=swell*.28*sin(dot(p,vec2(.23,.14))-t*1.28)+.106*sin(dot(p,vec2(.51,.28))-t*1.65)
      +.064*sin(dot(p,vec2(-.34,.83))-t*1.91);
    if(seaDetail>.5)height+=.035*sin(dot(p,vec2(1.68,-.46))+t*2.35)+.016*sin(dot(p,vec2(.91,2.4))-t*3.1);
    return seaState*height;
  }
`;
const surface=`
  uniform vec3 deep;
  uniform float speed,beam,drive,boatLight,lightRange;
  uniform vec2 lampOrigin,lampDir;
  uniform vec2 path[16];
  float hash(vec2 p){return fract(sin(dot(mod(p,256.),vec2(41.3,289.1)))*4375.5);}
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  void main(){
    vec2 p=pos.xz+offset;
    float dist=distance(cameraPosition,pos);
    float a=wave(p);
    vec2 slope=vec2(a-wave(p+vec2(.06,0)),a-wave(p+vec2(0,.06)))/.06;
    float n=noise(p*2.7+t*.6),f=noise(p*8.-t*.8);
    slope+=vec2(n-.5,f-.5)*.16/(1.+dist*.021);
    vec3 normal=normalize(vec3(slope.x,1.,slope.y));
    vec3 v=normalize(cameraPosition-pos),r=reflect(-v,normal);
    vec3 sun=normalize(vec3(1.,sunHeight,0.));
    float spec=pow(max(0.,dot(r,sun)),145.);
    vec3 color=mix(deep*(1.+slope.x*1.8+.28*n),horizon(vec3(r.x,abs(r.y),r.z)),
      .13+.8*pow(1.-clamp(dot(v,normal),0.,1.),3.));
    color+=spec*vec3(1.,.85,.62)*1.15;
    float x=dot(pos.xz,bow),z=abs(dot(pos.xz,vec2(-bow.y,bow.x)));
    color*=.58+.42*smoothstep(.4,1.3,length(vec2(x*.19,z*.47)));
    float foam=0.;
    if(length(pos.xz)<86.){
      float along=3.-drive*x;
      float crest=abs(z-(beam*.62+along*.27+.15*n));
      foam=smoothstep(0.,2.,along)*(1.-smoothstep(2.,21.,along))*
        (1.-smoothstep(.0,.48+max(along,0.)*.065,crest));
      for(int i=1;i<16;i++){
        vec2 start=path[i-1],s=path[i]-start;
        float u=clamp(dot(pos.xz-start,s)/max(.001,dot(s,s)),0.,1.);
        float age=(float(i-1)+u)/15.;
        float width=beam+age*7.;
        float d=length(pos.xz-start-u*s)/width;
        foam=max(foam,(1.-smoothstep(.35,1.2,d))*(1.-age));
      }
    }
    color=mix(color,vec3(.87,.97,1.),min(1.,sqrt(speed)*1.3)*smoothstep(.08,.85,foam*(.25+n+f)));
    vec2 lampDelta=pos.xz-lampOrigin;
    float ahead=dot(lampDelta,lampDir);
    float lightSide=abs(dot(lampDelta,vec2(-lampDir.y,lampDir.x)));
    float cone=smoothstep(0.,2.,ahead)*(1.-smoothstep(3.,lightRange,ahead))*(1.-smoothstep(.0,1.3,lightSide/(1.+max(0.,ahead)*.24)));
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
    part(torso,new T.SphereGeometry(.16,12,10),skin,.025,.97,0);
    part(torso,new T.SphereGeometry(.145,12,8,0,Math.PI*2,0,Math.PI*.48),hairs[i],.025,1.005,0);
    for(const z of [-.11,.11]){const leg=part(person,new T.CylinderGeometry(.075,.07,.45,8),trousers,.18,.18,z);leg.rotation.z=-.75;}
    for(const side of [-1,1]){
      part(torso,new T.SphereGeometry(.052,10,8),trousers,.172,.99,side*.063).scale.set(.38,.7,1);
      part(torso,new T.SphereGeometry(.025,8,6),skin,.177,.94,0);
      part(torso,new T.SphereGeometry(.034,8,6),skin,.02,.96,side*.15);
      part(person,new T.SphereGeometry(.091,10,8),clothes[0],.37,.029,side*.11).scale.set(1.42,.65,.82);
    }
    if(i)part(torso,new T.SphereGeometry(.126,12,10),hairs[i],-.12,.87,0).scale.set(.76,1.56,1);
    part(torso,new T.CylinderGeometry(.076,.084,.14,10),skin,0,.83,0);
    part(torso,new T.CylinderGeometry(.19,.194,.06,12),trousers,0,.32,0);
    const arms=[];
    for(const side of [-1,1]){
      const arm=new T.Group();arm.position.set(0,.76,side*.19);torso.add(arm);
      const upper=part(arm,new T.CylinderGeometry(.065,.05,.38,8),clothes[i],0,-.17,0);
      part(arm,new T.SphereGeometry(.066,8,6),skin,0,-.37,0);
      arms.push(arm);
    }
    people.push({person,torso,arms,suit});
  }
  group.visible=false;return {group,people};
}

export function createSea(){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1.6,.08,930);
  const skies=[],models=new WeakMap();
  const path=Array.from({length:16},()=>new T.Vector2());
  const uniforms={};
  for(const name of ['t','seaState','seaDetail','seaDirection','offset','bow','sky','sunHeight','deep','speed','beam','drive','path','sky2','skyMix','boatLight','lightRange','lampOrigin','lampDir'])uniforms[name]={value:null};
  uniforms.path.value=path;
  const dome=new T.Mesh(new T.SphereGeometry(800,48,32),new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,vertexShader:common+`
      void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:common+`void main(){gl_FragColor=vec4(horizon(normalize(pos)),1.);}`
  }));
  scene.add(dome);
  // Concentrate vertices near the hull and spread them out towards the horizon.
  const ocean=new T.Mesh(new T.PlaneGeometry(2,2,180,180),new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,vertexShader:common+waves+`
      void main(){
        vec2 p=position.xy*(23.+position.xy*position.xy*440.);
        pos=vec3(p.x,wave(p+offset),p.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
      }`,fragmentShader:common+waves+surface
  }));
  ocean.frustumCulled=false;scene.add(ocean);
  const oceanMeshes=new Map([[180,ocean.geometry]]),seaDirection=new T.Vector2(1,0);
  const ambient=new T.HemisphereLight(0xfffaff,0x829fbf,1.7),key=new T.DirectionalLight(0xffefcf,2);
  scene.add(key,ambient);
  const land=new T.Group();scene.add(land);
  const spray=new T.BufferGeometry(),drops=new Float32Array(3*2400);
  spray.setAttribute('position',new T.BufferAttribute(drops,3));
  const mist=new T.Points(spray,new T.PointsMaterial({color:0xe9fcff,size:.105,transparent:true,opacity:.68,depthWrite:false}));
  mist.frustumCulled=false;scene.add(mist);
  const trail=[];
  const lamps=new T.Group();
  const cabin=new T.PointLight(0xffdb9c,0,3.8,1.6);
  lamps.add(cabin);
  const front=new T.Mesh(new T.SphereGeometry(.075,10,8),new T.MeshBasicMaterial({color:0xffe6a8}));
  front.position.set(3.75,.65,0);lamps.add(front);
  for(const z of [-.72,.72]){const rear=new T.Mesh(new T.SphereGeometry(.065,10,8),new T.MeshBasicMaterial({color:0xff3020}));rear.position.set(-4,.52,z);lamps.add(rear);}
  const crew=makeCrew();
  const tackle=new T.Group(),iron=new T.MeshPhongMaterial({color:0x70818e});
  const chain=new T.Mesh(new T.CylinderGeometry(.018,.018,1,8),iron);
  const hook=new T.Group();
  for(const sign of [-1,1]){
    const fluke=new T.Mesh(new T.BoxGeometry(.055,.28,.065),iron);
    fluke.position.z=sign*.1;fluke.rotation.x=sign*.87;hook.add(fluke);
  }
  tackle.add(chain,hook);
  let previous,model,bank=0,lastTime=0,orbit=0,heave=0,pitch=0,lastHeading=null;
  return (ctx,run,ship,t,view,light,zoom,fade,freeView,bowSlap)=>{
    const {type,route}=run,sceneScale=type.sceneScale??1,scale=8*sceneScale/type.length;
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
        if(rear===front||rear===cabin)continue;
        rear.position.y=metric?model.userData.deck:.52;
        rear.position.z=Math.sign(rear.position.z)*(metric?metric.halfBeam*metric.scale*.65:.72);
      }
      cabin.position.set(-1.85,(model.userData.deck??.73)+.84,0);
      heave=pitch=0;
      previous=run;
      land.children.forEach(o=>{o.geometry.dispose();o.material.dispose();});land.clear();
      for(const [ix,iy,r] of route.obstacles){
        // Keep the waterline on the collision circle. Vary only the inland relief.
        const radius=r*scale;
        const hill=new T.SphereGeometry(radius,72,24,0,Math.PI*2,0,Math.PI*.52);
        const vertices=hill.attributes.position,colors=[];
        const sand=new T.Color(0xe5bd86),green=new T.Color(0x447251),stone=new T.Color(0x7d8171);
        for(let i=0;i<vertices.count;i++){
          const u=vertices.getX(i)/radius,v=vertices.getZ(i)/radius;
          const ridge=.38+.1*Math.sin(6*u+ix*.01)+.09*Math.sin(9*v+u*5)+.055*Math.cos(21*u-16*v)+.023*Math.sin(72*v+37*u);
          const height=vertices.getY(i)/radius;
          vertices.setY(i,radius*(height>0?height**1.8*ridge:height));
          const color=sand.clone().lerp(green,T.MathUtils.smoothstep(height*ridge,.065,.115))
            .lerp(stone,T.MathUtils.smoothstep(height*ridge,.29,.45));
          colors.push(...color.multiplyScalar(.85+.15*Math.sin(29*u+58*v)).toArray());
        }
        hill.setAttribute('color',new T.Float32BufferAttribute(colors,3));hill.computeVertexNormals();
        const island=new T.Mesh(hill,new T.MeshLambertMaterial({vertexColors:true}));
        island.position.set(ix*scale,0,iy*scale);land.add(island);
      }
      const finish=new T.Mesh(new T.TorusGeometry(9,.45,10,64),new T.MeshBasicMaterial({color:0xffcb43}));
      finish.rotation.y=Math.PI/2;finish.position.set(route.goal[0]*scale,0,route.goal[1]*scale);land.add(finish);
      trail.length=0;bank=0;lastHeading=null;
    }
    land.position.set(-x*scale,0,-y*scale);
    if(t-lastTime>.3)trail.length=0;
    lastTime=t;
    const offset=new T.Vector2(x*scale,y*scale),bow=new T.Vector2(cs,sn);
    const stern=offset.clone().addScaledVector(bow,-drive*3.7*sceneScale);
    if(!trail.length||trail[0].distanceTo(stern)>3){
      trail.unshift(stern);trail.length=Math.min(16,trail.length);
    }
    path.forEach((v,i)=>v.copy(i?trail[Math.min(i-1,trail.length-1)]:stern).sub(offset));
    const next=fade?.to??light,mix=fade?.amount??0;
    const deep=new T.Color(palettes[light][6]).convertLinearToSRGB().lerp(new T.Color(palettes[next][6]).convertLinearToSRGB(),mix);
    const darkness=T.MathUtils.lerp([0,.26,.65][light],[0,.26,.65][next],mix);
    const boatLight=ship.anchor?0:T.MathUtils.clamp((darkness-.30)/.18,0,1);
    lamps.visible=darkness>.08;
    front.visible=boatLight>.005;
    cabin.intensity=2.1*T.MathUtils.smoothstep(darkness,.08,.61);
    for(const mesh of model.children){
      if(mesh.material?.color?.getHex()===0x235269){
        mesh.material.emissive.setHex(0xffbd76);
        mesh.material.emissiveIntensity=cabin.intensity*.16;
      }
    }
    const weatherQuality=run.weather?(run.weatherQuality??0):0;
    const subdivisions=[180,150,120,96,72][weatherQuality]??180;
    if(!oceanMeshes.has(subdivisions))oceanMeshes.set(subdivisions,new T.PlaneGeometry(2,2,subdivisions,subdivisions));
    ocean.geometry=oceanMeshes.get(subdivisions);
    const seaState=run.weather ? .35+2.25*(ship.weatherRough??run.weather.sea) : run.difficulty===2?1.8:1;
    const seaDetail=weatherQuality<2?1:0;
    const rotation=run.weather?Math.atan2(run.weather.windY,run.weather.windX)-Math.atan2(.14,.23):0;
    seaDirection.set(Math.cos(rotation),Math.sin(rotation));
    const settings={t,seaState,seaDetail,seaDirection,offset,bow,sky:(skies[light]??=panorama(light)),sky2:(skies[next]??=panorama(next)),skyMix:mix,deep,speed,drive,boatLight,lightRange:25*type.length/70,beam:type.width*scale*.5,sunHeight:T.MathUtils.lerp([.39,.097,.22][light],[.39,.097,.22][next],mix)};
    for(const name in settings)uniforms[name].value=settings[name];
    ambient.intensity=T.MathUtils.lerp([1.94,1.42,.84][light],[1.94,1.42,.84][next],mix);key.intensity=T.MathUtils.lerp([2.1,1.85,.76][light],[2.1,1.85,.76][next],mix);
    key.color.set([0xfffaf3,0xffc284,0x9dbcff][light]).lerp(new T.Color([0xfffaf3,0xffc284,0x9dbcff][next]),mix);key.position.set(6,5,-3);
    tackle.visible=!!ship.anchor;
    if(ship.anchor){
      const drop=ship.anchor.depth*1.85;
      chain.scale.y=drop+.08;
      chain.position.set(4.02,1-drop/2,0);
      hook.position.set(4.02,.92-drop,0);
    }
    const wave=(d,lateral=0)=>{
      const x=offset.x+d*cs-lateral*sn,z=offset.y+d*sn+lateral*cs;
      const u=x*seaDirection.x+z*seaDirection.y,v=-x*seaDirection.y+z*seaDirection.x;
      const swell=T.MathUtils.smoothstep(Math.sin(.019*u+.011*v-t*.21),.22,.91);
      const height=swell*.28*Math.sin(.23*u+.14*v-t*1.28)+.106*Math.sin(.51*u+.28*v-t*1.65)+.064*Math.sin(-.34*u+.83*v-t*1.91);
      const ripples=seaDetail ? .016*Math.sin(.91*u+2.4*v-t*3.1)+.035*Math.sin(1.68*u-.46*v+t*2.35) : 0;
      return seaState*(height+ripples);
    };
    const yawRate=lastHeading===null||dt<=0?0:Math.atan2(Math.sin(a-lastHeading),Math.cos(a-lastHeading))/dt;
    lastHeading=a;
    const turning=T.MathUtils.clamp(yawRate/1.2,-1,1);
    const targetBank=turning*T.MathUtils.smoothstep(speed,.03,.55);
    bank+=(targetBank-bank)*(1-Math.exp(-dt*3));
    const rise=ship.pitchRise??0,impact=ship.bowImpact??0;
    const plane=T.MathUtils.smoothstep(speed,.28,.82);
    const fore=wave(3*sceneScale),aft=wave(-3*sceneScale),response=1-Math.exp(-dt*(9-6*plane));
    const surface=(fore+2*wave(0)+aft)/4;
    heave+=((1-.54*plane)*surface-heave)*response;
    pitch+=((fore-aft)/(6*sceneScale)*(1-.64*plane)-pitch)*response;

    const waveRoll=run.weather?(wave(0,-1.2)-wave(0,1.2))/2.4*Math.min(1,Math.sqrt(9/meters)):.035*Math.sin(t*2);
    model.rotation.set(waveRoll*(1-.7*plane)+bank*.28,-a,pitch+speed*.035+rise*.14*(1-.42*plane)+(ship.launchRise??0)*.20,'YZX');
    model.position.y=heave+lift*.98+rise*.20*(1-.5*plane)+plane*.11+(ship.hop||0)*.25;
    model.updateMatrixWorld(true);
    const lightOrigin=front.getWorldPosition(new T.Vector3()),lightDirection=new T.Vector3(1,-.12,0).applyQuaternion(model.quaternion);
    uniforms.lampOrigin.value=new T.Vector2(lightOrigin.x,lightOrigin.z);
    uniforms.lampDir.value=new T.Vector2(lightDirection.x,lightDirection.z).normalize();
    uniforms.lightRange.value*=1+rise*.45;
    const visit=t%58,relaxed=speed<=.30&&visit>12&&visit<23;
    crew.group.visible=!model.userData.metric;
    for(let i=0;crew.group.visible&&i<crew.people.length;i++){
      const {person,torso,arms,suit}=crew.people[i],waveHand=(()=>{const clock=t+i*11.37,cycle=Math.floor(clock/68),phase=clock-cycle*68;return (cycle+i*3)%5===0&&phase>=8&&phase<10;})();
      const target=1;
      person.userData.appear=(person.userData.appear??0)+(target-(person.userData.appear??0))*(1-Math.exp(-dt*2));
      const appear=person.userData.appear;
      person.visible=appear>.025;
      // A seated adult stands approximately 1.25 metres from soles to crown.
      // All hulls use eight scene units from stern to bow.
      const bodyScale=(8/meters)*1.25/1.13*(i?.94:1)/sceneScale;
      const widthScale=(model.scale.z||1)/sceneScale;
      person.scale.set(bodyScale,bodyScale,bodyScale/widthScale);
      person.rotation.z=0;
      person.position.set(-.35+(relaxed?-2.45:-.9)*appear,.84, (i?-.49:.49)*appear);
      person.rotation.y=relaxed?(i?1:-1)*Math.PI/2:0;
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
      arms[0].rotation.z=relaxed?-.55:-1.05;arms[0].rotation.x=-.35;
      arms[1].rotation.z=waveHand?2.45+.35*Math.sin(t*12):-.85;
      arms[1].rotation.x=waveHand?.22*Math.sin(t*8):.48;
    }
    animateDeckCrew(model,t,model.rotation.x,pitch,bank,speed,dt);
    const sprayCount=[2400,1600,800,400,0][weatherQuality]??2400;
    mist.rotation.y=-a;mist.visible=speed>.035&&sprayCount>0;
    if(mist.visible){
      for(let i=0;i<sprayCount;i++){
        const u=(i*.618034+t*(1.65+(i%17)*.055))%1,b=(i*17%113)/113,jitter=(i*31%107)/107;
        drops[i*3]=sceneScale*drive*(2.65+impact*.61-u*(4+speed*7)-jitter*1.65);
        drops[i*3+1]=.04+speed*(2.1+b*4.8+impact*7.2)*u*(1-u)-u*.3;
        drops[i*3+2]=sceneScale*(i%2?1:-1)*(1.02+u*(1.5+2*b+jitter+impact*2.7)*speed+.32*jitter+lift*.5);
      }
      spray.setDrawRange(0,sprayCount);
      spray.attributes.position.needsUpdate=true;
      mist.material.opacity=Math.min(.95,(.72+.48*impact)*Math.sqrt(speed));
    }
    if(view===8)orbit+=dt*.32;
    const [angle,elevation,distance]=[[0,0,0],[Math.PI,.205,20],[0,.014,14],
      [-Math.PI/2,.014,14],[Math.PI/2,.014,14],[-.72,.34,15],[2.43,.31,15],
      [Math.PI,.81,26],[orbit,.45+.25*Math.sin(orbit),19],[freeView.angle,freeView.elevation,16]][view];
    const radius=distance*Math.cos(elevation),target=.75+lift*.88;
    camera.position.set(radius*Math.cos(a+angle),target+distance*Math.sin(elevation),radius*Math.sin(a+angle));
    const lead=view===1?8:0;
    camera.lookAt(cs*lead,target+lead*.094,sn*lead);
    camera.fov=view===1?52:42;camera.zoom=zoom*T.MathUtils.clamp(1.35+Math.log2(meters/8.5)*.24,1.25,1.85);camera.updateProjectionMatrix();dome.position.copy(camera.position);
    const width=Math.min(1440,ctx.canvas.width);
    if(renderer.domElement.width!==width)renderer.setSize(width,width/1.6,false);
    renderer.render(scene,camera);
    run.hitBoat=(x,y)=>hitsBoat(model,camera,x,y);
    ctx.drawImage(renderer.domElement,0,0,960,600);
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
