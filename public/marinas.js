const Marinas=(()=>{
  // Each plan faces the entrance to the left. Depths describe the two quay lines.
  const ports=[
    ['Mallorca','★ Port de Sóller','Cap Gros','soller'],
    ['Mallorca','★ Port d’Andratx','Club de Vela','andratx'],
    ['Ibiza','Marina Ibiza','Dalt Vila','med',[120,120,105,90,75,60,60,60],[179,179,164,149,134,119,104,89]],
    ['Ibiza','Marina Santa Eulalia','Santa Eulària des Riu','med',[70,70,70,70,96,122,148,174],[155,132,109,86,63,63,63,63]],
    ['Frankfurt am Main','Westhafen','Westhafen Tower','west'],
    ['Frankfurt am Main','Osthafen','Wendebecken','fork'],
    ['Rhein · Köln','Rheinauhafen','Kranhäuser','crane',[112,112,112,112,112,112,112,112],[146,146,146,146,146,146,146,146]],
    ['Rhein · Düsseldorf','MedienHafen','Neuer Zollhof','gehry',[82,82,82,110,110,110,110,110],[90,90,90,90,90,152,152,152]],
    ['Hamburg','Sandtorhafen','Magellan-Terrassen','brick',[133,133,133,133,133,133,133,133],[118,118,118,118,118,118,118,118]],
    ['Hamburg','City Sporthafen Hamburg','Überseebrücke','elbe',[121,121,121,121,121,121,121,121],[48,48,48,48,48,48,48,48]],
    ['New York','North Cove Marina','Brookfield Place','glass',[168,96,96,96,96,96,96,96],[168,96,96,96,96,96,96,96]],
    ['New York','ONE°15 Brooklyn Marina','Brooklyn Bridge Park','park',[134,134,134,134,134,134,134,134],[85,85,85,85,85,85,85,85]],
    ['Abu Dhabi','Yas Marina','Yas Marina Circuit','track',[148,98,70,70,70,70,106,144],[118,86,86,86,86,86,118,151]],
    ['Abu Dhabi','Emirates Palace Marina','Emirates Palace','palace',[158,112,90,90,90,90,112,158],[158,112,90,90,90,90,112,158]]
  ];
  for(const entry of [
    ['Palma','La Seu','palma'],['Port de Pollença','Passeig de Voramar','pollenca'],
    ['Port d’Alcúdia','Passeig Marítim','alcudia'],['Porto Cristo','Sa Torre','cristo'],
    ['Cala d’Or','Cala Llonga','dor'],['Colònia de Sant Jordi','Platja des Port','jordi']
  ])ports.push(['Mallorca','★ '+entry[0],entry[1],entry[2]]);
  const islandPort=name=>ports.findIndex(([region,title])=>region==='Mallorca'&&title==='★ '+name);
  const fleet=[
    ['taxi','Hafen-Taxi','Standard',44,1.15,'#ffb347'],
    ['rib','Schlauchboot','Sport',32,1.85,'#fa6647'],
    ['launch','Elektroschaluppe','Freizeit',39,1.4,'#67e2bc'],
    ['tug','Schlepper','Arbeit',49,1.05,'#e45538'],
    ['sail','Segelyacht','Segler',55,.94,'#89bcff'],
    ['ferry','Hafenfähre','Passagiere',63,.84,'#4fc4e8',10],
    ['yacht','Motoryacht','Luxus',71,.76,'#e9dfbc',15],
    ['liner','Küstenkreuzer','Kreuzfahrt',80,.65,'#bf99eb',20],
    ['riva','Riva Aquariva Super','Runabout',42,1.52,'#b97841'],
    ['ocean','Sunseeker 90 Ocean','Flybridge',96,.78,'#f1eada',15],
    ['grande','Azimut Grande 36M','Superyacht',118,.69,'#e1e9ee',15],
    ['cruise','Icon of the Seas','Kreuzfahrtschiff',158,.49,'#97d4ff',20],
    ...Luxury.models,
    ['aurora','Aurora 72','Megayacht',136,.56,'#162f49',20],
    ['patrol','Patrouillenboot','Bewaffnet · Kanone',78,1.12,'#637d79'],
    ['assault','Torpedoboot','Bewaffnet · Kanone und Torpedos',95,.92,'#52676f']
  ];
  // Manufacturer specifications for real models. Fictional vessels use labeled game estimates.
  // Sources: Sunseeker 2025 range brochure, Riva Aquariva Super, Azimut Grande 36M,
  // Pershing 8X, Princess V50, Wally wallytender48X and Royal Caribbean Icon fact sheet.
  const localBoats=[
    ['mini','Mini-Beiboot','Beiboot',17,2.2,'#ffd342'],
    ['skiff','Fischerboot','Fischerei',29,1.3,'#27b7ab'],
    ['classic','Holzflitzer','Sport',36,1.75,'#bf4832']
  ];
  const specs={
    marauder:[15.24,'2 Mercury Racing',113,null,true],shadow:[11.73,'2 Außenborder',60,4.3,true],
    liberty:[7.22,'Volvo Penta D3 · Diesel',30,1.7,true],pzero:[13.79,'2 Diesel',45,null,true],
    l63:[20,'2 MAN V12',60,null,true],
    mini:[2.6,'Außenborder',9,.12,false],skiff:[5,'Diesel',14,.8,false],classic:[6,'Benzin',29,1.1,false],
    taxi:[12,'Diesel · Welle',16,9],rib:[7,'Außenborder',32,1.8],launch:[10,'Elektromotor',8,3.8],
    tug:[15,'Diesel · Welle',10,35],sail:[16,'Segel / Hilfsdiesel',9,16],ferry:[23,'2 Diesel · Wellen',14,80],
    yacht:[21,'2 Diesel · Wellen',22,42],liner:[40,'2 Diesel · Wellen',18,280],
    riva:[10.07,'2 Yanmar 370 PS',41,6.6,true],ocean:[27.1,'2 MAN Diesel · Wellen',27,82.3,true],
    grande:[35.29,'2 MTU Diesel',24,171,true],cruise:[365,'LNG-elektrisch · Azipods',22,null,true],
    sun100:[29.94,'2 MTU · Wellen',30,99.38,true],pred65:[20.5,'2 Volvo IPS',35,37.81,true],
    hawk55:[17.13,'2 Volvo IPS 950',38,26.1,true],pershing:[25.55,'2 MTU · Oberflächenantrieb',48,57,true],
    princess:[16.02,'2 Volvo IPS 650',31,18.234,true],wally:[15,'4 Mercury Außenborder',56,15.3,true],
    aurora:[72,'2 Diesel · Wellen',20,1300],patrol:[24,'2 Diesel · Wellen',28,55],assault:[29,'2 Diesel · Wellen',32,85],
    sport:[8.5,'2 Außenborder',32,3.5],offshore:[12,'2 Sportmotoren',48,7],glider:[13,'2 Antriebe · Tragflügel',52,8]
  };
  function dataFor(type){if(type.specs)return type.specs;if(type.jet)return [3.3,'Wasserstrahl',40,.35,false];return specs[Array.isArray(type)?type[0]:type.yacht??type.armed??(type.glider?'glider':type.offshore?'offshore':'sport')]??specs.sport;}
  const largeVesselScale=type=>dataFor(type)[0]>=20?1.30:1;
  // Use one scale for marinas, rentals and traffic. Taper the longest ships
  // to fit the turning basins and keep small personal watercraft controllable.
  function modelLength(type){
    const meters=dataFor(type)[0];
    return Math.max(12,Math.round(3.65*Math.min(meters,35)+78*(1-Math.exp(-Math.max(0,meters-35)/49))));
  }
  for(const model of [...fleet,...localBoats])model[3]=modelLength(model);
  function scaledSport(type){
    const length=modelLength(type);
    return {...type,length,width:length*type.width/type.length};
  }
  const catalogPrices={marauder:1300000,shadow:540000,liberty:110000,pzero:495000,l63:3700000,taxi:420000,rib:85000,launch:125000,tug:1800000,sail:580000,ferry:2500000,yacht:3100000,liner:24000000,riva:650000,ocean:8500000,grande:16000000,cruise:1850000000,sun100:11000000,pred65:2800000,hawk55:1550000,pershing:6400000,princess:1300000,wally:1250000,aurora:78000000,patrol:6500000,assault:12000000,mini:16000,skiff:65000,classic:38000,sport:115000,offshore:290000,glider:380000,jet:18000,tow:145000};
  // Match travel speeds to listed knots while retaining the existing pace of
  // dinghies, the starter fleet and racing craft.
  function calibratedSpeed(type,fallback){
    const knots=dataFor(type)[2];
    const fastModel=Array.isArray(type)?(type[6]||dataFor(type)[4]):type.yacht;
    return fastModel&&knots>=20?Math.max(fallback,3.2+knots*.22):fallback;
  }
  function catalogId(type){return Array.isArray(type)?type[0]:type.yacht??(type.jet?'jet':type.tow?'tow':type.armed??(type.glider?'glider':type.offshore?'offshore':'sport'));}
  function headlightQuality(type){
    const meters=dataFor(type)[0],price=catalogPrices[catalogId(type)]??115000;
    return 1+Math.min(1.3,Math.max(0,Math.log2(Math.max(1,meters/7))*.20)+Math.max(0,Math.log10(Math.max(1,price/150000)))*.22);
  }
  function catalogPrice(type){return new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(catalogPrices[catalogId(type)]??115000);}
  // Catalogue specifications. Real models retain the load condition and engine variant where relevant.
  const catalogFacts={
    marauder:{source:'https://cigaretteracing.com/2013-50-marauder/',beam:2.44,draft:.94,power:'2 × 1.550 hp',fuel:1136,extras:[['Kraftstoff','Rennbenzin · 112 AKI']]},
    shadow:{source:'https://www.eyachts.com.au/boats/brabus-shadow-900/',beam:3.35,draft:.85,power:'2 × 450 hp',fuel:730},
    liberty:{source:'https://www.clarkeandcarter.co.uk/2005-petticrows-liberty-25/',beam:2.43,draft:.45,material:'Carbon-Sandwich',extras:[['Antrieb','Z-Antrieb mit Doppelpropeller']]},
    pzero:{source:'https://www.mondialbroker.com/Allegati/Listino_prezzi2016_2017.pdf#page=4',beam:3.64,power:'2 × 370 hp',water:250,extras:[['Schlauchdurchmesser','50 cm']]},
    l63:{source:'https://tecnomar.com/fleet/tecnomar-for-lamborghini-63/',beam:5.42,power:'2 × 2.000 hp',cruise:'40 kn',fuel:3500,material:'Carbonfaser',extras:[['Wasserlinienlänge','17,85 m']]},
    pershing:{source:'https://www.pershing-yacht.com/en-us/Yachts/Model/p/6-279-417-PUB/n/Pershing-8X',beam:5.86,draft:1.4,fuel:6200,water:1300,power:'2 × 2.638 PS',cruise:'41 kn',range:'310 sm bei 41 kn',cabins:'4 (optional 3) + 2 Crew',people:'16 Personen',material:'Carbonfaser',extras:[['Wasserlinienlänge','19,60 m'],['Rumpflänge','22,85 m'],['Verdrängung voll beladen','67 t'],['Bäder','3 + 1 Crew']]},
    pred65:{source:'https://www.sunseeker.com/range/predator-65',beam:5.1,draft:1.6,fuel:3500,water:800,power:'2 × 900 oder 2 × 1.000 PS',range:'750 sm bei 10 kn',cabins:'3 (optional 4)',extras:[['Schwarzwasser','200 l'],['Generator','13,5 kW'],['Bäder','4'],['Antriebsoptionen','Volvo Penta IPS 1200 / 1350']]},
    hawk55:{source:'https://www.sunseeker.com/es/range/superhawk-55',beam:4.93,draft:1.43,fuel:1800,water:430,power:'2 × 725 PS',people:'4 Gäste',extras:[['Schwarzwasser','150 l'],['Motoren','Volvo Penta IPS 950'],['Generator','11–11,5 kW']]},
    ocean:{source:'https://www.sunseeker.com/range/90-ocean',beam:7.16,draft:1.94,fuel:13000,water:1500,power:'bis 2 × 2.000 PS',range:'1.100 sm bei 12 kn',people:'bis 10 Gäste + 4 Crew',extras:[['Schwarzwasser','800 l'],['Verdrängungszustand','Halblast'],['Deckkonzept','Flybridge und Beach Club']]},
    sun100:{source:'https://www.sunseeker.com/range/100-yacht',beam:7,draft:2.1,fuel:12800,water:1800,power:'2 × 1.950 bis 2 × 2.640 PS',range:'1.300 sm bei 12 kn',cabins:'5',extras:[['Bäder','6'],['Motoren','MTU 12V oder 16V 2000'],['Generatoren','2 × 35 kW oder 2 × 32 kW']]},
    grande:{source:'https://azimutyachts.com/en/grande-series/grande-36m/',beam:7.5,draft:1.96,fuel:19000,water:3700,power:'2 × 2.200 oder 2 × 2.400 hp',cruise:'18–19 kn',cabins:'5 + 4 Crew',people:'10 Gäste + 6 Crew (Kojen)',material:'GFK und Carbonfaser',extras:[['Bäder','6 + 4 Crew'],['Rumpf','D2P, Verdränger bis Gleitfahrt'],['Verdrängungszustand','Voll beladen'],['Exterieurdesign','Alberto Mancini']]},
    princess:{source:'https://de.princessyachts.com/our-yachts/v-class/v50/',beam:4.08,draft:1.09,fuel:1550,water:345,power:'2 × 480 mhp',cabins:'2',people:'4 Gäste',extras:[['Schwarzwasser','170 l'],['Motoren','Volvo IPS 650'],['Rumpfform','Tiefer V-Rumpf']]},
    wally:{source:'https://www.wally.com/en-us/Fleet/Model/p/20-294-677-PUB/n/Wally-wallytender48X',beam:4.4,draft:1.2,fuel:2800,water:240,power:'4 × 425 oder 4 × 500 hp',cruise:'34 / 36 kn',range:'360 / 320 sm',people:'12 Personen',cabins:'1',extras:[['Wasserlinienlänge','13,40 m'],['Rumpflänge','14,20 m'],['Verdrängung leer / beladen','11,5 / 15,3 t'],['Höchsttempo je Motorisierung','50 / 56 kn']]},
    riva:{source:'https://www.leemarine.com/content/uploads/brochures/riva-aquariva-super-brochure-2012-2013.pdf#page=6',beam:2.8,draft:.96,fuel:480,water:130,power:'2 × 370 mhp',people:'8 Personen',cabins:'1',extras:[['Wasserlinienlänge','8,40 m'],['Motoren','Yanmar 8LV'],['Getriebe','2 Gänge']]},
    cruise:{source:'https://www.royalcaribbean.com/cruise-ships/icon-of-the-seas/deck-plans',beam:48.46,draft:9.14,people:'2.350 Crew',extras:[['Indienststellung','2024'],['Decks','20 insgesamt'],['Bruttoraumzahl','250.800 GT laut Deckplan']]}
  };
  // Illustrative values for fictional craft, deliberately separate from manufacturer figures.
  const fictionalFacts={taxi:[3.8,1,420,120,'2 × 160 PS','12 Personen'],rib:[2.7,.45,180,25,'200 PS','8 Personen'],launch:[3.1,.65,0,45,'25 kW elektrisch','8 Personen'],tug:[5.5,2.1,3500,450,'900 PS','4 Crew'],sail:[4.8,2.3,300,450,'80 PS Hilfsmotor','8 Personen'],ferry:[6.5,1.9,4500,600,'2 × 600 PS','80 Personen'],yacht:[5.3,1.65,3500,750,'2 × 850 PS','8 Gäste'],liner:[8.8,2.8,18000,5500,'2 × 1.400 PS','120 Gäste'],aurora:[12.5,4,125000,22000,'2 × 2.500 PS','12 Gäste + Crew'],patrol:[5.8,1.8,4500,600,'2 × 1.200 PS','8 Crew'],assault:[6.2,2,6500,900,'2 × 1.600 PS','10 Crew'],sport:[2.9,.55,240,40,'2 × 150 PS','6 Personen'],offshore:[3.5,.75,550,60,'2 × 450 PS','4 Personen'],glider:[3.7,1.2,700,70,'2 × 500 PS','4 Personen'],jet:[1.2,.3,65,0,'170 PS','2 Personen'],tow:[2.9,.55,200,30,'350 PS','6 Personen'],mini:[1.45,.25,25,0,'20 PS','3 Personen'],skiff:[2.1,.65,90,25,'65 PS','4 Personen'],classic:[2.2,.48,110,30,'150 PS','4 Personen']};
  function detailedFacts(type){
    if(type.facts)return type.facts;
    const id=catalogId(type),real=catalogFacts[id];
    if(real)return real;
    const [beam,draft,fuel,water,power,people]=fictionalFacts[id]??fictionalFacts.sport;
    return {beam,draft,fuel,water,power,people};
  }
  function catalogDetails(container,type,locked=false,state={}){
    const expanded=container.querySelector('.catalog-info')?.getAttribute('aria-expanded')==='true';
    const name=type.name??type[1],category=type.category??type[2]??'Wassersport';
    const header=document.createElement('div');header.className='catalog-detail-header';
    const heading=document.createElement('strong');heading.textContent=name+(type.detailed3D?' · 3D mit Crew':'');
    const info=document.createElement('button');info.type='button';info.className='catalog-info';info.textContent='ⓘ';info.setAttribute('aria-label','Katalogdetails zu '+name);info.setAttribute('aria-expanded',String(expanded));
    header.append(heading,info);
    const price=document.createElement('p');price.className='catalog-price';price.textContent=type.rental?'Palma · Wassersport vor Ort':'≈ '+catalogPrice(type)+' · fiktiver Kaufpreis';
    const purchase=Array.isArray(type)?type:type.purchase;
    if(locked&&purchase){const amount=state.prices?.[purchase[0]];price.textContent=amount?amount.toLocaleString('de-DE')+' Goldmünzen · Kaufpreis im Spiel':'Kaufpreis wird geladen …';}
    const more=document.createElement('div');more.className='catalog-more';more.hidden=!expanded;
    const [length,drive,knots,mass,real]=dataFor(type),handling=Array.isArray(type)?type[4]:type.turn;
    const facts=detailedFacts(type),fmt=n=>n.toLocaleString('de-DE',{maximumFractionDigits:2});
    const entries=[['Bootsklasse',category],['Gesamtlänge',fmt(length)+' m'],['Breite',fmt(facts.beam)+' m'],['Tiefgang',facts.draft==null?undefined:fmt(facts.draft)+' m'],['Verdrängung',mass==null?'Nicht veröffentlicht':fmt(mass)+' t'],['Antrieb',drive],['Motorleistung',facts.power],['Höchsttempo',knots+' kn · '+Math.round(knots*1.852)+' km/h'],['Reisegeschwindigkeit',facts.cruise],['Reichweite',facts.range],['Kraftstofftank',facts.fuel==null?undefined:fmt(facts.fuel)+' l'],['Frischwassertank',facts.water==null?undefined:fmt(facts.water)+' l'],['Kabinen',facts.cabins],['Kapazität',facts.people],['Baumaterial',facts.material],...(facts.extras??[])];
    const section=document.createElement('h4');section.textContent=facts.source?'Technische Daten · Modellreferenz':'Technische Daten · fiktive Spielwerte';more.append(section);
    function appendList(rows){
      const list=document.createElement('dl');
      for(const [key,value] of rows){if(value==null)continue;const term=document.createElement('dt'),description=document.createElement('dd');term.textContent=key;description.textContent=value;list.append(term,description);}more.append(list);
    }
    appendList(entries);
    if(facts.source){const source=document.createElement('a');source.href=facts.source;source.target='_blank';source.rel='noopener noreferrer';source.textContent='Original-Datenblatt ansehen ↗';source.className='catalog-source';more.append(source);}
    const game=document.createElement('h4');game.textContent='Im Spiel';more.append(game);
    appendList([['Fahrverhalten',handling>=1.3?'Wendig und direkt':handling>=1?'Ausgewogen':'Ruhig, größerer Wendekreis'],['Einsatz',length<12?'Tagesausflüge und Hafenmanöver':length<30?'Küstenfahrten und längere Ausflüge':'Große Fahrten und vorausschauende Hafenmanöver'],['Preisgrundlage',type.rental?undefined:'Geschätzter, fiktiver Kaufpreis.'],['Verfügbarkeit',type.rental?'Vor Ort in Palma':locked?'Im Spiel freischaltbar':'Fahrbereit']]);
    info.onclick=()=>{more.hidden=!more.hidden;info.setAttribute('aria-expanded',String(!more.hidden));if(!more.hidden&&matchMedia('(max-width: 700px)').matches)requestAnimationFrame(()=>more.scrollIntoView({behavior:'smooth',block:'start'}));};
    container.replaceChildren(header,specPanel(type),price,more);
  }
  function catalogCard(type,selected,locked,action){
    const button=document.createElement('button');button.type='button';button.className='catalog-card';button.setAttribute('aria-pressed',String(selected));
    const preview=document.createElement('canvas');preview.width=192;preview.height=84;
    const c=preview.getContext('2d'),length=Array.isArray(type)?type[3]:type.length;
    const ratio=Math.min(166/length,72/(type.width??length*.34));
    const paint=()=>{c.clearRect(0,0,192,84);c.save();c.translate(96,42);c.scale(ratio,ratio);if(Array.isArray(type))boat(c,{x:0,y:0,a:0},type);else Speedboats.drawBoat(c,{x:0,y:0,a:0},type);c.restore();};
    Hulls.preview(preview,paint);
    if(Array.isArray(type)||type.yacht)Luxury.whenReady(Array.isArray(type)?type:[type.yacht],paint);
    const name=document.createElement('strong');name.textContent=type.name??type[1];
    const meta=document.createElement('small');meta.textContent=(type.category??type[2]??'Wassersport')+' · '+dataFor(type)[0]+' m';
    if(type.detailed3D){
      const badge=document.createElement('small');badge.className='auto-badge';
      badge.textContent='3D · Crew 1:1';button.append(badge);
    }
    const cost=document.createElement('small');cost.className='catalog-card-price';cost.textContent=type.rental?'Vor Ort fahrbar':(locked?'🔒  ':'')+'≈ '+catalogPrice(type);
    button.append(preview,name,meta,cost);button.onclick=action;return button;
  }
  function specPanel(type){
    const [length,drive,knots,mass,real]=dataFor(type),fmt=n=>n.toLocaleString('de-DE',{maximumFractionDigits:2});
    const info=document.createElement('span');info.className='boat-specs';
    for(const line of ['Länge '+fmt(length)+' m',drive,'Max. '+knots+' kn','Verdrängung '+(mass==null?'n. v.':fmt(mass)+' t'),real?'Herstellerdaten':'Spielwerte']){
      const row=document.createElement('span');row.textContent=line;info.append(row);
    }
    return info;
  }
  let realisticInertia=false;
  try{realisticInertia=localStorage.getItem('harbor.realisticInertia')==='1';}catch{}
  const inertiaInputs=document.querySelectorAll('[data-inertia]');
  for(const input of inertiaInputs){
    input.checked=realisticInertia;
    input.addEventListener('change',()=>{
      realisticInertia=input.checked;
      for(const other of inertiaInputs)other.checked=realisticInertia;
      try{localStorage.setItem('harbor.realisticInertia',realisticInertia?'1':'0');}catch{}
    });
  }
  function showInertia(dialog,length){
    const row=dialog.querySelector('.inertia-option');
    row.hidden=!(length>=80);
  }
  function inertia(length){
    return realisticInertia&&length>=80?1.8+(length-80)*.018:1;
  }
  function orderedFleet(){
    return [
      ...fleet.filter(type=>!type[6]),
      ...fleet.filter(type=>type[6]).sort((a,b)=>a[3]-b[3] || a[1].localeCompare(b[1],'de'))
    ];
  }
  async function api(data,name=CaptainProfile.currentName()){
    const res=await fetch(data?'/api/fleet':'/api/fleet?name='+encodeURIComponent(name),data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,name})}:{cache:'no-store'});
    const result=await res.json();
    if(!res.ok||(!result.boats&&!result.ticket))throw Error(result.error||'Flotte nicht erreichbar.');
    return result;
  }
  function unlocked(type,state){
    if(type[6]==='Premium')return !!state.purchased?.includes(type[0]);
    return !type[6]||state.boats.includes(fleet.find(b=>b[6]===type[6])[0])||state.purchased?.includes(type[0]);
  }
  const catalogWallets=new WeakMap();
  function animatePurchase(wallet,before,after){
    const spent=Math.max(0,before-after);
    if(!wallet||!spent)return;
    const count=Math.min(600,spent),duration=Math.min(2600,Math.max(650,spent*9));
    const trail=wallet.querySelector('.coin-trail'),number=wallet.querySelector('b');
    trail.replaceChildren();wallet.dataset.animating='true';wallet.hidden=false;
    const fragment=document.createDocumentFragment();
    for(let i=0;i<count;i++){
      const coin=document.createElement('i');coin.textContent='✦';
      const spread=(i%19-9)/9;
      coin.style.animationDelay=(i*duration/count)+'ms';
      coin.style.setProperty('--fan-x',(spread*115)+'px');
      coin.style.setProperty('--fan-height',(-65-Math.random()*35)+'px');
      coin.style.setProperty('--fall-x',(spread*170)+'px');
      coin.style.setProperty('--fall-y',(95+Math.random()*40)+'px');
      coin.style.setProperty('--spin',(spread*260)+'deg');
      fragment.append(coin);
    }
    trail.append(fragment);
    const started=performance.now();
    function frame(now){
      const progress=Math.min(1,(now-started)/duration);
      number.textContent=(before-Math.floor(spent*progress)).toLocaleString('de-DE');
      if(progress<1)requestAnimationFrame(frame);
      else setTimeout(()=>{trail.replaceChildren();delete wallet.dataset.animating;number.textContent=CaptainProfile.balance().coins.toLocaleString('de-DE');},950);
    }
    requestAnimationFrame(frame);
  }
  function purchaseWallet(parent){
    const wallet=document.createElement('div');wallet.className='catalog-wallet';
    const label=document.createElement('span');label.textContent='Kontostand';
    const number=document.createElement('b');number.textContent=CaptainProfile.balance().coins.toLocaleString('de-DE');
    const unit=document.createElement('span');unit.textContent=' Goldmünzen';
    const trail=document.createElement('div');trail.className='coin-trail';trail.setAttribute('aria-hidden','true');
    wallet.append(label,number,unit,trail);parent.append(wallet);return wallet;
  }
  function armedType(type){return Array.isArray(type)?(['patrol','assault'].includes(type[0])?type[0]:null):type?.armed;}
  function lightId(type){
    return 'light:'+(Array.isArray(type)?(type[0]==='speed'?type[1]:type[0]):type.yacht??type.armed??type.name);
  }
  function showExtras(type){
    const arm=armedType(type),light=lightId(type);
    const dialog=document.querySelector('#boat-extras');
    const items=dialog.querySelector('.extra-items'),status=dialog.querySelector('output');
    const wallet=dialog.querySelector('.catalog-wallet')??purchaseWallet(dialog.querySelector('.extra-wallet'));
    const name=CaptainProfile.currentName();let state=null,busy=false;
    function populate(){
      if(!wallet.dataset.animating)wallet.querySelector('b').textContent=CaptainProfile.balance().coins.toLocaleString('de-DE');
      items.replaceChildren();
      for(const [id,title,description] of [
        [light,'Lichtpaket · '+(type.name??type[1]),'Doppelte Leuchtbreite und 50 % mehr Reichweite für dieses Modell.'],
        ['doubleCannon','Doppelkanone','Zwei Schüsse. Zweiter Schuss nach einer Sekunde manuell auslösbar.'],
        ['doubleTorpedo','Doppeltorpedorohr','Zwei Torpedos. Zweiter Torpedo nach einer Sekunde manuell auslösbar.']
      ]){
        if(id!==light&&!arm)continue;
        if(id==='doubleTorpedo'&&arm!=='assault')continue;
        const row=document.createElement('section'),heading=document.createElement('strong'),copy=document.createElement('p'),button=document.createElement('button');
        heading.textContent=title;copy.textContent=description+(id===light?'':' Dauerhaft für geeignete Boote.');
        const owned=state?.extras?.includes(id)||CaptainProfile.hasExtra(id),price=state?.extraPrices?.[id===light?'light':id];
        button.type='button';button.textContent=owned?'Freigeschaltet':price?'Kaufen · '+price+' Goldmünzen':'Preis wird geladen …';
        button.disabled=owned||busy||!price||CaptainProfile.balance().coins<price;
        button.onclick=async()=>{
          busy=true;populate();status.textContent='Kauf wird geprüft …';
          const before=CaptainProfile.balance().coins;
          try{
            const result=await CaptainProfile.buyExtra(id);
            if(name!==CaptainProfile.currentName()||!dialog.open)return;
            state=result;animatePurchase(wallet,before, result.coins);status.textContent=title+' freigeschaltet!';
          }catch(error){status.textContent=error.message;}
          finally{busy=false;if(dialog.open)populate();}
        };
        row.append(heading,copy,button);items.append(row);
      }
    }
    status.textContent='';populate();dialog.showModal();
    api(undefined,name).then(result=>{if(dialog.open&&name===CaptainProfile.currentName()){state=result;populate();}}).catch(error=>{status.textContent=error.message;});
  }
  function catalogAction(button,type,state,locked,label){
    let actions=button.parentElement;
    if(!actions.classList.contains('catalog-actions')){
      const row=document.createElement('div');row.className='catalog-actions';
      button.before(row);row.append(button);
      const extras=document.createElement('button');extras.type='button';extras.className='catalog-extras';extras.textContent='Extras kaufen';
      row.append(extras);actions=row;
      catalogWallets.set(button,purchaseWallet(row));
    }
    const wallet=catalogWallets.get(button),extras=actions.querySelector('.catalog-extras');
    wallet.hidden=!locked&&!wallet.dataset.animating;
    if(!wallet.dataset.animating)wallet.querySelector('b').textContent=CaptainProfile.balance().coins.toLocaleString('de-DE');
    extras.hidden=false;extras.onclick=()=>showExtras(type);

    const model=Array.isArray(type)?type:type?.purchase;
    const price=locked&&model?state.prices?.[model[0]]:null;
    button.classList.toggle('catalog-buy',locked);
    button.textContent=locked?(price?'Kaufen · '+price.toLocaleString('de-DE')+' Goldmünzen':'Kaufpreis wird geladen …'):label;
    button.disabled=locked&&(!price||CaptainProfile.balance().coins<price)||button.closest('dialog').querySelector('.premium-shop').dataset.busy==='true';
    button.title=locked&&price&&CaptainProfile.balance().coins<price?'Zu wenig Goldmünzen': '';
  }
  async function buyCatalogBoat(dialog,type,state,onPurchase){
    const model=Array.isArray(type)?type:type?.purchase,price=model&&state.prices?.[model[0]];
    const shop=dialog.querySelector('.premium-shop'),status=shop.querySelector('.premium-status');
    if(!price||unlocked(model,state)||shop.dataset.busy==='true'||CaptainProfile.balance().coins<price)return;
    const name=CaptainProfile.currentName(),before=CaptainProfile.balance().coins;
    shop.dataset.busy='true';onPurchase(null);
    const button=dialog.querySelector('#sail,#mallorca-start,#speed-start');
    button.disabled=true;button.textContent='Kauf wird geprüft …';
    try{
      const result=await CaptainProfile.buyBoat(model[0]);
      if(name===CaptainProfile.currentName()&&dialog.open){
        status.textContent=model[1]+' freigeschaltet!';
        animatePurchase(catalogWallets.get(button),before,result.coins);onPurchase(result,model);
      }
    }catch(error){
      if(name===CaptainProfile.currentName()&&dialog.open){status.textContent=error.message;window.alert(error.message);}
    }finally{
      shop.dataset.busy='false';
      if(name===CaptainProfile.currentName()&&dialog.open)onPurchase(null);
    }
  }
  function renderShop(dialog,state,onPurchase,available=orderedFleet()){
    const shop=dialog.querySelector('.premium-shop'),items=shop.querySelector('.premium-items'),status=shop.querySelector('.premium-status');
    items.replaceChildren();
    const wallet=document.createElement('p');
    wallet.textContent='Verfügbar · '+CaptainProfile.balance().coins.toLocaleString('de-DE')+' Goldmünzen';
    items.append(wallet);
    for(const type of available.filter(type=>type[6])){
      const price=state.prices?.[type[0]];
      if(!price||unlocked(type,state))continue;
      const b=document.createElement('button');
      b.type='button';b.textContent=type[1]+' · '+price+' Münzen kaufen';
      b.disabled=shop.dataset.busy==='true'||CaptainProfile.balance().coins<price;
      b.onclick=()=>buyCatalogBoat(dialog,type,state,onPurchase);
      items.append(b);
    }
    if(items.children.length===1){const note=document.createElement('p');note.textContent=state.prices?'Alle Premium-Boote freigeschaltet.':'Preise werden geladen …';items.append(note);}
  }
  const liveries=new WeakMap();
  const hullColors=['#cd6d54','#407c99','#304f78','#287d72','#b69553','#8e759e','#e7e0ca','#465d63','#c4d2d3','#a74448'];
  function markings(c,v,outline,light){
    if(!outline?.length)return;
    if(!liveries.has(v)){
      const color=hullColors[Math.floor(Math.random()*hullColors.length)];
      liveries.set(v,{color,style:Math.floor(Math.random()*4),accent:Math.random()<.5?'#f2ede1':'#203d56'});
    }
    const {color,style,accent}=liveries.get(v);
    const length=Math.max(...outline.map(([x])=>Math.abs(x)))*2;
    const beam=Math.max(...outline.map(([,y])=>Math.abs(y)));
    if(length<12||beam<2)return;
    c.save();c.translate(v.x,v.y);c.rotate(v.a);
    c.globalAlpha=1-light.dark*.62;
    c.beginPath();outline.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
    c.strokeStyle=color;c.lineCap='round';
    const branded=!!Marine.brands[v.speedboat?.yacht??(v.drawType??v.type)?.[0]];
    const trace=(side,inset,width,paint,short=false)=>{
      c.strokeStyle=paint;c.lineWidth=width;c.beginPath();
      const points=outline.filter(([x,y])=>side*y>0&&(!branded||x<length*.16)).sort((a,b)=>a[0]-b[0]);
      if(!points.length)return;
      points.forEach(([x,y],i)=>{const X=short?x*.72:x*.96,Y=y*inset;i?c.lineTo(X,Y):c.moveTo(X,Y);});c.stroke();
    };
    for(const side of [-1,1]){
      trace(side,.91,Math.max(.5,beam*.095),color,style===3);
      if(style===1||style===2)trace(side,.69,Math.max(.7,beam*.08),accent,style===2);
    }
    if(style===2){c.fillStyle=color;c.fillRect(-length*.43,-beam*.42,length*.045,beam*.84);}
    if(style===3&&!branded){c.fillStyle=color;c.fillRect(length*.21,-beam*.18,length*.17,beam*.36);}
    c.restore();
  }
  function boat(c,b,type){
    const [id,,,length,,color]=type;
    const liner=id==='cruise',yacht=['yacht','grande','ocean','aurora'].includes(id);
    c.save();c.translate(b.x,b.y);c.rotate(b.a);
    c.scale(length/100,length/100);
    Luxury.pitchShadow(c,b,50,liner?10:yacht?13:17);Luxury.pitchHull(c,b,50);
    const beam=type[7]?.beam??(liner?10:yacht?13:17);
    if(Hulls.draw(c,b,id,100,2*beam,b.a,false,length)){
      if((id==='patrol'||id==='assault')&&b.v===undefined){
        c.fillStyle='#384a4e';c.beginPath();c.arc(16,0,4,0,7);c.fill();
        c.fillStyle='#a4b4ac';c.fillRect(16,-1,13,2);
      }
      c.restore();return;
    }
    if(type[7]){
      Luxury.draw(c,type);
      Luxury.deckDetails(c,type,type[7].beam);
      c.restore();return;
    }
    const w=liner?10:yacht?13:17;
    const box=(x,y,width,height,fill,r=0)=>{
      c.fillStyle=fill;c.beginPath();c.roundRect(x,y,width,height,r);c.fill();
    };
    const disc=(x,y,r,fill)=>{
      c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    };
    const gradient=c.createLinearGradient(0,-w,0,w);
    for(const [t,col] of [[0,'#768e96'],[.13,'#fff'],[.45,'#f8f6ea'],[.93,'#c7cfd0'],[1,'#506777']])gradient.addColorStop(t,col);
    c.beginPath();c.moveTo(-49,-w*.75);c.quadraticCurveTo(-49,-w,-39,-w);
    c.lineTo(liner?34:10,-w);c.quadraticCurveTo(41,-w*.9,50,0);
    c.quadraticCurveTo(41,w*.9,liner?34:10,w);c.lineTo(-39,w);
    c.quadraticCurveTo(-49,w,-49,w*.75);c.closePath();
    c.shadowColor='#002536aa';c.shadowBlur=5;c.shadowOffsetY=4;
    c.fillStyle=id==='rib'?'#243844':gradient;c.fill();c.shadowColor='transparent';
    c.strokeStyle='#203c47';c.lineWidth=1;c.stroke();c.clip();
    box(-46,-w+2,79,2*w-4,id==='tug'?'#566664':'#bb895a',4);
    for(let i=3;i<2*w-2;i+=2)box(-45,i-w,78,.4,'#ffe9b680');
    if(localBoats.some(m=>m[0]===id)){
      box(-48,-16,92,32,color,12);
      box(-40,-12,62,24,id==='classic'?'#874222':'#344954',7);
      if(id==='mini'){
        for(const x of [-25,3])box(x,-13,7,26,'#ffe7a3',2);
        box(-49,-6,9,12,'#152c38',2);
      }else if(id==='skiff'){
        box(-10,-12,25,24,'#fcf4da',3);box(8,-10,5,20,'#174457');
        for(const y of [-6,6])disc(-26,y,5,'#eb8845');
      }else{
        box(-30,-10,9,20,'#fff1c8',3);box(1,-12,7,24,'#91e4f9',3);
        box(14,-2,36,4,'#ffecbb');
      }
    }else if(liner){
      box(-44,-8,83,16,'#fbfcf5',5);
      for(const side of [-1,1]){
        for(let i=-38;i<=31;i+=4)box(i,side*8-1,3,2,'#fb8b2f',.6);
        box(-29,side*6,59,1,'#285876');
      }
      disc(34,0,7,'#5489a0');disc(35,-1,5,'#acdce5');
      for(const x of [-21,7,21])box(x,-4,10,8,'#2fbad9',3);
      for(let j=0;j<3;j++){disc(-37+j*3,j*2-2,3,['#fa6136','#f3be45','#5d79dd'][j]);}
      box(-8,-5,10,10,'#223b58',2);box(-7,-3,8,2,'#edba57');
    }else if(yacht){
      box(-45,-10,11,20,'#d7ad79',2);
      box(-39,-8,6,16,id==='grande'?'#50baca':'#fff5dc',2);
      box(-29,-11,52,22,'#1c374b',7);
      box(-28,-9,45,18,gradient,6);box(-21,-7,14,14,'#be9868',2);
      for(const side of [-1,1])box(-20,side*5-1,11,2,'#fff9e6',1);
      box(-5,-8,17,16,id==='ocean'?'#e7ebea':'#365267',4);
      box(23,-7,9,14,'#faf4e1',3);
      for(const y of [-5,5])disc(-6,y,2.4,'#fff');
      box(-4,-6,2,12,'#708692');disc(-3,0,2,'#fbfbf9');
      if(id==='grande')box(0,-6,10,12,'#b7d5df',3);
    }else if(id==='sail'){
      box(-29,-11,49,22,gradient,7);box(-21,-8,30,16,'#3b6273',5);
      box(-38,-2,67,4,'#f8fcf8',2);box(4,-14,2,28,'#9babb0');disc(5,0,3,'#304d61');
    }else if(id==='rib'||id==='launch'||id==='riva'){
      box(-39,-12,44,24,id==='rib'?color:'#703922',6);
      for(let x=-35;x<4;x+=15)box(x,-10,8,20,'#fff4d9',3);
      box(3,-13,7,26,'#2d536a',3);box(7,-11,1,22,'#b0e8ed');
      if(id==='rib')box(-49,-6,9,12,'#101e27',2);
      if(id==='riva')box(12,-1,36,2,'#f2e7c2');
    }else{
      box(-29,-14,53,28,'#193d52',6);box(-25,-11,41,22,gradient,4);
      box(-20,-8,25,16,color,3);
      for(let x=-26;x<18;x+=7)for(const y of [-14,11])box(x,y,5,3,'#70a4b7',1);
      if(id==='tug'){
        for(let x=-40;x<25;x+=13)for(const y of [-15,15])disc(x,y,3,'#13232a');
        disc(-35,0,7,'#253944');disc(-35,0,4,'#95adb2');
      }
      if(id==='ferry'||id==='liner')for(const x of [-18,-8,2])box(x,-7,6,14,'#edf6f1',2);
      disc(10,0,3,'#43606e');box(9,-9,2,18,'#fff');
    }
    if(yacht||liner||id==='riva'||id==='liner'){
      for(const side of [-1,1]){
        c.save();c.scale(1,side);
        box(-43,w-1.6,68,.65,'#edf6fa');
        for(let x=-42;x<24;x+=4){
          box(x,w-1.9,.45,1.5,'#526976');
          box(x,w-3,2.7,.85,'#193648');
        }
        for(const x of [-43,-24,18,31]){
          box(x,w-4,2.6,1.2,'#8293a1');
          box(x,w-4,2.6,.4,'white');
        }
        for(let i=0;i<5;i++)box(33+i*1.3,1,.4,6-i*.8,'#f9dfb8');
        c.restore();
      }
      box(36,-.6,9,1.2,'#667f88');
      disc(42,0,1.2,'#eef5f8');
    }
    if(yacht){
      for(const y of [-5,1]){
        box(24,y,7,4,'#af9676',.8);box(24.4,y,6,3.5,'#fffae9',.7);
        box(25,y,1,3.5,'#d7cbbc');
      }
      for(let i=0;i<6;i++)box(-46+i*.8,-7,.35,14,'#f6d69d');
      box(13,-7,4,14,'#193547',1.8);
      for(let j=-5;j<=5;j+=2)box(14,j,2,.48,'#a4ced8');
      disc(-4,0,2.3,'#7793ab');disc(-4.4,-.5,1.8,'#fff');
      if(id==='aurora'){
        box(-41,-9,14,18,'#fff',2);box(-40,-8,12,16,'#116a8a',2);
        box(-39,-7,10,14,'#55d7d9',2);
        for(let i=0;i<4;i++)box(-39+i*2,-6+i,.45,10,'#b5f6ea');
        box(-24,-9,17,18,'#162f49',4);box(-23,-8,15,16,gradient,4);
        for(const y of [-5,1])box(-21,y,10,4,'#dac399',1);
        disc(28,0,8,'#486478');c.strokeStyle='#ffda78';c.lineWidth=.6;
        c.beginPath();c.arc(28,0,6,0,Math.PI*2);c.stroke();
        for(const x of [25,30])box(x,-3,1,6,'#fff');box(25,-.5,6,1,'#fff');
      }
    }
    if(id==='patrol'||id==='assault'){
      if(b.v===undefined){
        disc(16,0,5,'#384a4e');box(14,-2,15,4,'#a4b4ac',1);
      }
      if(id==='assault')for(const side of [-1,1]){
        box(-33,side*12-1.6,15,3.2,'#30434c',1);box(-32,side*12-1,12,1.9,'#a1aca2',.6);
      }
    }
    disc(38,0,1.5,'#657985');
    Luxury.deckDetails(c,type,w);
    c.restore();
  }
  function hullFor(model){
    if(model[7])return Luxury.hull(model);
    const l=model[3]/2,w=model[3]*(model[0]==='cruise'?.10:model[3]>=71&&model[0]!=='liner'?.13:.17);
    return [[l,0],[l*.58,w],[-l,w],[-l,-w],[l*.58,-w]];
  }
  function inspectTraffic(traffic,x,y,padding=10){
    let best=null,score=Infinity;
    for(const boat of traffic){
      const shape=boat.drawType??boat.type,dx=x-boat.x,dy=y-boat.y;
      const cos=Math.cos(boat.a),sin=Math.sin(boat.a);
      const along=Math.abs(dx*cos+dy*sin),across=Math.abs(-dx*sin+dy*cos);
      const beam=Math.max(...hullFor(shape).map(p=>Math.abs(p[1])));
      const edgeDistance=Math.hypot(Math.max(0,along-shape[3]/2),Math.max(0,across-beam));
      if(edgeDistance>padding)continue;
      const priority=edgeDistance*3+Math.hypot(dx,dy)*.15;
      if(priority<score){score=priority;best=boat;}
    }
    return best;
  }
  function create(index,type,parking,difficulty=0,speedboat,voyage){
    const [region,name,landmark,style,top,bottom]=ports[index];
    const ownedBoats=style==='cristo'&&!!voyage;
    const ownedFleet=ownedBoats?fleet.filter(model=>unlocked(model,voyage.fleetState))
      .sort((a,b)=>dataFor(a)[0]-dataFor(b)[0]):[];
    let ownedIndex=0;
    const connected=region==='Mallorca';
    const custom=connected||['west','fork'].includes(style);
    const large=custom||['elbe','park','glass','track','palace','med'].includes(style)||type[3]>90;
    const scale=large?2:1,width=960*scale,height=600*scale;
    const slots=[],walls=[],pontoons=[],traffic=[],walkingObstacles=[];
    const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
    const wall=(...args)=>walls.push(rect(...args));
    const shore=(...args)=>wall(...args.map(v=>v*scale));
    const plan=custom?HarbourPlans.build(style,walls,type[3],landmark):null;
    if(!plan)shore(880,0,80,600);
    if(['med','palace','glass'].includes(style)){
      shore(75,0,37,top[0]+38);
      shore(36,600-bottom[0]-46,76,bottom[0]+46);
    }else if(['park','elbe'].includes(style)){
      shore(14,0,98,top[0]);shore(14,600-bottom[0],98,bottom[0]);
    }

    const order=large?[1,2,8,0,3,4,5,6,7,9,10,11]:[1,2,8,0,3,4,5,6,7];
    const sternOnly=style==='crane'||style==='brick';
    const beam=2*Math.max(...hullFor(type).map(point=>point[1]));
    const spacing=Math.max(24,beam)+[14,10,7][difficulty];
    const clearance=[21,12,5][difficulty];
    const nominalCount=(large?[16,22,28]:[8,11,14])[difficulty];
    const enlarged=largeVesselScale(type)>1;
    const count=sternOnly?Math.floor(768*scale/spacing):enlarged?Math.min(nominalCount,Math.max(4,Math.floor(768*scale/(beam+2*clearance+8)))):nominalCount;
    const pitch=plan?(enlarged?Math.max([84,66,54][difficulty],beam+2*clearance+8):[84,66,54][difficulty]):768*scale/count;
    const berthWidth=sternOnly?pitch-4:Math.min(pitch-7,Math.max(type[3]*.39+2*clearance,[70,48,31][difficulty]));
    const targets=[],bursts=[];
    const rentals=style==='palma'?WaterSports.choices():[];
    for(let row=0;row<2;row++){
      const sign=row?-1:1,profile=row?bottom:top;
      const ownedBeam=ownedBoats?Math.max(beam,...ownedFleet.map(model=>2*Math.max(...hullFor(model).map(point=>Math.abs(point[1]))))):0;
      const sportsPitch=ownedBoats?Math.max(54,ownedBeam+20):style==='palma'&&row===1?Math.min(pitch,60):pitch;
      const positions=[];
      if(plan){
        for(const [left,right,y] of plan.groups[row]){
          const n=Math.floor((right-left)/sportsPitch);
          for(let j=0;j<n;j++)positions.push([left+(j+.5)*(right-left)/n,y]);
        }
      }else for(let i=0;i<count;i++){
        const x=112*scale+(i+.5)*pitch;
        const depth=Math.min(profile[Math.floor(i*8/count)],large?176:142)*scale;
        const y=row?height-depth:depth;
        wall(x-pitch/2,row?y:0,pitch,depth);
        positions.push([x,y]);
      }
      const n=positions.length;
      let freeIndex=0;
      for(const [i,[x,y]] of positions.entries()){
        const sportsQuay=style==='palma'&&row===1;
        const rental=sportsQuay?rentals[i]:null;
        const reserved=sportsQuay?i===rentals.length||i===n-1:i===Math.floor(n*(row?.32:.17))||i===Math.floor(n*(row?.86:.68));
        const localFleet=plan?.island?[4,6,2,4,8,9,4,1]:[3,5,8,0,7,2,4];
        const local=!reserved&&freeIndex++===0?localBoats[row]:!reserved&&i===n-1&&!row?localBoats[2]:null;
        let model=local??(sternOnly?fleet[[0,4,5,8,6,3][i%6]]:plan?fleet[localFleet[i%localFleet.length]]:
          fleet[order[Math.round(i*(order.length-1)/(count-1))]]);
        if(ownedBoats&&!reserved){
          while(ownedFleet[ownedIndex]?.[0]===type[0])ownedIndex++;
          model=ownedFleet[ownedIndex++]??null;
        }
        if(rental)model=['speed',rental.name,'Wassersport',rental.length,rental.turn,rental.color];
        const length=reserved||!model?type[3]:model[3];
        const reach=Math.max(54,length+9);
        const slot={x,edge:y,y:y+sign*(length/2+(reserved?8:5)),a:sign*Math.PI/2,row,i,model,label:(row?'B':'A')+(i+1)};
        const gap=reserved?Math.min(berthWidth,sportsPitch-7):sportsPitch-7;
        Object.assign(slot,{gap:sternOnly?pitch:gap,reach,reserved});
        for(const side of [-1,1]){
          if(sternOnly&&(side<0||i%5!==4))continue;
          const pier=[x+side*(gap/2+3)-3,row?y-reach:y,6,reach];
          if(sternOnly) pier[0]=x+pitch/2-3;
          wall(...pier);pontoons.push(pier);
        }
        slots.push(slot);
        if(reserved)targets.push(slot);
        else if(model&&(ownedBoats||rental||!sportsQuay&&(local||sternOnly||i===n-1||i===0||((i*7+row*3)%10)<[5,7,10][difficulty]))){
          const cached=ownedBoats?voyage.ownedBoats.get(model[0]):null;
          const drawType=ownedBoats?[...model.slice(0,3),length,...model.slice(4)]:model;
          const vessel={...cached,...slot,type:drawType,drawType,originalLength:model[3],slot,speedboat:rental||undefined,ownedId:ownedBoats?model[0]:undefined};
          const pierX=x+gap/2+3,boardingY=y+sign*Math.min(15,length*.36);
          vessel.visitPath=sternOnly&&i%5!==4
            ?[[x-18,y-sign*20],[x,y-sign*8],[x,y+sign*7]]
            :[[x-20,y-sign*20],[pierX,y-sign*20],[pierX,boardingY],[x,boardingY]];
          if(rental?.tow)vessel.skier=WaterSports.session(rental);
          slot.occupant=vessel;traffic.push(vessel);
        }
      }
    }
    // Small local craft lie stern-to along the sheltered face of the mole.
    if(style==='soller'||style==='andratx'){
      const soller=style==='soller';
      for(let i=0;i<(soller?6:4);i++){
        const x=(soller?590:690)+i*21;
        const model=fleet[[1,2,8,4][i%4]];
        const y=(soller?446+i*4:414+i*2.25)-20-model[3]/2;
        traffic.push({x,y,a:-Math.PI/2+(soller?.19:.107),type:model});
      }
      if(!soller){
        for(const [left,y,sign] of [[1540,385,1],[1585,712,-1],[1740,550,1],[1740,550,-1]]){
          for(let i=0;i<(y===550?4:7);i++){
            const model=fleet[[4,2,8,1][i%4]];
            traffic.push({x:left+i*24,y:y+sign*(12+model[3]/2),a:sign*Math.PI/2,type:model});
          }
        }
      }else{
        for(const [x,y,a] of [[431,783,-.7],[521,811,-.25],[570,888,-.48],[636,789,-.2]]){
          traffic.push({x,y,a,type:fleet[4]});
        }
      }
    }
    // Keep fuel fingers clear of permanent residents and mission berths.
    const fuelStations=[];
    for(const fraction of [.3,.7]){
      const slot=slots.filter(s=>!s.row&&!s.reserved&&!s.pump&&!s.occupant?.ownedId)
        .sort((a,b)=>Number(!!a.occupant)-Number(!!b.occupant)||Math.abs(a.x-width*fraction)-Math.abs(b.x-width*fraction))[0];
      if(!slot)continue;
      if(slot.occupant)traffic.splice(traffic.indexOf(slot.occupant),1);
      slot.occupant=null;
      slot.pump=true;
      fuelStations.push({slot,x:slot.x,y:slot.edge,stopX:slot.x,stopY:slot.edge+Math.max(32,type[3]*.55),name,attended:Math.random()>.3});
    }
    if(!fuelStations.length){
      const s=targets[0];
      fuelStations.push({slot:s,x:s.x,y:s.edge,stopX:s.x,stopY:s.y,name,attended:true,private:true});
    }
    if(ownedBoats){
      for(const row of [0,1]){
        const slot=slots.find(s=>s.row===row&&!s.occupant&&!s.pump&&!s.reserved);
        if(!slot)continue;
        const model=fleet[row?8:2];
        const y=slot.edge+(row?-1:1)*(model[3]/2+5);
        slot.y=y;
        slot.occupant={...slot,type:model,slot};
        traffic.push(slot.occupant);
      }
    }
    let ski=speedboat?.tow?WaterSports.session(speedboat):null;
    const start=ski?.start??{x:83*scale,y:height/2};
    if(ski)wall(-40,0,45,height);
    let goal=targets[0],previous=start,carrying=false,visits=0,departing=false;
    let assignment=null,waiting=false,mooring=null,retry=0,activity=1;
    const waitingArea={x:width*.10,y:height*.5+height*.13,label:'W1'};
    const events=[];
    const tasks=document.querySelector('#berth-tasks');
    const guided=()=>demo||tasks.checked||!!assignment||waiting;
    function missionBerth(){
      const next=targets[(visits*3)%targets.length];
      return next===mooring&&targets.length>1?targets[(visits*3+1)%targets.length]:next;
    }
    function release(){
      if(assignment)goal=missionBerth();
      assignment=null;
      waiting=false;
    }
    function allocate(ship){
      if(demo||ski)return 'Bitte erst das Steuer übernehmen.';
      if(assignment)return 'Ihr Platz '+goal.label+' bleibt reserviert.';
      const length=type[3],breadth=2*Math.max(...hull().map(p=>Math.abs(p[1])));
      const suitable=slots.filter(s=>!s.pump&&!s.reserved&&s.reach>=length+6&&s.gap>=breadth+4);
      const candidates=suitable.some(s=>!s.occupant||(activity&&lanes[s.row].eligible.includes(s.occupant)))
        ?suitable:targets.filter(s=>s.gap>=breadth+2&&s.reach>=length+6);
      const free=candidates.filter(s=>!s.occupant&&!s.returning&&s!==mooring&&
        !traffic.some(v=>Math.abs(v.x-s.x)<(breadth+v.type[3]*.36)/2+2&&Math.abs(v.y-s.edge)<length+v.type[3]*.5+8));
      free.sort((a,b)=>a.reach-b.reach||Math.abs(ship.x-a.x)-Math.abs(ship.x-b.x));
      assignment=free[0];
      waiting=!assignment;
      retry=3;
      if(waiting)return 'Alle passenden Plätze belegt. Bitte bei W1 warten. Wir melden uns.';
      goal={...assignment,y:assignment.edge+(assignment.row?-1:1)*(length/2+8)};
      return 'Liegeplatz '+goal.label+' für Sie reserviert. Bitte langsam mit dem Heck zum Kai.';
    }
    // Reserve room for the whole turning circle at the deepest finger pier.
    const north=Math.max(...pontoons.filter(p=>p[1]<height/2).map(p=>p[1]+p[3]));
    const south=Math.min(...pontoons.filter(p=>p[1]>=height/2).map(p=>p[1]));
    const parallel=!!plan||south-north>=144;
    const center=(north+south)/2,offset=parallel?Math.min(66,(south-north)/4):0;
    const lanes=[0,1].map(row=>{
      const y=center+(row?offset:-offset);
      const maxLength=plan?94:sternOnly?55:Math.min(pitch*.9,(south-north-2*offset-6)*.91);
      const eligible=traffic.filter(v=>!v.ownedId&&!v.speedboat&&!localBoats.includes(v.type)&&v.row===row&&v.type[3]<=maxLength);
      return {row,y,eligible,cooldown:1+row*2,cycle:0,moving:null};
    });
    // Only a few owners are active at once; every departing boat needs a boarded owner.
    for(const [i,v] of traffic.entries()){
      if(!v.visitPath)continue;
      const eligible=lanes.some(l=>l.eligible.includes(v));
      if(v.speedboat||eligible||i%4===0){
        v.visit=BoatCrew.visit(v,v.visitPath,i*4+Math.random()*12,eligible);
      }
    }
    function course(lane,slot,v){
      const bias=v.laneBias??0;
      if(plan)return plan.route(lane.row,slot.x).map(([x,y])=>[x,y+bias]);
      const margin=v.type[3]*.5+12;
      const y=Math.max(north+margin,Math.min(south-margin,lane.y+bias));
      return [[slot.x,y],[-110,y]];
    }
    function advance(lane,dt,ship,pedestrian,resolveTraffic){
      lane.cooldown-=dt*activity;
      if(!lane.moving&&activity===0)return;
      if(!lane.moving&&lane.cooldown<=0){
        const {eligible}=lane;
        if(!eligible.length)return;
        let vessel;
        // A visiting boat remains at its berth long enough to board it.
        // Keep it moored while someone is approaching along the pontoon.
        for(let i=0;i<eligible.length;i++){
          const candidate=eligible[lane.cycle++%eligible.length];
          if(candidate.mooredFor>0||candidate.visit&&!candidate.visit.ready)continue;
          if(pedestrian&&Math.hypot(candidate.x-pedestrian.x,candidate.y-pedestrian.y)<candidate.type[3]/2+70)continue;
          vessel=candidate;break;
        }
        if(!vessel)return;
        vessel.visit?.depart();
        events.push({other:true,text:vessel.type[1]+' an Hafenmeister, wir legen von '+vessel.slot.label+' ab. — Verstanden, Ausfahrt langsam passieren.'});
        vessel.laneBias=(Math.random()-.5)*(plan?24:Math.min(70,Math.max(16,(south-north)*.2)));
        lane.moving={vessel,steps:Luxury.roundedRoute([[vessel.x,vessel.y],...course(lane,vessel.slot,vessel)],28).slice(1)};
      }
      if(!lane.moving)return;
      const moving=lane.moving,v=moving.vessel;
      if(!moving.inbound&&Math.abs(v.y-v.slot.edge)>v.type[3]+30)v.slot.occupant=null;
      if(moving.offshore>0){moving.offshore-=dt;v.motionSpeed=0;return;}
      if(!moving.inbound&&!moving.steps.length){
        if(assignment===v.slot||mooring===v.slot||Math.hypot(ship.x-v.slot.x,ship.y-v.slot.y)<(type[3]+v.type[3])*.5||
          traffic.some(b=>b!==v&&Math.hypot(b.x-v.slot.x,b.y-v.slot.y)<(b.type[3]+v.type[3])*.4)){
          moving.offshore=3;return;
        }
        returnToPort(lane,v);
        return;
      }
      if(moving.fueling>0){
        moving.fueling-=dt;v.motionSpeed=0;
        if(moving.fueling<=0){v.fueling=null;moving.station.busy=false;}
        return;
      }
      const [x,y]=moving.steps[0],dx=x-v.x,dy=y-v.y;
      const distance=Math.hypot(dx,dy);
      const docking=moving.inbound&&moving.steps.length===1;
      const pumping=moving.station&&y===moving.station.stopY&&x===moving.station.stopX;
      const speed=docking||pumping?Math.min(14,Math.max(3,distance*.75)):
        (v.x<0?48:[26,32,38][difficulty])*Math.min(1,Math.sqrt(54/v.type[3]));
      const next=Luxury.steerTraffic(v,x,y,dt,speed,docking?v.slot.a:pumping?Math.PI/2:undefined);
      const gap=Math.hypot(next.x-ship.x,next.y-ship.y);
      if(resolveTraffic){if(!resolveTraffic(v,next,dt))return;}
      else if(gap<(type[3]+v.type[3])*.5+6&&gap<=Math.hypot(v.x-ship.x,v.y-ship.y))return;
      v.x=next.x;v.y=next.y;
      if(!next.reached)return;
      if(pumping){
        moving.fueling=6+Math.random()*9;v.fueling=moving.station.slot;
        events.push({other:true,text:v.type[1]+' am Tanksteg. — Verstanden, bitte Motor abstellen.'});
      }
      if(docking&&Math.abs(Speedboats.angleDiff(v.slot.a,v.a))>.025)return;
      moving.steps.shift();
      if(moving.steps.length)return;
      if(moving.inbound){
        v.slot.returning=null;v.slot.occupant=v;
        Object.assign(v,{x:v.slot.x,y:v.slot.y,a:v.slot.a,mooredFor:15+Math.random()*55,yawRate:0,motionSpeed:0,roll:0});
        v.visit?.arrive();
        lane.moving=null;lane.cooldown=[12,9,6][difficulty]+Math.random()*8;return;
      }
      moving.offshore=6+Math.random()*14;
    }
    function returnToPort(lane,v){
      v.slot.returning=v;
      v.laneBias=(Math.random()-.5)*(plan?24:Math.min(70,Math.max(16,(south-north)*.2)));
      const steps=course(lane,v.slot,v).reverse();
      steps.shift();
      // Some captains stop slightly short and adjust before the final approach.
      if(Math.random()<.42){
        const {x,y,a}=v.slot;
        steps.push([x+(lane.cycle%2?1:-1)*4,y+Math.sin(a)*23],[x,y+Math.sin(a)*13]);
      }
      steps.push([v.slot.x,v.slot.y]);
      const fuelDue=(v.fuelTrips=(v.fuelTrips??Math.floor(Math.random()*3))+1)>=3;
      const returnSteps=Luxury.roundedRoute([[v.x,v.y],...steps],24).slice(1);
      const station=fuelDue&&fuelStations.find(s=>!s.private&&!s.busy&&!s.reservedFor&&s.slot.gap>v.type[3]*.38+4&&s.stopY-s.y>v.type[3]/2+3);
      if(station){
        v.fuelTrips=0;
        station.busy=true;
        const approach=course(lanes[0],station.slot,v).reverse().slice(1);
        returnSteps.unshift(...approach,[station.stopX,station.stopY],...approach.slice().reverse());
      }
      lane.moving={vessel:v,inbound:true,station,steps:returnSteps};
    }
    let activeRow=0;
    // The demonstration reserves the fairway. Traffic resumes at handover.
    let demo=false;
    function setDemo(active,ship){
      demo=active;
      previous={x:ship.x,y:ship.y};
      departing=false;
    }
    function tick(dt,ship,reward,pedestrian,resolveTraffic,demand=1){
      if(demo||ski)return;
      activity=demand;
      for(const pump of fuelStations)if(pump.reservedFor>0)pump.reservedFor=Math.max(0,pump.reservedFor-dt);
      if(mooring&&Math.hypot(ship.x-previous.x,ship.y-previous.y)>type[3]*.6+10)mooring=null;
      if(waiting&&(retry-=dt)<=0){
        const reply=allocate(ship);
        if(!waiting)events.unshift({text:reply});
      }
      for(const vessel of traffic){
        vessel.visit?.tick(dt);
        if(vessel.mooredFor>0)vessel.mooredFor=Math.max(0,vessel.mooredFor-dt*activity);
      }
      if(guided()&&!parking&&!departing&&Math.hypot(ship.x-previous.x,ship.y-previous.y)>65){
        departing=true;reward();
      }
      for(let i=bursts.length-1;i>=0;i--){
        bursts[i].age+=dt;
        if(bursts[i].age>1.5)bursts.splice(i,1);
      }
      if(parallel){
        for(const lane of lanes)advance(lane,dt,ship,pedestrian,resolveTraffic);
      }else{
        const lane=lanes[activeRow];
        advance(lane,dt,ship,pedestrian,resolveTraffic);
        if(!lane.moving)activeRow=1-activeRow;
      }
    }
    function confirm(ship,reward){
      if(!guided())return 'Freie Fahrt · Liegeplatz bei Bedarf über UKW anfragen.';
      if(waiting)return 'Bei W1 auf die Freigabe warten.';
      if(demo)return "Zum Anlegen bitte zuerst selbst steuern.";
      if(Math.hypot(ship.x-goal.x,ship.y-goal.y)>[26,18,11][difficulty])return 'Fahre in den markierten Liegeplatz '+goal.label+'.';
      if(Math.hypot(ship.v,ship.sway)>.5)return 'Bitte langsam anhalten.';
      if(sternOnly&&Math.cos(ship.a-goal.a)<.96)return 'Bitte mit dem Heck zum Kai anlegen.';
      if(parking&&Math.abs(Math.cos(ship.a))>[.56,.38,.22][difficulty])return 'Richte das Boot längs zum Steg aus.';
      ship.v=ship.sway=ship.thrust=0;
      bursts.push({x:ship.x,y:ship.y,age:0});
      mooring=assignment??goal;
      assignment=null;waiting=false;
      previous=goal;departing=false;visits++;
      if(!parking){
        carrying=!carrying;
        ship.passengerTransfer={x:goal.x,y:goal.edge+(goal.row?12:-12),loading:carrying,elapsed:0,duration:2.4,count:2};
        ship.deckPassengers=carrying?2:0;
      }
      goal=missionBerth();
      if(parking)reward();
      return (parking?'Eingeparkt · +5 Münzen':carrying?'Gäste an Bord':'Gäste ausgestiegen')+(guided()?' · Weiter zu '+goal.label:' · Freie Fahrt');
    }
    const hull=(model=type)=>model===type&&speedboat?Speedboats.hull(speedboat):hullFor(model);
    function collision(player,contact,ignore,terrainOnly=false){
      const [x,y]=player[0],margin=Math.max(...player.map(p=>Math.hypot(p[0]-x,p[1]-y)))+4;
      for(const poly of walls){
        if(poly.every(p=>p[0]<x-margin)||poly.every(p=>p[0]>x+margin)||
           poly.every(p=>p[1]<y-margin)||poly.every(p=>p[1]>y+margin))continue;
        const hit=contact(player,poly);if(hit)return hit;
      }
      if(terrainOnly)return null;
      for(const v of traffic){
        if(v===ignore)continue;
        if(Math.hypot(x-v.x,y-v.y)>margin+v.type[3]*.55)continue;
        const cos=Math.cos(v.a),sin=Math.sin(v.a);
        const poly=(v.speedboat?Speedboats.hull(v.speedboat):hull(v.type)).map(([x,y])=>[v.x+x*cos-y*sin,v.y+x*sin+y*cos]);
        const hit=contact(player,poly);if(hit)return {...hit,other:v};
      }
    }
    function drawQuays(c){
      walkingObstacles.length=0;
      const gulf=['track','palace'].includes(style),south=gulf||style==='med';
      const box=(x,y,w,h,fill)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);};
      c.save();
      if(plan)plan.draw(c);
      else {
      box(0,0,width,height,south?'#0caaa630':'#172f4a44');
      for(const poly of walls){
        const [[x,y],,[r,b]]=poly;
        box(x-3,y-3,r-x+6,b-y+6,'#163941');
        box(x,y,r-x,b-y,gulf?'#e1c49a':south?'#c3ba8e':'#8c9794');
        for(let j=y+10;j<b;j+=10){
          box(x,j,r-x,.8,'#243b4130');
          for(let k=x+((j-y)%20?9:18);k<r;k+=18)box(k,j-10,.6,10,'#263b3d33');
        }
        box(x,y,r-x,2,'#ffffe370');
        box(x,b-3,r-x,3,'#21313e66');
      }
      }
      for(const [x,y,w,h] of pontoons){
        box(x,y,w,h,'#bd9361');
        for(let j=2;j<h;j+=4){
          box(x,y+j,w,1,'#755638');box(x+1,y+j+1,w-2,.6,'#ffeaaa');
        }
        for(const py of [y+3,y+h-6]){
          box(x-1,py,w+2,4,'#203541');box(x,py,w,2,'#d7e5df');
        }
        for(let j=14;j<h-10;j+=22)box(x-1,y+j,w+2,5,'#203943');
      }
      if(style==='palma'){
        const sportsSlots=slots.filter(s=>s.row===1&&s.i<rentals.length);
        const first=sportsSlots[0],last=sportsSlots.at(-1);
        const x=(first.x+last.x)/2,y=first.edge+48;
        box(first.x-pitch/2,y-15,last.x-first.x+pitch,28,'#176c77');
        c.textAlign='center';c.font='bold 16px system-ui';c.fillStyle='#fff4d5';
        c.fillText('WASSERSPORT · PALMA',x,y+5);
      }
      for(const s of slots){
        if(sternOnly&&s.occupant){
          const sign=s.row?-1:1;
          box(s.x-2,s.edge+(sign<0?-10:0),4,10,'#c4a16d');
          for(let j=1;j<10;j+=2)box(s.x-2,s.edge+sign*j,4,.5,'#765639');
        }
        const y=s.edge+(s.row?17:-17);
        if(plan)continue;
        for(let j=0;j<2;j++){
          const x=s.x+(j-.5)*pitch*.47,h=13+(s.i*9+j*11)%16,base=s.row?height-h-4:5;
          if(style==='park'){
            walkingObstacles.push(rect(x-15,base,30,26));
            for(let k=0;k<6;k++){
              const a=k*2.4;
              c.fillStyle=['#365636','#527b42','#839b48'][k%3];c.beginPath();
              c.arc(x+Math.cos(a)*6,base+12+Math.sin(a)*6,8-k*.45,0,Math.PI*2);c.fill();
            }
          }else{
            walkingObstacles.push(rect(x-12,base,24,h));
            box(x-10,base+4,24,h,'#1c344c66');
            box(x-12,base,24,h,style==='brick'?'#9d5243':south?'#fff1d2':'#c6d4d7');
            box(x-10,base+3,19,h-6,south?'#ce8668':style==='brick'?'#733e31':'#637e93');
            box(x-10,base+h/2,19,1,'#e1e4d7');
            for(let k=-8;k<10;k+=6)box(x+k,base+1,3,2,'#264653');
            box(x+3,base+4,4,4,'#e0decb');
          }
        }
        if(Math.abs(y-(s.row?height:0))>60){
          const py=y+(s.row?26:-26);
          walkingObstacles.push(rect(s.x-13,py-7,24,10));
          box(s.x-13,py-5,26,10,'#40545866');box(s.x-13,py-7,24,10,'#ddd1b8');
          box(s.x-9,py-6,13,8,'#365363');box(s.x-6,py-6,8,8,'#a8563b');
        }
      }
      if(plan){c.restore();return;}
      c.save();c.scale(scale,scale);
      if(style==='track'){
        c.strokeStyle='#414e58';c.lineWidth=16;c.beginPath();c.moveTo(124,67);c.bezierCurveTo(320,-50,560,71,918,36);c.stroke();
        c.strokeStyle='#f9faf3';c.lineWidth=2;c.setLineDash([12,6]);c.stroke();c.setLineDash([]);
      }
      if(style==='crane')for(const x of [310,485,660]){
        box(x,32,28,44,'#4e6774');box(x-26,32,59,19,'#f8f6df');
      }
      if(['tower','palace','gehry','glass'].includes(style)){
        for(let i=0;i<(style==='tower'?1:3);i++){
          c.fillStyle=gulf?'#aa7832':['#46778a','#d7dde0','#a75546'][i];
          c.beginPath();c.ellipse(452+i*52,40,22,18,i*.6,0,Math.PI*2);c.fill();
          c.strokeStyle='#ecf4e3';c.lineWidth=3;c.stroke();
        }
      }
      if(style==='med'){
        const towerY=top[0]+23;
        c.fillStyle='#fff9d8';c.beginPath();c.arc(94,towerY,9,0,Math.PI*2);c.fill();
        c.fillStyle='#dc5244';c.beginPath();c.arc(94,towerY,5,0,Math.PI*2);c.fill();
      }

      c.save();c.translate(940,300);c.rotate(-Math.PI/2);c.fillStyle='#142f37';c.font='bold 16px system-ui';c.fillText(landmark,0,0);c.restore();
      c.restore();c.restore();
    }
    const paths=[...(plan?.walks||[])];
    const guestPaths=slots.filter((_,i)=>i%3===0).map(s=>[s.x-16,s.edge+(s.row?13:-13),s.x+16,s.edge+(s.row?13:-13)]);
    pontoons.forEach(([x,y,w,h],i)=>{
      if(i%4===0)paths.push([x+w/2,y+5,x+w/2,y+h-5]);
      if(i%12===2)guestPaths.push([x+w/2,y+5,x+w/2,y+h-5]);
    });
    function walker(c,t,i,x,y,X,Y,size=1){
      const walkTime=Math.max(2,Math.hypot(X-x,Y-y)/(10+i%6));
      const pause=8+(i%4)*4,period=2*(walkTime+pause),phase=(t+i*13.7)%period;
      const returning=phase>=walkTime+pause;
      const progress=returning?phase-walkTime-pause:phase;
      const moving=progress<walkTime;
      const f=returning?1-Math.min(1,progress/walkTime):Math.min(1,progress/walkTime);
      BoatCrew.guest(c,x+(X-x)*f,y+(Y-y)*f,Math.atan2(Y-y,X-x)+(returning?Math.PI:0),
        t,i,moving?'walk':BoatCrew.activity(t,i,'land'),4.5*size);
    }
    function crew(c,v,model,t,i){
      const length=model[3];
      if(length<40)return;
      c.save();c.translate(v.x,v.y);c.rotate(v.a);Luxury.pitchHull(c,v,length/2);
      const side=length*(model[0]==='cruise'?.065:.089);
      walker(c,t,i,-length*.36,side,length*.19,side,.83);
      if(length>=70){
        walker(c,t,i+3,-length*.3,-side,length*.21,-side);
        for(let j=0;j<(length>=130?4:2);j++){
          const x=-length*.32+j*length*.16;
          BoatCrew.guest(c,x,(j%2?1:-1)*side*1.35,Math.PI/2,t,i*23+9+j,BoatCrew.activity(t,i*23+9+j,'deck'),3.6);
        }
      }
      c.restore();
    }
    function guide(c,ship){
      c.beginPath();c.moveTo(ship.x,ship.y);
      if(plan&&Math.abs(ship.x-goal.x)>berthWidth/2){
        const row=ship.y<600?0:1;
        const y=plan.route(row,ship.x)[0][1],targetY=plan.route(goal.row,goal.x)[0][1];
        if(ship.x>450&&Math.abs(ship.y-600)>Math.abs(y-600))c.lineTo(ship.x,y);
        if(!plan.island&&row!==goal.row&&ship.x>340){
          c.lineTo(320,y);c.lineTo(320,targetY);
        }
        c.lineTo(goal.x,targetY);
      }
      c.lineTo(goal.x,goal.y);c.stroke();
    }
    let quayLayer;
    function prepareQuays(){
      if(quayLayer)return;
      quayLayer=document.createElement('canvas');
      quayLayer.width=width;quayLayer.height=height;
      drawQuays(quayLayer.getContext('2d'));
    }
    function draw(c,ship,t,overview,wake,view,quality,opacity=1,drawModels,waterField){
      prepareQuays();
      c.save();
      c.drawImage(quayLayer,0,0);
      const transform=c.getTransform();
      const textScale=1/Math.max(1,Math.hypot(transform.a,transform.b)/(c.canvas.width/960));
      c.save();c.textAlign='center';c.fillStyle='#153341';
      for(const slot of slots){
        const y=slot.edge+(slot.row?17:-17);
        if(!Luxury.visible(slot.x,y,40))continue;
        c.save();c.translate(slot.x,y);c.scale(textScale,textScale);
        c.font='bold 13px monospace';c.fillText(slot.label,0,4);
        if(style==='palma'&&slot.row===1&&slot.i<rentals.length){
          c.font='bold 10px system-ui';c.fillText(rentals[slot.i].name.replace('Wasserski · ','Ski · '),0,17);
        }
        c.restore();
      }
      c.restore();
      c.textAlign='center';
      plan?.animate(c,t);
      paths.forEach((p,i)=>{if(Luxury.visibleSegment(p[0],p[1],p[2],p[3],28))walker(c,t,i,...p);});
      traffic.forEach((v,i)=>{
        if(!Luxury.visible(v.x,v.y,v.type[3]+350))return;
        waterField.follow(v,v.type);
        Luxury.updatePitch(v,v.type[3],[26,39,54][difficulty]/57,t,v.weatherRough,v.weatherPhase);
        if(width>960){
          Luxury.foam(c,v,v.type[3],t);
          Luxury.bowWave(c,v,v.type[3],t);
        }
        if(!Luxury.visible(v.x,v.y,v.type[3]))return;
        c.save();
        const moving=lanes.some(l=>l.moving?.vessel===v);
        const pose=Harbour.mooredPose(v,t,!moving);
        if(v.speedboat){
          if(v.skier&&moving&&v.x>260&&Math.abs(v.y-height/2)<150)v.skier.draw(c,{...pose,v:2},t);
          Speedboats.drawBoat(c,(v.speedboat.jet||v.speedboat.special)&&!v.visit?.aboard?{...pose,empty:true,crewOwner:v}:pose,v.speedboat);
        }else {boat(c,pose,v.type);if(moving&&!v.visit){const visiting=BoatCrew.leisure(c,v,v.type[3],v.type[3]*(v.type[7]?.beam?2*v.type[7].beam/100:.26),54,t,[ship,...traffic]);if(!visiting)crew(c,v,v.type,t,i);}}
        c.restore();
      });
      if(ski){
        ski.draw(c,ship,t);
        Speedboats.drawBoat(c,ship,speedboat,0);
        c.restore();return;
      }
      if(guided()&&!waiting){
        const half=goal.gap/2-2;
        c.strokeStyle='#ffed84';c.lineWidth=2;c.setLineDash([9,5]);c.lineDashOffset=-t*16;
        c.strokeRect(goal.x-half,goal.y-type[3]/2-5,half*2,type[3]+10);c.setLineDash([]);
        c.fillStyle='#163e49ee';c.fillRect(goal.x-18,goal.y-11,36,22);c.font='bold 15px system-ui';c.fillStyle='#ffeb90';c.fillText(goal.label,goal.x,goal.y+5);
        c.strokeStyle='#b8f5e488';c.lineWidth=2;c.setLineDash([3,10]);guide(c,ship);c.setLineDash([]);
      }
      if(connected){
        c.font='bold 14px system-ui';c.fillStyle='#06374ccc';c.fillRect(12,665,117,27);
        c.fillStyle='#afffea';c.fillText('← Mallorca',70,684);
      }
      c.save();c.globalAlpha*=opacity;
      if(speedboat)Speedboats.drawBoat(c,ship,speedboat,ship.lift);else {boat(c,ship,type);const visiting=BoatCrew.leisure(c,ship,type[3],type[3]*(type[7]?.beam?2*type[7].beam/100:.26),3.3*Math.sqrt(type[4]/1.15),t,traffic);const bracing=type[3]<90&&BoatCrew.draw(c,ship,type[3],type[3]*.35,3.3*Math.sqrt((type[4]??1)/1.15),t,type[3]/largeVesselScale(type));if(!visiting&&!bracing)crew(c,ship,type,t,2);}
      c.restore();
      for(const burst of bursts)firework(c,burst);
      c.restore();
    }
    function overview(c){
      c.fillStyle='#b9ae98';
      for(const poly of walls){
        c.beginPath();
        poly.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
        c.closePath();c.fill();
      }
      if(!guided())return;
      const mark=waiting?waitingArea:goal;
      c.fillStyle='#ffe184';c.beginPath();c.arc(mark.x,mark.y,width*.012,0,Math.PI*2);c.fill();
    }
    const entryBanks=plan?.entryBanks??[Math.min(top[0]*scale,120),height-Math.min(bottom[0]*scale,120)];
    const exterior={
      water:'#26727b',land:plan?.island?'#99a476':'#8c9794',rightLand:true,
      bank:(x,side)=>entryBanks[side<0?0:1]+Math.sin(Math.min(0,x)*.009)*18
    };
    function drawLighting(c,t,light){
      if(plan)plan.lighting(c,t,light);
      for(const slot of slots){
        const y=slot.edge+(slot.row?19:-19);
        if(!Luxury.visible(slot.x,y,pitch+70))continue;
        const brightness=.42+.42*Math.pow(Math.sin(slot.i*.81+slot.row*1.7),2);
        if(slot.i%4===0){
          for(const direction of [-1,1])Daylight.streetLamp(c,slot.x+direction*9,y,0,light.lamps*brightness,.9);
        }else if(slot.i%4===2){
          Daylight.streetLamp(c,slot.x-8,y,slot.row?-Math.PI/2:Math.PI/2,light.lamps*brightness,.8);
        }
        {
          if(!plan){
            const base=slot.row?height-20:14;
            for(const x of [slot.x-pitch*.23,slot.x+pitch*.23]){
              for(let j=0;j<3;j++)Daylight.lamp(c,x-6+j*6,base,10,light.lamps*(j===1?.7:1));
            }
          }
        }
      }
      for(let i=0;i<pontoons.length;i+=3){
        const [x,y,w,h]=pontoons[i],end=y<height/2?y+h-5:y+5;
        if(Luxury.visible(x,end,65)){
          const strength=light.lamps*(i%2?.28:.65);
          Daylight.groundLight(c,x+w/2,y+h/2,Math.PI/2,h*1.2,22,strength);
          Daylight.lamp(c,x+w/2,end,10,strength,'#ffe4a0');
        }
      }
      Daylight.lighthouse(c,54,entryBanks[0]-18,1.05,t,light,index*.7);
      if(connected)Daylight.lighthouse(c,67,entryBanks[1]+24,.73,t,light,index*.7+2);
    }
    return {guestPaths,hornExits:plan?.hornExits??[],fuelStations,ski,connected,index,ownedBoats,speedboat,prepareQuays,walkingObstacles:plan?plan.walkingObstacles:walkingObstacles,drawLighting,setDemo,tick,confirm,draw,traffic,shorelines:walls,ground:walls,shorePlan:plan?.shoreline,
      get mooring(){return mooring;},
      harbour:{allocate,release,events,entryBanks,slots,pontoons,
        get target(){return guided()?(waiting?waitingArea:goal):null;},
        get waiting(){return waiting;}},
      available:v=>!lanes.some(l=>l.moving?.vessel===v),
      board(v){
        release();mooring=null;
        for(const lane of lanes)lane.eligible=lane.eligible.filter(b=>b!==v);
        if(v.slot)v.slot.occupant=null;
        this.speedboat=speedboat=v.speedboat;
        this.ski=ski=speedboat?.tow?WaterSports.session(speedboat):null;
        this.type=type=v.type;
        for(const t of targets)t.y=t.edge+(t.row?-1:1)*(type[3]/2+8);
        previous={x:v.x,y:v.y};departing=true;
      },
      demoBerth(index){
        goal=targets[index%targets.length];
        return {...goal,fairwayY:height/2};
      },overview,collision,hull,type,name,parking,start,width,height,difficulty,exterior,
      inspectBoat(x,y,padding){
        const boat=inspectTraffic(traffic,x,y,padding);
        if(!boat)return null;
        const moving=lanes.some(l=>l.moving?.vessel===boat);
        return {type:boat.type,status:boat.fueling?'Tankt':moving?'Unterwegs':'Am Liegeplatz'};
      },
      get guests(){return carrying?2:0;},
      get task(){
        if(ski)return ski.instruction();
        if(demo)return 'Demo · Liegeplatz '+goal.label+' · Münzen ab Übernahme';
        if(!guided())return 'Freie Fahrt';
        if(waiting)return 'W1 · Auf Freigabe warten';
        return goal.label+(sternOnly?' · Heck zum Kai':'')+' · '+(parking?'Einparken':carrying?'Gäste absetzen':'Gäste abholen')+' · Anlegen bestätigen';
      }};
  }
  function firework(c,burst){
      c.save();c.globalCompositeOperation='lighter';
      for(let k=0;k<3;k++){
        const age=burst.age-k*.19;
        if(age<0||age>1.1)continue;
        c.globalAlpha=Math.max(0,1-age/1.1);
        c.strokeStyle=['#ffbe56','#6bfaff','#ff6e94'][k];c.lineWidth=2.4;
        for(let j=0;j<26;j++){
          const a=j*2.4+k,r=(1-Math.exp(-age*3))*(42+j%6*7);
          const x=burst.x+(k-1)*38,y=burst.y-32-k*12+age*age*46;
          c.beginPath();c.moveTo(x+Math.cos(a)*r*.78,y+Math.sin(a)*r*.78);
          c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);c.stroke();
        }
      }
      c.restore();
  }
  const demoPort=2; // Marina Ibiza
  function choose(parent,getDifficulty,onStart){
    const dialog=document.querySelector('#fleet-dialog'),grid=dialog.querySelector('.fleet-grid');
    let state={boats:[]},selected=0,port=0;
    let sport=null;
    const sports=WaterSports.choices();
    function updateShop(result,type){
      if(result){state=result;if(type){selected=fleet.indexOf(type);sport=null;}}
      populate();renderShop(dialog,state,updateShop);
    }
    function populate(){
      dialog.querySelector('label').hidden=!!sport?.tow;
      dialog.querySelector('p').textContent=sport?.tow
        ?'Bei einem Sturz Gas loslassen. Nach zwei Sekunden im Stand gibt der Fahrer das Startsignal.'
        :'Am Ziel langsam anhalten und „Anlegen“ drücken. Jede Abfahrt bringt eine Münze.';
      showInertia(dialog,fleet[selected][3]);
      grid.replaceChildren();
      const locked=!sport&&!unlocked(fleet[selected],state);
      catalogDetails(dialog.querySelector('.catalog-selection'),sport??fleet[selected],locked,state);
      catalogAction(dialog.querySelector('#sail'),sport??fleet[selected],state,locked,'Ablegen');
      for(const entry of [Speedboats.boats[0],...(ports[port][3]==='palma'?sports:[])]){
        grid.append(catalogCard(entry,sport===entry,false,()=>{sport=entry;populate();}));
      }
      for(const type of orderedFleet()){
        const i=fleet.indexOf(type);
        grid.append(catalogCard(type,!sport&&i===selected,!unlocked(type,state),()=>{sport=null;selected=i;populate();}));
      }
    }
    const status=dialog.querySelector(':scope > output');
    async function refresh(){
      try{
        const name=CaptainProfile.currentName(),result=await api(undefined,name);
        if(name!==CaptainProfile.currentName())return;
        updateShop(result);
        status.textContent='';
      }catch(e){status.textContent=e instanceof SyntaxError?'Flottenserver offline':e.message;}
    }
    dialog.querySelector('#sail').onclick=()=>{
      if(!sport&&!unlocked(fleet[selected],state)){buyCatalogBoat(dialog,fleet[selected],state,updateShop);return;}
      dialog.close();parent.close();
      const auto=port===demoPort&&window.confirm('Endlose Hafen-Demo starten? Münzen gibt es ab der Übernahme. OK = Demo · Abbrechen = selbst fahren');
      onStart({port,auto,difficulty:dialog.querySelector('#port-density').selectedIndex,speedboat:sport,type:sport?['speed',sport.name,'Wassersport',sport.length,sport.turn,sport.color]:fleet[selected],parking:dialog.querySelector('select').value==='park',fleetState:state});
    };
    const title=document.createElement('h3');title.textContent='Häfen';parent.append(title);
    ports.map((p,i)=>i).sort((a,b)=>Number(ports[b][0]==='Mallorca')-Number(ports[a][0]==='Mallorca')).forEach(i=>{
      const [region,name]=ports[i];
      const b=document.createElement('button'),small=document.createElement('small');
      b.textContent=name;
      if(ports[i][3]==='palma')b.append(' · Wassersport');
      if(i===demoPort)b.insertAdjacentHTML('beforeend',' <span class="auto-badge">Demo</span>');
      small.textContent=region+(region==='Mallorca'?' · Ausfahrt links zur Insel':'')+(['crane','brick'].includes(ports[i][3])?' · eng · Heck zum Kai':'')+(['west','fork'].includes(ports[i][3])?' · enge Gabelung':'');b.append(small);
      b.onclick=()=>{
        sport=null;selected=0;port=i;state={boats:[]};dialog.querySelector('#port-density').selectedIndex=getDifficulty();dialog.querySelector('h2').textContent=name;
        dialog.querySelector('.premium-status').textContent='';updateShop(null);
        populate();dialog.showModal();dialog.scrollTop=0;refresh();
      };
      parent.append(b);
    });
    window.addEventListener('captain-balance',()=>{if(dialog.open)updateShop(null);});
  }
  function seaModel(type){
    const [yacht,name,category,size,turn,color]=type;
    const [meters,,knots]=dataFor(type),beam=detailedFacts(type).beam;
    const detailed3D=['liberty','shadow','l63'].includes(yacht);
    return {yacht,name,category,color,meters,beam,detailed3D,length:size,width:size*beam/meters,crewScale:largeVesselScale(type),max:calibratedSpeed(type,3+knots*.16),turn,accel:turn*1.05};
  }
  function passengerCapacity(type){return Math.max(1,Number((detailedFacts(type).people??'').match(/\d+/)?.[0]??6));}
  return {modelLength,scaledSport,lightId,showExtras,passengerCapacity,seaModel,largeVesselScale,calibratedSpeed,headlightQuality,markings,catalogDetails,catalogCard,catalogAction,buyCatalogBoat,islandPort,portCount:ports.length,localBoats,create,choose,orderedFleet,dataFor,detailedFacts,specPanel,showInertia,inertia,api,fleet,firework,boat,hullFor,unlocked,renderShop,inspectTraffic};
})();
