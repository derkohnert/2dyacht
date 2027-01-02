import * as T from 'three';

export function makeCrew(){
  const group=new T.Group(),people=[];
  const skins=[0xe9b18b,0xbc805d].map(color=>new T.MeshPhongMaterial({color})),hairs=[new T.MeshPhongMaterial({color:0xb88b43}),new T.MeshPhongMaterial({color:0x30251e})],
    clothes=[new T.MeshPhongMaterial({color:0xe9eee8}),new T.MeshPhongMaterial({color:0xe66b70})],
    trousers=new T.MeshPhongMaterial({color:0x263e50});
  function part(parent,geometry,material,x,y,z){const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);parent.add(mesh);return mesh;}
  for(let i=0;i<2;i++){
    const skin=skins[i],person=new T.Group();person.position.set(-1.25,.84,i?-.49:.49);group.add(person);
    const torso=new T.Group();person.add(torso);
    part(torso,new T.CylinderGeometry(.17,.19,.52,14),clothes[i],0,.56,0);
    part(torso,new T.CylinderGeometry(.151,.153,.31,14),skin,0,.54,0);
    part(torso,new T.CylinderGeometry(.184,.19,.14,14),clothes[i],0,.36,0);
    const head=new T.Group();head.position.y=.97;torso.add(head);
    part(head,new T.SphereGeometry(.16,12,10),skin,.025,0,0);
    part(head,new T.SphereGeometry(.145,12,8,0,Math.PI*2,0,Math.PI*.48),hairs[i],.025,.035,0);
    const legs=[];
    for(const side of [-1,1]){
      part(head,new T.SphereGeometry(.052,10,8),trousers,.172,.02,side*.063).scale.set(.38,.7,1);
      if(side>0)part(head,new T.SphereGeometry(.025,8,6),skin,.177,-.03,0);
      part(head,new T.SphereGeometry(.034,8,6),skin,.02,-.01,side*.15);
      const hip=new T.Group(),knee=new T.Group();
      hip.position.set(0,.32,side*.11);person.add(hip);
      part(hip,new T.CylinderGeometry(.083,.068,.34,9),trousers,0,-.17,0);
      knee.position.y=-.34;hip.add(knee);
      part(knee,new T.CylinderGeometry(.068,.048,.3,9),trousers,0,-.15,0);
      part(knee,new T.SphereGeometry(.091,10,8),clothes[0],.045,-.29,0).scale.set(1.42,.65,.82);
      legs.push({hip,knee});
    }
    if(i)part(head,new T.SphereGeometry(.126,12,10),hairs[i],-.12,-.1,0).scale.set(.76,1.56,1);
    part(torso,new T.CylinderGeometry(.076,.084,.14,10),skin,0,.83,0);
    part(torso,new T.CylinderGeometry(.19,.194,.06,12),trousers,0,.32,0);
    const arms=[],forearms=[];
    part(torso,new T.CylinderGeometry(.13,.135,.043,12),clothes[0],0,.808,0);
    for(const side of [-1,1]){
      const arm=new T.Group();arm.position.set(0,.76,side*.19);torso.add(arm);
      part(arm,new T.CylinderGeometry(.069,.055,.225,9),clothes[i],0,-.09,0);
      const forearm=new T.Group();forearm.position.y=-.19;arm.add(forearm);forearms.push(forearm);
      part(forearm,new T.CylinderGeometry(.05,.035,.212,9),skin,0,-.099,0);
      part(forearm,new T.SphereGeometry(.052,8,6),skin,0,-.221,0).scale.y=1.28;
      arms.push(arm);
    }
    people.push({person,torso,head,arms,forearms,legs});
  }
  group.visible=false;return {group,people};
}

// Helm anchors in the eight-unit model frame. Enclosed bridges hide the
// seated person behind their superstructure. Detailed boats bring their own crew.
function helm(type,deck){
  if(type.jet||type.special==='standup')return [-1.17,.82,0];
  if(type.special==='waterbike')return [-1.3,.62,0];
  if(type.special==='minijet')return [-1.15,.84,.47];
  if(type.special==='hovercraft')return [-.26,.98,.44];
  const id=type.yacht??type.armed;
  if(!id)return [-1.34,.83,.49];
  if(['classic','riva','rib','launch','mini'].includes(id))return [-.65,deck+.11,.46];
  if(id==='sail')return [-2.88,deck+.1,.44];
  if(id==='marauder')return [-2.38,deck+.12,.53];
  if(id==='wally'||id==='pzero')return [-1.14,deck+.1,.46];
  if(id==='pershing')return [-.82,1.52,.43];
  if(id==='pred65')return [-1.62,1.71,.33];
  return null;
}

