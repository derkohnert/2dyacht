import * as T from 'three';
import {boat} from './boat.js';

const LAND_COLOR=0x8eaa76,QUAY_COLOR=0xd4c4a4,ROOF_COLOR=0xb96b47;

// Combine the chart polygons into a single lit mesh. In particular, keep the
// concave island coast and narrow harbour pontoons at their actual coordinates.
export function terrainGeometry(areas){
  const positions=[],colors=[];
  function triangle(a,b,c,color){
    positions.push(...a,...b,...c);
    for(let i=0;i<3;i++)colors.push(color.r,color.g,color.b);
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
  geometry.computeVertexNormals();
  return geometry;
}

export function createSeaEnvironment(scene){
  const world=new T.Group();scene.add(world);
  const terrainMaterial=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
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
  const sailShape=new T.Shape();sailShape.moveTo(-.5,0);sailShape.lineTo(.5,0);sailShape.lineTo(.42,1);sailShape.closePath();
  const sails=instances(new T.ShapeGeometry(sailShape),96);sails.material=new T.MeshLambertMaterial({side:T.DoubleSide});
  function place(mesh,x,y,z,angle,length,height,beam,color){
    transform.position.set(x,y,z);transform.rotation.set(0,-angle,0);
    transform.scale.set(length,height,beam);transform.updateMatrix();
    mesh.setMatrixAt(mesh.count,transform.matrix);mesh.setColorAt(mesh.count++,tint.set(color));
  }
  function upload(mesh){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
  let environment,labels=[],boatLabels=[];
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
      model=pool[0].clone(true);pool.push(model);scene.add(model);
    }
    model.visible=true;
    model.scale.set(length/8,length/8,model.userData.metric?length/8:beam/2.72);
    return model;
  }
  function rebuild(next){
    for(const child of world.children)child.geometry.dispose();
    world.clear();environment=next;labels=next?.labels??[];
    if(!next)return;
    const areas=next.land.map(points=>({points,height:next.natural?3.8:4.5,color:next.natural?LAND_COLOR:QUAY_COLOR}));
    for(const points of next.quays??[])areas.push({points,height:2.4,color:QUAY_COLOR});
    for(const [i,points] of (next.buildings??[]).entries()){
      const span=Math.min(Math.hypot(points[1][0]-points[0][0],points[1][1]-points[0][1]),Math.hypot(points[2][0]-points[1][0],points[2][1]-points[1][1]));
      const height=Math.max(7,Math.min(25,span*.7+i%5));
      areas.push({points,height,color:i%3?0xffe6bc:0xe9c89e,bottom:3});
      areas.push({points,height:height+1.5,color:ROOF_COLOR,bottom:height});
    }
    for(const [x,z,r] of next.buoys??[]){
      const radius=Math.min(5,r??3),points=Array.from({length:8},(_,i)=>[x+Math.cos(i*Math.PI/4)*radius,z+Math.sin(i*Math.PI/4)*radius]);
      areas.push({points,height:7,color:0xe7573d});
    }
    const geometry=terrainGeometry(areas);
    world.add(new T.Mesh(geometry,terrainMaterial));
    if(next.hills?.length){
      const hillPositions=[],hillColors=[],hillNormals=[];
      const coast=next.land[0];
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
      hills.setAttribute('color',new T.Float32BufferAttribute(hillColors,3));hills.setAttribute('normal',new T.Float32BufferAttribute(hillNormals,3));world.add(new T.Mesh(hills,terrainMaterial));
    }
  }
  function update(run,ship,scale,quality){
    if(environment!==run.environment)rebuild(run.environment);
    world.scale.setScalar(scale);world.position.set(-ship.x*scale,0,-ship.y*scale);
    hulls.count=cabins.count=sails.count=0;boatLabels=[];
    for(const pool of detailed.values())for(const model of pool)model.visible=false;
    const traffic=run.environment?.traffic?.()??[];
    const limit=[72,54,36,24,16][quality]??36;
    const nearby=traffic.map(v=>({v,d:Math.hypot(v.x-ship.x,v.y-ship.y)*scale})).filter(({d})=>d<360).sort((a,b)=>a.d-b.d).slice(0,limit);
    let detailedCount=0;
    for(const {v,d} of nearby){
      const type=v.drawType??v.type,fast=v.speedboat;
      const length=(type?.[3]??fast?.length??(v.kind==='ski'?20:35))*scale;
      const beam=(fast&&fast.length?fast.width/fast.length*length:type?2*Math.max(...Marinas.hullFor(type).map(p=>Math.abs(p[1])))*scale:length*.32);
      const x=(v.x-ship.x)*scale,z=(v.y-ship.y)*scale,a=v.a??0;
      const y=run.water.height(v.x,v.y)*scale;
      const h=Math.max(.16,length*.10);
      const cabinHeight=Math.max(.17,length*.105);
      const detail=quality<2&&d<44&&detailedCount<3&&(type||fast)&&type?.[0]!=='sail'?detailedBoat(type,fast,length,beam):null;
      if(detail){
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
  }
  function drawLabels(ctx,camera,ship,scale){
    const occupied=[];
    ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
    for(const label of [...labels,...boatLabels]){
      const dx=(label.x-ship.x)*scale,dz=(label.y-ship.y)*scale;
      if(Math.hypot(dx,dz)>(label.boat?80:360))continue;
      projected.set(dx,(label.height??14)*scale,dz).project(camera);
      if(projected.z< -1||projected.z>1||Math.abs(projected.x)>.95||Math.abs(projected.y)>.91)continue;
      const x=(projected.x+1)*480,y=(1-projected.y)*300;
      ctx.font=label.boat?'600 11px system-ui':'700 15px system-ui';
      const width=ctx.measureText(label.name).width+14,h=label.boat?18:24;
      if(occupied.some(o=>Math.abs(o.x-x)<(o.width+width)/2+4&&Math.abs(o.y-y)<(o.h+h)/2+3))continue;
      occupied.push({x,y,width,h});
      ctx.fillStyle=label.boat?'#0c293bbb':'#103d4be6';ctx.strokeStyle=label.boat?'#b8d5d870':'#a9d8b8';ctx.lineWidth=1;
      ctx.beginPath();ctx.roundRect(x-width/2,y-h/2,width,h,5);ctx.fill();ctx.stroke();
      ctx.fillStyle=label.boat?'#e1f4ff':'#fff3c9';ctx.fillText(label.name,x,y);
    }
    ctx.restore();
  }
  return {update,drawLabels};
}
