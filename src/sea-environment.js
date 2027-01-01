import * as T from 'three';
import {insignia} from './insignia.js';
import {boat,cabinLights,animateDeckCrew} from './boat.js';

// One rubber grain map for all instances. Rolling each fender around its
// suspension axis exposes a different part of the worn surface.
function fenderTexture(){
  const data=new Uint8Array(128*128*4);
  let seed=814;
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    seed=seed*16807%2147483647;
    const scuff=x>25&&x<43&&Math.abs(y-61-.26*(x-26))<.8;
    const grain=(scuff?156:240)+seed%16;
    data.set([grain,grain,grain,255],4*(128*y+x));
  }
  const map=new T.DataTexture(data,128,128);
  map.generateMipmaps=true;map.minFilter=T.LinearMipMapLinearFilter;
  map.magFilter=T.LinearFilter;map.needsUpdate=true;
  return map;
}

function ropeTexture(){
  const data=new Uint8Array(64*64*4);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const braid=.5+.5*Math.cos((x*.25+y*.125)*Math.PI*2);
    const counter=.5+.5*Math.cos((x*.25-y*.125)*Math.PI*2);
    const grain=(Math.sin(x*81.8+y*37)*.5+.5)*16;
    const value=95+Math.max(braid,counter*.72)*92+grain;
    data.set([value,value*.97,value*.91,255],4*(x+y*64));
  }
  const map=new T.DataTexture(data,64,64);
  map.generateMipmaps=true;map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true;
  return map;
}

const LAND_COLOR=0x8eaa76,QUAY_COLOR=0xd4c4a4,ROOF_COLOR=0xb96b47;

// A single mipmapped texture adds sand grains and strata without per-fragment noise.
function terrainTexture(){
  const size=128,data=new Uint8Array(size*size*4);
  let seed=873;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const noise=Float32Array.from({length:size*size},random);
  const at=(x,y)=>noise[(x%size)+(y%size)*size];
  function octave(x,y){
    const u=Math.floor(x),v=Math.floor(y);
    return T.MathUtils.lerp(T.MathUtils.lerp(at(u,v),at(u+1,v),x-u),
      T.MathUtils.lerp(at(u,v+1),at(u+1,v+1),x-u),y-v);
  }
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const n=at(x,y)*.28+octave(x/4,y/4)*.26+octave(x/16,y/16)*.46;
    const value=Math.min(255,98+185*n);
    data.set([value,value,value,255],4*(x+y*size));
  }
  const texture=new T.DataTexture(data,size,size);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;texture.needsUpdate=true;
  return texture;
}
function terrainUVs(geometry){
  const pos=geometry.attributes.position,uv=new Float32Array(pos.count*2);
  for(let i=0;i<pos.count;i++){
    uv[2*i]=(pos.getX(i)+pos.getY(i)*.45)/68;
    uv[2*i+1]=(pos.getZ(i)+pos.getY(i)*1.6)/68;
  }
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
}

