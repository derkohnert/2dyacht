import * as T from 'three';
import {insignia} from './insignia.js';
import {makeCrew,animateOnboard} from './onboard.js';
import {boat,cabinLights,animateDeckCrew,animateDrive,scaleDeckPeople,hitsBoat} from './boat.js';

// X/Z are chart coordinates. Project the sea plane exactly onto the existing
// chart so picking, collisions, labels and wakes all share the same transform.
export function createIsland(){
  const gl=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,20000);
  const sun=new T.DirectionalLight(0xffefd7,2.1);
  sun.position.set(-4,8,-5);
  scene.add(sun,new T.HemisphereLight(0xfffaff,0x82a1af,1.8));
  let terrain,player,selection,lastOpacity,playerType;
  const crew=makeCrew();
  const transform=new T.Object3D(),color=new T.Color();
  function batch(geometry,count){
    const mesh=new T.InstancedMesh(geometry,new T.MeshLambertMaterial(),count);
    mesh.frustumCulled=false;
    scene.add(mesh);
    return mesh;
  }
  function place(mesh,x,h,z,a,l,height,w,tint){
    transform.position.set(x,h,z);
    transform.rotation.set(0,-a,0);
    transform.scale.set(l,height,w);
    transform.updateMatrix();
    mesh.setMatrixAt(mesh.count,transform.matrix);
    mesh.setColorAt(mesh.count++,color.set(tint));
  }
  function upload(mesh){
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  }
  const walls=batch(new T.BoxGeometry(),4096);
  const roof=batch(new T.ConeGeometry(.71,1,4).rotateY(Math.PI/4),4096);
  const stone=batch(new T.BoxGeometry(),1024);
  const ridges=batch(new T.ConeGeometry(1,1,7).toNonIndexed(),640);
  ridges.geometry.computeVertexNormals();
  function landscape(map){
    const coast=new Path2D();
    for(const [x,z] of map.ground[0])coast.lineTo(x,z);
    coast.closePath();
    const test=document.createElement('canvas').getContext('2d');
    ridges.count=0;
    for(const [x,z,r] of map.hills){
      const size=r*.73;
      if(![[1,0],[-1,0],[0,1],[0,-1]].every(([u,v])=>test.isPointInPath(coast,x+u*r,z+v*r)))continue;
      place(ridges,x,0,z,x,size,r*.74,size*.87,r>65?0x92986c:r>44?0x608352:0x50724c);
    }
    upload(ridges);
    walls.count=roof.count=stone.count=0;
    map.walkingObstacles.forEach(([p,q,r],i)=>{
      const x=(p[0]+r[0])/2,z=(p[1]+r[1])/2;
      const a=Math.atan2(q[1]-p[1],q[0]-p[0]),h=4+i%5;
      place(walls,x,h/2,z,a,11,h,8,i%4?0xffe6bc:0xf6c48c);
      place(roof,x,h+1.6,z,a,12,3.2,9,i%3?0xc36941:0xec9252);
    });
    for(const [p,q,r] of map.zoomGround){
      place(stone,(p[0]+r[0])/2,1,(p[1]+r[1])/2,Math.atan2(q[1]-p[1],q[0]-p[0]),
        Math.hypot(q[1]-p[1],q[0]-p[0]),2,Math.hypot(r[1]-q[1],r[0]-q[0]),0xba8350);
    }
    for(const {x,y,a,name} of map.gates){
      const u=Math.cos(a),v=Math.sin(a);
      const home=name==='Porto Cristo';
      function block(d,s,h,l,b,w,tint){
        place(stone,x+d*u-s*v,h,y+d*v+s*u,a,l,b,w,tint);
      }
      for(const side of [-1,1]){
        const s=62*side;
        block(-45,s,3,130,6,30,0xb79872);
        block(0,s,22,36,39,29,0xf2ce95);
        block(0,s,41,40,4,32,home?0x168e80:0xc17b46);
        block(0,s,45,33,5,26,home?0x73ddc6:0xf5dfb4);
        for(const d of [-13,13])block(d,s,49,5,5,24,0xcd8350);
        block(17,s,51,6,8,6,side>0?0xfa5349:0x42db9a);
      }
      // High stone arch leaves the full navigable channel open underneath.
      for(let i=-6;i<=6;i++){
        const s=i*7.4,h=42-14*(i/6)**2;
        block(0,s,h,19,7,7.5,i%2?0xf9dfaa:0xe9bd87);
        block(0,s,h+4,21,2,7.5,home?0x25a999:0xb8683b);
      }
    }
    for(const mesh of [walls,roof,stone])upload(mesh);
    terrain=map.hills;
  }
  const shape=new T.Shape();
  shape.moveTo(-.5,-.4);
  for(const [x,y] of [[-.5,.4],[.16,.5],[.4,.28],[.5,0],[.4,-.28],[.16,-.5]])shape.lineTo(x,y);
  shape.closePath();
  const hulls=batch(new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false}).rotateX(-Math.PI/2),256);
  const cabins=batch(new T.BoxGeometry(),512);
  const trafficModels=new Map();
  function setPlayer(type,length,key){
    if(player){
      player.remove(crew.group);
      scene.remove(player);
      player.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose();}});
    }
    playerType=type;
    player=boat(type);
    player.add(crew.group);
    player.scale.multiplyScalar(length/8);
    scaleDeckPeople(player,type.crewScale??1);
    scene.add(player);
    selection=key;lastOpacity=1;
  }
  return function render(ctx,map,ship,view,quality,opacity,viewMode,light={}){
    if(gl.getContext().isContextLost())throw Error('WebGL context lost');
    if(map.hills!==terrain)landscape(map);
    if(selection!==map.type)setPlayer(map.speedboat??Marinas.seaModel(map.type),map.type[3],map.type);
    sun.color.set(0xfff6ec).lerp(new T.Color(0xffb473),Math.min(1,(light.warm||0)*4));
    sun.intensity=2.1-1.6*(light.dark||0);
    const type=map.speedboat,stamp=performance.now()/1000;
    insignia(player,type?.yacht??type?.special??(type?.jet?'jet':map.type[0]),ship,true,stamp,Math.min(1,Math.abs(ship.v||0)/5));
    cabinLights(player,ship.deckOccupied===false?0:light.lamps||0);
    const far=view.width>=1600;
    const ratio=(far||quality>=2)?.75:1;
    const w=Math.round(ctx.canvas.width*ratio),h=Math.round(ctx.canvas.height*ratio);
    if(gl.domElement.width!==w||gl.domElement.height!==h)gl.setSize(w,h,false);
    const a=view.angle||0,x=view.x+view.width/2,z=view.y+view.height/2;
    const tilt=viewMode==='3d-top'?.0001:.49,dy=Math.cos(tilt),dz=Math.sin(tilt);
    camera.position.set(x+10000*dz*Math.sin(a),10000*dy,z+10000*dz*Math.cos(a));
    camera.lookAt(x,0,z);
    camera.right=view.width/2;camera.left=-camera.right;
    camera.top=view.height*dy/2;camera.bottom=-camera.top;
    camera.updateProjectionMatrix();
    player.position.set(ship.x,(ship.weatherHeave??0)+(ship.hop??0)*map.type[3]/8,ship.y);
    const roll=(ship.weatherRoll??(ship.waveRoll||0)*.10)+(ship.turnLean||0)*.28;
    const pitch=(ship.pitchRise||0)*.05+(ship.weatherPitch??0);
    player.rotation.set(roll,-ship.a,pitch,'YXZ');
    animateOnboard(crew,player,playerType,ship,stamp,.016,Math.min(1,Math.abs(ship.v)/5),ship.turnLean||0,pitch,1);
    animateDeckCrew(player,stamp,roll,pitch,ship.turn||0,Math.min(1,Math.abs(ship.v)/5),.016,ship.disco);
    animateDrive(player,performance.now()/1000,ship.thrust,.016);
    if(opacity!==lastOpacity)player.traverse(m=>{
      if(!m.isMesh)return;
      m.material.transparent=opacity<1;
      m.material.opacity=opacity;
    });
    lastOpacity=opacity;
    hulls.count=cabins.count=0;
    for(const model of trafficModels.values())model.visible=false;
    for(const v of map.traffic){
      const l=v.drawType[3],beam=l*.3;
      if(Math.hypot(v.x-x,v.y-z)>view.width*.62+l)continue;
      const pose=Harbour.mooredPose(v,map.visualTime,!v.route);
      if(!far&&quality<2){
        let model=trafficModels.get(v.drawType[0]);
        if(!model){model=boat(Marinas.seaModel(v.drawType));trafficModels.set(v.drawType[0],model);scene.add(model);}
        if(!model.visible){
          insignia(model,v.drawType[0],v,false,stamp,Math.min(1,(v.speed||0)/68));
          cabinLights(model,light.lamps||0);
          model.visible=true;model.position.set(pose.x,v.weatherHeave??0,pose.y);
          model.rotation.set(v.weatherRoll??0,-pose.a,(v.pitchRise??0)*.05+(v.weatherPitch??0),'YXZ');
          model.scale.setScalar(l/8);
          const specs=Marinas.seaModel(v.drawType);
          if(!model.userData.metric)model.scale.z*=specs.width/specs.length*8/2.72;
          scaleDeckPeople(model,specs.crewScale??1);
          animateDeckCrew(model,performance.now()/1000,v.weatherRoll??0,v.weatherPitch??0,0,Math.min(1,(v.speed??0)/68),.016);
          continue;
        }
      }
      place(hulls,pose.x,0,pose.y,pose.a,l,l*.1,beam,v.drawType[5]||0xcedade);
      place(cabins,pose.x,l*.145,pose.y,pose.a,l*.48,l*.09,beam*.77,0xfaf2db);
      if(!far)place(cabins,pose.x,l*.2,pose.y,pose.a,l*.31,l*.026,beam*.68,0x366980);
    }
    upload(hulls);upload(cabins);
    gl.render(scene,camera);
    map.hitBoat=(x,y)=>hitsBoat(player,camera,x,y);
    ctx.save();ctx.resetTransform();ctx.drawImage(gl.domElement,0,0,ctx.canvas.width,ctx.canvas.height);ctx.restore();
  };
}