export function animateOnboard(crew,model,type,ship,t,dt,speed,bank,pitch,sceneScale){
    const meters=type.meters??Marinas.dataFor(type)[0];
    const seat=helm(type,model.userData.deck??.73);
    const dance=ship.disco&&speed<.2;
    const polish=ship.polish||0;
    for(const mesh of model.children){
      const m=mesh.material;
      if(!m?.isMeshPhongMaterial||!['paint','wood','metal'].includes(m.name))continue;
      m.userData.originalShine??=m.shininess;
      m.shininess=m.userData.originalShine+polish*46;
      if(m.name==='metal')m.reflectivity=.21+polish*.39;
      if(m.name==='wood'||m.name==='metal'){
        m.emissive.setHSL((t*.13+(m.name==='wood'?.5:0))%1,.86,.51);
        m.emissiveIntensity=ship.disco?.35+.14*Math.sin(t*3):0;
      }
    }
    const visit=t%58,relaxed=speed<=.30&&visit>12&&visit<23;
    crew.group.visible=!model.userData.metric;
    const helmCrew=model.getObjectByName('crew');
    if(helmCrew?.children[0])helmCrew.children[0].visible=ship.driverPresent!==false;
    for(let i=0;crew.group.visible&&i<crew.people.length;i++){
      const {person,torso,head,arms,forearms,legs}=crew.people[i],waveHand=BoatCrew.waveMotion(t,i+53);
      person.visible=i?meters>=5&&ship.deckOccupied!==false:!!seat&&ship.driverPresent!==false;
      if(!person.visible)continue;
      // A seated adult stands approximately 1.25 metres from soles to crown.
      // All hulls use eight scene units from stern to bow.
      const bodyScale=(8/meters)*1.25/1.13*(i?.94:1)/sceneScale;
      const widthScale=model.scale.z/model.scale.x;
      person.scale.set(bodyScale,bodyScale,bodyScale/widthScale);
      person.rotation.z=0;
      person.position.set(relaxed?-2.8:-1.35,.84,-.49);
      person.rotation.y=i&&relaxed?-Math.PI/2:0;
      if(type.yacht){
        const [aft,height]=model.userData.aftCrew??[-2.66,(model.userData.deck??.73)+.21];
        person.position.set(aft,height,i?-.48:.48);
      }
      if(!i)person.position.set(...seat);
      const reclining=i&&ship.anchor&&!dance&&model.userData.bow&&!['cruise','liner','ferry'].includes(type.yacht);
      if(reclining){
        person.position.set(type.yacht==='pred65'?2.24:2.56,model.userData.bow+.17*bodyScale,-.28);
        person.rotation.y=0;
        person.rotation.z=1.48;
      }
      for(const {hip,knee} of legs){
        hip.rotation.z=reclining?.13:i&&dance?.22:1.55;
        knee.rotation.z=reclining?-.2:i&&dance?-.34:-1.38;
      }
      if(i&&dance)person.position.y+=bodyScale*(.36+.035*Math.sin(t*5));
      const counterPitch=-pitch*.75+Math.sin(t*3.4+i)*(.016+.034*speed);
      const counterRoll=-model.rotation.x*.68+bank*.12+Math.sin(t*2.7+i)*.015;
      const bodyResponse=1-Math.exp(-dt*5);
      torso.rotation.z+=(counterPitch-torso.rotation.z)*bodyResponse;
      torso.rotation.x+=(counterRoll-torso.rotation.x)*bodyResponse;
      const phase=(t+17*i)%33;
      const look=T.MathUtils.smoothstep(phase,5,7)*(1-T.MathUtils.smoothstep(phase,10,12));
      const point=T.MathUtils.smoothstep(phase,18,19)*(1-T.MathUtils.smoothstep(phase,21,22));
      head.rotation.y=(i?1:-1)*look*.82+.13*Math.sin(t*.92+i);
      head.rotation.z=.034*Math.sin(t*2+i)+point*.12;
      arms[0].rotation.z=.24+point*1.38;
      arms[0].rotation.x=.22+look*.33;
      forearms[0].rotation.z=.53*(1-point);
      forearms[1].rotation.z=.68+.45*waveHand.amount;
      arms[1].rotation.z=T.MathUtils.lerp(.33,2.38+.32*waveHand.swing,waveHand.amount);
      arms[1].rotation.x=T.MathUtils.lerp(.48,.22*waveHand.swing,waveHand.amount);
      if(!i){
        for(let j=0;j<2;j++){
          arms[j].rotation.z=.88;arms[j].rotation.x=(j?1:-1)*.12;
          forearms[j].rotation.z=1.12+.05*Math.sin(t*2+j);
        }
      }else if(dance){
        torso.rotation.x=.22*Math.sin(t*5);
        arms[0].rotation.z=2.24+.52*Math.sin(t*5);
        arms[1].rotation.z=2.24+.52*Math.cos(t*5);
      }
    }
}