// Combine the chart polygons into a single lit mesh. In particular, keep the
// concave island coast and narrow harbour pontoons at their actual coordinates.
export function terrainGeometry(areas,paths=[]){
  const positions=[],colors=[];
  areas=areas.slice();
  function triangle(a,b,c,color){
    positions.push(...a,...b,...c);
    for(let i=0;i<3;i++)colors.push(color.r,color.g,color.b);
  }
  function band(a,b,c,d,color){
    triangle(a,b,c,color);triangle(a,c,d,color);
  }
  for(const path of paths){
    const {points,kind,edges}=path;
    if(kind==='wall'){
      // Dark submerged courses, a salt-stained splash zone, then a pale coping.
      areas.push({points,height:1.1,bottom:-9,color:0x506361},
        {points,height:3.85,bottom:1.1,color:0x9b907d},
        {points,height:4.55,bottom:3.85,color:QUAY_COLOR});
      for(const {x,y,dx,dy,len,nx,ny} of edges){
        for(let i=0;i<len;i+=12){
          const u=x+dx*i/len+nx*.04,v=y+dy*i/len+ny*.04;
          const a=dx*.37/len,b=dy*.37/len;
          band([u,1.1,v],[u,3.85,v],[u+a,3.85,v+b],[u+a,1.1,v+b],new T.Color(0x655f57));
        }
      }
      continue;
    }
    const rock=kind==='rock',island=kind==='island',open=path.open;
    const center=rock||island?points.reduce(([x,z],[u,v])=>[x+u/points.length,z+v/points.length],[0,0]):null;
    const ring=points.map(([x,z],i)=>{
      const prev=edges[(i-1-(open?1:0)+edges.length)%edges.length],next=edges[(i-(open?1:0)+edges.length)%edges.length];
      const hard=(prev.hard+next.hard)*.5;
      const rear=open&&(i===0||i===points.length-1);
      const variation=.5+.5*Math.sin(x*.31+z*.13);
      let nx=(prev.nx+next.nx)*.5,nz=(prev.ny+next.ny)*.5;
      if(open&&i===1){nx=0;nz=next.ny;}
      if(open&&i===points.length-2){nx=0;nz=prev.ny;}
      const width=rear?0:Math.min(17+variation*6,Math.min(prev.len,next.len)*1.25,open?Math.abs(z-points[0][1])*.7:Infinity);
      const p=(f,h)=>[x-nx*width*f,h,z-nz*width*f];
      const wall=kind==='port'&&prev.kind==='wall'&&next.kind==='wall';
      const toe=[x,wall?1.1:.24+hard*1.1,z];
      const shelf=wall?p(0,4.55):rock?[x*.65+center[0]*.35,5+variation*4,z*.65+center[1]*.35]:
        p(.62-.49*hard,1.85+hard*hard*(8+13*variation));
      const crest=rock?[center[0],10,center[1]]:p(1,3.8);
      return {base:[x,-10,z],toe,shelf,crest,hard,variation,wall};
    });
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length],r=(a.hard+b.hard)/2;
      const face=new T.Color(0xf6d79e).lerp(new T.Color(0x877d70),r).multiplyScalar(.82+.28*a.variation);
      const ridge=new T.Color(0xc8bc7c).lerp(new T.Color(0x918679),r);
      if(a.wall&&b.wall){face.set(0x9b907d);ridge.set(QUAY_COLOR);}
      band(a.base,b.base,b.toe,a.toe,face.clone().multiplyScalar(.56));
      band(a.toe,b.toe,b.shelf,a.shelf,face);
      if(rock)triangle(a.shelf,b.shelf,a.crest,ridge);
      else band(a.shelf,b.shelf,b.crest,a.crest,ridge);
    }
    if(island){
      // These contours are radial by construction. Build ridges from the inner
      // beach ring, retaining a continuous skirt even on irregular headlands.
      const size=Math.min(300,Math.min(...points.map(([x,z])=>Math.hypot(x-center[0],z-center[1]))));
      let outer=ring.map(p=>p.crest);
      for(let j=1;j<=6;j++){
        const f=1-j/6;
        const inner=ring.map(({crest:[x,h,z]})=>{
          const u=center[0]+(x-center[0])*f,v=center[1]+(z-center[1])*f;
          const ridge=.27+.08*Math.sin(u*.041+v*.025)+.044*Math.cos(v*.084-u*.053);
          return [u,3.8+size*(1-f*f)*ridge,v];
        });
        for(let i=0;i<ring.length;i++){
          const k=(i+1)%ring.length;
          const tint=new T.Color(0x53784f).lerp(new T.Color(0x9ca16c),.5+.5*Math.sin(i*.68+j*1.72));
          if(j===6)triangle(outer[i],outer[k],inner[i],tint);
          else band(outer[i],outer[k],inner[k],inner[i],tint);
        }
        outer=inner;
      }
    }else if(!rock){
      const contour=ring.map(({crest:[x,h,z]})=>new T.Vector2(x,z));
      for(const [a,b,c] of T.ShapeUtils.triangulateShape(contour,[])){
        triangle(ring[a].crest,ring[b].crest,ring[c].crest,new T.Color(LAND_COLOR));
      }
    }
  }
  for(const {points,height,color=LAND_COLOR,bottom=-2} of areas){
    if(points.length<3)continue;
    const contour=points.map(([x,z])=>new T.Vector2(x,z));
    const top=points.map(([x,z])=>[x,height,z]);
    const base=points.map(([x,z])=>[x,bottom,z]);
    const surface=new T.Color(color),side=surface.clone().multiplyScalar(.69);
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(contour,[])){
      const u=top[a],v=top[b],w=top[c];
      if((v[2]-u[2])*(w[0]-u[0])-(v[0]-u[0])*(w[2]-u[2])>=0)triangle(u,v,w,surface);
      else triangle(u,w,v,surface);
    }
    for(let i=0;i<points.length;i++){
      const j=(i+1)%points.length;
      triangle(top[i],base[i],base[j],side);triangle(top[i],base[j],top[j],side);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();terrainUVs(geometry);
  return geometry;
}

