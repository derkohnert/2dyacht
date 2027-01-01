import * as T from 'three';

// Offsets in the common eight-unit frame. Stern, transom beam, shoulder,
// sheer, deck and the aft/forward limits of the wheelhouse.
const offsets={
  taxi:[-4,1.04,1.14,.20,.63,-2.36,1.36],
  pilot:[-4,1.16,1.20,.18,.72,-1.92,1.19],
  tug:[-4,1.22,1.31,.10,.80,-.92,1.62],
  skiff:[-4,1.04,1.04,.26,.56,-.63,1.23],
  patrol:[-4,1.09,1,.26,.62,-1.91,.54],
  assault:[-4,.88,1.17,.23,.69,-1.66,.65],
  sail:[-4,.68,.94,.13,.61,-1.71,1.53],
  launch:[-4,.83,.98,.17,.55],
  rib:[-3.38,1.16,1.09,.22,.52],
  mini:[-3.28,1.19,1.25,.12,.45],
  classic:[-4,1.07,1.02,.18,.56],
  riva:[-4,1.11,1.04,.23,.58],
  canoe:[-4,.03,.87,.24,.41]
};
export function coastalBoat(id,paint,group,{add,loft,box,rod}){
  if(!offsets[id])return false;
  const [stern,transom,shoulder,rise,h,aft,front]=offsets[id];
  const tug=id==='tug',sail=id==='sail',armed=id==='patrol'||id==='assault';
  const rib=id==='rib',canoe=id==='canoe',wood=id==='classic'||id==='riva';
  const trim='#102235',cream='#fff9eb',steel='#b4cbd2',glass='#235269';
  const deck=tug||armed?'#64777b':wood?'#98572e':'#bb8a59';
  const stations=[[stern,transom,0],[stern+.42,canoe?.4:transom+.12,0],[-1.85,1.29,0],[0,1.36,0],
    [1,1.31,.09],[2,shoulder,.32],[3,shoulder*.65,.64],[3.68,shoulder*.26,.91],[4,.01,1]];
  const bands=[[-.5,0,trim],[0,.86,paint],[.66,.98,cream],[.76,1,trim],[.90,1,paint],[1,.98,steel]];
  for(const s of [-1,1]){
    for(let i=1;i<bands.length;i++){
      const rows=bands.slice(i-1,i+1);
      loft(stations.map(([x,w,r])=>rows.map(([y,k])=>[x-.16*r*(1-y),y*h+r*rise,s*w*k])),rows[0][2]);
      loft(rows.map(([y,k])=>[[stern,h*y,0],[stern,h*y,s*transom*k]]),rows[0][2]);
    }
    const edge=([x,w,r])=>[x,h+rise*r,s*w*.965];
    loft(stations.map(p=>[[p[0],h+p[2]*rise,0],edge(p)]),deck);
    for(let j=1;j<stations.length;j++){
      const a=edge(stations[j-1]),b=edge(stations[j]);
      rod(a,b,rib?.16:.035,rib?trim:steel);
      if(!rib&&!canoe&&!wood&&id!=='mini'){
        const top=([x,y,z])=>[x,y+.21,z];
        rod(a,top(a),.014);rod(top(a),top(b),.016);
      }
    }
    if(!canoe){
      for(const x of [stern+.65,2.52]){
        const y=h+(x>0?rise*.54:0)+.07,z=s*(x>0?.62:.87);
        box(x,y-.04,z,.25,.06,.12,steel);
        rod([x-.17,y,z],[x+.17,y,z],.029);
      }
      box(.45,h+.09,s*1.21,.14,.08,.07,s<0?'#c23621':'#148461');
    }
    if(tug)for(const x of [-2.9,-1.65,-.4,.85,2.1]){
      add(new T.TorusGeometry(.23,.094,8,18),trim,x,h-.14,s*(Math.abs(x)>2?1.32:1.39));
      rod([x,h+.07,s*1.2],[x,h-.06,s*1.45],.024,'#b58962');
    }
    if(id==='assault')rod([-3.4,h+.16,s*.93],[-1.1,h+.16,s*.93],.15,steel);
  }
  group.userData.deck=h;
  if(canoe){
    for(const x of [-1.4,0,1.4])box(x,h+.03,0,.36,.06,1.95,'#98572e');
    return true;
  }
  if(aft!==undefined){
    const l=front-aft,x=(front+aft)/2,w=sail?.75:armed?.79:.98;
    const roof=h+(sail?.38:tug?1.41:armed?.78:1.02);
    box(x,h+(roof-h)*.24,0,l,(roof-h)*.51,w*2,armed?paint:cream);
    box(x,(roof+h)*.5+(roof-h)*.21,0,l-.06,(roof-h)*.49,w*1.96,glass);
    for(const s of [-1,1])for(let u=aft+.05;u<front;u+=.56)
      rod([u,h,s*w],[u,roof,s*w],.031,cream);
    box(x-.13,roof,0,l-.12,.13,w*2.08,armed?paint:cream);
    box(x-.2,roof+.075,0,l*.57,.04,w*1.44,sail?glass:paint);
    for(const s of [-1,1]){
      rod([front-.03,h+.48*(roof-h),s*w*.49],[front-.03,roof,s*w*.49],.026,cream);
      rod([aft-.03,h+.5*(roof-h),s*w*.47],[aft-.03,roof,s*w*.47],.025,steel);
      if(!sail){
        const px=tug?-.48:-1.35;
        add(new T.TorusGeometry(.14,.043,8,18),'#e65726',px,h+.32,s*(w+.025));
        for(const d of [-1,1])box(px+d*.14,h+.32,s*(w+.025),.092,.047,.095,cream);
      }
    }
    if(sail){
      rod([.42,h,0],[.42,5.6,0],.055);
      rod([.42,roof+.24,0],[-3.4,roof+.24,0],.13,cream);
      for(const z of [-1.24,1.24])rod([0,h,z],[.42,5.58,0],.012);
      rod([-3.7,h,0],[.42,5.58,0],.012);
    }else{
      rod([x,roof,0],[x-.2,roof+.72,0],.046);
      box(x-.2,roof+.7,0,.14,.11,1.18,cream);
      for(const s of [-1,1]){
        add(new T.SphereGeometry(.125,12,8),cream,x-.52,roof+.17,s*.46);
        rod([front,h+.54,s*.4],[front-.02,roof,s*.69],.026,steel);
      }
      for(let j=0;j<6;j++)box(x+.28+j*.08,roof+.114,0,.04,.018,.65,trim);
    }
    if(tug||id==='skiff'){
      rod([-2.36,h,0],[-2.36,h+.38,0],.48,trim);
      for(let i=0;i<5;i++)add(new T.TorusGeometry(.38-i*.058,.029,6,24),'#e2af78',-2.36,h+.4,0,new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2));
    }else box(-2.87,h+.15,0,.65,.25,1.64,armed?trim:'#eddbbd');
    if(!sail){
      box(2.42,h+.53*rise+.035,0,.55,.09,.63,steel,rise*.3);
      box(2.42,h+.53*rise+.089,0,.48,.025,.54,glass,rise*.3);
      rod([3.06,h+rise*.68,0],[3.06,h+rise*.68+.13,0],.115,steel);
      rod([3.06,h+rise*.70+.07,0],[3.83,h+rise+.04,0],.031,steel);
    }
  }else{
    box(-1,h+.025,0,4.14,.055,1.95,trim);
    const seat=wood?'#f2deba':rib?'#1a3248':'#ede1cd';
    for(const x of [-2.35,-.65])for(const s of [-1,1]){
      box(x,h+.16,s*.46,.69,.22,.88,seat);
      box(x-.34,h+.29,s*.46,.15,.45,.88,seat,.13);
      for(let j=-1;j<2;j++)box(x,h+.275,s*.46+j*.19,.48,.012,.014,'#ac8966');
    }
    if(id!=='mini'){
      box(.17,h+.21,0,.42,.41,1.83,wood?'#98572e':paint);
      loft([[-1,.24],[0,.68],[1,.24]].map(([z,x])=>[[x,h,z],[x-.23,h+.68,z*.92]]),glass);
      add(new T.TorusGeometry(.18,.022,6,18),steel,-.13,h+.43,.43,new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),1.12));
      for(let j=0;j<3;j++)box(.1,h+.437,-.18+j*.17,.14,.035,.13,trim);
      if(wood)box(2.24,h+rise*.55+.04,0,3.31,.055,.12,cream,rise*.31);
    }
    if(stern>-4){
      box(-3.64,.41,0,.72,.95,.72,trim);
      for(let j=0;j<5;j++)box(-3.87+j*.07,.89,0,.032,.02,.46,steel);
      box(-3.66,.65,0,.73,.11,.73,paint);
    }
  }
  return true;
}
