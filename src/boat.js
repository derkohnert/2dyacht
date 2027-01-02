import * as T from 'three';
import {coastalBoat} from './coastal-boats.js';
import {buildDetailedBoat,buildCrew} from './detail-boats.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Shared material textures retain the original paint colours.
const textures=new Map();
let horizon;
// A shared low resolution sky/sea reflection. The world-space reflection
// vector keeps the bright horizon moving across curved windows and railings.
function reflectionMap(){
  if(horizon)return horizon;
  const faces=[],size=64;
  for(let face=0;face<6;face++){
    const data=new Uint8Array(size*size*4);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const u=2*(x+.5)/size-1,v=2*(y+.5)/size-1;
      const h=(face===2?1:face===3?-1:-v)/Math.hypot(u,v,1);
      const rim=Math.exp(-Math.abs(h)*7);
      const sky=h<0?[9,33,45]:[42,105,154];
      for(let j=0;j<3;j++)data[(y*size+x)*4+j]=sky[j]+(237-sky[j])*rim;
      data[(y*size+x)*4+3]=255;
    }
    faces.push(new T.DataTexture(data,size,size));
  }
  horizon=new T.CubeTexture(faces);horizon.needsUpdate=true;
  return horizon;
}
function surfaceTexture(kind){
  if(textures.has(kind))return textures.get(kind);
  const size=256,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4, noise=((x*73+y*151+x*y*17)%31)-15;
    const grain=Math.sin(y*.85+Math.sin(x*.038)*1.5)+.6*Math.sin(y*1.7+x*.012);
    let value=kind==='wood'?211+grain*13+noise*.48:
      kind==='metal'?234+Math.sin(y*2.7)*7+noise*.18:244+noise*.32;
    if(kind==='wood'){
      value+=Math.sin(Math.floor(y/32)*2.1)*12;
      if(y%32<2)value=118;
      if((x+Math.floor(y/32)*67)%256<2)value=158;
    }
    if(kind==='fabric')value-=((x%4===0)||(y%4===0))?22:0;
    if(kind==='carbon')value=216+18*Math.sin(Math.floor(x/4)*Math.PI/2+Math.floor(y/4)*Math.PI/2)+noise*.3;
    data[i]=data[i+1]=data[i+2]=value;data[i+3]=255;
  }
  const texture=new T.DataTexture(data,size,size,T.RGBAFormat);
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;texture.anisotropy=4;texture.needsUpdate=true;
  textures.set(kind,texture);return texture;
}
function textureGeometry(geometry){
  const pos=geometry.attributes.position,normal=geometry.attributes.normal;
  const uv=new Float32Array(pos.count*2);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const nx=Math.abs(normal.getX(i)),ny=Math.abs(normal.getY(i)),nz=Math.abs(normal.getZ(i));
    uv[i*2]=(nx>ny&&nx>nz?z:x)*.85;
    uv[i*2+1]=(ny>=nx&&ny>=nz?z:y)*.85;
  }
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
}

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
    add(group.userData.metric&&Math.min(l,h,w)<.05?new T.BoxGeometry(l,h,w):new RoundedBoxGeometry(l,h,w,2,Math.min(l,h,w)*.21),c,x,y,z,
      new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),angle));
  }
  function rod(a,b,r,c=steel){
    const from=new T.Vector3(...a),to=new T.Vector3(...b),dir=to.clone().sub(from);
    add(new T.CylinderGeometry(r,r,dir.length(),12),c,...from.lerp(to,.5).toArray(),
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
  }
  function loft(rows,c){
    const vertices=rows.flat(2),indices=[],columns=rows[0].length;
    for(let i=1;i<rows.length;i++){
      for(let j=1;j<columns;j++){
        const a=(i-1)*columns+j-1,b=i*columns+j-1;
        indices.push(a,b,a+1,a+1,b,b+1);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setIndex(indices);
    // Shared vertices make curved topsides catch the light continuously.
    g.computeVertexNormals();add(g,c);
  }
  // Stern breadth, forward shoulder, freeboard, sheer, saloon levels,
  // aft and forward ends of the cabin, roof rake, topside trim.
  const profiles={
    ferry:   [1.32,1.20,.69,.08,1,-2.8,2.4,.28,'#156787'],
    yacht:   [1.10,1.01,.70,.24,1,-2.1,1.6,.88,'#303f59'],
    liner:   [1.23,1.08,.82,.16,3,-2.9,2.0,.38,'#5b457a'],
    ocean:   [1.28,1.22,.72,.10,2,-2.3,1.9,.56,'#24364c'],
    grande:  [1.16,1.18,.66,.13,3,-2.4,1.6,.75,'#324355'],
    cruise:  [1.34,1.31,.53,.04,6,-3.3,2.9,.18,'#086292'],
    sun100:  [1.17,1.05,.74,.15,2,-2.5,1.75,.79,'#303c50'],
    hawk55:  [1.18,.94,.59,.22,1,-1.7,1.3,1.02,'#35424a'],
    princess:[1.08,.96,.68,.26,1,-2.0,1.7,1.13,'#fff6df'],
    aurora:  [1.24,1.19,.67,.23,4,-2.6,1.76,.67,'#d7e3ed'],
    wally:   [1.27,1.27,.64,.04,0,-1.3,.96,.42,'#183735'],
    marauder:[1.09,.86,.54,.11,0,-1.9,.31,.83,'#fff7ef'],
    pzero:   [1.20,1.04,.59,.21,0,-1.38,1,.69,'#e13a37']
  };
  const id=type.yacht??type.armed,profile=profiles[id];
  if(type.special||type.jet){
    const body=(x,y,l,h,w,c)=>box(x,y,0,l,h,w,c);
    if(type.special==='hovercraft'){
      const skirt=new T.SphereGeometry(1,48,20);skirt.scale(4,.48,1.42);add(skirt,dark,0,.24,0);
      const deck=new T.SphereGeometry(1,48,20);deck.scale(3.75,.34,1.31);add(deck,paint,0,.58,0);
      for(let x=-3.3;x<3.6;x+=.55)for(const z of [-1.25,1.25])box(x,.25,z,.16,.48,.12,steel);
      body(.65,1.02,3.8,.40,1.9,white);body(1.05,1.36,.3,.38,1.7,glass);
      body(-.25,1.14,.65,.25,1.6,dark);
      const ring=new T.TorusGeometry(1.05,.10,10,32);
      add(ring,steel,-2.5,1.6,0,new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2));
      const rotor=new T.Group();rotor.name='airRotor';rotor.position.set(-2.5,1.6,0);
      const bladeMaterial=new T.MeshPhongMaterial({color:0x303b40});
      for(let i=0;i<6;i++){
        const blade=new T.Mesh(new T.BoxGeometry(.07,.88,.17),bladeMaterial);
        const a=i*Math.PI/3;
        blade.position.set(0,.46*Math.cos(a),.46*Math.sin(a));
        blade.rotation.x=a;rotor.add(blade);
      }
      group.add(rotor);
      body(-2.8,1.6,.16,.24,.24,paint);
    }else if(type.special==='waterbike'){
      for(const z of [-1,1]){
        box(0,.25,z,7.5,.48,.65,paint);
        box(0,.08,z,7.3,.15,.65,dark);
      }
      for(const x of [-1.8,1.5])body(x,.65,.15,.16,2.45,steel);
      body(0,.84,4.7,.18,.28,paint);body(-1.3,1.1,1,.23,.55,dark);
      rod([1.5,.8,0],[1.8,1.8,0],.07,steel);rod([1.8,1.8,-.72],[1.8,1.8,.72],.07,dark);
    }else{
      const ribs=[[-3.9,.95],[-3.5,1.22],[-1,1.34],[1,1.31],[2.5,1.06],[3.5,.51],[4,.04]];
      for(const s of [-1,1]){
        loft(ribs.map(([x,w])=>[[x,-.12,0],[x,.38,s*w],[x,.48,s*w]]),dark);
        loft(ribs.map(([x,w])=>[[x,.48,s*w],[x,.72,s*w*.86],[x,.76,0]]),paint);
        rod([-3.4,.74,s*.96],[.44,.74,s*1.04],.048,dark);
      }
      if(type.special==='standup'||type.jet){
        body(-1.7,.86,3.4,.15,1.9,dark);body(1.8,1.05,2,.75,1.55,white);
        rod([1.8,1.1,0],[.1,2.1,0],.10,dark);rod([.1,2.1,-.8],[.1,2.1,.8],.07,steel);
      }else{
        body(-.4,.82,4,.2,2.05,white);body(-1.15,1.05,.85,.32,1.8,dark);
        body(1.5,1.16,.22,.46,2,glass);body(-3.7,.4,.7,.25,.65,steel);
      }
    }
  }else if(coastalBoat(id,paint,group,{add,box,rod,loft})){
    // The coastal fleet uses the same tessellation for sprites and live views.
  }else if(buildDetailedBoat(type,group,{add,box,rod,loft})){
    finish(group);
    batches.clear();
    const people=new T.Group();
    people.name='crew';
    buildCrew(group.userData.metric,{add,rod},(x,y,z)=>{
      const person=new T.Group(),scale=group.userData.metric.scale;
      finish(person);
      person.position.set(x*scale,y*scale,z*scale);
      people.add(person);
      batches.clear();
    });
    group.add(people);
  }else if(profile){
    const [stern,shoulder,h,rise,levels,aft,bow,rake,trim]=profile;
    const out=id==='wally',x0=out?-3.36:-4;
    const liner=id==='cruise',raceBoat=id==='marauder',rib=id==='pzero';
    const plank=raceBoat?paint:'#b58962';
    const cushion=raceBoat?dark:'#ede1cd';
    const frames=[[x0,stern,0],[-2.8,1.31,0],[-.4,1.36,0],[1,1.29,rise*.14],
      [2.1,shoulder,rise*.38],[3,shoulder*.69,rise*.68],[3.68,shoulder*.26,rise*.91],[4,0,rise]];
    const bands=[[-.48,0,dark],[-.04,.78,trim],[.06,.87,paint],[h*.71,.99,trim],[h*.82,1,paint],[h,1,steel]];
    for(const s of [-1,1]){
      const frame=([x,w,u],[y,k])=>[x-Math.max(0,x-3)*(h-y)*(out?.06:.38),y+u,s*w*k];
      for(let j=1;j<bands.length;j++){
        const pair=bands.slice(j-1,j+1);
        loft(frames.map(f=>pair.map(b=>frame(f,b))),bands[j-1][2]);
        loft(pair.map(([y,k])=>[[x0,y,0],[x0,y,s*stern*k]]),bands[j-1][2]);
      }
      loft(frames.map(([x,w,u])=>[[x,h+u,0],[x,h+u,s*w]]),plank);
      for(let j=1;j<frames.length;j++){
        const edge=([x,w,u])=>[x,h+u,s*w*(rib?.87:.98)];
        rod(edge(frames[j-1]),edge(frames[j]),rib?.18:.026,rib?'#4b525b':steel);
      }
      if(!liner){
        box(2.24,h+rise*.47+.07,s*.37,1.32,.11,.69,raceBoat?trim:cushion,rise*.31);
        box(-2.87,h+.09,s*.45,.77,.17,.84,cushion);
        box(-3.19,h+.22,s*.45,.12,.27,.83,cushion);
      }
      if(!levels){
        box(-.66,h+.18,s*.47,.55,.3,.62,cushion);
        box(-.98,h+.43,s*.47,.13,.69,.65,cushion,.15);
        loft([[aft,h+.12],[bow-rake,h+.60],[bow,h+.09]].map(([x,y])=>[[x,h,s*.99],[x,y,s*.91]]),glass);
        if(out)rod([aft,h,s*.97],[aft+.34,h+1.01,s*.82],.046,dark);
      }
    }
    if(!levels){
      loft([-1,1].map(s=>[[bow,h,s*.99],[bow-rake,h+.60,s*.91]]),glass);
      box(bow-.32,h+.16,0,.4,.32,1.7,dark);
      if(out){
        box(-.36,h+1.02,0,2.35,.105,1.86,dark);
        const n=4;
        for(let i=0;i<n;i++){
          const z=(i-(n-1)/2)*(n===4?.54:.77);
          box(-3.67,.37,z,.63,.94,.49,dark);box(-3.67,.68,z,.65,.07,.5,trim);
        }
      }
    }
    const step=liner?.19:levels>2?.32:levels===2?.44:.66;
    for(let i=0;i<levels;i++){
      const left=aft+i*(liner?.08:.36),right=bow-i*(liner?.04:.28),base=h+i*step;
      const slope=Math.min(rake,(right-left)*.45);
      const width=1.09-i*.048,top=base+step;
      for(const s of [-1,1]){
        loft([[left,.04],[right,slope]].map(([x,d])=>[[x,base,s*width],[x-d,top,s*width*.89]]),glass);
        for(let x=left;x<right-slope;x+=liner?.33:.66)rod([x,base,s*width],[x-.06,top,s*width*.89],.017,steel);
      }
      for(const [x,d] of [[left,.04],[right,slope]])
        loft([-1,1].map(s=>[[x,base,s*width],[x-d,top,s*width*.89]]),glass);
      for(const z of [-.89,-.45,0,.45,.89])rod([right,base,z*width],[right-slope,top,z*width*.89],.014,steel);
      const end=i+1<levels?right-.03:right-slope+.17;
      box((left-.17+end)/2,top,0,end-left+.17,.078,width*2.08,white);
    }
    const roof=h+step*levels;
    // Dedicated deck fittings inspired by the models' photographic galleries.
    const soft='#e9dfcf',teak='#bb8a59',shadow='#26353b';
    if(levels){
      const large=id==='ocean'||id==='grande'||id==='sun100'||id==='aurora';
      const aftDeck=large?-2.8:-2.95;
      box(aftDeck,h+.025,0,large?1.32:1.04,.045,1.95,teak);
      for(let z=-.87;z<.92;z+=.115)box(aftDeck,h+.049,z,large?1.29:1.01,.006,.009,shadow);
      for(const side of [-1,1]){
        box(aftDeck,h+.16,side*.73,.82,.22,.38,soft);
        box(aftDeck,h+.33,side*.94,.82,.26,.12,soft);
        box(aftDeck-.43,h+.28,side*.73,.13,.24,.4,soft);
        for(let x=-3.52;x<-2.48;x+=.19)rod([x,h+.06,side*1.04],[x,h+.26,side*1.04],.012,steel);
        rod([-3.52,h+.26,side*1.04],[-2.53,h+.26,side*1.04],.018,steel);
        // Long, dark flush glazing and stainless steel trim near the waterline.
        const sideFrames=frames.slice(1,6);
        loft(sideFrames.map(([x,w,r])=>[[x,h*.41+r,side*w*.993],[x,h*.59+r,side*w*.995]]),glass);
        for(const [x,w,r] of sideFrames.slice(1,-1))rod([x,h*.41+r,side*w],[x,h*.59+r,side*w],.008,trim);
      }
      rod([aftDeck,h+.06,0],[aftDeck,h+.37,0],.055,steel);
      box(aftDeck,h+.38,0,.62,.055,.72,teak);
      if(large){
        const roofSide=id==='grande'?1.0:.87;
        box(-.48,roof+.07,0,1.85,.075,roofSide*1.7,teak);
        for(const side of [-1,1]){
          box(.11,roof+.21,side*.43,.78,.20,.56,soft);
          box(.49,roof+.32,side*.43,.15,.37,.56,soft);
          rod([-1.22,roof+.07,side*.77],[-1.22,roof+.67,side*.77],.034,steel);
          rod([.85,roof+.07,side*.77],[.61,roof+.67,side*.77],.033,steel);
        }
        // Raised hardtop, rounded leading edge and recessed skylight.
        box(-.34,roof+.69,0,2.38,.13,1.73,id==='sun100'?trim:white);
        box(-.35,roof+.768,0,1.45,.025,1.08,glass);
        if(id==='ocean'){
          box(-3.55,h*.29,0,.52,.085,2.31,teak);
          for(const side of [-1,1])box(-3.43,h*.39,side*.59,.60,.13,.60,soft);
        }
      }else if(id==='princess'||id==='hawk55'){
        box(-.45,roof+.053,0,1.22,.045,1.32,glass);
        box(-3.72,h*.33,0,.45,.08,2.0,teak);
      }
    }else if(raceBoat||rib||out){
      const consoleX=raceBoat?-1.28:-.3;
      box(consoleX,h+.27,0,.30,.40,1.54,shadow);
      for(const side of [-1,1]){
        box(consoleX-.17,h+.40,side*.37,.026,.18,.52,glass);
        for(let j=0;j<3;j++)box(consoleX-.19,h+.37,side*.37+(j-1)*.12,.025,.025,.035,steel);
        rod([consoleX-.34,h+.40,side*.47],[consoleX-.10,h+.27,side*.47],.027,steel);
        const wheel=new T.TorusGeometry(.14,.016,8,24);
        wheel.rotateY(Math.PI/2);add(wheel,shadow,consoleX-.35,h+.41,side*.46);
        if(raceBoat){
          box(-2.39,h+.16,side*.53,.65,.26,.55,soft);
          box(-2.70,h+.38,side*.53,.13,.56,.52,shadow);
          for(let j=0;j<5;j++)box(-3.35+j*.13,h+.06,side*.64,.075,.025,.37,shadow);
        }else if(rib){
          for(let i=1;i<frames.length;i++){
            const [x,w,r]=frames[i];
            if(w>.2)box(x,h+r+.035,side*w*.91,.13,.045,.24,shadow);
          }
          box(1.34,h+.38,0,.86,.54,1.32,trim);
          box(1.80,h+.45,0,.035,.28,1.13,glass);
        }else{
          // Wally's folding beach terraces and walk-around deck.
          box(-2.3,h-.03,side*1.24,1.1,.08,.28,teak);
          box(-2.28,h+.1,side*1.16,.82,.22,.10,trim);
          box(1.92,h+.105,side*.5,1.3,.16,.73,soft);
        }
      }
    }
    // Deck hardware and cabin ventilation are modelled in shallow relief.
    for(const side of [-1,1]){
      for(let j=0;j<5;j++)box(-2.87+j*.14,h+.036,side*.89,.065,.028,.16,trim);
      if(levels){
        rod([aft-.13,h+.18,side*1.03],[aft-.13,h+.38,side*1.03],.018);
        for(let x=aft+.3;x<bow-.6;x+=liner?.18:.36){
          box(x,h+.08,side*1.18,liner?.10:.17,.09,.024,glass);
        }
      }
    }
    for(let i=0;i<4;i++)box(-.65+i*.13,roof+.05,0,.062,.025,.5,steel);
    // Fine seams, deck railings and non-skid edging give the upper decks depth.
    if(levels){
      const edge=1.03-(levels-1)*.048;
      for(const side of [-1,1]){
        const left=aft+(levels-1)*(liner?.08:.36)+.18;
        const right=bow-(levels-1)*(liner?.04:.28)-rake-.18;
        if(right>left){
          rod([left,roof+.12,side*edge],[right,roof+.12,side*edge],.012,steel);
          for(let x=left;x<right;x+=.32)rod([x,roof+.04,side*edge],[x,roof+.12,side*edge],.009,steel);
        }
      }
    }
    if(liner){
      // Forward bridge wings, glazed observation lounge and a pool deck.
      box(2.12,h+step*4,0,.72,.13,2.38,white);
      box(2.34,h+step*4+.10,0,.29,.12,2.17,glass);
      box(-.45,roof+.12,0,.92,.035,.68,'#f3d9a3');
      box(-.45,roof+.143,0,.79,.016,.54,'#247c9b');
      for(const side of [-1,1]){
        for(let x=-1.24;x<-.6;x+=.16)box(x,roof+.08,side*.4,.095,.07,.29,'#ededdf');
        rod([-1.83,roof+.04,side*.67],[-.06,roof+.04,side*.67],.018,steel);
      }
      for(const side of [-1,1]){
        box(-2.05,roof+.18,side*.23,.38,.32,.28,white,-.16);
        box(-2.01,roof+.35,side*.23,.31,.045,.24,trim,-.16);
      }
    }
    if(liner){
      for(const side of [-1,1]){
        for(let x=-2.7;x<2.1;x+=.31){
          box(x,h+.59,side*1.13,.24,.14,.14,'#de9954');
          box(x,h+.67,side*1.13,.19,.035,.15,white);
        }
      }
    }
    if(levels>=2||id==='ferry'){
      box(-.54,roof+.1,0,1.53,.16,1.48,trim);
      rod([-.58,roof,0],[-.76,roof+.62,0],.04);
      box(-.76,roof+.61,0,.14,.08,.92,white);
      for(const s of [-1,1])add(new T.SphereGeometry(.14,12,8),white,-.88,roof+.26,s*.51);
      if(liner||id==='liner')for(const x of [-2,-1.52])box(x,roof+.23,0,.36,.53,.82,trim,.18);
      else box(-1.6,roof+.075,0,.94,.08,1.17,'#41bace');
    }
    for(const side of [-1,1]){
      for(const [x,z,y] of [[-3.35,.93,h],[2.7,.58,h+rise*.66]]){
        box(x,y+.028,side*z,.24,.055,.12,steel);
        rod([x-.15,y+.078,side*z],[x+.15,y+.078,side*z],.026);
      }
    }
    box(2.94,h+rise*.68+.055,0,.39,.07,.29,steel);
    box(2.94,h+rise*.68+.093,0,.29,.02,.2,glass);
    group.userData.deck=h;
    if(liner)group.userData.aftCrew=[-3.63,h+.02];
    group.userData.bow=liner?roof+.09:h+rise*.48+.15;
  }else if(type.yacht){
    const sport=type.yacht==='pershing',teak='#bb8a59',trim='#28333f';
    // Half-breadths and sheer at each frame, in an eight-unit waterline frame.
    const frames=[[-3.65,1.08,0],[-3,1.23,0],[-1.8,1.34,.01],[0,1.36,.03],
      [1.4,1.24,.08],[2.5,.88,.14],[3.5,.37,.22],[4,0,.26]];
    const roof=sport?1.39:1.55;
    box(-.8,roof,0,2.77,.095,1.87,paint);
    box(-1.04,roof+.06,0,1.59,.04,1.45,trim);
    const tiers=[[-.48,0,dark],[-.05,.84,trim],[.02,.92,paint],[.24,.97,glass],
      [.44,1,paint],[.69,1,steel],[.73,.99,white]];
    for(const side of [-1,1]){
      for(let i=0;i<tiers.length-1;i++){
        loft(frames.map(([x,w,r])=>tiers.slice(i,i+2).map(([h,f])=>
          [x-Math.max(0,x-3)*(.73-h)*.34,h+r,side*w*f])),tiers[i][2]);
      }
      loft(frames.map(([x,w,r])=>[[x,.73+r,0],[x,.73+r,w*side]]),white);
      let prev;
      for(const [x,w,r] of frames){
        const post=[x,.99+r,side*w*.95];
        rod([x,.73+r,side*w*.95],post,.012);
        if(prev)rod(prev,post,.016);
        prev=post;
      }
      for(const [x,w,r] of frames.slice(1,-1))box(x,.35+r,side*w,.046,.22,.036,paint);
      const profile=[[-2.04,roof-.1],[-1.56,roof],[.36,roof],[1.48,.93]];
      loft(profile.map(([x,h])=>[[x,.81,side*1.04],[x,h,side*.88]]),glass);
      for(const [x,h] of profile)rod([x,.8,side*1.05],[x-.03,h,side*.89],.033,trim);
      if(sport){
        loft([[-3.34,.76],[-2.13,1.42],[-1.28,1.55],[.38,1.4]].map(([x,h])=>
          [[x,.74,side*1.14],[x,h,side*1.02]]),paint);
        box(-.82,1.52,side*.43,.51,.19,.53,white);
        box(-1.08,1.64,side*.43,.11,.31,.51,white);
        rod([-2.8,.82,side*1.13],[-1.7,1.35,side*1.1],.035,trim);
      }else{
        rod([-2.62,.76,side*1.03],[-1.7,1.54,side*.91],.074,white);
        box(-.24,1.57,side*.95,1.44,.065,.09,trim);
      }
      box(2.04,.91,side*.37,1.23,.12,.68,'#eddbbd',.067);
      box(1.51,1.02,side*.37,.24,.14,.67,white);
      box(-2.87,.86,side*.4,.65,.16,.76,white);
      box(-3.23,.96,side*.4,.13,.32,.76,white);
      for(let j=0;j<4;j++)box(-3.77+j*.13,.26+j*.13,side*.92,.17,.08,.28,teak);
      rod([-1.8,roof,side*.76],[-1.3,roof+.47,side*.64],.045,trim);
      rod([-1.3,roof+.46,side*.64],[-1.4,roof+.88,side*.64],.012);
      add(new T.SphereGeometry(.135,16,12),white,-1.34,roof+.55,side*.39);
    }
    // Separate the flybridge yacht from the low-slung Predator.
    box(-2.84,.765,0,1.25,.04,1.93,teak);
    for(let z=-.87;z<.9;z+=.105)box(-2.84,.788,z,1.21,.007,.009,trim);
    box(-2.5,.92,0,.62,.06,.65,teak);
    rod([-2.5,.76,0],[-2.5,.92,0],.045,steel);
    box(-.45,roof+.085,0,1.15,.023,1.16,glass);
    if(sport){
      for(let j=0;j<8;j++){
        const f=j/7;
        box(-3.18+f*1.45,.82+f*.74,-.99,.19,.055,.34,teak);
      }
      rod([-3.15,.96,-1.15],[-1.68,1.72,-1.15],.026,trim);
      box(-.45,roof+.24,.44,.53,.42,.55,trim);
      box(-.21,roof+.48,.44,.035,.18,.48,glass);
    }else{
      box(-3.0,.95,0,.75,.19,1.38,'#eddbbd');
      box(-3.36,1.08,0,.13,.27,1.38,'#eddbbd');
    }
    box(-3.64,.27,0,.09,.93,2.12,paint);
    box(-3.79,.19,0,.55,.09,2.22,teak);
    for(let i=-9;i<=9;i++)box(-3.8,.24,i*.114,.52,.01,.009,trim);
    box(-3.7,.5,0,.04,.22,1.44,trim);
    box(-2.05,1.07,0,.06,.64,1.8,glass);
    for(let i=-2;i<=2;i++)box(-2.09,1.06,i*.4,.025,.61,.025,steel);
    if(id==='pred65'){
      // Open sportbridge on the Predator. The paired seats face the console.
      box(-1.52,1.62,0,1.22,.065,1.42,teak);
      for(const side of [-1,1]){
        box(-1.64,1.79,side*.33,.3,.1,.32,'#eddbbd');
        box(-1.8,1.9,side*.33,.075,.29,.32,'#eddbbd');
        rod([-1.64,1.65,side*.33],[-1.64,1.76,side*.33],.035);
      }
      box(-1.23,1.82,0,.21,.38,1.24,trim);
      box(-1.34,1.95,0,.025,.11,.44,glass);
      const wheel=new T.TorusGeometry(.081,.012,8,24);
      wheel.rotateY(Math.PI/2);add(wheel,steel,-1.4,1.98,.33);
      group.userData.bow=.98;
    }else box(-1.33,sport?1.86:2.02,0,.24,.09,1.44,trim);
    loft([-1,1].map(s=>[[1.5,.82,s*1.04],[.35,sport?1.39:1.55,s*.88]]),glass);
  }else{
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
      for(let j=0;j<4;j++)box(-1.47+j*.1,.977,s*.49,.014,.013,.59,steel);
      rod([-2.38,1.02,s*1.06],[-1.95,1.02,s*1.06],.025);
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
  }
  function finish(parent){
    for(const [color,parts] of batches){
      const geometry=mergeGeometries(parts);
      if(group.userData.metric){
        const {scale}=group.userData.metric;
        geometry.scale(scale,scale,scale);
      }
      textureGeometry(geometry);
      const tint=new T.Color(color);
      const wood=['#b58962','#bb8a59','#bb7546','#98572e','#ac8966','#e2af78'];
      const fabric=['#f2deba','#b32932','#c1b399','#eddbbd','#ede1cd','#ef7359','#ecf1f3','#1a3248'];
      const kind=wood.includes(color)?'wood':
        fabric.includes(color)?'fabric':
        color===steel||color==='#c5d2d7'?'metal':
        tint.r<.08&&tint.g<.10&&tint.b<.12?'carbon':'paint';
      const map=surfaceTexture(kind);
      const material=new T.MeshPhongMaterial({
      map:color===glass?null:map,bumpMap:color===glass?null:map,bumpScale:kind==='wood'?.012:.004,
      color,side:T.DoubleSide,shininess:color===glass?140:kind==='fabric'?8:kind==='wood'?26:kind==='metal'?100:65,
      specular:color===glass||kind==='metal'?0xd4edff:kind==='fabric'||kind==='carbon'?0x191c1e:kind==='wood'?0x342820:0x626568
      });
      material.name=color===glass?'glass':kind;
      if(color===glass||kind==='metal'){
        material.envMap=reflectionMap();
        material.combine=T.MixOperation;
        material.reflectivity=color===glass?.32:.21;
      }
      parent.add(new T.Mesh(geometry,material));
    }
  }
  finish(group);
  const jet=type.jet||['standup','minijet'].includes(type.special);
  const air=type.special==='hovercraft';
  const outboard=!jet&&!air&&!type.special&&!type.glider&&!type.armed&&(!type.yacht||['shadow','wally','sport','rib','mini'].includes(type.yacht));
  if(jet||air||outboard){
    const points=new T.BufferGeometry();
    points.setAttribute('position',new T.BufferAttribute(new Float32Array(180*3),3));
    const plume=new T.Points(points,new T.PointsMaterial({color:0xe6fbff,size:air?.045:.073,transparent:true,opacity:.5,depthWrite:false}));
    plume.name='drivePlume';plume.frustumCulled=false;plume.visible=false;
    group.add(plume);group.userData.plumeKind=air?'air':jet?'jet':'outboard';
  }
  if(!group.userData.metric)group.scale.z=type.width/type.length*8/2.72;
  if((type.meters??0)>=20){
    const visitors=new T.Group();visitors.name='deckVisitors';
    const head=new T.SphereGeometry(.115,10,8),body=new T.CylinderGeometry(.13,.18,.65,8),legs=new T.CylinderGeometry(.08,.09,.75,7);
    const skin=new T.MeshPhongMaterial({color:0xe9b18b}),pants=new T.MeshPhongMaterial({color:0x344c61});
    const shirts=[0xf1eddc,0x68b6ba,0xe17465,0xe4c36e].map(color=>new T.MeshPhongMaterial({color}));
    const meters=type.meters,personScale=8/meters,deck=group.userData.deck??.75;
    const aft=group.userData.aftCrew?.[0]??-2.85;
    const beam=group.userData.metric?group.userData.metric.halfBeam*group.userData.metric.scale:.95;
    const hair=new T.SphereGeometry(.122,10,7,0,Math.PI*2,0,1.53);
    const arm=new T.CylinderGeometry(.059,.046,.53,7).translate(0,-.25,0);
    const shoe=new T.SphereGeometry(.092,8,5).scale(1.34,.66,.82);
    const count=meters>=35?6:4;
    for(let i=0;i<count;i++){
      const person=new T.Group(),side=i%2?1:-1;
      const addPart=(geometry,material,x,y,z)=>{const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);person.add(mesh);return mesh;};
      addPart(head,skin,0,1.63,0);addPart(body,shirts[i%shirts.length],0,1.12,0);
      addPart(legs,pants,0,.4,-.085);addPart(legs,pants,0,.4,.085);
      addPart(hair,i%2?pants:shirts[0],0,1.67,0);
      for(const s of [-1,1]){
        addPart(shoe,shirts[0],.04,.04,s*.09);
        const limb=addPart(arm,skin,0,1.4,s*.16);
        limb.name=s>0?'rightArm':'leftArm';limb.rotation.x=-s*.12;
      }
      person.position.set(aft+Math.floor(i/2)*.48,deck+.04,side*beam*.74);
      person.scale.set(personScale,personScale,personScale/(group.scale.z||1));
      person.rotation.y=side*Math.PI/2;visitors.add(person);
    }
    group.add(visitors);
  }
  return group;
}

