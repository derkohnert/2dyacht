// Short, procedurally generated engine takes. No recordings or network fetches.
const SportMotors=(()=>{
  const rate=24000,tau=2*Math.PI;
  // Firing rate per engine, exhaust resonance, pulse irregularity, crank time,
  // startup flare, intake level, spin-down time. Values are sound design controls.
  const profiles={
    marauder:{hz:54,body:72,rough:.36,crank:.62,flare:2.55,air:.24,stop:.64,pump:640,pop:1},
    offshore:{hz:59,body:94,rough:.27,crank:.47,flare:2.3,air:.19,stop:.48,pump:810,pop:.7},
    shadow:{hz:48,body:109,rough:.16,crank:.37,flare:2.05,air:.34,stop:.45,pump:925,pop:.42},
    wally:{hz:46,body:92,rough:.12,crank:.44,flare:1.88,air:.27,stop:.57,pump:745},
    l63:{hz:61,body:64,rough:.045,crank:.94,flare:1.92,air:.76,stop:1.11},
    pershing:{hz:76,body:53,rough:.09,crank:1.14,flare:1.52,air:.45,stop:1.24},
    pred65:{hz:36,body:81,rough:.11,crank:.8,flare:1.58,air:.29,stop:.83},
    hawk55:{hz:39,body:98,rough:.08,crank:.66,flare:1.7,air:.32,stop:.73},
    riva:{hz:41,body:119,rough:.14,crank:.54,flare:1.79,air:.18,stop:.6}
  };
  const clamp=x=>Math.max(0,Math.min(1,x));
  function render(id,kind,random=Math.random){
    const p=profiles[id],start=kind==='start',stop=kind==='stop',loop=kind==='idle';
    const prime=start&&p.pump ? .38+random()*.27 : 0;
    const crank=p.crank*(.89+random()*.22),lag=.12+random()*.24;
    const catchAt=prime+crank,ready=catchAt+lag+.32;
    const seconds=start?ready+.55:stop?p.stop+.44:loop?6:.32;
    const data=new Float32Array(Math.ceil(seconds*rate));
    const noise=()=>random()*2-1;
    // Impulse response of a wet exhaust, with a much shorter metallic attack.
    const impulse=new Float32Array(rate*.118);
    for(let i=0;i<impulse.length;i++){
      const t=i/rate,x=tau*p.body*(t+.0038*(1-Math.exp(-94*t)));
      impulse[i]=(1-Math.exp(-1400*t))*Math.exp(-47*t)*
        (Math.sin(x)+.49*Math.sin(2.07*x)+.27*Math.sin(3.13*x));
    }
    // Reuse the narrow range of resonances across hundreds of firing events.
    const shapes=new Map();
    function pulse(at,gain,stretch=1){
      const step=Math.round(stretch*32);
      let shape=shapes.get(step);
      if(!shape){
        shape=new Float32Array(Math.floor(impulse.length*32/step));
        for(let j=0;j<shape.length;j++)shape[j]=impulse[j*step>>5];
        shapes.set(step,shape);
      }
      const first=Math.round(at*rate),length=loop?shape.length:Math.min(shape.length,data.length-first);
      const tail=Math.min(length,data.length-first);
      for(let j=0;j<tail;j++)data[first+j]+=gain*shape[j];
      for(let j=tail;j<length;j++)data[j-tail]+=gain*shape[j];
      let hiss=0;
      for(let j=0;j<Math.min(260,length);j++){
        hiss=hiss*.56+noise()*.44;
        const index=(first+j)%data.length;
        data[index]+=gain*hiss*(p.pump ? .75 : 1.25)*(1-j/260);
      }
    }
    if(kind==='pop'){
      pulse(.002,.21*p.pop,1.56);pulse(.017,.12*p.pop,.82);
      if(random()<.31)pulse(.107,.067*p.pop,1.18);
      return {data};
    }
    if(prime){
      let phase=0;
      for(let i=0;i<prime*rate;i++){
        const t=i/rate;
        phase+=tau*p.pump*(1-.64*Math.exp(-32*t)+.006*Math.sin(87*t))/rate;
        data[i]=clamp(t*65)*clamp((prime-t)*12)*(.015*Math.sin(phase)+.005*Math.sin(2*phase)+.003*noise());
      }
    }
    // Two engines catch separately. Only the petrol V8s get a pronounced bank rhythm.
    const bank=[1,.23,.72,-.55,.91,-.33,.68,-.81];
    const idleGain=id==='l63' ? .047 : id==='marauder' ? .079 : .065;
    for(let side=0;side<2;side++){
      const offset=side*lag,fire=catchAt+offset;
      if(start){
        pulse(prime+offset,.058,3.8);
        let phase=0;
        for(let i=Math.round((prime+offset)*rate);i<fire*rate;i++){
          const t=i/rate-prime-offset,u=t/crank,a=tau*(8*t+3*t*u);
          phase+=tau*(164+132*u+22*Math.sin(a))/rate;
          data[i]+=clamp(t*40)*clamp((crank-t)*45)*(.57+.43*Math.cos(a))*
            (.034*Math.sin(phase)+.016*Math.sin(phase*2)+.023*noise());
        }
        for(let t=.04;t<crank;t+=.135-.065*t/crank)pulse(prime+offset+t,.046,.83);
      }
      const cutoff=p.stop*(side?1:.76),drift=random()*tau;
      let t=start?fire:side*.009,i=0;
      while(t<(stop?cutoff:seconds)){
        const age=t-fire,rev=start?Math.max(0,age)*6.5:0;
        const flare=rev*Math.exp(1-rev);
        const gain=start ? .084*(1+.34*flare)*clamp((seconds-t)/.62)
          : stop ? .071*clamp((cutoff-t)*3) : idleGain;
        const wobble=Math.sin(t*4+drift)+.64*Math.sin(t*9.1+side);
        const rpm=stop?1-.86*(t/cutoff)**1.4:1+(p.flare-1)*flare;
        const force=gain*(side ? .79 : 1)*(.89+.11*noise()+p.rough*bank[i%8]+.06*wobble);
        pulse(t,force,.93+.055*side+.13*(rpm-1)+.035*noise());
        t+=(1+p.rough*.13*noise()+.012*wobble)/(p.hz*rpm*(1+.013*side));i++;
      }
      if(stop)pulse(cutoff,.066,.72);
    }
    // Spooling intake and a decaying air rush, especially on the twin MAN V12s.
    if(!loop){
      let phase=0,low=0;
      for(let i=0;i<data.length;i++){
        const age=i/rate-(start?catchAt:0);
        if(age<0)continue;
        const spin=start?Math.sin(Math.PI*age/(seconds-catchAt)):1-age/seconds;
        phase+=tau*(380+840*spin)/rate;
        low=.74*low+.26*noise();
        data[i]+=p.air*spin*(.089*low+.012*Math.sin(phase));
      }
      for(let i=0;i<data.length;i++)data[i]*=Math.min(1,i/100,(data.length-1-i)/480);
    }
    return {data,ready,prime};
  }
  return {profiles,render,rate};
})();
