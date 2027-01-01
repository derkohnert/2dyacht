import * as T from 'three';

const steel=new T.MeshPhongMaterial({color:0x9ca7a9,shininess:85,specular:0x788589});
const skin=new T.MeshPhongMaterial({color:0xe1b18e,shininess:34});
const shirt=new T.MeshLambertMaterial({color:0x436d81});
const dark=new T.MeshLambertMaterial({color:0x263344});
const sphere=new T.SphereGeometry(1,12,8),bar=new T.CylinderGeometry(1,1,1,10);
function oval(parent,mat,x,y,z,rx,ry,rz){
  const mesh=new T.Mesh(sphere,mat);
  mesh.position.set(x,y,z);mesh.scale.set(rx,ry,rz);parent.add(mesh);
  return mesh;
}
function rod(parent,material,r){
  const mesh=new T.Mesh(bar,material);parent.add(mesh);mesh.userData.radius=r;
  return mesh;
}
const vertical=new T.Vector3(0,1,0),A=new T.Vector3(),B=new T.Vector3(),delta=new T.Vector3();
function setRod(mesh,a,b){
  A.fromArray(a);B.fromArray(b);delta.subVectors(B,A);
  mesh.position.copy(A).addScaledVector(delta,.5);
  mesh.quaternion.setFromUnitVectors(vertical,delta.clone().normalize());
  mesh.scale.set(mesh.userData.radius,delta.length(),mesh.userData.radius);
}
function arms(group,material,scale){
  return [-1,1].map(side=>({
    side,upper:rod(group,material,scale*.066),lower:rod(group,material,scale*.052),
    hand:oval(group,material,0,0,0,.065*scale,.069*scale,.042*scale)
  }));
}
function armMotion(parts,shoulder,elbow,hand){
  setRod(parts.upper,shoulder,elbow);setRod(parts.lower,elbow,hand);
  parts.hand.position.fromArray(hand);
}

export function swimmers(scene){
  const pool=[];
  return (run,ship,scale)=>{
    for(const entry of pool)entry.group.visible=false;
    const t=run.faunaTime??0;
    for(const [i,p] of (run.rescuePeople??[]).entries()){
      if(!pool[i]){
        const group=new T.Group(),tone=new T.MeshPhongMaterial({color:p.skin,shininess:33});
        const top=new T.MeshLambertMaterial({color:p.vest?0xdb7137:p.shirt});
        oval(group,top,0,-.17,0,.21,.39,.255);
        oval(group,dark,-.12,-.49,0,.20,.27,.15);
        oval(group,tone,.04,.17,0,.12,.17,.12);
        oval(group,dark,.009,.225,0,.114,.132,.122);
        oval(group,tone,.12,.14,0,.064,.053,.085);
        for(const z of [-.045,.045])oval(group,dark,.136,.19,z,.013,.012,.014);
        for(const z of [-.13,.13])oval(group,top,0,-.12,z,.215,.28,.09);
        const limb=arms(group,tone,1);
        pool.push({group,limb,tone,top});scene.add(group);
      }
      const {group,limb,tone,top}=pool[i];
      group.visible=true;tone.color.set(p.skin);top.color.set(p.vest?0xdb7137:p.shirt);
      const phase=t+p.phase,signal=Math.sin(phase*.91)>.34;
      const x=(p.x-ship.x)*scale,z=(p.y-ship.y)*scale;
      const metersToScene=scale*6.2;
      group.scale.setScalar(metersToScene);
      group.position.set(x,run.water.height(p.x,p.y)*scale+.06*metersToScene*Math.sin(phase*2.7),z);
      group.rotation.set(.16*Math.sin(phase*2),-Math.atan2(ship.y-p.y,ship.x-p.x),.08*Math.sin(phase*3),'YXZ');
      for(const part of limb){
        const s=part.side,raised=signal&&s===(p.id%2?1:-1);
        armMotion(part,[0,-.05,s*.18],[.03,raised?.22:-.03,s*.37],
          raised?[.12+.09*Math.sin(phase*8),.47+.06*Math.cos(phase*6),s*.39]:[.16*Math.cos(phase*4+s),-.11+.06*Math.sin(phase*5),s*.57]);
      }
    }
  };
}

export function washLadder(){
  const group=new T.Group(),rails=[rod(group,steel,.016),rod(group,steel,.016)];
  const hooks=[rod(group,steel,.018),rod(group,steel,.018)];
  const rungs=Array.from({length:5},()=>rod(group,steel,.014));
  const person=new T.Group();
  oval(person,shirt,0,.03,0,.095,.15,.13);
  oval(person,skin,.01,.23,0,.064,.078,.067);
  oval(person,dark,0,.27,0,.065,.044,.067);
  for(const s of [-1,1]){
    const leg=rod(person,dark,.035);
    setRod(leg,[0,-.07,s*.05],[.015,-.26,s*.07]);
  }
  const limb=arms(person,skin,.52);group.add(person);
  return (model,run)=>{
    if(group.parent!==model)model.add(group);
    const elapsed=run.washing;
    group.visible=Number.isFinite(elapsed);
    if(!group.visible)return;
    const phase=elapsed%4.5;
    const progress=Math.max(0,Math.min(1,(phase-.35)/.8,(4.5-phase)/.7));
    const side=elapsed<4.5?1:-1;
    const metric=model.userData.metric,beam=metric?metric.halfBeam*metric.scale:1.36;
    const width=.38,height=Math.min(.95,Math.max(.35,(model.userData.deck??.68)))*progress;
    group.visible=progress>.01;
    group.position.set(.9*Math.sin(elapsed*.65),(model.userData.deck??.68),side*beam*.96);
    for(let i=0;i<2;i++){
      const x=(i?1:-1)*width/2;
      setRod(hooks[i],[x,.035,-side*.12],[x,.035,side*.08]);
      setRod(rails[i],[x,.035,side*.08],[x*1.08,-height,side*.14]);
    }
    for(let i=0;i<rungs.length;i++){
      const p=(i+1)/6;
      setRod(rungs[i],[-width*(1+.08*p)/2,-height*p,side*(.08+.06*p)],[width*(1+.08*p)/2,-height*p,side*(.08+.06*p)]);
    }
    person.position.set(0,-height*.42,side*.20);
    person.rotation.y=side*Math.PI/2;
    for(const part of limb){
      const s=part.side;
      armMotion(part,[0,.12,s*.10],[.095,.06,s*.16],[.17,.09+.045*Math.sin(elapsed*8+s),s*.10]);
    }
  };
}