export function cabinLights(model,intensity){
  for(const mesh of model.children){
    if(mesh.material?.name!=='glass')continue;
    mesh.material.emissive.setHex(0xffb66a);
    mesh.material.emissiveIntensity=.44*intensity;
    mesh.material.reflectivity=.32-.23*intensity;
  }
}

export function scaleDeckPeople(model,factor){
  for(const name of ['crew','deckVisitors']){
    const group=model.getObjectByName(name);
    if(!group)continue;
    for(const person of group.children){
      person.userData.normalScale??=person.scale.clone();
      person.scale.copy(person.userData.normalScale).multiplyScalar(1/factor);
    }
  }
}

// Feet remain on deck; balance and inertia move the upper body over the stance.
export function animateDeckCrew(model,time,roll,pitch,turn,speed,dt,party=false){
  const crew=model.getObjectByName('crew');
  const response=1-Math.exp(-Math.max(0,dt)*5);
  crew?.children.forEach((person,i)=>{
    const x=-roll*.72+turn*speed*.105+Math.sin(time*2.7+i)*.012;
    const z=-pitch*.65+Math.sin(time*2.1+i*.7)*.016;
    person.rotation.y=Math.sin(time*.7+i)*.075+.27*Math.sin(time*.28+i)**8;
    person.rotation.x+=(x-person.rotation.x)*response;
    person.rotation.z+=(z-person.rotation.z)*response;
  });
  const visitors=model.getObjectByName('deckVisitors');
  visitors?.children.forEach((person,i)=>{
    const phase=(time+i*4.7)%54;
    const dance=party&&speed<.2,beat=time*5+i*1.7;
    person.visible=dance||(speed<.8?phase<45:phase<22&&i<2);
    const greet=T.MathUtils.smoothstep(phase,7,8)*(1-T.MathUtils.smoothstep(phase,11,12));
    person.rotation.y=(i%2?1:-1)*Math.PI/2+.24*Math.sin(time*.72+i);
    person.getObjectByName('rightArm').rotation.z=dance?2.16+.63*Math.sin(beat):.15+greet*(2.45+.32*Math.sin(time*8+i));
    person.getObjectByName('leftArm').rotation.z=dance?1.78+.73*Math.cos(beat):.21+.23*Math.sin(time*2.7+i);
    person.rotation.x+=(-roll*.65+(dance?.22*Math.cos(beat):0)-person.rotation.x)*response;
    person.rotation.z+=(-pitch*.65-person.rotation.z)*response;
  });
}
export function animateDrive(model,time,load,dt){
  load=Math.max(0,Math.min(1,load??0));
  const rotor=model.getObjectByName('airRotor');
  if(rotor)rotor.rotation.x+=dt*(18+load*110);
  const plume=model.getObjectByName('drivePlume');
  if(!plume)return;
  const kind=model.userData.plumeKind,air=kind==='air',jet=kind==='jet';
  const power=air?.18+.82*load:load;
  plume.visible=power>.035;
  if(!plume.visible)return;
  const positions=plume.geometry.attributes.position;
  for(let i=0;i<positions.count;i++){
    const age=(time*(1.2+power*2)+(i*.618034)%1)%1;
    const jitter=Math.sin(i*12.98),side=i%2?1:-1;
    const x=(air?-2.8:-4)-age*(1.2+7*power);
    const y=air?1.4+age*jitter*.32:jet?.12+Math.sin(age*Math.PI)*power*2.35:.22+Math.sin(age*Math.PI)*power*.75;
    const z=air?side*(.35+age*1.3)*Math.abs(jitter):jitter*(.14+age*(jet?.48:1.6)*power);
    positions.setXYZ(i,x,y,z);
  }
  positions.needsUpdate=true;
  plume.material.opacity=(air?.18:.65)*Math.sqrt(power);
}

// Evaluate the projected boat bounds only when the player taps the screen.
export function hitsBoat(model,camera,x,y){
  const box=new T.Box3().setFromObject(model);
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const X of [box.min.x,box.max.x])for(const Y of [box.min.y,box.max.y])for(const Z of [box.min.z,box.max.z]){
    const point=new T.Vector3(X,Y,Z).project(camera);
    const px=(point.x+1)*480,py=(1-point.y)*300;
    left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py);
  }
  return x>=left-10&&x<=right+10&&y>=top-10&&y<=bottom+10;
}
