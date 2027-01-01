import * as T from 'three';

// Loft the back and belly along the same stations as the overhead illustration.
// One morph target bends the tail, laterally in fish and vertically in cetaceans.
function animalGeometry(kind){
  const s=SeaLife.species[kind],vertices=[],colors=[],faces=[],uv=[];
  const sides=24,back=new T.Color(s.back),flank=new T.Color(s.flank),belly=new T.Color('#d5e0dc');
  function vertex(x,y,z,color){
    vertices.push(x,y,z);colors.push(color.r,color.g,color.b);uv.push((x+50)/100,.5+Math.atan2(y,z)/(2*Math.PI));return vertices.length/3-1;
  }
  const whale=s.length>70,hump=kind==='humpback';
  const radius=x=>{
    const f=(x+50)*.16,i=Math.floor(f);
    return T.MathUtils.lerp(s.widths[i],s.widths[Math.min(16,i+1)],f-i);
  };
  const top=whale?48:32;
  for(let i=0;i<=top;i++){
    const x=i*100/top-50,r=radius(x);
    for(let j=0;j<sides;j++){
      const angle=Math.PI*2*j/sides,k=Math.sin(angle);
      const color=flank.clone().lerp(k<0?belly:back,Math.min(1,Math.abs(k)*1.6));
      const mottling=.87+.1*Math.sin(x*.29+j*1.3)+.04*Math.sin(x*.84-j*2.6);
      color.multiplyScalar(mottling);
      if(whale&&x>2&&k<-.1)color.lerp(belly,.48);
      if(whale&&x>17&&Math.abs(k)<.15)color.lerp(back,.84);
      const a=vertex(x,r*k*(s.tail?.98:1.32),r*Math.cos(angle),color);
      if(!i)continue;
      const b=j===sides-1?a-j:a+1;
      faces.push(a-sides,a,b,b,b-sides,a-sides);
    }
  }
  // Lay the eyes, throat pleats and small bumps directly on the loft.
  function skin(x,theta,height,color){
    const r=radius(x)+height;
    return vertex(x,r*Math.sin(theta)*(s.tail?.98:1.32),r*Math.cos(theta),color);
  }
  function mark(x,theta,w,h,color){
    const mid=skin(x,theta,.26,color);
    for(let i=0;i<=9;i++){
      const a=i/9*Math.PI*2;
      const edge=skin(x+Math.cos(a)*w,theta+h*Math.sin(a),.13,color);
      if(i)faces.push(mid,edge-1,edge);
    }
  }
  const dark=new T.Color('#081a25');
  for(const side of [0,Math.PI]){
    const eye=whale?24:kind==='swordfish'?13:kind==='dolphin'?30:36;
    mark(eye,side,.88,.12,dark);
    if(hump){
      for(let j=0;j<20;j++){
        const x=28+19*((j*13)%21)/21;
        mark(x,side+Math.sign(1-side)*(.2+(j%5)*.24),.32+(j%3)*.17,.059,flank);
      }
    }
  }
  if(whale)for(let j=-9;j<=9;j++){
    const color=new T.Color('#798b94');
    for(let i=0;i<=18;i++){
      const x=-5+i*2.9,angle=-Math.PI*.5+j*(.14-.06*(i/18)**4);
      const a=skin(x,angle,.115,color);
      skin(x,angle+.032,.115,color);
      if(i)faces.push(a-2,a-1,a,a,a-1,a+1);
    }
  }
  function fin(points,color){
    const first=vertices.length/3;
    for(const p of points)vertex(...p,color);
    for(let i=2;i<points.length;i++)faces.push(first,first+i-1,first+i);
  }
  const x=s.length>70?-15:0,h=s.length>70?12:kind==='shark'?23:17;
  fin([[x+7,6,0],[x+2,h-4,0],[x-5,h,0],[x-3,11,0],[x-9,6,0]],back);
  for(const d of [-1,1]){
    if(hump){
      for(let j=0;j<=16;j++){
        const u=j/16,z=d*(7+24*u),x=11-22*u*u,y=-2-6*Math.sin(u*2);
        const w=(3.3+2*Math.sin(u*3.3))*(1-u**4);
        const a=vertex(x-w,y,z,flank);
        vertex(x+w+.31*Math.sin(j*4),y+.24,z,belly);
        if(j)faces.push(a-2,a-1,a,a,a-1,a+1);
      }
    }else fin([[16,0,4*d],[10,-4,d*s.fin*.75],[12-s.fin,-7,d*s.fin],[3,-3,d*7]],back);
    if(s.tail)fin([[-40,0,0],[-41,0,d*s.tail*.55],[-49,1,d*s.tail],[-47,0,d*s.tail*.45],[-49,0,0]],back);
    else fin([[-36,0,0],[-43,9*d,0],[-52,17*d,0],[-46,5*d,0],[-44,0,0]],back);
  }
  const flex=vertices.slice();
  for(let i=0;i<vertices.length;i+=3){
    const u=Math.max(0,(-vertices[i]-12)/38);
    flex[i+(s.tail?1:2)]+=u*u*10;
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.morphAttributes.position=[new T.Float32BufferAttribute(flex,3)];
  g.setIndex(faces);g.computeVertexNormals();
  return g;
}

function skinTexture(){
  const pixels=new Uint8Array(128*128*4);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const noise=Math.sin(x*92.74+y*19.2)*.5+.5;
    const ripple=.5+.5*Math.sin(x*.32+Math.cos(y*.25)*1.5);
    const grain=198+noise*31+ripple*24;
    pixels.set([grain,grain,grain,255],4*(x+y*128));
  }
  const map=new T.DataTexture(pixels,128,128);
  map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.wrapT=T.RepeatWrapping;map.needsUpdate=true;
  return map;
}

