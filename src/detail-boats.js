import * as T from 'three';

// Offsets in metres. Stations give longitudinal position, half beam and sheer.
const designs={
  liberty:{
    stations:[[-3.61,.91,0],[-3.1,1.05,0],[-1.4,1.19,0],[.2,1.215,0],[1.35,1.08,.04],[2.5,.72,.11],[3.25,.31,.16],[3.61,0,.2]],
    deck:.63,floor:.22,console:.68,crewX:.08,seat:.43,hull:'#123457',trim:'#f9edcf',fabric:'#f2deba'
  },
  shadow:{
    stations:[[-4.96,1.41,0],[-4.8,1.59,0],[-2,1.675,0],[1,1.66,0],[3.2,1.51,.06],[4.9,.97,.14],[5.7,.32,.2],[5.865,0,.23]],
    deck:1.04,floor:.54,console:1.04,crewX:.4,seat:.62,hull:'#525b63',trim:'#111921',fabric:'#b32932'
  },
  l63:{
    stations:[[-10,1.94,0],[-8.35,2.52,0],[-5,2.71,0],[0,2.68,0],[3.9,2.45,.17],[6.8,1.86,.34],[8.95,.87,.46],[10,0,.55]],
    deck:1.7,floor:1.39,console:1.45,crewX:.68,seat:.77,hull:'#9eba39',trim:'#22282e',fabric:'#c1b399'
  }
};

