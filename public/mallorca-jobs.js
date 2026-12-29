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
  function offerAt(port){return offers.find(offer=>offer.port===port);}
  function findTarget(origin,width,height,clear,random=Math.random){
    function valid(x,y){
      const distance=Math.hypot(x-origin.x,y-origin.y);
      return x>180&&x<width-180&&y>180&&y<height-180&&distance>=420&&distance<=1200&&clear(x,y);
    }
    for(let i=0;i<600;i++){
      const angle=random()*Math.PI*2,distance=420+random()*780;
      const x=origin.x+Math.cos(angle)*distance,y=origin.y+Math.sin(angle)*distance;
      if(valid(x,y))return {x,y};
    }
    // A grid fallback keeps an unusually unlucky random sequence from blocking the job.
    for(let y=200;y<height-180;y+=80){
      for(let x=200;x<width-180;x+=80){if(valid(x,y))return {x,y};}
    }
    return null;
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