export function marineScene(scene,uniforms){
  const chart=document.createElement('canvas');chart.width=chart.height=512;
  const c=chart.getContext('2d'),texture=new T.CanvasTexture(chart);
  texture.flipY=false;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
  uniforms.lifeMap={value:texture};
  const origin=new T.Vector3();
  uniforms.lifeOrigin={value:origin};
  const animals=[],shapes=new Map(),boxes=[],skin=skinTexture();
  const splash=new T.BufferGeometry(),drops=new T.BufferAttribute(new Float32Array(512*3),3);
  splash.setAttribute('position',drops);
  const spray=new T.Points(splash,new T.PointsMaterial({color:0xe6fcff,size:.065,transparent:true,opacity:.75,depthWrite:false}));
  spray.frustumCulled=false;scene.add(spray);
  let lidMaterial,lastTime=-1,previous;
  function crates(run,ship,scale,t){
    if(run.weatherCrates?.length&&!lidMaterial){
      const map=new T.CanvasTexture(run.crateLid);
      map.colorSpace=T.SRGBColorSpace;
      lidMaterial=new T.MeshLambertMaterial({map,emissive:0x101010});
    }
    for(const box of boxes)box.visible=false;
    for(const [i,b] of (run.weatherCrates??[]).entries()){
      if(!boxes[i]){
        boxes[i]=new T.Mesh(new T.BoxGeometry(25,21,25),lidMaterial);
        scene.add(boxes[i]);
      }
      const box=boxes[i];
      box.visible=true;box.scale.setScalar(scale);
      box.position.set((b.x-ship.x)*scale,(run.water.height(b.x,b.y)+8)*scale,(b.y-ship.y)*scale);
      box.rotation.set(.08*Math.sin(t*2+b.y),-.1*Math.sin(t*1.5+b.x),.06*Math.cos(t+b.x));
    }
  }
  return (run,ship,scale,quality,darkness)=>{
    const t=run.faunaTime??0,span=840;
    crates(run,ship,scale,t);
    let used=0,count=0;
    for(const mesh of animals)mesh.visible=false;
    spray.visible=false;
    if(quality>2||darkness>.52){
      origin.z=0;lastTime=-1;return;
    }
    function surface(b){
      if(used>=10)return;
      const {x,y,length,kind,motion:m,alpha}=b;
      const dx=(x-ship.x)*scale,dz=(y-ship.y)*scale;
      const distance=Math.hypot(dx,dz);
      if(distance>92)return;
      if(!shapes.has(kind))shapes.set(kind,animalGeometry(kind));
      if(!animals[used]){
        const mat=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,map:skin,bumpMap:skin,bumpScale:.043,transparent:true,shininess:38,specular:0x405e6b});
        const mesh=new T.Mesh(shapes.get(kind),mat);animals.push(mesh);scene.add(mesh);
      }
      const mesh=animals[used++];
      mesh.geometry=shapes.get(kind);mesh.visible=true;
      mesh.morphTargetInfluences[0]=Math.sin(b.beat)*.62;
      mesh.scale.setScalar(length*scale/100);
      mesh.material.opacity=alpha*(1-T.MathUtils.smoothstep(distance,65,92));
      const h=run.water.height(x,y)*scale*(1-T.MathUtils.smoothstep(distance,54,114));
      mesh.position.set(dx,h+length*scale*(m.rise-.049-.79*m.depth),dz);
      mesh.rotation.set(m.arc*(kind==='humpback'?1.26:.55),-b.a,m.pitch,'YZX');
      if(kind==='humpback'&&m.arc){
        const trail=-.4*length*Math.cos(m.pitch);
        for(let i=0;i<42&&count<drops.count;i++){
          const r=length*scale*((i%13)*.014+.03);
          drops.setXYZ(count++,dx+scale*Math.cos(b.a)*trail+r*Math.sin(i*2.4),
            h+m.arc*r*(.6+.5*Math.sin(i*4+t*14)),dz+scale*Math.sin(b.a)*trail+r*Math.cos(i*2.4));
        }
      }
      const blow=length>70&&!m.jump;
      const age=m.age-2-(m.jump&&m.u>=1?m.duration:0);
      if((m.jump||blow)&&age>0&&age<(blow?1.7:.79)){
        const p=age/(blow?1.7:.79);
        const along=blow?.27*length:-age*b.velocity;
        for(let i=0;i<(quality?14:32)&&count<drops.count;i++){
          const r=p*length*(blow?.09:.31)*(i%7+4)/10;
          const lift=4*p*(1-p)*length*(.06+i%11*.012)*(blow?1.8:1);
          drops.setXYZ(count++,dx+scale*(Math.cos(b.a)*along+Math.sin(i*2.4)*r),h+lift*scale,dz+scale*(Math.sin(b.a)*along+Math.cos(i*2.4)*r));
        }
      }
    }
    const view={x:ship.x-span/2,y:ship.y-span/2,width:span,height:span};
    // Keep the underwater image fixed to chart coordinates between texture updates.
    if(run!==previous||t<lastTime||t-lastTime>=1/(quality?10:18)||Math.hypot(ship.x-origin.x,ship.y-origin.y)>80){
      lastTime=t;previous=run;
      origin.set(ship.x,ship.y,1/span);
      c.resetTransform();c.clearRect(0,0,512,512);c.scale(512/span,512/span);c.translate(-view.x,-view.y);
      SeaLife.draw(c,view,t,run.openSea,run.water,ship,quality,null,surface);
      texture.needsUpdate=true;
    }else if(run.openSea){
      SeaLife.visit(view,t,true,run.water,ship,quality,null,b=>{if(b.motion.depth<.18)surface(b);});
    }
    spray.visible=count>0;
    if(count){drops.needsUpdate=true;splash.setDrawRange(0,count);}
  };
}
