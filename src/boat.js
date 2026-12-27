import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Hull stations run from transom to stem. Local +X is forward, +Z starboard.
export function boat(type){
  const group=new T.Group(), batches=new Map();
  const paint=type.color, white='#fff9eb', dark='#102235', steel='#b4cbd2', glass='#235269';
  const race=type.offshore,foil=type.glider;
  function add(g,color,x=0,y=0,z=0,rotation){
    if(rotation)g.applyQuaternion(rotation);
    g.translate(x,y,z);
    if(!batches.has(color))batches.set(color,[]);
    if(g.index)g=g.toNonIndexed();
    g.deleteAttribute('uv');
    batches.get(color).push(g);
  }
  function box(x,y,z,l,h,w,c,angle=0){
    add(new RoundedBoxGeometry(l,h,w,2,Math.min(l,h,w)*.21),c,x,y,z,
      new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),angle));
  }
  function rod(a,b,r,c=steel){
    const from=new T.Vector3(...a),to=new T.Vector3(...b),dir=to.clone().sub(from);
    add(new T.CylinderGeometry(r,r,dir.length(),12),c,...from.lerp(to,.5).toArray(),
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
  }
  function loft(rows,c){
    const vertices=[];
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1],b=rows[i];
      for(let j=1;j<a.length;j++)vertices.push(...a[j-1],...b[j-1],...a[j],...a[j],...b[j-1],...b[j]);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.computeVertexNormals();add(g,c);
  }
  const stations=[[-4,1.22,0],[-3,1.32,0],[-1,1.36,0],[.5,1.31,.04],[1.6,1.12,.1],[2.7,.73,.19],[3.6,.28,.32],[4,0,.43]];
  const bands=[[-.62,0,dark],[-.12,.81,dark],[.02,.9,white],[.12,.94,paint],[.46,1,white],[.52,1.015,dark],[.59,1.015,white],[.66,.97,white]];
  for(const s of [-1,1]){
    for(let i=0;i<bands.length-1;i++){
      loft(stations.map(([x,w,r])=>bands.slice(i,i+2).map(([h,f])=>[x-Math.max(0,x-3)*(.66-h)*.28,h+r,s*f*w])),bands[i][2]);
    }
    loft(stations.map(([x,w,r])=>[[x,.66+r,s*.97*w],[x,.69+r,0]]),white);
    for(let i=1;i<stations.length;i++){
      const p=([x,w,r])=>[x,.69+r,s*.94*w];
      rod(p(stations[i-1]),p(stations[i]),.023);
    }
    for(const x of [-3.45,.65,2.4]){
      const z=s*(x>2?.77:1.13);
      rod([x-.12,x>2?.92:.78,z],[x+.12,x>2?.92:.78,z],.032);
      box(x,x>2?.87:.73,z,.12,.1,.07,steel);
    }
    for(let i=0;i<6;i++)box(-3.55+i*.13,.365,s*(1.29+i*.012),.062,.17,.055,dark,-.28);
    // Bolstered seats, headrests and cockpit coaming.
    const z=s*.49;
    box(-1.35,.86,z,.82,.22,.71,white);
    box(-1.72,1.14,z,.22,.78,.74,white,.14);
    box(-1.61,1.16,z,.08,.54,.48,paint,.14);
    box(-1.8,1.58,z,.21,.23,.47,dark);
    box(-1.05,.82,s*1.07,2.85,.29,.16,paint);
    const pane=[[.91,.8],[.34,1.39],[-.68,1.16],[-1.27,.8]];
    loft(pane.map(([x,y])=>[[x,.79,s*1.09],[x,y,s*(1.09-(y-.79)*.35)]]),glass);
    for(let i=1;i<pane.length;i++){
      const point=([x,y])=>[x,y,s*(1.09-(y-.79)*.35)];
      rod(point(pane[i-1]),point(pane[i]),.035);
    }
    rod([.36,1.4,s*.88],[.94,.79,s*1.08],.045,dark);
    box(.48,1,s*1.11,.2,.08,.09,s>0?'#29ff94':'#ff3434');
    // Outboard casings, lower units, trim tabs.
    if(race||!foil){
      const offset=race?s*.54:s*.4;
      box(-4.23,.12,offset,.4,1.3,.24,steel);
      box(-4.29,.67,offset,.73,.85,.66,dark);
      box(-4.29,.76,offset,.75,.115,.68,paint);
      for(let j=0;j<4;j++)box(-4.66,.47+j*.052,offset,.022,.021,.43,steel);
      box(-4.66,.94,offset,.022,.075,.22,white);
      box(-4.22,-.15,offset,.8,.05,.54,dark);
    }
    if(foil){
      for(const x of [-3,1.7]){
        rod([x,.34,s*.92],[x-.32,-1.47,s*1.49],.105,dark);
        box(x-.32,-1.47,s*.78,.64,.09,1.66,steel);
      }
      box(-2.1,1.05,s*1.4,2.9,.45,.48,paint,.09);
    }
  }
  for(const s of [-1,1]){
    box(-4.025,.49,s*.97,.06,.12,.27,dark);
    box(-4.062,.49,s*.97,.03,.067,.21,'#fd5137');
    rod([-4.04,.26,s*.98],[-4.12,.26,s*.98],.075,steel);
  }
  box(-3.94,.22,0,.13,.86,2.38,white);
  box(-3.1,.77,0,1.65,.21,2.08,race?paint:'#bb7546');
  for(let i=-6;i<=6;i++)box(-3.1,.878,i*.145,1.53,.014,.017,dark);
  box(-1.02,.72,0,2.65,.08,2,dark);
  box(.16,.93,0,.55,.48,1.96,dark);
  box(-.13,1.02,0,.03,.24,.53,'#51d4ea');
  for(let i=0;i<4;i++)rod([-.14,1.06,.36+.17*i],[-.18,1.06,.36+.17*i],.068,steel);
  const wheel=new T.TorusGeometry(.21,.036,10,32);
  wheel.rotateY(Math.PI/2);add(wheel,dark,-.53,1.12,.55);
  for(let i=0;i<3;i++)rod([-.53,1.12,.55],[-.53,1.12+.2*Math.cos(i*2.094),.55+.2*Math.sin(i*2.094)],.018);
  rod([-.53,1.12,.55],[0,1,.55],.052);
  loft([[-1.08,.79,.94],[-.88,1.39,.34],[0,1.46,.46],[.88,1.39,.34],[1.08,.79,.94]].map(([z,h,x])=>[[1.04-.1*Math.abs(z),.78,z*1.21],[x,h,z]]),glass);
  for(const s of [-1,1]){
    rod([.46,1.46,0],[.34,1.39,s*.88],.032);
    loft(stations.slice(3).map(([x,w,r])=>[[x,.698+r,s*.08*w],[x,.698+r,s*(race?.61:.24)*w]]),paint);
  }
  if(race){
    box(-.62,1.64,0,1.99,.14,1.85,paint,-.08);
    for(const s of [-1,1])rod([-1.96,.85,s*.96],[-1.48,1.69,s*.84],.075,dark);
  }else if(!foil){
    for(const s of [-1,1])rod([-2.47,.84,s*.94],[-2.8,2.04,s*.9],.055);
    rod([-2.8,2.04,-.9],[-2.8,2.04,.9],.06);
    rod([-2.8,2,0],[-2.95,2.68,0],.025);
    box(-2.95,2.68,0,.11,.14,.11,white);
  }
  for(const [color,parts] of batches){
    group.add(new T.Mesh(mergeGeometries(parts),new T.MeshPhongMaterial({
      color,side:T.DoubleSide,shininess:color===glass?95:32,
      specular:color===glass||color===steel?0xffffff:0x555555
    })));
  }
  group.scale.z=type.width/type.length*8/2.72;
  return group;
}
