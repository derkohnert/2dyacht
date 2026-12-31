const MallorcaWeather=(()=>{
  const tau=Math.PI*2;
  const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
  const smooth=n=>(n=clamp(n),n*n*(3-2*n));
  const profiles={
    sunny:{name:'Sonnig',wind:5,sea:.15,cloud:.02,wavelength:56,period:2.9},
    golden:{name:'Goldener Sonnenschein',wind:2,sea:.06,cloud:0,sunshine:1,wavelength:52,period:3.4},
    cloudy:{name:'Bewölkt',wind:11,sea:.32,cloud:.15,wavelength:74,period:3.5},
    windy:{name:'Windig',wind:22,sea:.65,cloud:.20,wavelength:102,period:4.2},
    strong:{name:'Starkwind',wind:34,sea:.98,cloud:.32,wavelength:138,period:5.1},
    rain:{name:'Regen',wind:15,sea:.45,cloud:.31,rain:.72,wavelength:86,period:3.8},
    fog:{name:'Nebel',wind:4,sea:.18,cloud:.18,fog:.90,wavelength:60,period:3.1},
    storm:{name:'Gewitter',wind:38,sea:1,cloud:.43,rain:1,thunder:1,wavelength:150,period:5.4},
    off:{name:'Wetter aus',wind:0,sea:0,cloud:0,wavelength:56,period:3}
  };
  const types=Object.keys(profiles).filter(id=>id!=='off');
  const qualityNames=['Hoch','Ausgewogen','Niedrig','Sehr niedrig','Minimal'];
  const manualQuality={high:0,balanced:1,low:2,minimal:4};
  const waveDetails=[
    {spacing:1,lines:16,segments:14,secondary:true},
    {spacing:2,lines:13,segments:11,secondary:true},
    {spacing:3,lines:10,segments:8,secondary:false},
    {spacing:4,lines:7,segments:6,secondary:false},
    {spacing:5,lines:5,segments:5,secondary:false}
  ];
  const successors={sunny:['golden','cloudy','cloudy','windy','fog'],golden:['sunny','sunny','cloudy'],cloudy:['golden','sunny','sunny','windy','rain','fog'],
    windy:['cloudy','rain','strong','storm'],strong:['windy','cloudy','storm'],rain:['cloudy','rain','storm'],fog:['sunny','cloudy'],storm:['rain','windy','strong']};

  // Sample the coastline once, then interpolate four grid cells at the boat or a crest.
  function createExposure(width,height,shorelines,ports){
    const spacing=96,columns=Math.ceil(width/spacing)+1,rows=Math.ceil(height/spacing)+1;
    const values=new Float32Array(columns*rows),edges=[];
    for(const poly of shorelines){
      for(let i=0;i<poly.length;i++){
        const [x,y]=poly[i],[endX,endY]=poly[(i+1)%poly.length];
        const dx=endX-x,dy=endY-y;
        edges.push({x,y,dx,dy,lengthSquared:dx*dx+dy*dy||1});
      }
    }
    for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
      const x=col*spacing,y=row*spacing;
      let shoreSquared=440**2,portSquared=310**2;
      for(const edge of edges){
        const dx=x-edge.x,dy=y-edge.y;
        const t=clamp((dx*edge.dx+dy*edge.dy)/edge.lengthSquared);
        shoreSquared=Math.min(shoreSquared,(dx-t*edge.dx)**2+(dy-t*edge.dy)**2);
      }
      for(const port of ports)portSquared=Math.min(portSquared,(x-port.x)**2+(y-port.y)**2);
      const coast=.36+.64*smooth((Math.sqrt(shoreSquared)-30)/400);
      const harbor=.16+.84*smooth((Math.sqrt(portSquared)-45)/245);
      values[row*columns+col]=coast*harbor;
    }
    return (x,y)=>{
      const u=clamp(x/spacing,0,columns-1),v=clamp(y/spacing,0,rows-1);
      const i=Math.min(columns-2,Math.floor(u)),j=Math.min(rows-2,Math.floor(v));
      const a=u-i,b=v-j,index=j*columns+i;
      return (values[index]*(1-a)+values[index+1]*a)*(1-b)
        +(values[index+columns]*(1-a)+values[index+columns+1]*a)*b;
    };
  }

  // Weather detail can fall before the game's general resolution has to change.
  function createQuality(mode='auto'){
    let setting='auto',level=0,lowSamples=0,highSamples=0;
    function resetMeasurements(){lowSamples=highSamples=0;}
    function setMode(value){
      setting=value==='auto'||Object.hasOwn(manualQuality,value)?value:'auto';
      level=manualQuality[setting]??0;
      resetMeasurements();
    }
    function sample(fps,active=true){
      if(setting!=='auto'||!active||!Number.isFinite(fps)){resetMeasurements();return false;}
      const previous=level;
      if(fps<42){
        highSamples=0;lowSamples++;
        if(fps<28||lowSamples>=2){level=Math.min(4,level+(fps<17?2:1));lowSamples=0;}
      }else if(fps>=52){
        lowSamples=0;highSamples++;
        if(highSamples>=8){level=Math.max(0,level-1);highSamples=0;}
      }else resetMeasurements();
      return level!==previous;
    }
    setMode(mode);
    return {setMode,sample,resetMeasurements,reset:()=>setMode(setting),
      get mode(){return setting;},get level(){return level;},
      effective:globalLevel=>Math.max(level,Math.round(clamp(globalLevel??0,0,4)))};
  }

  function waveDetail(quality){
    return waveDetails[Math.round(clamp(quality,0,4))];
  }

  function makeField(id,direction){
    const p=profiles[id];
    return {id,direction,...p,windX:p.wind*Math.cos(direction),windY:p.wind*Math.sin(direction),waves:[
      {x:Math.cos(direction),y:Math.sin(direction),wavelength:p.wavelength,period:p.period,amplitude:.72},
      {x:Math.cos(direction+.89),y:Math.sin(direction+.89),wavelength:p.wavelength*.62,period:p.period*.72,amplitude:.28}
    ]};
  }
  function phase(wave,x,y,time){return tau*((x*wave.x+y*wave.y)/wave.wavelength-time/wave.period);}

  function create(mode='auto',random=Math.random,allowed=types,welcomeSeconds=0,startWeather='normal'){
    let enabled=types.filter(id=>allowed.includes(id));
    let welcomeRemaining=Math.max(0,Number(welcomeSeconds)||0);
    const initial=startWeather==='off'?'off':enabled.includes(startWeather)?startWeather:welcomeRemaining>0?'sunny':mode==='off'?'off':enabled.includes(mode)?mode:enabled.includes('sunny')?'sunny':enabled[0]??'off';
    const state={mode:mode==='off'||enabled.includes(mode)?mode:'auto',time:0,id:initial,cloud:0,sea:0,windX:0,windY:0,rain:0,fog:0,thunder:0,sunshine:0,flash:0,thunderPending:false,
      layers:[{field:makeField(initial,random()*tau),weight:1}],transition:null,nextAt:100+random()*70};
    let nextLightning=0,thunderAt=Infinity,crateUntil=null;
    let startupUntil=startWeather!=='normal'&&initial!==state.mode&&state.mode!=='auto'?state.nextAt:null;
    Object.defineProperty(state,'welcomeRemaining',{get:()=>welcomeRemaining});
    state.limitWelcome=remaining=>{
      if(welcomeRemaining<=0||!Number.isFinite(remaining)||remaining>=welcomeRemaining)return;
      welcomeRemaining=Math.max(0,remaining);
      if(welcomeRemaining===0)state.setMode(state.mode);
    };

    function summarize(){
      let best=-1;
      state.cloud=state.sea=state.windX=state.windY=state.rain=state.fog=state.thunder=state.sunshine=0;
      for(const {field,weight} of state.layers){
        state.cloud+=weight*field.cloud;state.sea+=weight*field.sea;
        state.windX+=weight*field.windX;state.windY+=weight*field.windY;
        state.sunshine+=weight*(field.sunshine??0);state.rain+=weight*(field.rain??0);state.fog+=weight*(field.fog??0);state.thunder+=weight*(field.thunder??0);
        if(weight>best){best=weight;state.id=field.id;}
      }
    }
    function change(id,duration=22){
      const current=state.layers.reduce((a,b)=>a.weight>b.weight?a:b);
      if(!state.transition&&current.field.id===id)return;
      // Retain the strongest two previous fields if the user changes a setting mid-fade.
      const layers=state.layers.filter(layer=>layer.weight>.001).sort((a,b)=>b.weight-a.weight).slice(0,2);
      const total=layers.reduce((sum,layer)=>sum+layer.weight,0);
      const direction=current.field.direction+(random()-.5)*1.5;
      const to={field:makeField(id,direction),weight:0};
      for(const layer of layers)layer.initial=layer.weight/total;
      state.layers=[...layers,to];
      state.transition={elapsed:0,duration,to};
    }
    state.setMode=mode=>{
      if(mode!=='auto'&&!profiles[mode])return;
      if(mode!=='off'&&mode!=='auto'&&!enabled.includes(mode))mode='auto';
      crateUntil=null;startupUntil=null;
      state.mode=mode;
      if(welcomeRemaining>0)return;
      if(mode==='off'){
        state.layers=[{field:makeField('off',0),weight:1}];state.transition=null;state.flash=0;thunderAt=Infinity;state.thunderPending=false;summarize();
      }else if(mode==='auto'){
        if(!enabled.includes(state.id))change(enabled[0]??'off',12);
        state.nextAt=state.time+45+random()*45;
      }
      else change(mode,12);
    };
    state.chooseCrateWeather=id=>{
      if(welcomeRemaining>0||!enabled.includes(id))return false;
      change(id,6);crateUntil=state.time+186;
      return true;
    };
    state.randomChange=()=>{
      const current=state.transition?.to.field.id??state.id;
      const choices=enabled.filter(id=>id!==current);
      if(!choices.length)return false;
      return state.chooseCrateWeather(choices[Math.floor(random()*choices.length)]);
    };
    state.setAllowed=ids=>{
      enabled=types.filter(id=>ids.includes(id));
      if(state.mode==='off')return;
      if(state.mode!=='auto'&&!enabled.includes(state.mode))state.mode='auto';
      if(welcomeRemaining>0)return;
      if(!enabled.includes(state.id)||state.transition&&!enabled.includes(state.transition.to.field.id))change(enabled[0]??'off',12);
    };
    state.advance=(seconds,welcomeElapsed=seconds)=>{
      state.time+=seconds;
      if(welcomeRemaining>0){
        const protectedTime=Math.min(welcomeRemaining,welcomeElapsed);
        welcomeRemaining-=protectedTime;
        if(welcomeRemaining>0)return;
        seconds*=welcomeElapsed>0?1-protectedTime/welcomeElapsed:0;
        state.setMode(state.mode);
      }
      if(crateUntil!==null&&state.time>=crateUntil){
        crateUntil=null;
        if(state.mode==='auto')state.nextAt=state.time;
        else state.setMode(state.mode);
      }
      if(startupUntil!==null&&state.time>=startupUntil){startupUntil=null;state.setMode(state.mode);}
      if(state.transition){
        const t=state.transition;t.elapsed+=seconds;
        const p=smooth(t.elapsed/t.duration);
        for(const layer of state.layers)layer.weight=layer===t.to?p:layer.initial*(1-p);
        if(p>=1){state.layers=[t.to];state.transition=null;state.nextAt=crateUntil??state.time+100+random()*80;}
        summarize();
      }else if(crateUntil===null&&state.mode==='auto'&&state.time>=state.nextAt){
        let choices=(successors[state.id]??enabled).filter(id=>enabled.includes(id)&&id!==state.id);
        if(!choices.length)choices=enabled.filter(id=>id!==state.id);
        const next=choices.length?choices[Math.floor(random()*choices.length)]:enabled[0]??'off';
        state.nextAt=state.time+90+random()*80;
        change(next);
      }
      state.flash=Math.max(0,state.flash-seconds*2.7);
      if(state.thunder>.35&&state.time>=nextLightning){
        state.flash=.28+.38*random();state.lightningX=.15+random()*.70;nextLightning=state.time+10+random()*22;thunderAt=state.time+.7+random()*2.2;
      }
      if(state.time>=thunderAt){state.thunderPending=true;thunderAt=Infinity;}
    };
    state.info=(exposure=1,boost=1)=>{
      const wind=Math.hypot(state.windX,state.windY);
      const bearing=(Math.atan2(-state.windX,state.windY)*180/Math.PI+360)%360;
      const direction=['N','NO','O','SO','S','SW','W','NW'][Math.round(bearing/45)%8];
      return {name:profiles[state.id].name,wind:Math.round(wind),direction,height:clamp(state.sea*exposure*boost)*2.8};
    };
    state.sample=(x,y,heading,meters,length,lift,exposure,boost=1)=>{
      if(state.sea<=.0001)return {rough:0,roll:0,pitch:0,heave:0,headSea:0,phase:0,exposure};
      const mass=clamp(Math.sqrt(9/Math.max(3,meters)),.18,1.25);
      const forwardX=Math.cos(heading),forwardY=Math.sin(heading);
      let roll=0,pitch=0,heave=0,headSea=0,primaryPhase=0,dominant=-1;
      for(const {field,weight} of state.layers){
        if(weight<.001)continue;
        const rough=clamp(field.sea*exposure*boost)*weight;
        for(const wave of field.waves){
          const angle=phase(wave,x,y,state.time),along=wave.x*forwardX+wave.y*forwardY;
          const cross=wave.y*forwardX-wave.x*forwardY;
          const amplitude=rough*wave.amplitude*mass/(1+.40*(length/wave.wavelength)**1.5);
          const slope=Math.sin(angle)*amplitude;
          roll+=slope*cross*.48;pitch-=slope*along*.31;heave+=Math.cos(angle)*amplitude*4.4;
          headSea+=rough*wave.amplitude*(.55-.45*along);
          if(weight*wave.amplitude>dominant){dominant=weight*wave.amplitude;primaryPhase=angle;}
        }
      }
      const contact=1-.90*clamp(lift||0);
      return {rough:clamp(state.sea*exposure*boost)*contact,roll:roll*contact,pitch:pitch*contact,
        heave:heave*contact,headSea:clamp(headSea)*contact,phase:primaryPhase,exposure};
    };
    state.pose=(boat,meters,length,exposure,boost=1)=>{
      const sample=state.sample(boat.x,boat.y,boat.a,meters,length,boat.lift,exposure,boost);
      const previous=boat.weatherPoseAt,dt=previous===undefined||previous>state.time?Infinity:state.time-previous;
      const response=dt===Infinity?1:1-Math.exp(-dt*(2.5+3.5*clamp(12/meters)));
      boat.weatherRoll=(boat.weatherRoll??0)+(sample.roll-(boat.weatherRoll??0))*response;
      boat.weatherPitch=(boat.weatherPitch??0)+(sample.pitch-(boat.weatherPitch??0))*response;
      boat.weatherHeave=(boat.weatherHeave??0)+(sample.heave-(boat.weatherHeave??0))*response;
      boat.weatherPoseAt=state.time;
      boat.weatherRough=sample.rough;boat.weatherHeadSea=sample.headSea;
      boat.weatherPhase=sample.phase;boat.weatherExposure=exposure;
      return sample;
    };
    state.windForce=(boat,meters,exposure,seconds)=>{
      const speed=Math.hypot(state.windX,state.windY);
      if(speed<.1)return;
      const strength=clamp(speed/34,0,1.3)**2*(.22+.78*exposure)*clamp(Math.sqrt(10/meters),.28,1.25);
      const x=state.windX/speed,y=state.windY/speed,c=Math.cos(boat.a),s=Math.sin(boat.a);
      const along=x*c+y*s,cross=y*c-x*s;
      // Windage adds a bounded force before collision resolution; it is strongest across the beam.
      const forwardLimit=1-clamp(Math.sign(along)*boat.v/.65);
      const sideLimit=1-clamp(Math.sign(cross)*boat.sway/1.1);
      boat.v+=along*strength*.16*seconds*forwardLimit;
      boat.sway+=cross*strength*.48*seconds*sideLimit;
    };
    summarize();
    return state;
  }
  const fogGradients=new WeakMap();
  function drawAtmosphere(c,weather,width,height,quality=0,heading=0,daylight=1){
    if(!weather||!weather.rain&&!weather.fog&&!weather.flash&&!weather.sunshine)return;
    c.save();
    if(weather.sunshine>.005&&daylight>.05){
      const glow=c.createRadialGradient(width*.78,height*.05,0,width*.78,height*.05,width*.8);
      glow.addColorStop(0,'rgba(255,221,103,.32)');glow.addColorStop(.4,'rgba(255,206,94,.12)');glow.addColorStop(1,'rgba(255,202,81,0)');
      c.globalAlpha=weather.sunshine*daylight;c.fillStyle=glow;c.fillRect(0,0,width,height);
    }
    if(weather.fog>.005){
      let cached=fogGradients.get(c);
      if(!cached||cached.width!==width||cached.height!==height||cached.pixelWidth!==c.canvas.width||cached.pixelHeight!==c.canvas.height){
        const gradient=c.createRadialGradient(width*.5,height*.5,Math.min(width,height)*.09,width*.5,height*.5,Math.hypot(width,height)*.48);
        gradient.addColorStop(0,'rgba(177,196,200,.12)');gradient.addColorStop(.42,'rgba(177,196,200,.52)');gradient.addColorStop(1,'rgba(185,202,206,.96)');
        cached={gradient,width,height,pixelWidth:c.canvas.width,pixelHeight:c.canvas.height};fogGradients.set(c,cached);
      }
      c.globalAlpha=weather.fog;c.fillStyle=cached.gradient;c.fillRect(0,0,width,height);
    }
    if(weather.rain>.01){
      const count=Math.ceil([145,95,54,30,16][Math.round(clamp(quality,0,4))]*weather.rain);
      const drift=(weather.windX*Math.cos(heading)+weather.windY*Math.sin(heading))*3.6;
      const time=weather.time;
      c.beginPath();c.strokeStyle='#d9ecf4';c.lineWidth=1.1;c.globalAlpha=.22+weather.rain*.30;
      for(let i=0;i<count;i++){
        const velocity=360+(i%13)*16;
        const x=((i*203.71+time*drift)%(width+40)+width+40)%(width+40)-20;
        const y=(i*127.93+time*velocity)%(height+36)-18;
        const length=11+(i%7)*2+weather.rain*8;
        c.moveTo(x,y);c.lineTo(x+drift*length/velocity,y+length);
      }
      c.stroke();
    }
    if(weather.flash>.005){
      c.globalAlpha=weather.flash*.66;c.fillStyle='#e3edff';c.fillRect(0,0,width,height);
      if(weather.flash>.22&&quality<4){
        const x=width*(weather.lightningX??.65);
        c.globalAlpha=Math.min(1,weather.flash*1.6);c.strokeStyle='#f0f7ff';c.lineWidth=2+weather.flash*3;
        c.beginPath();c.moveTo(x,0);c.lineTo(x-25,height*.12);c.lineTo(x+10,height*.20);c.lineTo(x-15,height*.33);c.lineTo(x+24,height*.41);c.lineTo(x-8,height*.55);c.stroke();
      }
    }
    c.restore();
  }
  function drawSpray(c,weather,boat,length,speed,quality=0){
    const power=clamp(speed)*clamp((boat.weatherRough??0)*.8+(boat.bowImpact??0)*.35);
    if(weather.mode==='off'||quality>=3||power<.12)return;
    const count=Math.ceil([36,19,10][Math.round(clamp(quality,0,2))]*power),time=weather.time;
    c.save();c.translate(boat.x,boat.y);c.rotate(boat.a);c.beginPath();c.strokeStyle='#e5fbff';c.lineWidth=1.5;c.globalAlpha=power*.7;
    for(let i=0;i<count;i++){
      const age=(time*(2.5+(i%7)*.13)+i*.618)%1,side=i%2?1:-1;
      const x=length*.44-age*length*.72,y=side*(length*.10+age*length*.34*(.6+(i%5)*.11));
      const rise=Math.sin(age*Math.PI)*length*.075;
      c.moveTo(x,y-rise);c.lineTo(x-3-age*5,y-rise+side*2);
    }
    c.stroke();c.restore();
  }
  return {create,createExposure,createQuality,qualityNames,waveDetail,profiles,types,phase,drawAtmosphere,drawSpray};
})();