export function createSeaEnvironment(scene){
  const world=new T.Group();scene.add(world);
  const terrainMaterial=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:terrainTexture()});
  const transform=new T.Object3D(),tint=new T.Color(),projected=new T.Vector3();
  const shape=new T.Shape();
  [[-.5,-.4],[-.5,.4],[.18,.5],[.4,.28],[.5,0],[.4,-.28],[.18,-.5]].forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));
  shape.closePath();
  const material=new T.MeshLambertMaterial();
  function instances(geometry,count){
    const mesh=new T.InstancedMesh(geometry,material,count);
    mesh.count=0;mesh.frustumCulled=false;scene.add(mesh);return mesh;
  }
  const hulls=instances(new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false}).rotateX(-Math.PI/2),96);
  const cabins=instances(new T.BoxGeometry(),288);
  const signals=instances(new T.SphereGeometry(.5,6,4),512);
  signals.material=new T.MeshBasicMaterial({transparent:true});
  const glints=instances(new T.BoxGeometry(),1024);
  glints.material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const ropes=instances(new T.CylinderGeometry(.5,.5,1,10).rotateZ(-Math.PI/2),1024);
  const braid=ropeTexture();
  ropes.material=new T.MeshPhongMaterial({map:braid,bumpMap:braid,bumpScale:.018,shininess:14,specular:0x282e2d});
  const profile=[[.01,-1.62],[.35,-1.6],[.51,-1.35],[.52,-1.13],[.73,-1],[.8,-.81],[.8,.81],[.73,1],[.52,1.13],[.51,1.35],[.35,1.6],[.01,1.62]];
  const rubber=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),16);
  const tones=[],pos=rubber.attributes.position;
  for(let i=0;i<pos.count;i++){
    const cap=Math.abs(pos.getY(i))>1.1;
    const rib=Math.floor(i/profile.length)%2?.94:1;
    tones.push(...(cap?[.035,.093,.17]:[rib,rib,rib]));
  }
  rubber.setAttribute('color',new T.Float32BufferAttribute(tones,3));
  const fenders=instances(rubber,512);
  fenders.material=new T.MeshPhongMaterial({map:fenderTexture(),vertexColors:true,shininess:22,specular:0x343e45});
  const ropeDirection=new T.Vector3(),ropeAxis=new T.Vector3(1,0,0);
  // Real, downward-facing light pools for nearby working quays.
  const quayLights=Array.from({length:3},()=>{
    const light=new T.SpotLight(0xffead0,0,0,.65,.95,2);
    const target=new T.Object3D();light.target=target;
    scene.add(light,target);return {light,target};
  });
  const deckFixtures=instances(new T.BoxGeometry(),640);
  deckFixtures.material=new T.MeshBasicMaterial();
  const sailShape=new T.Shape();sailShape.moveTo(-.5,0);sailShape.lineTo(.5,0);sailShape.lineTo(.42,1);sailShape.closePath();
  const sails=instances(new T.ShapeGeometry(sailShape),96);sails.material=new T.MeshLambertMaterial({side:T.DoubleSide});
  function place(mesh,x,y,z,angle,length,height,beam,color){
    transform.position.set(x,y,z);transform.rotation.set(0,-angle,0);
    transform.scale.set(length,height,beam);transform.updateMatrix();
    mesh.setMatrixAt(mesh.count,transform.matrix);mesh.setColorAt(mesh.count++,tint.set(color));
  }
  function upload(mesh){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
  let environment,coast,labels=[],boatLabels=[];
  const detailed=new Map();
  function detailedBoat(type,fast,length,beam){
    const key=fast?`fast:${fast.name}:${fast.color}`:`fleet:${type[0]}:${type[5]}`;
    let pool=detailed.get(key);
    if(!pool){
      const specs=fast??Marinas.seaModel(type);
      const model=boat({...specs,length:8,width:beam/length*8});
      model.visible=false;
      pool=[model];detailed.set(key,pool);scene.add(model);
    }
    let model=pool.find(m=>!m.visible);
    if(!model){
      if(pool.length>=2)return null;
      model=pool[0].clone(true);
      const badges=model.getObjectByName('insignia');if(badges)model.remove(badges);
      pool.push(model);scene.add(model);
    }
    model.visible=true;
    model.scale.set(length/8,length/8,model.userData.metric?length/8:beam/2.72);
    return model;
  }
  function rebuild(next,shore){
    for(const child of world.children)child.geometry.dispose();
    world.clear();environment=next;labels=next?.labels??[];
    coast=shore;
    const areas=[];
    for(const [i,points] of (next?.buildings??[]).entries()){
      const span=Math.min(Math.hypot(points[1][0]-points[0][0],points[1][1]-points[0][1]),Math.hypot(points[2][0]-points[1][0],points[2][1]-points[1][1]));
      const height=Math.max(7,Math.min(25,span*.7+i%5));
      areas.push({points,height,color:i%3?0xffe6bc:0xe9c89e,bottom:3});
      areas.push({points,height:height+1.5,color:ROOF_COLOR,bottom:height});
    }
    for(const [x,z,r] of next?.buoys??[]){
      const radius=Math.min(5,r??3),points=Array.from({length:8},(_,i)=>[x+Math.cos(i*Math.PI/4)*radius,z+Math.sin(i*Math.PI/4)*radius]);
      areas.push({points,height:7,color:0xe7573d});
    }
    const geometry=terrainGeometry(areas,coast.paths);
    world.add(new T.Mesh(geometry,terrainMaterial));
    if(next?.hills?.length){
      const hillPositions=[],hillColors=[],hillNormals=[];
      const coast=shore.paths[0].points;
      const inside=(x,z)=>{let hit=false;for(let i=0,j=coast.length-1;i<coast.length;j=i++){
        const [a,b]=coast[i],[c,d]=coast[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit;
      }return hit;};
      for(const [x,z,r] of next.hills){
        if(![[1,0],[-1,0],[0,1],[0,-1]].every(([u,v])=>inside(x+u*r,z+v*r)))continue;
        tint.set(r>55?0x92986c:0x708d59);
        const height=r*.34;
        const point=(angle,f)=>{
          const u=Math.cos(angle)*f,v=Math.sin(angle)*f;
          return {p:[x+r*u,3.8+height*(1-f*f)**2,z+r*v],n:new T.Vector3(4*height/r*u*(1-f*f),1,4*height/r*v*(1-f*f)).normalize().toArray()};
        };
        const tri=(a,b,c)=>{for(const vertex of [a,b,c]){hillPositions.push(...vertex.p);hillNormals.push(...vertex.n);hillColors.push(tint.r,tint.g,tint.b);}};
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
          tri(point(a,0),point(b,.33),point(a,.33));
          for(const [inner,outer] of [[.33,.67],[.67,1]]){
            tri(point(a,inner),point(b,outer),point(a,outer));
            tri(point(a,inner),point(b,inner),point(b,outer));
          }
        }
      }
      const hills=new T.BufferGeometry();hills.setAttribute('position',new T.Float32BufferAttribute(hillPositions,3));
      hills.setAttribute('color',new T.Float32BufferAttribute(hillColors,3));hills.setAttribute('normal',new T.Float32BufferAttribute(hillNormals,3));terrainUVs(hills);world.add(new T.Mesh(hills,terrainMaterial));
    }
  }
  function update(run,ship,scale,quality,t){
    if(environment!==run.environment||coast!==run.water.coast)rebuild(run.environment,run.water.coast);
    world.scale.setScalar(scale);world.position.set(-ship.x*scale,0,-ship.y*scale);
    hulls.count=cabins.count=sails.count=0;boatLabels=[];
    signals.count=glints.count=deckFixtures.count=ropes.count=fenders.count=0;
    const port=environment?.port;
    const strength=run.daylight?.lamps??0;
    signals.material.opacity=strength;
    for(const {light} of quayLights)light.intensity=0;
    glints.material.opacity=.32*strength;
    const rough=port?.weather?.sea??.15;
    function emit(kind,u,v,color,height,endX,endY,detail){
      const x=(u-ship.x)*scale,z=(v-ship.y)*scale;
      if(Math.abs(x)>360||Math.abs(z)>360)return;
      if(kind==='rope'){
        const dx=(endX-u)*scale,dz=(endY-v)*scale;
        const startY=(run.water.height(u,v)+height)*scale,progress=detail?.progress??1;
        const endHeight=T.MathUtils.lerp(startY,4.55*scale,progress);
        const distance=Math.hypot(dx,dz),sag=Math.min(distance*(.085+(1-progress)*.15),2.1*scale);
        let lastX=x,lastY=startY,lastZ=z;
        for(let i=1;i<=8&&ropes.count<1024;i++){
          const fraction=i/8,nextX=x+dx*fraction,nextZ=z+dz*fraction;
          const nextY=startY+(endHeight-startY)*fraction-4*sag*fraction*(1-fraction);
          ropeDirection.set(nextX-lastX,nextY-lastY,nextZ-lastZ);
          transform.position.set((lastX+nextX)/2,(lastY+nextY)/2,(lastZ+nextZ)/2);
          transform.quaternion.setFromUnitVectors(ropeAxis,ropeDirection.clone().normalize());
          const gauge=Math.min(.09,height*scale*.072);
          transform.scale.set(ropeDirection.length(),gauge,gauge);transform.updateMatrix();
          ropes.setMatrixAt(ropes.count,transform.matrix);
          ropes.setColorAt(ropes.count++,tint.set(color));
          lastX=nextX;lastY=nextY;lastZ=nextZ;
        }
        return;
      }
      if(kind==='fender'){
        if(fenders.count>=512)return;
        const {f,swing}=detail;
        if(f<.025)return;
        const radius=detail.radius*scale*Math.min(1,f*5);
        const nx=-Math.sin(endX)*endY,nz=Math.cos(endX)*endY;
        const offset=radius*(-1+2.12*f+Math.sin(Math.PI*f));
        const top=(run.water.height(u,v)+height)*scale;
        const y=top+radius*(.86-2.28*f+.8*Math.sin(f*Math.PI));
        const tilt=1.48*(1-f)+swing;
        const px=x+nx*offset,pz=z+nz*offset;
        transform.position.set(px,y,pz);transform.rotation.set(0,-endX,tilt,'YXZ');
        transform.rotateY(detail.variant*1.63+swing);
        transform.scale.setScalar(radius);transform.updateMatrix();
        fenders.setMatrixAt(fenders.count,transform.matrix);
        fenders.setColorAt(fenders.count++,tint.set(color));
        if(ropes.count<1024){
          const dx=px-Math.sin(tilt)*Math.cos(endX)*radius*1.32,dy=y+Math.cos(tilt)*radius*1.32,dz=pz-Math.sin(tilt)*Math.sin(endX)*radius*1.32;
          ropeDirection.set(dx-x,dy-top,dz-z);
          transform.position.set((x+dx)/2,(top+dy)/2,(z+dz)/2);
          transform.scale.set(ropeDirection.length(),radius*.15,radius*.15);
          transform.quaternion.setFromUnitVectors(ropeAxis,ropeDirection.normalize());
          transform.updateMatrix();ropes.setMatrixAt(ropes.count,transform.matrix);
          ropes.setColorAt(ropes.count++,tint.set('#767468'));
        }
        return;
      }
      if(strength<.08||signals.count>=512)return;
      const y=run.water.height(u,v)*scale;
      const hullLight=kind==='hullLight'||kind==='sternLight';
      const size=kind==='shore'||kind==='fuel'?.20:hullLight?.095:.14;
      place(signals,x,y+height*scale,z,0,size,size,size,color);
      if(quality>2||x*x+z*z>16000)return;
      const angle=hullLight?endX:Math.atan2(-z,-x);
      for(let i=1;i<=2;i++){
        const phase=u+v+i*2+t*3;
        const distance=i*(.7+rough*.5)+.22*Math.sin(phase);
        const a=u+Math.cos(angle)*distance/scale,b=v+Math.sin(angle)*distance/scale;
        place(glints,(a-ship.x)*scale,run.water.height(a,b)*scale+.045,(b-ship.y)*scale,
          angle,hullLight?.16:.48+rough*.26,.035,hullLight?.075:.16+.08*Math.sin(phase),
          hullLight?new T.Color(color).multiplyScalar(.45):color);
      }
    }
    if(port){
      const mark=Harbour.target(port);
      labels=mark?[{x:mark.x,y:mark.y,height:12,name:mark.label,target:true},...environment.labels]:environment.labels;
      if(strength>.08){
        port.portLights??=Harbour.lights(port);
        for(const [x,y,color,h,kind='shore',endX,endY] of port.portLights)emit(kind,x,y,color,h,endX,endY);
        const candidates=port.portLights.filter(([, ,color,h,kind])=>kind==='fuel'||(h>=10&&color!=='#ff433a'&&color!=='#28ff92'))
          .map(point=>({point,d:Math.hypot(point[0]-ship.x,point[1]-ship.y)*scale})).filter(item=>item.d<75)
          .sort((a,b)=>(a.d-(a.point[4]==='fuel'?12:0))-(b.d-(b.point[4]==='fuel'?12:0)));
        for(let i=0;i<Math.min(quayLights.length,candidates.length);i++){
          const [x,y,,height,kind,endX,endY]=candidates[i].point;
          const {light,target}=quayLights[i],fuel=kind==='fuel';
          light.position.set((x-ship.x)*scale,Math.max(8,height)*scale,(y-ship.y)*scale);
          target.position.set(((fuel?(x+endX)*.5:x)-ship.x)*scale,4.55*scale,((fuel?(y+endY)*.5:y)-ship.y)*scale);
          light.distance=(fuel?58:36)*scale;
          light.angle=fuel?.85:.70;
          light.intensity=strength*Math.pow(light.position.y-target.position.y,2)*(fuel?.95:.60);
        }
      }
      const beam=2*Math.max(...port.hull().map(p=>Math.abs(p[1])));
      Harbour.fittings(ship,port.type[3],beam,!!(ship.deckMoored||ship.anchor||port.mooring),port.mooring,emit,port.hull(),undefined,run.faunaTime??t);
    }
    for(const pool of detailed.values())for(const model of pool)model.visible=false;
    const traffic=run.environment?.traffic?.()??[];
    const limit=[72,54,36,24,16][quality]??36;
    const nearby=traffic.map(v=>({v,d:Math.hypot(v.x-ship.x,v.y-ship.y)*scale})).filter(({d})=>d<360).sort((a,b)=>a.d-b.d).slice(0,limit);
    let detailedCount=0;
    for(const {v,d} of nearby){
      const type=v.drawType??v.type,fast=v.speedboat;
      const length=(type?.[3]??fast?.length??(v.kind==='ski'?20:35))*scale;
      const outline=fast?Speedboats.hull(fast):type?Marinas.hullFor(type):null;
      const beam=(fast&&fast.length?fast.width/fast.length*length:type?2*Math.max(...Marinas.hullFor(type).map(p=>Math.abs(p[1])))*scale:length*.32);
      const parked=!!(v.fueling||port?.available?.(v));
      const pose=Harbour.mooredPose(v,t,parked);
      const x=(pose.x-ship.x)*scale,z=(pose.y-ship.y)*scale,a=pose.a??0;
      const y=run.water.height(pose.x,pose.y)*scale;
      const h=Math.max(.16,length*.10);
      if(port)Harbour.fittings(pose,length/scale,beam/scale,parked,v.slot,emit,outline,undefined,run.faunaTime??t);
      const occupied=!parked||!!v.fueling||!!v.visit?.aboard;
      const lighting=Daylight.boatLights(v,run.daylight??{dark:0,lamps:0},parked,occupied);
      if(outline&&(lighting.deck>.005||lighting.stand>.005)&&d<130){
        for(const f of Daylight.fixtures(length/scale,outline)){
          const fixture=(offset,span,width,height,brightness)=>{
            if(brightness<=.005||deckFixtures.count>=640)return;
            const u=f.x*scale,w=offset*scale;
            const color=new T.Color(0xffe6bc).multiplyScalar(brightness);
            place(deckFixtures,x+Math.cos(a)*u-Math.sin(a)*w,y+height,z+Math.sin(a)*u+Math.cos(a)*w,
              a,span*scale,.025,width*scale,color);
          };
          fixture(f.y,f.span,.25,h*.66,lighting.deck*.72);
          fixture(f.edge+f.side*.08,.42,.26,h*.25,lighting.stand);
        }
      }
      const cabinHeight=Math.max(.17,length*.105);
      const detail=quality<2&&d<44&&detailedCount<3&&(type||fast)&&type?.[0]!=='sail'?detailedBoat(type,fast,length,beam):null;
      if(detail){
        insignia(detail,fast?.yacht??type?.[0]??fast?.special,v,false,t,Math.min(1,(v.speed||0)/68));
        animateDeckCrew(detail,t,v.weatherRoll??0,v.weatherPitch??0,0,Math.min(1,(v.speed||0)/68),.016);
        cabinLights(detail,strength);
        detailedCount++;detail.position.set(x,y,z);detail.rotation.set(v.weatherRoll??0,-a,v.weatherPitch??0,'YXZ');
      }else{
        place(hulls,x,y-h*.42,z,a,length,h,beam,type?.[5]??fast?.color??0xf3d7a4);
        place(cabins,x+Math.cos(a)*length*.035,y+h*.55+cabinHeight*.5,z+Math.sin(a)*length*.035,a,length*.57,cabinHeight,beam*.78,0xfff3d9);
        place(cabins,x+Math.cos(a)*length*.16,y+h*.55+cabinHeight,z+Math.sin(a)*length*.16,a,length*.25,cabinHeight*.48,beam*.72,0x366980);
        if(type?.[0]==='sail'){
          place(cabins,x,y+length*.59,z,a,.045,length*1.12,.045,0x899ba2);
          place(sails,x-Math.cos(a)*length*.22,y+length*.15,z-Math.sin(a)*length*.22,a,length*.47,length*.88,1,0xf5ebd4);
        }
      }
      const name=type?.[1]??fast?.name;
      if(name&&d<80&&boatLabels.length<8)boatLabels.push({x:v.x,y:v.y,height:(y+h+cabinHeight*1.6)/scale,name,boat:true});
    }
    upload(hulls);upload(cabins);upload(sails);
    upload(signals);upload(glints);upload(ropes);upload(fenders);upload(deckFixtures);
  }
  function drawLabels(ctx,camera,ship,scale){
    const occupied=[];
    ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
    for(const label of [...labels,...boatLabels]){
      const dx=(label.x-ship.x)*scale,dz=(label.y-ship.y)*scale;
      if(!label.target&&Math.hypot(dx,dz)>(label.boat?80:360))continue;
      projected.set(dx,(label.height??14)*scale,dz).project(camera);
      if(label.target){
        const behind=projected.z>1;
        if(behind){projected.x*=-1;projected.y=-1;}
        const edge=Math.max(1,Math.abs(projected.x)/.80,Math.abs(projected.y)/.68);
        projected.x/=edge;projected.y/=edge;
        if(edge>1){
          ctx.save();ctx.translate((projected.x+1)*480,(1-projected.y)*300);
          ctx.rotate(Math.atan2(-projected.y*300,projected.x*480));
          ctx.fillStyle='#ffdc65';ctx.beginPath();ctx.moveTo(40,0);ctx.lineTo(27,-7);ctx.lineTo(27,7);ctx.fill();ctx.restore();
        }
      }else if(projected.z< -1||projected.z>1||Math.abs(projected.x)>.95||Math.abs(projected.y)>.91)continue;
      const x=(projected.x+1)*480,y=(1-projected.y)*300;
      ctx.font=label.boat?'600 11px system-ui':'700 15px system-ui';
      const width=ctx.measureText(label.name).width+14,h=label.boat?18:24;
      if(occupied.some(o=>Math.abs(o.x-x)<(o.width+width)/2+4&&Math.abs(o.y-y)<(o.h+h)/2+3))continue;
      occupied.push({x,y,width,h});
      ctx.fillStyle=label.boat?'#0c293bbb':'#103d4be6';ctx.strokeStyle=label.target?'#ffdc65':label.boat?'#b8d5d870':'#a9d8b8';ctx.lineWidth=label.target?2:1;
      ctx.beginPath();ctx.roundRect(x-width/2,y-h/2,width,h,5);ctx.fill();ctx.stroke();
      ctx.fillStyle=label.boat?'#e1f4ff':'#fff3c9';ctx.fillText(label.name,x,y);
    }
    ctx.restore();
  }
  return {update,drawLabels};
}
