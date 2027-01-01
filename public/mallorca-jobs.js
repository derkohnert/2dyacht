const MallorcaJobs=(()=>{
  const offers=[
    {port:'Palma',title:'Verlorener Koffer',item:'Reisekoffer',reward:60,kind:'search'},
    {port:'Port d’Andratx',title:'Fischer in Not',item:'Treibendes Fischernetz',reward:80,kind:'search'},
    {port:'Port de Sóller',title:'Verschollene Kamera',item:'Wasserdichte Kamerabox',reward:90,kind:'search'},
    {port:'Port de Pollença',title:'Bergung für die Hafenmeisterei',item:'Verlorene Werkzeugkiste',destination:'Port d’Alcúdia',reward:130,kind:'recovery'},
    {port:'Port d’Alcúdia',title:'Eilige Ersatzteile',item:'Motorersatzteile',destination:'Porto Cristo',reward:85,kind:'delivery'},
    {port:'Porto Cristo',title:'Post auf dem Seeweg',item:'Postsack',destination:'Cala d’Or',reward:40,kind:'delivery'},
    {port:'Cala d’Or',title:'Versorgung der Marina',item:'Proviantkiste',destination:'Colònia de Sant Jordi',reward:55,kind:'delivery'},
    {port:'Colònia de Sant Jordi',title:'Kurierfahrt nach Palma',item:'Versiegelte Dokumente',destination:'Palma',reward:100,kind:'delivery'}
  ];
  function offerAt(port,position,random=Math.random){
    const original=offers.find(offer=>offer.port===port);
    if(!original?.destination||!position||random()>=.65)return original;
    const origin=position(port);
    if(!origin)return original;
    const nearby=position(original.destination);
    const usualDistance=nearby?Math.hypot(nearby.x-origin.x,nearby.y-origin.y):0;
    const far=offers.filter(o=>o.port!==port).map(o=>{
      const p=position(o.port);
      return p?{name:o.port,d:Math.hypot(p.x-origin.x,p.y-origin.y)}:null;
    }).filter(Boolean).filter(p=>p.d>usualDistance*1.35&&p.d>1100).sort((a,b)=>b.d-a.d).slice(0,3);
    if(!far.length)return original;
    const destination=far[Math.floor(random()*far.length)].name;
    return {...original,destination,title:original.title.replace(original.destination,destination),
      reward:original.reward+35};
  }
  function findTarget(origin,width,height,clear,random=Math.random,options={}){
    const far=options.distant&&random()<.7;
    const min=far?Math.min(1600,Math.min(width,height)*.28):420;
    const max=far?Math.min(4200,Math.max(width,height)*.65):1200;
    function valid(x,y){
      const distance=Math.hypot(x-origin.x,y-origin.y);
      return x>180&&x<width-180&&y>180&&y<height-180&&distance>=min&&distance<=max&&clear(x,y);
    }
    for(let i=0;i<600;i++){
      const angle=random()*Math.PI*2,distance=min+random()*(max-min);
      const x=origin.x+Math.cos(angle)*distance,y=origin.y+Math.sin(angle)*distance;
      if(valid(x,y))return {x,y};
    }
    // A grid fallback keeps an unusually unlucky random sequence from blocking the job.
    for(let y=200;y<height-180;y+=80){
      for(let x=200;x<width-180;x+=80){if(valid(x,y))return {x,y};}
    }
    return far?findTarget(origin,width,height,clear,random):null;
  }
  function start(offer,origin,destination,target,travelSpeed,now,random=Math.random){
    const first=target??destination;
    const distance=Math.hypot(first.x-origin.x,first.y-origin.y)+(target&&destination?Math.hypot(destination.x-target.x,destination.y-target.y):0);
    const seconds=Math.max(offer.kind==='recovery'?150:90,Math.ceil(distance/Math.max(12,travelSpeed)*2+65));
    const angle=random()*Math.PI*2,offset=35+random()*55;
    return {...offer,target,destination,phase:target?'search':'delivery',deadline:now+seconds,seconds,
      circle:target?{x:target.x+Math.cos(angle)*offset,y:target.y+Math.sin(angle)*offset,radius:150}:null};
  }
  return {offerAt,findTarget,start};
})();
