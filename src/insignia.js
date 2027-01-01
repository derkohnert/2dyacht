import * as T from 'three';

const maps=new WeakMap();
function texture(canvas){
  if(!maps.has(canvas)){
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    maps.set(canvas,map);
  }
  return maps.get(canvas);
}
function surface(canvas,geometry){
  return new T.Mesh(geometry,new T.MeshLambertMaterial({
    map:texture(canvas),side:T.DoubleSide,alphaTest:.35,polygonOffset:true,polygonOffsetFactor:-2
  }));
}
// Sample the batched hull in its own coordinates once. Separate UVs keep
// the lettering readable on both sides, even on a sharply tapered bow.
function labels(model,id,deck,group){
  const [,,centre,,width,cx=centre]=Marine.brands[id],logo=Marine.badge(id,false),plate=Marine.badge(id,true);
  if(!logo||!plate)return;
  const meshes=model.children.filter(m=>m.isMesh&&m.material.name);
  const ray=new T.Raycaster(),matrix=new T.Matrix4(),hits=[];
  function hit(x,y,z,vertical){
    ray.ray.origin.set(x,y,z);
    ray.ray.direction.set(0,vertical?-1:0,vertical?0:-1);
    hits.length=0;
    for(const mesh of meshes){
      const world=mesh.matrixWorld;
      mesh.matrixWorld=matrix;mesh.raycast(ray,hits);mesh.matrixWorld=world;
    }
    let distance=Infinity;
    for(const h of hits)distance=Math.min(distance,h.distance);
    return 4-distance;
  }
  group.userData.labelled=true;
  const length=width*.08,x=cx*.08;
  const top=hit(x,4,0,true),left=hit(x-length*.38,4,0,true),right=hit(x+length*.38,4,0,true);
  if(Number.isFinite(top+left+right)&&Math.max(top,left,right)-Math.min(top,left,right)<.17){
    const decal=surface(logo,new T.PlaneGeometry(length,length*logo.height/logo.width));
    decal.rotation.order='ZXY';decal.rotation.x=-Math.PI/2;
    decal.rotation.z=Math.atan2(right-left,length*.76);
    decal.position.set(x,Math.max(top,(left+right)*.5)+.011,0);group.add(decal);
  }
  const segments=8;
  const points=[];
  for(let j=0;j<=segments;j++){
    const u=j/segments,px=1.38+1.32*u,py=deck*.54+.10*u;
    const z=hit(px,py,4,false);
    if(!(z>.08))return;
    points.push([px,py,z]);
  }
  for(const s of [-1,1]){
    const g=new T.PlaneGeometry(1,1,segments,1),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const j=i%(segments+1),[u,y,z]=points[s===1?j:segments-j];
      p.setXYZ(i,u,y+p.getY(i)*.21,(z+.022)*s);
    }
    g.computeVertexNormals();group.add(surface(plate,g));
  }
}

export function insignia(model,id,owner,own,t,speed){
  let group=model.children.find(m=>m.name==='insignia');
  if(!group){
    group=new T.Group();group.name='insignia';model.add(group);
  }
  const deck=model.userData.deck??.68;
  if(Marine.brands[id]&&!group.userData.labelled)labels(model,id,deck,group);
  const code=Marine.country(owner,own),image=Marine.tile(code);
  let staff=group.getObjectByName('staff');
  if(!image){if(staff)staff.visible=false;return;}
  if(!staff){
    staff=new T.Group();staff.name='staff';group.add(staff);
    const small=['standup','jet','waterbike','minijet','hovercraft'].includes(id);
    const metric=model.userData.metric;
    const beam=metric?metric.halfBeam*metric.scale:1.36;
    staff.position.set(small?-2.4:-3.24,deck-.13,-beam*.61);
    const pole=new T.Mesh(new T.CylinderGeometry(.013,.025,1.12,8),new T.MeshPhongMaterial({color:0xc9d4db,shininess:85}));
    pole.position.y=.56;staff.add(pole);
    const flag=surface(image,new T.PlaneGeometry(1,.6,12,3));
    const uv=flag.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i));
    flag.name='cloth';flag.frustumCulled=false;staff.add(flag);
  }
  staff.visible=true;
  const cloth=staff.children[1];
  if(cloth.material.map.image!==image)cloth.material.map=texture(image);
  const p=cloth.geometry.attributes.position,uv=cloth.geometry.attributes.uv;
  const phase=t*(5+speed*3),size=code==='ch'?.86:.61;
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=uv.getY(i),f=phase-u*7+v*.45;
    p.setXYZ(i,-u*(.87+.11*speed),1.08-(1-v)*size-u*(.22-.17*speed)+.047*u*Math.sin(f),
      u*(.17*Math.sin(f)-.12-.16*(1-speed)+.25*v));
  }
  p.needsUpdate=true;cloth.geometry.computeVertexNormals();
}
