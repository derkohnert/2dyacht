// All distances in this field are chart units. Only the perspective renderer converts to scene units.
const Ocean=(()=>{
  const tau=Math.PI*2;
  const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
  const smooth=n=>(n=clamp(n),n*n*(3-2*n));
  const tuning={height:1,response:1,damping:.83,breakSlope:.325,displacement:1,wakeLife:4.8};
  const cells=160,components=9,history=24;

  // Intersect five waterline stations with the collision hull, including its tapered ends.
  function hull(outline,meters,tonnes,facts={}){
    const length=Math.max(...outline.map(p=>p[0]))-Math.min(...outline.map(p=>p[0]));
    const beam=2*Math.max(...outline.map(p=>Math.abs(p[1])));
    const draft=facts.draft??meters*.07,physicalBeam=facts.beam??meters*beam/length;
    const mass=tonnes??meters*physicalBeam*draft*.44;
    const cg=length*(facts.centerOfGravity??-.055);
    const stations=[];
    for(const fraction of [-.41,-.21,0,.21,.41]){
      const x=length*fraction;
      let radius=0;
      for(let i=0;i<outline.length;i++){
        const [u,v]=outline[i],[a,b]=outline[(i+1)%outline.length];
        if((u>x)!==(a>x))radius=Math.max(radius,Math.abs(v+(b-v)*(x-u)/(a-u)));
      }
      radius=Math.max(beam*.09,radius);
      stations.push({x,r:radius*.74,w:radius*(1-.38*Math.abs(x-cg)/length)});
    }
    const inertia=clamp((mass/5)**.105*(meters/9)**.25*(draft/.7)**.12,.65,3.8);
    const volume=clamp((mass/6)**.13*(draft/.75)**.3,.46,2.4);
    return {length,beam,stations,inertia,volume,cg};
  }

  function create(profile,depthAt,energyAt,weather=null,boost=1,coast=null){
    const {length,beam,volume}=profile;
    const spectrum=new Float32Array(components*4),track=new Float32Array(history*4);
    const dispersion=new Float32Array(components*4);
    const pressure=new Float32Array(4),vessel=new Float32Array(4);
    const chart=new Uint8Array(cells*cells*2),bounds=new Float32Array(4);
    const coastChart=new Uint8Array(cells*cells*4),surf=new Float32Array(4);
    const ground={},samplePoint={},land=new Uint8Array(cells*cells);
    // Keep shelter and wave zones independent from the optical depth of the seabed.
    function terrain(x,y,out){
      if(coast)coast.sample(x,y,out);
      else {out.distance=104;out.hard=0;out.nx=out.ny=0;out.depth=depthAt(x,y);}
      // In beginner mode retain a small wash right at the edge, without
      // adding offshore swell. Explicitly disabled weather remains still.
      out.energy=clamp(Math.max(energyAt(x,y),weather?0:.055*(1-smooth(Math.abs(out.distance)/36))));
      return out;
    }
    function surfPower(g){
      const onshore=clamp(.38-.62*(g.nx*surf[0]+g.ny*surf[1]));
      return surf[3]*Math.sqrt(g.energy)*(.25+.75*onshore);
    }
    // Incoming crests turn parallel to the shore. A hard face reflects a second,
    // outward travelling wave, whereas the beach drains in a much flatter sheet.
    function breaker(x,y,g,out){
      const d=Math.max(0,g.distance),r=g.hard,power=surfPower(g);
      const phase=(x*surf[0]+y*surf[1])*.024+surf[2];
      const incoming=Math.cos(phase-d*.166),back=Math.cos(phase+d*.21);
      const reach=1-smooth((d-4)/(31-15*r));
      out.height=reach*power*(incoming+.16*(2*incoming*incoming-1)+(.13+.69*r)*back);
      const swash=1-smooth(Math.abs(d-2.8-2.4*Math.cos(phase+.6))/2.1);
      out.foam=reach*Math.sqrt(power)*(.16+1.12*smooth((incoming-.32)/.64)+.45*smooth((back-.42)/.55)+swash);
      return out;
    }
    function depth(x,y){return coast?coast.sample(x,y,ground).depth:depthAt(x,y);}
    const trail=[],wakeBounds=new Float32Array(4);
    let clock,previousSpeed=0,lastAngle,version=0,heading=0,sea=0;
    let primary=0;
    const motions=new WeakMap();
    const swell=weather?null:[
      [.56,178,5.75,.58],[.28,104,4.23,.12],[.15,71,3.66,1.43],
      [.085,43,2.84,-.63],[.042,26,2.23,.89],[.018,16,1.74,2.24]
    ];
    function prepare(time){
      let index=0,dominant=0;
      function add(amplitude,wavelength,period,direction,shift){
        const k=tau/wavelength;
        const lag=tau*.74/period;
        dispersion[index]=k;
        dispersion[index+1]=Math.cos(lag);
        dispersion[index+2]=Math.sin(lag);
        dispersion[index+3]=Math.min(1,k*22);
        spectrum[index++]=k*Math.cos(direction);
        spectrum[index++]=k*Math.sin(direction);
        spectrum[index++]=shift-time*tau/period;
        spectrum[index++]=amplitude*tuning.height;
        if(amplitude>dominant){dominant=amplitude;heading=direction;primary=index-4;}
      }
      if(weather){
        sea=weather.sea*boost;
        for(const {field,weight} of weather.layers){
          const power=field.sea*weight*boost*7.7;
          for(const w of field.waves)add(power*w.amplitude,w.wavelength,w.period,Math.atan2(w.y,w.x),0);
          add(power*.105,field.wavelength*.31,field.period*.52,field.direction-.78,1.73);
        }
      }else{
        sea=1;
        for(const [amplitude,wavelength,period,direction] of swell)add(amplitude*10,wavelength,period,direction,index*1.173);
      }
      spectrum.fill(0,index);
      const wind=weather&&Math.hypot(weather.windX,weather.windY)>.01?Math.atan2(weather.windY,weather.windX):heading;
      surf.set([Math.cos(wind),Math.sin(wind),spectrum[primary+2],sea]);
    }

    // Shallow banks retard the phase, sharpen the crest and attenuate the swell.
    function bendAt(x,y){
      return .64*Math.sin(x*.014-y*.021-clock*.33)+.45*Math.sin(x*.026+y*.009-clock*.51);
    }
    function height(x,y,g=terrain(x,y,ground)){
      const shallow=1-g.depth,bend=bendAt(x,y);
      let h=0;
      for(let i=0;i<spectrum.length;i+=4){
        const amp=spectrum[i+3];
        if(!amp)continue;
        const c=Math.cos(x*spectrum[i]+y*spectrum[i+1]+spectrum[i+2]+shallow*1.35+bend*dispersion[i+3]);
        h+=amp*(c+(.13+.12*shallow)*(2*c*c-1));
      }
      return h*g.energy*(1-.68*shallow)+(g.distance<35?breaker(x,y,g,samplePoint).height:0);
    }

    // Rebuild a small, world-aligned bathymetry tile only when the view nears its edge.
    function tile(x,y,span){
      const size=2**Math.ceil(Math.log2(Math.max(256,span*1.4)));
      const margin=(size*.86-span)/2;
      if(bounds[2]===size&&Math.abs(x-bounds[0]-size/2)<margin&&Math.abs(y-bounds[1]-size/2)<margin)return;
      const step=size/cells;
      bounds.set([Math.round(x/step)*step-size/2,Math.round(y/step)*step-size/2,size,size]);
      coast?.landMask(land,cells,bounds[0],bounds[1],step);
      for(let j=0;j<cells;j++)for(let i=0;i<cells;i++){
        const u=bounds[0]+(i+.5)*step,v=bounds[1]+(j+.5)*step,p=2*(j*cells+i);
        const g=terrain(u,v,ground);
        if(land[p/2]){
          g.distance=-Math.abs(g.distance);
          g.energy*=1-smooth(-g.distance/9);
          g.depth*=1-smooth(-g.distance/8);
        }else g.distance=Math.abs(g.distance);
        chart[p]=Math.round(255*g.depth);
        chart[p+1]=Math.round(255*clamp(g.energy));
        coastChart[p*2]=Math.round(clamp((g.distance+24)/127.5)*255);
        coastChart[p*2+1]=Math.round(g.hard*255);
        coastChart[p*2+2]=Math.round(128+127*g.nx);
        coastChart[p*2+3]=Math.round(128+127*g.ny);
      }
      version++;
    }

    function displace(boat,dt,time,speed){
      const {x,y,a}=boat,c=Math.cos(a),s=Math.sin(a);
      const yaw=dt?clamp(Math.atan2(Math.sin(a-lastAngle),Math.cos(a-lastAngle))/dt,-1,1):0;
      const surge=dt?clamp(Math.abs(speed-previousSpeed)/dt*.35):0;
      previousSpeed=speed;lastAngle=a;
      const drive=Math.abs(speed)<.012?pressure[1]||1:Math.sign(speed);
      const power=clamp(Math.abs(speed)*1.3+surge*.28)*(1-.78*(boat.lift??0));
      pressure[0]+=(power-pressure[0])*(1-Math.exp(-dt*5));
      pressure[1]=drive;
      pressure[2]+=(yaw-pressure[2])*(1-Math.exp(-dt*4));
      pressure[3]=volume*tuning.displacement;
      vessel.set([x,y,c,s]);
      const tail=length*.41*drive;
      const point={x:x-c*tail,y:y-s*tail,time,power:pressure[0],drive};
      while(trail.length&&time-trail.at(-1).time>tuning.wakeLife)trail.pop();
      const last=trail[0];
      if(last&&Math.hypot(last.x-x,last.y-y)>length*2)trail.length=0;
      if(point.power>.016&&(!trail.length||time-last.time>.21||Math.hypot(point.x-last.x,point.y-last.y)>length*.45)){
        trail.unshift(point);
        if(trail.length>=history)trail.pop();
      }
      track.fill(0);
      wakeBounds.fill(0);
      if(!trail.length)return;
      for(let i=0;i<=trail.length;i++){
        const p=i?trail[i-1]:point,age=(time-p.time)/tuning.wakeLife;
        const drift=age*length*.16;
        track[4*i]=p.x-x+drift*Math.cos(heading);
        track[4*i+1]=p.y-y+drift*Math.sin(heading);
        track[4*i+2]=age;
        const radius=beam*(.52+age)+age*length*2.35+beam*.65;
        wakeBounds[0]=Math.min(wakeBounds[0],track[4*i]-radius);
        wakeBounds[1]=Math.min(wakeBounds[1],track[4*i+1]-radius);
        wakeBounds[2]=Math.max(wakeBounds[2],track[4*i]+radius);
        wakeBounds[3]=Math.max(wakeBounds[3],track[4*i+1]+radius);
        const separate=i>0&&p.drive!==(i===1?point:trail[i-2]).drive;
        track[4*i+3]=p.power*(1-age)**2*(separate?-1:1);
      }
    }

    // Sample the released pressure ridge for nearby hulls that cross our wake.
    // The leading boat already has its own trim and must not lift itself on its bow wave.
    function disturbedHeight(x,y){
      const dx=x-vessel[0],dy=y-vessel[1];
      let lip=0,wash=0;
      for(let i=4;i<track.length;i+=4){
        if(track[i+3]===0)break;
        if(track[i+3]<0)continue;
        const sx=track[i]-track[i-4],sy=track[i+1]-track[i-3];
        const u=dx-track[i-4],v=dy-track[i-3];
        const f=clamp((sx*u+sy*v)/Math.max(.001,sx*sx+sy*sy));
        const rx=u-f*sx,ry=v-f*sy;
        if(rx*rx+ry*ry>9*length*length)continue;
        const distance=Math.hypot(rx,ry);
        const age=(1-f)*track[i-2]+f*track[i+2];
        const power=(1-f)*Math.abs(track[i-1])+f*track[i+3];
        const width=beam*(.52+age)+age*length*.4;
        const ridge=(distance-width-age*length*1.32)/(.21*beam+age*length*.24);
        lip=Math.max(lip,power*Math.exp(-ridge*ridge));
        wash=Math.max(wash,power*(1-smooth((distance/width-.14)/1.16)));
      }
      return height(x,y)+(lip*.66-wash*.17)*Math.min(length*.022,2.1)*pressure[3]*(1+.28*(1-smooth((depth(x,y)-.06)/.49)));
    }

    // Ballistic drops are generated only for visible edges. Both cameras use the
    // same seeds, crest clock and released stern pressure, with a fixed work cap.
    function spray(view,quality,emit){
      if(!coast||quality>=4)return;
      const limit=[850,510,260,100][quality],stride=[5,7,10,16][quality];
      let total=0;
      for(const e of coast.edges){
        if(Math.max(e.x,e.x+e.dx)<view.x-12||Math.min(e.x,e.x+e.dx)>view.x+view.width+12||
           Math.max(e.y,e.y+e.dy)<view.y-12||Math.min(e.y,e.y+e.dy)>view.y+view.height+12)continue;
        const count=Math.ceil(e.len/stride);
        for(let i=0;i<count;i++){
          const f=(i+.5)/count,x=e.x+f*e.dx,y=e.y+f*e.dy;
          const seed=x*.39+y*.73,phase=(x*surf[0]+y*surf[1])*.024+surf[2];
          const energy=Math.max(weather?0:.055,clamp(energyAt(x,y))),direct=surfPower({nx:e.nx,ny:e.ny,energy});
          const wake=track[7]&&x-vessel[0]>=wakeBounds[0]&&y-vessel[1]>=wakeBounds[1]&&
            x-vessel[0]<=wakeBounds[2]&&y-vessel[1]<=wakeBounds[3]?
            Math.max(0,disturbedHeight(x,y)-height(x,y)):0;
          const strike=(direct*smooth((Math.cos(phase+.42)-.39)/.6)+wake)*(.36+e.hard);
          if(strike<.035)continue;
          for(let j=0;j<4-quality;j++){
            const age=clock*1.52+seed+j*.314,a=age-Math.floor(age);
            const arc=4*a*(1-a),s=Math.sqrt(strike),spread=1+a*s*(3+j*2);
            const drift=a*a*s*3,scatter=Math.sin(seed*17+j*1.5)*3;
            emit(x+e.nx*spread+surf[0]*drift-e.ny*scatter,y+e.ny*spread+surf[1]*drift+e.nx*scatter,
              arc*s*(3+j*1.9+2*e.hard),arc*clamp(.24+s));
            if(++total>=limit)return;
          }
        }
      }
    }
    function step(boat,time,topSpeed){
      const dt=clock===undefined?0:time-clock;
      if(clock===time)return;
      const reset=clock===undefined||dt<0||dt>.5||Math.hypot(boat.x-vessel[0],boat.y-vessel[1])>length*2;
      clock=time;
      prepare(time);
      if(reset){trail.length=0;pressure.fill(0);motions.delete(boat);}
      const speed=boat.v/topSpeed;
      floatHull(boat,profile,speed);
      displace(boat,reset?0:dt,time,speed);
    }

    function follow(boat,type){
      let shape=motions.get(boat)?.shape;
      if(!shape){
        const model=boat.speedboat??type;
        const [meters,,,mass]=Marinas.dataFor(model);
        shape=hull(Marinas.hullFor(type),meters,mass,Marinas.detailedFacts(model));
      }
      const near=trail.length&&Math.hypot(boat.x-vessel[0],boat.y-vessel[1])<length*15;
      floatHull(boat,shape,(boat.speed??0)/180,near?disturbedHeight:height);
    }

    function floatHull(boat,shape,speed,sample=height){
      const {length,stations,volume,inertia,cg}=shape;
      const state=motions.get(boat)??{shape};
      const dt=clock-state.time;
      if(dt===0)return;
      const reset=state.time===undefined||dt<0||dt>.5;
      let {heave,pitch,roll,vh,vp,vr,lastBow}=state;
      const {x,y,a}=boat,c=Math.cos(a),s=Math.sin(a);
      const contact=1-.92*clamp(boat.lift??0);
      const rough=clamp(sea*energyAt(x,y)*depth(x,y))*contact;
      // Weighted plane fit gives independent fore/aft and port/starboard restoring moments.
      let area=0,mx=0,mxx=0,mh=0,mxh=0,myh=0,myy=0,bow=0;
      for(const station of stations){
        const {x:along,r,w}=station,u=x+c*along,v=y+s*along;
        const port=sample(u+s*r,v-c*r),starboard=sample(u-s*r,v+c*r);
        const h=(port+starboard+sample(u,v)*2)*.25;
        area+=w;mx+=w*along;mxx+=w*along*along;
        mh+=w*h;mxh+=w*h*along;myh+=w*(port-starboard)*r*.5;myy+=w*r*r;
        bow=h;
      }
      const slope=(mxh-mx*mh/area)/(mxx-mx*mx/area);
      const plane=smooth((Math.abs(speed)-.22)/.68);
      const targetPitch=clamp(Math.atan(slope)*contact*(1-.56*plane),-.34,.34);
      const targetRoll=clamp(Math.atan(myh/myy)*contact*(1-.64*plane),-.46,.46);
      const targetH=((mh-mx*slope)/area+cg*(slope-targetPitch))*(1-.26*plane)*contact;
      const rate=tuning.response*11/Math.sqrt(inertia);
      if(reset){
        heave=targetH;roll=targetRoll;pitch=targetPitch;vh=vp=vr=0;
        lastBow=bow;
      }else{
        const steps=Math.ceil(dt*100),h=dt/steps;
        for(let i=0;i<steps;i++){
          const angular=rate/Math.sqrt(inertia);
          vh+=h*rate*((targetH-heave)*rate-2*tuning.damping*vh);
          vp+=h*angular*((targetPitch-pitch)*angular-2*tuning.damping*vp);
          vr+=h*angular*((targetRoll-roll)*angular-2*tuning.damping*vr);
          heave+=vh*h;pitch+=vp*h;roll+=vr*h;
        }
      }
      const slam=dt>0?clamp(((bow-lastBow)/dt-vh-length*.41*vp)/Math.max(14,length*.62)-.075):0;
      Object.assign(state,{time:clock,heave,pitch,roll,vh,vp,vr,lastBow:bow});
      motions.set(boat,state);
      boat.waterImpact=reset?0:Math.max(slam*contact,(boat.waterImpact??0)*Math.exp(-dt*5));
      boat.wakePower=clamp(volume,.6,1.35);
      boat.heaveRatio=clamp(heave/length,-.11,.11);
      boat.weatherPitch=pitch;boat.weatherRoll=roll;boat.weatherHeave=heave;
      boat.weatherExposure=depthAt(x,y);boat.weatherRough=rough;
      boat.weatherHeadSea=rough*(.55-.45*Math.cos(a-heading));
      boat.weatherPhase=x*spectrum[primary]+y*spectrum[primary+1]+spectrum[primary+2]
        +(1-depth(x,y))*1.35+bendAt(x,y)*dispersion[primary+3];
    }
    return {step,follow,height,tile,profile,spectrum,dispersion,track,pressure,vessel,chart,bounds,coast,coastChart,depth,surf,spray,breaker,terrain,wakeBounds,
      get version(){return version;},get clock(){return clock;},get heading(){return heading;}};
  }
  // Both renderers use these chart-space coefficients, including the CPU sampler's crest harmonic.
  const shader=`
    uniform sampler2D bathymetry, coastMap;
    uniform vec4 surf,wakeBounds;
    vec4 coastAt(vec2 uv){
      vec4 c=texture2D(coastMap,uv);
      c.r=max(0.,c.r*127.5-24.);
      c.ba=(c.ba*255.-128.)/127.;
      return c;
    }
    // Same phases and damping as breaker() on the CPU. The normal derivative
    // produces the steep leading face and the reversed slope after impact.
    vec4 shoreWave(vec2 p,vec4 c,float energy){
      float d=c.r,r=c.g;
      vec2 n=c.ba;
      float power=surf.w*sqrt(energy)*(.25+.75*clamp(.38-.62*dot(n,surf.xy),0.,1.));
      float phase=dot(p,surf.xy)*.024+surf.z;
      vec2 angles=phase+vec2(-.166,.21)*d;
      vec2 waves=cos(angles),deriv=-sin(angles);
      float reach=1.-smoothstep(4.,35.-15.*r,d);
      float h=waves.x+.16*(2.*waves.x*waves.x-1.)+(.13+.69*r)*waves.y;
      float swash=1.-smoothstep(0.,2.1,abs(d-2.8-2.4*cos(phase+.6)));
      float foam=.16+1.12*smoothstep(.32,.96,waves.x)+.45*smoothstep(.42,.97,waves.y)+swash;
      vec2 slope=deriv.x*(1.+.64*waves.x)*(.024*surf.xy-.166*n)+(.13+.69*r)*deriv.y*(.024*surf.xy+.21*n);
      return reach*vec4(power*h,power*slope,sqrt(power)*foam);
    }
    uniform vec4 dispersion[${components}];
    uniform vec4 bands[${components}], wakePath[${history}], chartRect, vessel, pressure, hullSize;
    // height, surface gradient and amount of aerated water
    vec4 swellSample(vec2 p, float footprint, out float depth){
      vec2 uv=(p-chartRect.xy)/chartRect.zw;
      float border=smoothstep(.42,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
      vec2 terrain=texture2D(bathymetry,uv).rg;
      terrain.x=mix(terrain.x,1.,border);
      depth=terrain.x;
      float shallow=1.-depth, power=terrain.y*(1.-.68*shallow);
      vec2 group=vec2(dot(p,vec2(.014,-.021)),dot(p,vec2(.026,.009)))-t*vec2(.33,.51);
      float bend=dot(sin(group),vec2(.64,.45));
      vec2 bendSlope=.64*cos(group.x)*vec2(.014,-.021)+.45*cos(group.y)*vec2(.026,.009);
      float harmonic=.13+.12*shallow;
      vec2 slope=vec2(0.);
      float h=0., crest=0., trailing=0.;
      for(int i=0;i<${components};i++){
        vec4 band=bands[i];
        if(band.w==0.)continue;
        vec4 shape=dispersion[i];
        float k=shape.x;
        float amplitude=band.w*power*(1.-smoothstep(1.1,3.8,footprint*k));
        float phase=dot(p,band.xy)+band.z+shallow*1.35+bend*shape.w;
        float c=cos(phase), s=sin(phase);
        h+=amplitude*(c+harmonic*(2.*c*c-1.));
        slope-=amplitude*(band.xy+bendSlope*shape.w)*s*(1.+4.*harmonic*c);
        crest+=amplitude*k*(c+.24*s);
        // A broken cap lingers behind the moving front as the shorter ripples pass it.
        trailing+=amplitude*k*(c*shape.y-s*shape.z);
      }
      float limit=hullSize.z/(1.+.65*shallow);
      float breaker=smoothstep(limit,limit+.25,crest)+.32*smoothstep(limit,limit+.22,trailing);
      vec4 result=vec4(h,slope,breaker);
      if(border<1.){
        vec4 c=coastAt(uv);
        if(c.r<35.)result+=shoreWave(p,c,terrain.y)*(1.-border)*(1.-smoothstep(7.,28.,footprint));
      }
      return result;
    }
    vec4 oceanSample(vec2 p, float footprint, out float depth){
      vec4 swell=swellSample(p,footprint,depth);
      vec2 slope=swell.yz;
      vec2 delta=p-vessel.xy;
      float L=hullSize.x, B=hullSize.y;
      float along=dot(delta,vessel.zw)*pressure.y;
      float across=dot(delta,vec2(-vessel.w,vessel.z));
      float aft=.48*L-along;
      float foam=0., displaced=0.;
      if(aft>-.12*L && aft<2.1*L && abs(across)<1.6*L){
        float turn=pressure.z*sign(across)*pressure.y;
        float width=B*(.52+.22*turn)*smoothstep(-.09,.38,aft/L)+max(aft-.32*L,0.)*.29;
        float d=(abs(across)-width)/(.17*B+.045*max(aft,0.));
        float envelope=smoothstep(-.12,.06,aft/L)*(1.-smoothstep(.42,2.1,aft/L));
        float ridge=exp(-d*d);
        float strength=envelope*pressure.x*(1.+.32*turn);
        displaced=strength*(ridge-.46*exp(-pow(abs(d-1.65),2.)));
        slope-=vec2(-vessel.w,vessel.z)*sign(across)*strength*ridge*d*.44*pressure.w;
        foam=ridge*(strength+hullSize.w*.8*envelope);
      }
      // The sampled stern path persists through braking and follows turns and reverse travel.
      if(wakePath[1].w!=0. && all(greaterThanEqual(delta,wakeBounds.xy)) && all(lessThanEqual(delta,wakeBounds.zw))){
        float lip=0.,wash=0.;
        for(int i=1;i<${history};i++){
          vec4 a=wakePath[i-1], b=wakePath[i];
          if(b.w==0.)break;
          if(b.w<0.)continue;
          a.w=abs(a.w);
          vec2 segment=b.xy-a.xy;
          float u=clamp(dot(delta-a.xy,segment)/max(.001,dot(segment,segment)),0.,1.);
          vec4 pt=mix(a,b,u);
          vec2 offsetFromTrail=delta-pt.xy;
          if(dot(offsetFromTrail,offsetFromTrail)>L*L*9.)continue;
          float d=length(offsetFromTrail);
          float width=B*(.52+pt.z)+pt.z*L*.4;
          float ridge=(d-width-pt.z*L*1.32)/(.21*B+pt.z*L*.24);
          lip=max(lip,pt.w*exp(-ridge*ridge));
          wash=max(wash,pt.w*(1.-smoothstep(.14,1.3,d/width)));
        }
        foam=max(foam,max(lip*.58,wash));
        displaced+=lip*.66-wash*.17;
      }
      // Wake shoaling amplifies the ridge and releases white water over a shelf.
      float impact=1.-smoothstep(.06,.55,depth);
      float h=swell.x+displaced*min(L*.022,2.1)*pressure.w*(1.+.28*impact);
      foam*=1.+.78*impact;
      return vec4(h,slope,max(swell.w,foam*sqrt(pressure.w)));
    }
  `;
  // Depth-dependent absorption and a refracted, chart-locked bottom. All colors
  // are display RGB, matching the game's existing water passes.
  const seabed=`
    vec3 seabedColor(vec3 deep,vec2 bed,float depth,float optical,float grain,float patchNoise){
      float ripple=sin(dot(bed,vec2(.61,.24))+patchNoise*5.);
      float stone=smoothstep(.57,.78,patchNoise+.23*(grain-.5));
      vec3 bottom=mix(vec3(.94,.83,.57),vec3(.22,.38,.32),stone);
      bottom*=.79+.31*grain+.07*ripple;
      float caustic=abs(sin(bed.x*.28+t*.86+patchNoise*3.)+cos(bed.y*.35-t*.63+grain*.9));
      bottom+=.32*(1.-smoothstep(.015,.17,caustic));
      vec3 turquoise=vec3(.032,.72,.69);
      vec3 water=mix(turquoise,deep,smoothstep(.06,.98,optical));
      return mix(water,bottom*vec3(.68,1.,1.),.79*exp(-optical*4.8)*(1.-depth));
    }
  `;
  return {create,hull,tuning,cells,components,history,shader,seabed};
})();
