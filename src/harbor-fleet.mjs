import {artist,ivory,white,ink,teal,red,navy,tan,oak,gold,steel,rubber} from './harbor-art.mjs';

// Plans use the original fleet's equipment, liveries and drive layouts.
// Keep the foredeck clear on armed craft for the game's moving turrets.
export function illustrate(id){
  const {paint,line,grad,rect,oval,moved,clip,shade,metal,cast,bevel,panel,stud,capstan,cleat,rope,wood,
    windowAt,windowPane,vent,cushion,bench,wheel,motor,hull,finish}=artist(id);
  const both=[-1,1],mint='#46bba9',orange='#ef732d',yellow='#f8b532',blue='#2578a4';
  function bow(x=892,y=158){
    panel(x-13,y-17,41,34,gold,4,3);
    for(const a of both)for(const b of both)stud(x+8+a*16,y+b*11,2.4,steel);
    capstan(x+7,y,12);
    paint('M945 140L992 161L946 182Z',metal(137,53,gold),'#492b15',2);
    for(const s of both)stud(953,161+s*12,3);
  }
  function ring(x,y,r=21){
    const p=oval(x,y,r);
    cast(p,5);paint(p,ink);line(p,'#701610',r*.68);line(p,'#ff5426',r*.51);
    moved(x,y,()=>{
      for(let j=0;j<4;j++)moved(0,0,()=>line('M'+r*.75+' 0h'+r*.5,ivory,r*.42),j*Math.PI/2);
    },.78);
    moved(0,-2,()=>line(p,'#ffb97278',2));
  }
  function radar(x,y,r=21){
    panel(x-10,y-r*2,20,r*4,steel,8,7);
    for(const s of both)stud(x,y+s*r*1.82,r*.54,white);
    panel(x-12,y-r*1.47,24,r*2.94,white,9,7);
    stud(x,y,r*.79,steel);stud(x,y-3,r*.48,white);
  }
  function tire(x,y,r){
    stud(x,y,r,rubber);
    paint(oval(x,y,r*.54),'#141716','#888781',3);
    paint(oval(x,y+3,r*.41),'#3a3530');
    for(let i=0;i<20;i++)moved(x,y,()=>{
      line(`M${r*.77} -1L${r*.95} 2`,'#171514a6',2);
    },i*Math.PI/10);
  }
  function rivets(x,y,w,h){
    const n=Math.ceil(w/28);
    for(const v of [y,y+h])for(let i=0;i<=n;i++)stud(x+w*i/n,v,2.4,steel);
  }
  function rails(p){
    line(p,'#30241e93',8);moved(-1,-4,()=>{
      line(p,'#61544b',5);line(p,white,2.8);
    });
  }
  function pulpit(){
    for(const s of both){
      for(let j=0;j<=8;j++){
        const t=j/8,x=641+225*t+76*t*t,y=154+s*(129-104*t*t);
        line(`M${x} ${y-9}v17`,ink,4);line(`M${x} ${y-9}v17`,steel,2);
        stud(x,y+7,3,steel);
      }
      rails(`M641 ${146+s*129}Q754 ${146+s*129} 942 ${146+s*25}`);
    }
  }
  function ladder(x,y,n=5){
    for(let i=0;i<n;i++)panel(x,y+13*i,32,8,steel,3,2);
    for(const u of [x,x+32])line('M'+u+' '+(y-2)+'v'+n*13,ivory,3);
  }
  function roof(x,y,w,h,col=ivory,count=3,rake=28,trim=gold){
    const shell=`M${x} ${y+12}q0 -12 20 -12h${w-40}q20 0 29 30l${rake} ${h}q5 38 -26 39h${-w-rake-3}q-30 -2 -22 -39Z`;
    cast(shell,20);bevel(shell,shade(col,y,h+70,-.31,.1,-.38,-.1,-.27),4);
    const step=(w-14)/count;
    for(let j=0;j<count;j++){
      const u=x+6+j*step,v=y+h+7;
      windowPane(`M${u+4} ${v}h${step-20}l7 42h${-step+6}Z`,u,v,step,42,trim);
    }
    const front=`M${x+w-5} ${y+9}q14 0 20 24l${rake-2} ${h}q0 17 -17 15l-16 -42Z`;
    windowPane(front,x+w,y+14,rake+17,h+12,trim);
    panel(x-3,y-3,w+5,h+5,col,Math.min(24,h*.23),10);
    line(rect(x+10,y+9,w-21,h-20,13),'#603a2445',2);
  }
  function cockpit(x,right,h,col=ivory,trim=gold,seat=true){
    const y=159-h/2,w=right-x;
    const well=rect(x,y,w,h,[38,54,54,38]);
    cast(well,7);paint(well,shade('#553a2b',y,h,-.85,.29,-.15),trim,8);
    clip(well,()=>{
      wood(rect(x+16,y+17,w-27,h-30,18),'#96522d',17);
      line(well,'#27130eb0',28);
    });
    if(seat)bench(x+21,y+15,Math.min(83,w*.25),h-30,col);
    panel(right-77,y+14,58,h-28,oak,11,8);
    for(let j=0;j<4;j++)stud(right-47,y+35+j*15,6,steel);
    wheel(right-78,159+h*.19,19);
    const glass=`M${right-96} ${y}Q${right+24} ${y-15} ${right+13} 159Q${right+21} ${y+h+14} ${right-96} ${y+h}Q${right+35} 159 ${right-96} ${y}Z`;
    cast(glass,7);windowPane(glass,right-83,y,102,h,trim);
    line(`M${right-31} 158h44`,metal(155,7,trim),5);
  }
  function forePad(x,y,w,h,col=ivory){
    const p=`M${x} ${y}q0 -9 12 -9q${w*.65} 0 ${w} ${h*.21}v${h*.58}q${-w*.35} ${h*.21} ${-w} ${h*.21}q-12 0 -12 -9Z`;
    cast(p,8);bevel(p,shade(col,y,h,.1,.25,-.08,-.32),3);
    for(const i of [1,2])line('M'+x+' '+(y+h*i/3-9)+'h'+w,'#3c1b1459',2);
    cushion(x+4,y-4,26,h-8,col,3);
  }
  function beacon(x,y,col=orange){
    stud(x,y,18,gold);panel(x-13,y-32,26,34,col,6,4);
    for(let j=0;j<3;j++)panel(x-14,y-6-10*j,28,4,gold,2,1);
    stud(x,y-33,11,gold);
  }
  function cruiseDeck(){
    const large=id==='cruise',ferry=id==='ferry',color=ferry?blue:large?'#144271':'#693d5e';
    hull({start:6,stern:134,shoulder:660,bow:868,depth:65,color,rail:white,plank:13});
    for(let j=0;j<24;j++)windowAt(66+j*27,326,15,12,steel);
    for(const s of both)for(let j=0;j<(ferry?4:9);j++){
      const x=90+j*(ferry?132:70),y=153+s*128;
      panel(x,y-13,61,26,orange,13,5);panel(x+11,y-10,38,19,white,6,3);
    }
    roof(ferry?190:100,47,ferry?505:617,117,white,ferry?6:11,50,steel);
    if(ferry){
      for(const y of [81,138])for(let j=0;j<4;j++)windowAt(221+57*j,y-14,41,28,steel);
      roof(476,33,178,78,color,3,26,steel);radar(550,67,13);
      for(const y of [97,197])ring(133,y,24);
      ladder(52,119);
    }else{
      panel(128,49,367,110,tan,12,5);
      for(let k=0;k<8;k++)for(const y of [64,145])cushion(151+k*26,y-7,20,19,white,1);
      panel(163,80,182,51,'#2cbac0',22);
      line('M178 108q22 -14 40 0t39 0t43 0t32 0','#a4ffff',3);
      if(large){
        for(const [x,col] of [[214,orange],[246,yellow],[275,mint]]){
          const p=`M${x} 85c-14 -113 -126 -39 -57 -23s-41 74 -80 35`;
          line(p,'#361c177d',16);line(p,col,12);moved(0,-2,()=>line(p,'#fff5bf8c',4));
        }
      }
      roof(506,19,167,68,white,4,32,steel);radar(551,49,13);stud(624,48,22,white);
      panel(378,44,92,94,color,22,11);vent(394,53,60,67,ink,6);
      if(large){
        stud(800,136,54,'#77c1cd');
        clip(oval(800,136,52),()=>{
          for(const d of [-33,0,33]){
            line(`M748 ${136+d}q50 ${d*.38} 104 0M${800+d} 84q${d*.54} 52 0 104`,'#e1ffeb88',2);
          }
        });
      }else{
        for(const y of [114,170])cushion(792,y,61,44,ivory,2);
      }
      ladder(35,110,6);
    }
    capstan(890,158);rope(832,209,14);
  }
  function sunseeker(){
    // Digitised deck landmarks from the three plans supplied with the game.
    const fly=id==='sun100',open=id==='hawk55',cush='#c3b39f';
    const accent=open?'#537485':fly?navy:teal;
    panel(7,42,128,245,open?steel:tan,25,0);
    wood(rect(13,50,120,227,16),open?'#c7c1af':tan,14);
    ladder(76,68);ladder(76,193);
    hull({start:75,stern:132,beam:151,shoulder:613,bow:841,point:10,depth:46,
      color:open?steel:fly?navy:teal,rail:white,deck:open?'#ccc5b4':tan,plank:13});
    for(const s of both){
      const y=163+s*119;
      line(`M229 ${y}l281 ${-s*14}`,rubber,14);
      line(`M229 ${y-4}l281 ${-s*14}`,steel,3);
      for(let i=0;i<4;i++)windowAt(164+113*i,324,84,12,steel);
      cleat(165,y+s*10,steel);
    }
    if(fly){
      // Glass-sided spa, aft lounge, bar and open flybridge.
      panel(139,73,109,177,ivory,25);panel(147,102,92,118,'#46b8c2',16);
      for(let y=126;y<212;y+=21)line(`M160 ${y}q15 -11 31 0t34 0`,'#c7f7ff99',3);
      for(const y of [100,220])panel(136,y,111,6,steel,3);
      cushion(263,48,127,33,cush,3);cushion(373,55,34,73,cush,2);
      panel(262,92,89,51,oak,8);panel(265,224,124,39,ivory,6);
      for(let j=0;j<3;j++)stud(293+j*34,206,12,cush);
      cockpit(414,655,194,ink,steel);
      const arch='M410 47Q545 38 559 69Q594 143 562 246Q546 273 405 263Q512 253 517 229Q543 153 505 76Q479 55 410 47Z';
      cast(arch,12);bevel(arch,shade(white,47,218,.08,0,-.17),4);
    }else if(open){
      cushion(109,79,115,171,cush,3);
      for(const y of [47,220])bench(254,y,69,55,cush);
      panel(253,125,66,74,oak,10);
      cockpit(370,637,218,white,steel,false);
      for(let i=0;i<3;i++)bench(398,66+64*i,87,58,cush);
      for(const s of both)line(`M296 ${163+s*117}L570 ${163+s*101}`,ink,10);
    }else{
      bench(104,88,102,144,cush);
      cockpit(235,696,229,cush,steel);
      const canopy='M435 45H636Q692 160 636 274H435Q491 159 435 45Z';
      cast(canopy,13);bevel(canopy,shade(ink,45,230,0,.2,-.08,-.42));
      windowAt(508,84,51,145,rubber);
      panel(221,43,52,232,white,22,9);radar(248,156,20);
      for(const s of both)stud(247,157+s*80,14,white);
    }
    const x=fly?683:open?673:730;
    forePad(x+34,99,855-x,143,cush);
    for(const s of both){
      cushion(x,136+s*49,47,55,cush,1);
      moved(x+18,158+s*52,()=>cushion(-12,-13,27,27,accent,1),s*.36);
    }
    pulpit();bow(901);
  }
  function yacht(){
    // hull, wheelhouse, flybridge and cockpit differ between the ranges
    const [paintColor,cabin,x,w,rake,fly,seat,stern,shoulder]={
      yacht:[navy,ivory,281,337,60,0,ivory,106,479],
      ocean:['#23576b',white,249,406,51,1,tan,130,608],
      grande:['#59667a',white,212,454,44,2,ivory,124,566],
      aurora:['#112f49',ivory,204,428,42,3,tan,126,595],
      pershing:['#606f81','#ccd3d6',224,384,100,0,ivory,114,499],
      princess:['#123953',white,324,293,59,0,ivory,102,521]
    }[id];
    const swim=id==='princess'?81:55;
    panel(6,64,swim+34,209,tan,16,0);
    wood(rect(12,70,swim+28,195,14),tan,15);ladder(13,172);
    hull({start:swim,stern,shoulder,bow:id==='pershing'?725:814,color:paintColor,rail:cabin,plank:14});
    for(let j=0;j<6;j++)windowAt(156+j*73,321,49,15,steel);
    const aft=swim+30;
    bench(aft,79,59,159,seat);
    if(x-aft>123){
      for(const y of [57,223])cushion(aft+24,y,x-aft-39,35,seat,1);
      panel(aft+85,104,Math.min(52,x-aft-97),96,oak,14,7);
    }
    if(id==='princess'){
      // V50 sports hardtop, wraparound glazing and aft sunpad.
      cushion(103,92,94,130,ivory,3);
      const screen='M316 52L558 43Q726 63 711 161Q703 272 548 267L303 253L364 197Z';
      cast(screen,14);windowPane(screen,303,43,408,224,steel);
      const hardtop='M291 46Q442 34 575 54Q663 150 570 239Q422 248 283 229Q361 138 291 46Z';
      cast(hardtop,12);bevel(hardtop,shade(white,39,203,.08,.23,-.27),4);
      windowAt(453,71,109,137,steel);
      for(const v of [102,175])line('M453 '+v+'h110',ivory,6);
      radar(390,146,23);
      forePad(730,108,109,115);
      pulpit();bow(898);cleat(144,296,steel);cleat(558,297,steel);
      return;
    }
    roof(x,38,w,145,cabin,Math.round(w/80),rake,steel);
    if(fly){
      panel(x+21,51,w*.39,111,tan,10);
      if(fly===2){
        panel(x+32,66,w*.31,81,'#339aa5',20);
        for(let i=0;i<4;i++)line(`M${x+48} ${83+i*15}q15 -9 31 0t34 0t34 0`,'#cbfffaa1',2);
        for(let i=0;i<3;i++)stud(x+46+i*42,62,7,steel);
      }
      else for(const s of both)cushion(x+35,95+s*22,w*.29,34,seat,2);
      roof(x+w*.45,14,w*.45,77,fly===3?navy:white,3,16,steel);
      radar(x+w*.55,49,14);stud(x+w*.78,49,24,white);
    }else{
      const p=`M${x+w*.49} 51l${w*.48} 5l${rake*.49} 107l${-w*.56} 6Z`;
      windowPane(p,x+w*.49,51,w*.52,116,steel);
      line('M'+(x+w*.52)+' 109h'+w*.53,ink,6);
      if(id==='pershing'){
        for(const y of [72,125])vent(x+21,y,78,39,steel,8);
        for(const y of [56,165])line('M323 '+y+'h216',navy,6);
      }
      else radar(x+54,109,22);
    }
    if(fly===3){
      paint(oval(789,156,62),teal,white,6);
      for(const u of [770,808])panel(u,120,7,70,white,2,1);
      panel(770,151,43,7,white,2,1);
    }else forePad(x+w+rake+19,110,847-x-w-rake,113,seat);
    pulpit();bow(898);cleat(144,296,steel);cleat(558,297,steel);
  }
  function working(){
    const tug=id==='tug',fish=id==='skiff',armed=!tug&&!fish;
    const [color,col,stern,shoulder]={
      tug:[ink,red,129,611],skiff:[teal,ivory,88,498],patrol:['#41554e','#849183',106,510],
      assault:['#2c404e','#5d7481',95,606],enemy0:['#762a19','#ad4232',98,500],
      enemy1:['#1b4858','#247d86',84,425],enemy2:['#352f4e','#675281',117,601]
    }[id];
    hull({color,rail:armed?steel:tug?rubber:oak,deck:armed?'#778182':tan,plank:armed?0:18,stern,shoulder,
      start:tug?19:8,depth:tug?70:52,beam:tug?136:146,bow:tug?911:800});
    if(tug){
      for(const y of [38,287])for(const x of [165,362,611,742]){
        tire(x,y,32);
      }
      for(const y of [84,145,206])tire(40,y,34);
      for(const y of [93,213])capstan(137,y,20);
      panel(198,72,131,166,ink,24);stud(262,149,58,steel);rope(262,149,48);stud(262,146,16);
      for(const y of [68,217]){stud(438,y,36,red);stud(438,y,26,rubber);paint(oval(438,y-3,18),ink);}
    }else if(fish){
      panel(100,83,166,159,teal,17);
      for(let i=0;i<5;i++){
        const x=120+28*i;
        line('M'+x+' 97v126M106 '+(104+27*i)+'h150','#fbe6b2ac',4);
      }
      capstan(311,165,32);rope(145,182,41);
    }else{
      for(const y of [55,244]){
        line('M74 '+y+'h636','#29282085',2);
        rivets(82,y,159,9);
      }
      panel(59,73,170,174,color,13);
      rivets(71,83,145,152);
      for(const s of both){
        vent(76,139+s*39,130,44,steel,12);
        if(['assault','enemy2'].includes(id)){
          const y=154+120*s;panel(116,y-16,404,32,steel,16);panel(133,y-16,39,32,color,8);
          panel(425,y-16,25,32,red,5);
        }else cleat(224,154+128*s,steel);
      }
      if(id==='patrol'||id==='enemy1')ladder(263,106,7);
      else rope(265,154,26);
      for(const y of [78,216])cleat(660,y,steel);
    }
    const x=tug?489:fish?386:322,w=tug?233:fish?236:245;
    roof(x,49,w,127,tug||fish?ivory:col,tug?3:2,30,armed?steel:gold);
    panel(x+12,61,w-24,100,col,13,4);vent(x+32,79,68,60,ink);
    if(fish)beacon(x+w-56,113);else radar(x+w-63,109,22);
    if(armed){
      rivets(x+24,69,w-48,82);
      for(const s of both)stud(x+w-4,116+s*52,7,s<0?red:mint);
    }
    if(!armed||id==='patrol')ring(x-21,202);
    if(tug){beacon(x+120,65);capstan(797,158,24);}
    else if(fish){rope(748,142,38);cleat(275,290);}
    else {windowAt(780,129,65,59,steel);vent(696,130,49,58,steel);}
    bow(885);
  }
  function wooden(){
    const [color,deck,trim,seat,stern,shoulder,left,right]={
      riva:[teal,'#a74e23',gold,'#fce5b2',112,471,249,569],
      classic:[red,oak,gold,ivory,98,445,312,604],
      liberty:[navy,'#ad5d32',steel,'#df9f62',91,484,306,593],
      launch:[teal,tan,gold,'#86c7b1',57,434,148,661]
    }[id];
    const {surface}=hull({color,rail:oak,deck,stern,shoulder,bow:id==='launch'?799:741,plank:16});
    clip(surface,()=>{
      for(const s of both){
        line(`M31 ${159+s*70} Q446 ${159+s*154} 954 161`,ivory,5);
        if(id==='riva')line(`M38 ${159+s*64} Q446 ${159+s*146} 952 161`,gold,2);
      }
      line('M63 160H958',ivory,7);
    });
    if(id==='riva'){
      for(const y of [83,162])cushion(92,y,139,75,ivory,3);
      for(const y of [98,196])vent(48,y,33,32,steel,4);
    }
    if(id==='classic')bench(105,79,123,150,red);
    if(id==='liberty'){
      for(const y of [78,215])vent(153,y,108,27,steel,10);
      windowAt(699,127,81,66,steel);
    }
    cockpit(left,right,id==='launch'?208:190,seat,trim);
    if(id==='launch'){
      for(const y of [76,201])cushion(240,y,224,45,ivory,2);
      panel(292,127,102,57,oak,28);
      bench(482,113,67,86,seat);
      rope(772,151,35);
    }else{
      for(const y of [83,167])bench(right-196,y,73,71,seat);
    }
    cleat(240,26,trim);cleat(240,292,trim);capstan(825,161);bow();
  }
  function tender(){
    const [color,rail,deck,n,seat,top,stern]={
      rib:[red,rubber,tan,1,red,false,121],mini:[yellow,yellow,'#a8804b',1,ivory,false,110],
      wally:[teal,'#649d92',tan,4,ivory,ink,133],shadow:[ink,rubber,'#ab805b',2,'#ac2721',ink,118],
      pzero:[red,'#55585b',tan,0,'#bf4034',false,120]
    }[id];
    const rib=['rib','mini','pzero'].includes(id),small=id==='mini';
    const start=n===4?99:n?109:9;
    hull({start,stern,color,rail,deck,tube:rib,shoulder:small?645:575,bow:small?917:839,plank:20,point:small?52:17});
    for(let i=0;i<n;i++)motor(6,162+(i-(n-1)/2)*(n===4?65:108),115,n===4?59:n===2?93:108);
    if(rib){
      for(const y of [30,291]){
        for(const x of [243,527])panel(x,y-8,81,16,color,8);
      }
    }
    if(small){
      for(const x of [236,453]){panel(x,72,78,180,oak);wood(rect(x+4,75,70,171,4),tan,33);}
      rope(712,162,42);
      for(const s of both)line(`M245 ${162+s*77}L672 ${162+s*48}`,metal(66,220),10);
    }else{
      const left=start+36;
      if(top||!n)for(const y of [65,164])cushion(left,y,158,92,seat,3);
      else bench(left,83,79,157,ink);
      cockpit(top?371:322,top?612:577,rib?159:190,seat,steel);
      if(top){
        forePad(681,102,133,126,seat);
        for(const s of both){
          const y=160+s*116;
          cleat(224,y,steel);cleat(647,y,steel);
          rails(`M663 ${y}Q797 ${y} 913 ${160+s*38}`);
          for(const u of [176,307,438,569])windowAt(u,326,78,13,steel);
        }
        const p=id==='shadow'?'M335 68L602 58L625 93L625 208L599 237L335 226Z':rect(362,59,236,174,19);
        cast(p,20);bevel(p,shade(top,49,188,-.19,.25,0,-.4),5);
        for(const y of [74,213])line('M388 '+y+'h187',color===ink?red:steel,4);
        radar(402,142,24);
        rivets(391,84,175,119);
      }else if(!n){forePad(637,110,161,111,seat);vent(252,87,38,130,steel);}
      else rope(725,163,32);
    }
    if(!small)capstan(854,163,12);
  }
  function racer(){
    const [color,base,wings,seat,motors]={
      sport:[orange,white,536,ivory,2],ski:['#009fae',white,473,teal,1],tow:[yellow,navy,584,ivory,0],
      offshore:[red,white,608,ink,0],glider:[mint,steel,539,ink,0],marauder:['#d7261d',red,585,ivory,0],
      l63:['#abd02c',ink,662,tan,0]
    }[id];
    const fast=['offshore','marauder','glider'].includes(id),l63=id==='l63';
    const foil=id==='glider';
    const {surface}=hull({start:motors?95:9,stern:foil?77:fast?122:102,shoulder:foil?475:fast?395:494,bow:l63?854:731,
      color,rail:base,deck:base,plank:0,depth:48});
    clip(surface,()=>{
      if(!fast)wood(rect(0,14,585,300),tan,19);
      for(const s of both){
        paint(`M0 ${161+s*72} L984 161 L0 ${161+s*187}Z`,color);
        line(`M240 ${161+s*101} L969 161`,white,6);
        line(`M44 ${161+s*153} L832 ${161+s*51}`,ink,5);
      }
      if(!l63)paint('M374 130L961 161L374 192Z',color);
    });
    if(motors)for(let i=0;i<motors;i++)motor(5,163+(i-(motors-1)*.5)*105,100,92);
    if(fast){
      for(const s of both){
        if(foil){
          const v=161+s*48;
          panel(48,v-26,161,52,teal,21);vent(76,v-17,109,34,ink,9);
          const strake=`M142 ${161+s*90}L241 ${161+s*144}L431 ${161+s*144}L621 ${161+s*88}Z`;
          bevel(strake,shade(mint,23,279,.08,-.24),3);
          line(`M216 ${161+s*114}h207`,white,6);
        }else{
          panel(49,120+s*52,193,78,color,10);vent(72,134+s*52,140,48,ink,12);
        }
      }
      cockpit(266,wings,192,seat,steel,false);
      for(const y of [83,165])bench(315,y,95,71,seat);
      if(id!=='marauder'){
        const canopy=foil?'M388 83Q664 55 698 161Q659 268 388 230L473 162Z':
          'M354 66Q628 55 652 160Q629 264 354 246L433 210V109Z';
        windowPane(canopy,354,66,300,182,steel);
        line('M433 161H650',color,10);
      }
    }else if(l63){
      for(const y of [67,164])cushion(59,y,189,92,tan,3);
      const glass='M240 43H603L737 113V201L615 265H240L306 166Z';
      cast(glass,14);windowPane(glass,240,43,497,220,steel);
      const hardtop='M291 47L558 36L637 78L635 218L562 254L286 229L321 142Z';
      cast(hardtop,15);bevel(hardtop,shade(color,39,216,.3,0,-.22));
      for(const s of both)line(`M316 ${145+s*76} l205 ${s*10} l60 ${-s*31}`,ink,7);
      vent(346,99,49,86,ink);
      forePad(749,130,88,77,tan);
    }else{
      cockpit(211,wings,201,seat,steel);
      for(const y of [76,166])bench(wings-184,y,68,76,seat);
      if(id==='tow'){
        panel(321,33,22,244,steel,9);stud(332,150,14);
        line('M139 84L329 36M139 236L329 274',steel,7);
      }
      cleat(250,300,steel);
    }
    if(!l63)windowAt(726,136,54,49,steel);
    capstan(880,162,9);
  }
  function sailing(){
    hull({start:7,stern:71,shoulder:432,bow:708,rail:white,deck:tan,color:navy,plank:16});
    cockpit(103,375,148,ivory,steel,false);
    for(const y of [84,198])cushion(155,y,157,35,ivory,1);
    wheel(164,159,32);
    roof(383,69,279,107,white,4,43,steel);
    for(const x of [414,582])windowAt(x,94,58,51,steel);
    for(const s of both){
      const y=157+s*119;
      line(`M72 159L541 ${y}L943 159`,steel,3);stud(541,y,10,steel);
      capstan(293,157+s*98,13);
    }
    const sail='M190 154L527 87L550 134L534 181L195 178Z';
    cast(sail,13);bevel(sail,shade(white,91,92,-.22,0,-.16,.22,-.32));
    for(let x=237;x<520;x+=57)line(`M${x} 177L${x-13} ${151-(x-237)*.19}`,'#755b4266',2);
    panel(176,164,374,14,steel,6);stud(551,140,23,steel);rope(773,160,29);bow();
  }
  function personal(){
    if(id==='waterbike'){
      for(const y of [61,300])moved(0,y,()=>{
        const p='M7 0Q7 -58 95 -58H759Q897 -65 994 -4Q992 48 747 54H93Q7 51 7 0Z';
        bevel(p,shade(teal,-58,113,-.23,.43,0,-.36,-.79),4);
        line('M56 19H756Q880 12 938 1',ivory,7);panel(167,-36,512,41,rubber,16);
      });
      for(const x of [192,651])panel(x,48,51,269,steel,11);
      panel(110,154,737,49,mint,16);
      stud(467,175,38,steel);panel(449,103,23,143,steel,7);
      for(const y of [99,229])panel(416,y,86,24,ink);
      cushion(221,116,158,119,ink,1);panel(683,91,23,160,rubber);
    }else if(id==='hovercraft'){
      const p=rect(9,24,980,340,154);
      bevel(p,shade(rubber,24,340,0,.24,-.08,-.52),6);
      clip(p,()=>{for(let x=31;x<980;x+=39)line('M'+x+' 12v370','#130f0a92',4);});
      panel(49,52,887,240,yellow,94);
      roof(388,44,327,144,ivory,3,83,steel);
      for(const x of [423,527])windowAt(x,64,76,103,steel);
      beacon(658,124);
      stud(226,162,143,steel);paint(oval(226,162,124),ink);
      for(let i=0;i<8;i++)moved(226,162,()=>paint('M0 0L85 -29Q147 -25 106 11Z',steel),i*Math.PI/4);
      for(let x=-100;x<=100;x+=20){
        const h=Math.sqrt(124**2-x*x);line(`M${226+x} ${162-h}v${2*h}`,rubber,5);
      }
      stud(226,162,32,yellow);
    }else if(id==='canoe'){
      const p='M10 165Q463 -139 990 165Q461 477 10 165Z';
      paint('M10 165Q463 -139 990 165L932 225Q461 501 68 225Z',shade(oak,155,210,0,-.4),ink,4);
      wood(p,tan,29);line(p,oak,16);line(p,ivory,4);
      clip(p,()=>line(p,'#32160755',60));
      for(const x of [252,623])panel(x,61,72,206,oak);
      line('M104 155L863 169',oak,18);
      paint('M663 162Q757 104 896 168Q789 233 663 162Z',tan,oak,4);
      rope(198,151,33);
    }else{
      const stand=id==='standup',mini=id==='minijet',color=mini?'#e6534a':stand?'#7bad31':orange;
      hull({stern:95,shoulder:577,bow:905,depth:45,point:28,color,rail:rubber,deck:color,plank:0});
      if(mini){
        cockpit(144,682,220,ivory,steel);
        bench(306,63,149,186,red);motor(4,161,119,108);
      }else{
        panel(67,50,612,215,ink,61);
        for(let x=128;x<544;x+=39)panel(x,64,14,181,rubber,6,2);
        const hood='M565 67Q834 6 943 159Q839 296 565 248L620 164Z';
        cast(hood,8);bevel(hood,shade(ivory,48,215,.3,0,-.34),4);
        for(const s of both)line(`M664 ${156+s*66}L868 157`,color,14);
        if(!stand){cushion(128,87,330,134,ink,2);cushion(320,107,198,98,rubber,1);}
        panel(392,144,352,32,ink,12);
        panel(491,58,24,197,rubber);stud(503,155,28,steel);
        for(const y of [43,214])panel(482,y,42,55,ink);
        windowAt(656,106,82,103,steel);
      }
    }
  }
  if(['ferry','cruise','liner'].includes(id))cruiseDeck();
  else if(['tug','skiff','assault','patrol','enemy0','enemy1','enemy2'].includes(id))working();
  else if(['riva','classic','liberty','launch'].includes(id))wooden();
  else if(['rib','mini','wally','shadow','pzero'].includes(id))tender();
  else if(['jet','standup','hovercraft','waterbike','canoe','minijet'].includes(id))personal();
  else if(['sport','ski','offshore','tow','glider','marauder','l63'].includes(id))racer();
  else if(id==='sail')sailing();
  else if(['sun100','hawk55','pred65'].includes(id))sunseeker();
  else yacht();
  return finish();
}