export function buildDetailedBoat(type,group,{add,box,loft,rod}){
  const design=designs[type.yacht];
  if(!design)return false;
  const {stations,deck,floor,console:helm,crewX,seat,trim,fabric}=design;
  const hull=type.color||design.hull;
  const classic=type.yacht==='liberty',twin=type.yacht==='shadow';
  const teak=classic?'#98572e':'#ac8966',black='#121b23',glass='#235269',silver='#c5d2d7';
  const stern=stations[0][0],halfBeam=type.beam/2;
  const aft=classic?-2.1:twin?-3.8:-6.9;
  const front=helm+(classic?.38:twin?.78:1.25);
  const well=halfBeam*(classic?.72:twin?.8:.76);
  const scale=8/type.meters;
  group.userData={deck:deck*scale,metric:{scale,crewX,floor,seat,halfBeam}};
  // Recessed foredeck hatch, anchor fitting, cleats and deck drains.
  const length=type.meters;
  const hatchX=length*.32,hatchY=deck+stations.at(-2)[2]*.75;
  box(hatchX,hatchY+.018,0,length*.085,.035,halfBeam*.46,silver);
  box(hatchX,hatchY+.039,0,length*.072,.022,halfBeam*.38,glass);
  for(const side of [-1,1]){
    for(const [x,z,rise] of [[length*.24,halfBeam*.58,hatchY-deck],[stern+length*.1,halfBeam*.62,0]]){
      const y=deck+rise+.045;
      box(x,y-.025,side*z,.18,.045,.085,silver);
      rod([x-.12,y,side*z],[x+.12,y,side*z],.024,silver);
      for(const d of [-.08,.08])rod([x+d,y-.045,side*z],[x+d,y,side*z],.017,silver);
    }
    for(let i=0;i<4;i++)box(stern+length*.13+i*.08,deck+.022,side*halfBeam*.60,.034,.014,.15,black);
  }
  // Close the transom and cut a recessed cockpit into the deck.
  const bands=[[-.59,0,black],[-.04,.78,trim],[.045,.84,'#e7e6db'],[.085,.86,hull],[.73,.98,hull],[.94,1,trim],[1,1,teak]];
  const frames=[...stations];
  for(const x of [aft,front]){
    const i=frames.findIndex(f=>f[0]>x);
    const [a,w,h]=frames[i-1],[b,v,r]=frames[i],t=(x-a)/(b-a);
    frames.splice(i,0,[x,w+(v-w)*t,h+(r-h)*t]);
  }
  for(const side of [-1,1]){
    const vertex=([x,w,r],[y,k])=>[x-Math.max(0,x+1-type.meters/2)*(1-y)*(twin?.1:.36),y*deck+r,side*w*k];
    for(let i=1;i<bands.length;i++){
      const pair=bands.slice(i-1,i+1);
      loft(frames.map(f=>pair.map(b=>vertex(f,b))),bands[i-1][2]);
      loft(pair.map(([y,k])=>[[stern,y*deck,0],[stern,y*deck,side*frames[0][1]*k]]),bands[i-1][2]);
    }
    for(let i=1;i<frames.length;i++){
      const pair=frames.slice(i-1,i+1);
      const inner=pair[0][0]>=aft&&pair[1][0]<=front?well:0;
      loft(pair.map(([x,w,r])=>[[x,deck+r,side*inner],[x,deck+r,side*w]]),teak);
      for(const fraction of [.86,.97]){
        const edge=pair.map(([x,w,r])=>[Math.max(stern+.013,Math.min(x,type.meters/2-.013)),deck+r+.013,side*w*fraction]);
        if(fraction===.97||!inner)rod(...edge,.013,classic?silver:black);
      }
    }
    box((aft+front)/2,(deck+floor)/2,side*well,front-aft,deck-floor,.045,trim);
    for(const x of [aft+.18,front-.1])box(x,deck+.055,side*(well+.08),.24,.06,.055,silver);
    const z=side*seat;
    box(crewX-.48,floor+.46,z,.43,.13,.51,fabric);
    box(crewX-.69,floor+.76,z,.105,.63,.54,fabric,.1);
    rod([crewX-.48,floor,z],[crewX-.48,floor+.42,z],.055);
    box(helm-.14,floor+1.05,z,.06,.23,.44,black);
    box(helm-.174,floor+1.05,z,.012,.17,.37,'#45b3c2');
    if(!classic){
      const windows=twin?[-3.5,-1.9,.6,2.6,4.2]:[-7.6,-4.8,-1,2.7,5.9,7.8];
      const strip=windows.map(x=>{
        const i=frames.findIndex(f=>f[0]>x);
        const [a,w,r]=frames[i-1],[b,v,s]=frames[i],u=(x-a)/(b-a);
        const width=w+(v-w)*u,y=r+(s-r)*u;
        return [[x,y+deck*.48,side*width*.94],[x,y+deck*.71,side*width*.988]];
      });
      loft(strip,glass);
      for(const [a,b] of strip)rod(a,b,.02,trim);
    }
  }
  box((aft+front)/2,floor-.04,0,front-aft,.08,well*2,teak);
  for(const x of [aft,front])box(x,(deck+floor)/2,0,.05,deck-floor,2*well,trim);
  for(let z=-well+.1;z<well;z+=.12)box((aft+front)/2,floor+.002,z,front-aft,.004,.008,black);
  box(helm,floor+.55,0,.26,1.1,well*1.76,trim);
  const wheelX=crewX+.10;
  const wheel=new T.TorusGeometry(.17,.019,8,24);
  wheel.rotateY(Math.PI/2);add(wheel,black,wheelX,floor+1.02,seat);
  rod([wheelX,floor+1.02,seat],[helm,floor+.96,seat],.04);
  for(let i=0;i<3;i++){
    const angle=i*2*Math.PI/3;
    rod([wheelX,floor+1.02,seat],[wheelX,floor+1.02+.17*Math.sin(angle),seat+.17*Math.cos(angle)],.012);
  }
  const top=floor+(classic?1.38:2.13),rake=classic?.42:twin?.6:1.48;
  const screen=[-1,-.77,0,.77,1].map(s=>[
    [front-.42*s*s,deck,well*s],[front-rake-.42*s*s,top,well*.91*s]
  ]);
  loft(screen,glass);
  for(let i=1;i<screen.length;i++)rod(screen[i-1][1],screen[i][1],.025);
  for(const i of [0,4])rod(...screen[i],.035,trim);
  if(classic){
    for(let z=-.6;z<=.61;z+=.12)box(-2.78,deck+.006,z,1.28,.012,.012,'#e2af78');
    box(-1.64,floor+.39,0,.58,.21,1.56,fabric);
    box(-1.98,floor+.69,0,.12,.58,1.62,fabric);
    for(const side of [-1,1])rod([-3.55,deck+.08,side*.8],[-2.35,deck+.08,side*.95],.024);
    box(2.07,deck+.105,0,.52,.06,.56,trim,.06);
  }else if(twin){
    box(-.48,top+.06,0,4.35,.12,2.59,black);
    for(const side of [-1,1]){
      const z=side*.59;
      rod([-2.55,deck,side*1.42],[-1.9,top,side*1.2],.058,black);
      rod([1.62,deck,side*1.4],[1.11,top,side*1.19],.047,black);
      box(-5.41,.63,z,.91,1.23,.73,black);
      box(-5.41,.91,z,.89,.075,.74,fabric);
      box(-5.46,.06,z,.38,1.1,.29,black);
      box(3.21,deck+.17,z,2.13,.19,1.1,fabric,.05);
      box(-4.33,deck+.12,z,.95,.22,1.05,fabric);
    }
    rod([-1.83,top,0],[-2.13,top+.73,0],.035,black);
    box(-2.13,top+.74,0,.17,.1,.79,silver);
  }else{
    // Faceted hardtop, flying buttresses and angular side intakes.
    for(const side of [-1,1]){
      const roof=[[-4.98,1.57,.02],[-3.4,2.08,.16],[.6,1.99,.1],[1.68,1.46,-.05]];
      loft(roof.map(([x,w,r])=>[[x,top+r+.07,0],[x,top+r,side*w]]),hull);
      loft(roof.map(([x,w,r])=>[[x,top+r,side*w],[x,top+r-.14,side*w]]),black);
      loft([[-6.9,deck,2.31],[-3.45,top+.16,2.08],[-2.6,top+.15,2]].map(([x,y,w])=>[[x,deck,side*2.35],[x,y,side*w]]),hull);
      loft([[-6.35,deck+.045],[-3.6,top-.24],[-3.25,deck+.045]].map(([x,y])=>[[x,deck,side*2.4],[x,y,side*2.18]]),black);
      box(-7.93,deck+.18,side*.95,1.94,.34,1.83,fabric);
      box(4.38,deck+.39,side*.82,3.05,.21,1.55,fabric,.06);
      for(let j=0;j<4;j++)box(-9.75+j*.21,deck+.024,side*.92,.038,.045,1.67,black);
      for(const sign of [-1,1])rod([-9.27,deck+.15,side*1.85],[-8.99,deck+.24,side*1.85+sign*.18],.029,'#e24532');
    }
    box(-2.85,floor+.49,0,1.35,.15,1.12,teak);
    for(const z of [-1.56,1.56])box(-3.64,floor+.35,z,3.28,.56,.67,fabric);
  }
  // Detailed deck hardware and seating surfaces, kept inside the scale hull.
  const metal='#c5d2d7',cushionTrim=classic?'#caad82':twin?'#501e23':'#9eba39';
  for(const side of [-1,1]){
    const z=side*seat;
    // Raised display bezels, tactile buttons and polished throttle lever.
    for(let i=0;i<4;i++)box(helm-.155,floor+.91,z+(i-1.5)*.081,.025,.045,.045,metal);
    rod([helm-.20,floor+.90,z+side*.24],[helm-.34,floor+1.02,z+side*.24],.022,metal);
    box(helm-.36,floor+1.035,z+side*.24,.075,.045,.095,black);
    for(let i=0;i<4;i++)box(crewX-.48,floor+.531,z+(i-1.5)*.105,.37,.012,.014,cushionTrim);
    if(classic){
      // Brightwork, mahogany deck seams and classic circular ventilators.
      for(let x=1.6;x<2.8;x+=.24){
        const w=Math.max(.08,.65-(x-1.6)*.38);
        box(x,deck+.11+(x-1.6)*.085,side*w*.43,.21,.012,.012,'#e2af78',.06);
      }
      rod([2.48,deck+.18,side*.26],[2.65,deck+.18,side*.26],.025,metal);
      add(new T.CylinderGeometry(.065,.065,.09,18),metal,1.52,deck+.13,side*.50);
    }else if(twin){
      // Split cockpit cushions, grab handles and visible outboard grille.
      for(let j=0;j<5;j++)box(-5.41,.7+j*.09,side*.59,.85,.025,.025,metal);
      for(let j=0;j<3;j++)box(3.21+(j-1)*.52,deck+.285,side*.59,.016,.018,.92,cushionTrim,.05);
      rod([-3.10,deck+.22,side*1.35],[-2.63,deck+.22,side*1.35],.031,metal);
    }else{
      // Angular sports-car-style cockpit detailing and Y-shaped stern lights.
      for(let j=0;j<5;j++)box(-7.93+(j-2)*.32,deck+.36,side*.95,.018,.018,1.64,cushionTrim);
      box(helm-.20,floor+1.18,z,.035,.15,.32,black);
      for(const d of [-1,1])rod([-9.33,deck+.19,side*1.53],[-9.14,deck+.29,side*1.53+d*.14],.022,'#f15645');
      rod([-4.75,top+.08,side*1.38],[-.2,top+.14,side*1.78],.025,black);
    }
  }
  return true;
}

