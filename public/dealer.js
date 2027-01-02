// The seller's answers and offer are bound to the current captain and boat.
const YachtDealer=(()=>{
  const questions=[
    ['Wie möchtest du das Boot nutzen?',['Ich kenne das Revier und suche ein passendes Boot.','Es soll einfach möglichst teuer aussehen.','Ich möchte erst einmal Probefahrten vergleichen.','Das weiß ich noch nicht.']],
    ['Was ist dir beim Kauf wichtig?',['Sofort unterschreiben, egal zu welchem Preis.','Ein faires Angebot für Boot und Ausstattung.','Nur die Höchstgeschwindigkeit.','Ich habe auch andere Angebote gesehen.']],
    ['Wie sieht es mit der Übergabe aus?',['Ich bin zeitlich flexibel.','Ich brauche das Boot unbedingt heute.','Bei einem guten Preis können wir uns gleich einigen.','Ich möchte mich noch nicht festlegen.']]
  ];
  function portrait(canvas){
    const c=canvas.getContext('2d');
    const oval=(x,y,r,w,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,r,w,0,0,7);c.fill();};
    const poly=(color,points)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();};
    const bg=c.createLinearGradient(0,0,112,112);bg.addColorStop(0,'#426e76');bg.addColorStop(1,'#19424d');
    c.fillStyle=bg;c.fillRect(0,0,112,112);
    c.strokeStyle='#a1b9a7';c.lineWidth=1;c.beginPath();c.moveTo(6,63);c.lineTo(106,63);c.stroke();
    oval(56,112,48,32,'#233d4b');
    poly('#e7dfd0',[[38,81],[56,88],[74,81],[66,112],[46,112]]);
    oval(56,79,12,16,'#b67e5c');
    poly('#34515e',[[35,80],[49,98],[44,112],[20,112]]);
    poly('#34515e',[[77,80],[63,98],[68,112],[92,112]]);
    oval(56,46,25,33,'#704d3f');
    oval(33,52,5,8,'#c38d68');oval(79,52,5,8,'#c38d68');
    oval(56,48,22,29,'#d7a47c');
    oval(53,38,19,17,'#e5b68d');
    poly('#493930',[[34,43],[31,28],[37,17],[53,12],[70,16],[81,26],[80,40],[72,31],[56,29],[43,23],[37,36]]);
    c.strokeStyle='#a1a39b';c.lineWidth=2;
    for(const x of [37,41,73,77]){c.beginPath();c.moveTo(x,30);c.lineTo(x+2,42);c.stroke();}
    for(const x of [46,65]){
      oval(x,46,5.2,3.2,'#f3e5d1');oval(x+1,46,2.1,2.7,'#48534c');
      c.strokeStyle='#5e4435';c.lineWidth=2;c.beginPath();c.moveTo(x-6,40);c.quadraticCurveTo(x,37,x+5,40);c.stroke();
    }
    poly('#be8864',[[56,45],[52,57],[60,57]]);
    c.strokeStyle='#79513e';c.lineWidth=1.5;c.beginPath();c.moveTo(48,64);c.quadraticCurveTo(57,69,66,63);c.stroke();
    oval(57,72,8,2,'#bf8c6a');poly('#e3d6c6',[[55,89],[48,84],[43,92],[51,99]]);poly('#e3d6c6',[[57,89],[64,84],[69,92],[61,99]]);
  }
  // Purchase celebration follows the captain across charts and reloads.
  const key=()=> 'harbor.newBoats.'+encodeURIComponent(CaptainProfile.currentName());
  let pendingKey=null,pendingList=[];
  const deliveryKey=()=>key()+'.deliveries';
  function deliveries(){
    try{return JSON.parse(localStorage.getItem(deliveryKey())||'[]');}catch{return [];}
  }
  function deliver(id){
    try{localStorage.setItem(deliveryKey(),JSON.stringify([id,...deliveries().filter(x=>x!==id)]));}catch{}
  }
  function pending(){
    const current=key();
    if(current!==pendingKey){
      pendingKey=current;
      try{pendingList=JSON.parse(localStorage.getItem(current)||'[]');}catch{pendingList=[];}
      if(!Array.isArray(pendingList))pendingList=[];
    }
    return pendingList;
  }
  function remember(id){
    pendingList=[...new Set([...pending(),id])];
    try{localStorage.setItem(key(),JSON.stringify(pendingList));}catch{}
  }
  function celebrate(v,id,t){
    if(!id||!pending().includes(id))return;
    v.newBoatUntil=t+14;v.cleanUntil=t+120;
    pendingList=pending().filter(x=>x!==id);
    try{localStorage.setItem(key(),JSON.stringify(pendingList));}catch{}
  }
  function highlight(c,v,length,t){
    const remaining=(v.newBoatUntil??0)-t;
    if(remaining<=0)return;
    c.save();c.translate(v.x,v.y);c.rotate(v.a);c.scale(length*.68,length*.30);
    c.globalAlpha*=Math.min(.82,remaining/3);
    const glow=c.createRadialGradient(0,0,.24,0,0,1.3);
    glow.addColorStop(0,'#ffe9b100');glow.addColorStop(.64,'#ffd77c44');glow.addColorStop(1,'#ffd77c00');
    c.fillStyle=glow;c.beginPath();c.arc(0,0,1.3,0,7);c.fill();
    c.restore();
    for(let i=0;i<5;i++){
      const a=i*2.39+t*.32,r=length*.45;
      const x=v.x+Math.cos(a)*r,y=v.y+Math.sin(a)*r*.55;
      const alpha=Math.pow(Math.max(0,Math.sin(t*2.3+i)),4)*Math.min(1,remaining/2);
      c.save();c.globalAlpha*=alpha;c.fillStyle='#fff5bd';
      c.beginPath();c.moveTo(x-3,y);c.lineTo(x,y-5);c.lineTo(x+3,y);c.lineTo(x,y+5);c.closePath();c.fill();c.restore();
    }
  }
  async function open(state,onState,onHandover){
    const dialog=document.querySelector('#dealer-dialog'),body=dialog.querySelector('.dealer-body');
    portrait(dialog.querySelector('canvas'));
    const captain=CaptainProfile.currentName();
    let active=true,busy=false,handingOver=false;
    const valid=()=>active&&dialog.open&&captain===CaptainProfile.currentName();
    dialog.addEventListener('close',()=>{active=false;},{once:true});
    dialog.oncancel=e=>{if(busy||handingOver)e.preventDefault();};
    function render(message){
      body.replaceChildren();
      const p=document.createElement('p');p.textContent=message;body.append(p);
    }
    function button(label,action){
      const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=action;body.append(b);return b;
    }
    function catalog(){
      render('Willkommen bei Andratx Yachts! Welches Boot interessiert dich? Du hast '+CaptainProfile.balance().coins+' Goldmünzen.');
      const available=Marinas.orderedFleet().filter(m=>state.prices?.[m[0]]&&!Marinas.unlocked(m,state));
      const grid=document.createElement('div');grid.className='catalog-grid dealer-grid';
      for(const model of available){
        const card=Marinas.catalogCard(model,false,false,()=>select(model));
        card.querySelector('.catalog-card-price').textContent=state.prices[model[0]]+' Goldmünzen';
        grid.append(card);
      }
      if(!available.length)body.append('Du hast bereits alle derzeit angebotenen Boote.');
      else body.append(grid);
      button('Geschäft verlassen',()=>dialog.close());
    }
    function select(model){
      render(model[1]+' kostet '+state.prices[model[0]]+' Goldmünzen. Wollen wir über den Preis sprechen?');
      const card=Marinas.catalogCard(model,true,false,()=>{});
      card.querySelector('.catalog-card-price').textContent=state.prices[model[0]]+' Goldmünzen';
      body.append(card);
      button('Preis verhandeln',()=>question(model,[]));
      button('Direkt zum Angebot',()=>offer(model,[-1,-1,-1]));
      button('Zurück zur Auswahl',catalog);
    }
    function question(model,answers){
      if(answers.length===questions.length){offer(model,answers);return;}
      const [text,choices]=questions[answers.length];
      render(text);
      choices.forEach((choice,i)=>button(choice,()=>question(model,[...answers,i])));
      button('Frage überspringen',()=>question(model,[...answers,-1]));
      button('Abbrechen',catalog);
    }
    async function offer(model,answers){
      if(busy)return;busy=true;render('Ich rechne dir mein Angebot aus …');
      try{
        const res=await fetch('/api/fleet',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:captain,action:'offer',boat:model[0],answers})});
        const result=await res.json();
        if(!res.ok)throw Error(result.error||'Angebot nicht erreichbar.');
        if(!valid())return;
        const saving=state.prices[model[0]]-result.price;
        render((saving>0?'Ich kann dir '+saving+' Goldmünzen entgegenkommen. ':'Das ist mein bestes Angebot. ')+'Möchtest du die '+model[1]+' für '+result.price+' Goldmünzen kaufen?');
        const buy=button('Ja, kaufen · '+result.price+' Münzen',()=>purchase(model));
        buy.disabled=CaptainProfile.balance().coins<result.price;
        if(buy.disabled)body.append('Dein Guthaben reicht noch nicht.');
        button('Nein, zurück zur Auswahl',catalog);
      }catch(error){if(valid()){render(error.message);button('Zurück',catalog);}}
      finally{busy=false;}
    }
    async function purchase(model){
      if(busy)return;busy=true;render('Kauf wird bestätigt …');
      try{
        const result=await CaptainProfile.buyBoat(model[0]);
        if(!valid())return;
        state=result;onState(result);remember(model[0]);
        handingOver=true;
        render('Herzlichen Glückwunsch zu deiner '+model[1]+'! Das Boot ist auf Hochglanz poliert. Wo möchtest du es übernehmen?');
        const handover=direct=>{if(!direct)deliver(model[0]);dialog.close();onHandover(model,direct);};
        button('Hier in Andratx losfahren',()=>handover(true));
        button('In meinen Hafen liefern',()=>handover(false));
      }catch(error){if(valid()){render(error.message);button('Zurück',catalog);}}
      finally{busy=false;}
    }
    render('Die aktuelle Flotte wird geladen …');dialog.showModal();
    try{
      state=await Marinas.api(undefined,captain);
      if(valid()){onState(state);catalog();}
    }catch(error){if(valid()){render(error.message);button('Schließen',()=>dialog.close());}}
  }
  return {open,pending,deliveries,celebrate,highlight};
})();