// Standing posture with both feet on the cockpit sole. All dimensions in metres.
export function buildCrew({crewX,floor,seat},{add,rod},finishPerson){
  for(const side of [1,-1]){
    const skipper=side===1, height=skipper?1.8:1.68, k=height/1.8;
    const shirt=skipper?'#ecf1f3':'#ef7359',skin=skipper?'#ac7154':'#e5af85';
    const pants='#1a3248',hair=skipper?'#302622':'#87472d';
    // Both hips rest on the same bolster regardless of the passenger's height.
    const point=(x,y,z)=>[x*k,.65+(y-.92)*k,z*k];
    function oval(x,y,z,rx,ry,rz,color){
      const shape=new T.SphereGeometry(1,20,14);
      shape.scale(rx*k,ry*k,rz*k);
      add(shape,color,...point(x,y,z));
    }
    oval(0,.92,0,.135,.14,.176,pants);
    oval(.01,1.202,0,.133,.313,.203,shirt);
    rod(point(.014,1.4,0),point(.035,1.59,0),.058*k,skin);
    oval(.04,1.662,0,.112,.131,.094,skin);
    oval(.015,1.73,0,.116,.07,.101,hair);
    oval(.148,1.645,0,.023,.021,.017,skin);
    if(!skipper)oval(-.087,1.594,0,.068,.15,.083,hair);
    for(const s of [-1,1]){
      oval(.137,1.681,s*.046,.022,.027,.049,'#172634');
      const ankle=[.47*k,.086,s*.15*k],knee=point(.405,.838,s*.123);
      rod(ankle,knee,.062*k,pants);
      rod(knee,point(0,.91,s*.094),.084*k,pants);
      const shoe=new T.SphereGeometry(1,16,10);
      shoe.scale(.133*k,.054*k,.062*k);
      add(shoe,'#eae4d7',.535*k,.054*k,s*.15*k);
      const shoulder=point(.009,1.381,s*.187),elbow=point(.18,1.135,s*.235);
      const hand=skipper?point(.49,1.33,s*.16):point(.345,.97,s*.13);
      rod(shoulder,elbow,.061*k,skin);
      rod(shoulder,point(.055,1.22,s*.213),.078*k,shirt);
      oval(.01,1.38,s*.18,.082,.086,.084,shirt);
      rod(elbow,hand,.044*k,skin);
      add(new T.SphereGeometry(.055*k,12,10),skin,...hand);
    }
    // Small shirt collar, belt, ears and soles.
    rod(point(.1,1.44,-.065),point(.126,1.38,0),.012*k,shirt);
    rod(point(.1,1.44,.065),point(.126,1.38,0),.012*k,shirt);
    for(const s of [-1,1])oval(.026,1.66,s*.096,.027,.039,.023,skin);
    oval(.044,.985,0,.136,.026,.172,'#2b2826');
    finishPerson(crewX-.39,floor,seat*side);
  }
}
