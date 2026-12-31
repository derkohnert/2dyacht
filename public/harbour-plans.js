/* Local coordinates keep the sea on the left. Sampled banks are shared by
   the chart, the promenade and the convex strips used for hull contacts. */
const HarbourPlans=(()=>{
  // Entrance cliffs, outer coves, quay depths, inner basin and breakwater position.
  const bays={
    palma:   [165,268,140,165,1040,1110,1030,970,1850,1080],
    pollenca:[302,383,237,210,944,805,897,1020,1710,1270],
    alcudia: [120,176,302,250,1090,930,1100,1080,1870,910],
    cristo:  [405,310,430,350,795,900,765,830,1780,1180],
    dor:     [226,405,318,255,867,744,980,935,1880,995],
    jordi:   [355,213,167,188,960,825,1060,895,1660,1130]
  };
  function build(style,walls,length,landmark){
    const bay=bays[style],soller=style==='soller',island=!!bay||soller||style==='andratx';
    const [a,b,d,n,e,f,g,s,head,arm]=bay||[];
    const west=style==='west',wide=length>90;
    const quay=wide?115:190;
    const banks=bay?[
      [[0,a],[159,b],[293,b-85],[420,d],[524,d+24],[610,n],[1550,n],[head-80,n+70],[head,590]],
      [[0,e],[140,f],[258,f+47],[425,g],[535,g-32],[610,s],[1550,s],[head-60,s-80],[head,590]]
    ]:soller?[
      [[0,330],[154,431],[225,412],[345,300],[460,340],[555,227],[655,200],[1540,200],[1660,276],[1770,440],[1810,632]],
      [[0,881],[152,751],[246,769],[382,909],[510,952],[685,1080],[966,1100],[1190,1030],[1360,987],[1530,946],[1680,884],[1770,774],[1810,632]]
    ]:island?[
      [[0,224],[172,349],[338,318],[460,394],[610,248],[748,174],[1410,174],[1550,254],[1690,346],[1810,490],[1860,550]],
      [[0,995],[182,882],[302,790],[505,844],[628,1002],[804,1040],[950,969],[1550,969],[1698,861],[1812,664],[1860,550]]
    ]:[
      [[0,86],[235,86],[455,quay],[1810,quay]],
      [[0,1114],[235,1114],[455,1200-quay],[1810,1200-quay]]
    ];
    function smooth(points){
      // Round headlands while preserving the horizontal berth faces.
      if(island)for(let pass=0;pass<3;pass++){
        const next=[points[0]];
        for(let i=1;i<points.length;i++){
          const [x,y]=points[i-1],[X,Y]=points[i];
          if(y===Y)next.push([x,y],[X,Y]);
          else for(const f of [.25,.75])next.push([x+(X-x)*f,y+(Y-y)*f]);
        }
        next.push(points.at(-1));points=next;
      }
      const out=[points[0]];
      for(let i=1;i<points.length;i++){
        const [x,y]=points[i-1],[X,Y]=points[i],n=Math.ceil((X-x)/26);
        for(let j=1;j<=n;j++){
          const t=j/n;
          out.push([x+(X-x)*t,y+(Y-y)*t]);
        }
      }
      return out;
    }
    const shores=banks.map(smooth);
    function nearPromenade(x,y,radius){
      return shores.some(bank=>{
        let lo=0,hi=bank.length-1;
        while(lo<hi){const mid=(lo+hi)>>1;if(bank[mid][0]<x)lo=mid+1;else hi=mid;}
        return Math.abs(y-bank[lo][1])<radius;
      });
    }
    const end=shores[0].at(-1)[0];
    const blocks=[],walks=[];
    function strip(a,b){
      for(let i=1;i<a.length;i++)walls.push([a[i-1],a[i],b[i],b[i-1]]);
    }
    shores.forEach((s,row)=>strip(s,s.map(([x])=>[x,row*1200])));
    // Rendering uses the outer contour, never the seams between collision strips.
    const banksEnd=walls.length;
    walls.push([[end,0],[1920,0],[1920,1200],[end,1200]]);
    function mole(points,r){
      for(let i=1;i<points.length;i++){
        const [x,y]=points[i-1],[X,Y]=points[i],a=Math.atan2(Y-y,X-x);
        const point=(d,s)=>[x+d*Math.cos(a)-s*Math.sin(a),y+d*Math.sin(a)+s*Math.cos(a)];
        const l=Math.hypot(X-x,Y-y);
        const poly=[point(-3,-r),point(l+3,-r),point(l+3,r),point(-3,r)];
        walls.push(poly);blocks.push(poly);walks.push([x,y,X,Y]);
      }
    }
    if(bay){
      mole([[arm,n-12],[arm,n+112],[arm+47,n+145]],10);
      mole(style==='cristo'?[[510,g+10],[563,765],[645,755]]:[[510,g+10],[563,780],[645,751]],12);
    }else if(soller){
      mole([[482,291],[558,440],[752,477]],14);
      mole([[1112,190],[1112,365],[1154,433]],10);
      mole([[1440,970],[1440,886],[1512,857]],9);
    }else if(island){
      mole([[620,230],[662,411],[764,422]],15);
      mole([[1020,175],[1020,355],[1090,388]],10);
      mole([[830,1050],[842,885],[945,814]],12);
      // The inner pontoons leave a narrow fairway at the head of the inlet.
      mole([[1770,385],[1525,385]],8);
      mole([[1790,712],[1570,712]],8);
      mole([[1860,550],[1730,550]],7);
    }else{
      const half=wide?120:west?170:190;
      const ridge=smooth([[west?416:475,8],[604,half-32],[west?1080:820,half],[1810,half]]);
      const sides=[-1,1].map(sign=>ridge.map(([x,h])=>[x,600+sign*h]));
      strip(...sides);blocks.push([...sides[0],...sides[1].reverse()]);
      walks.push([620,600,1750,600]);
    }
    // Each group has level moorings, with gaps for the protective arms.
    const groups=bay?[[[682,arm-46,n],[arm+90,1500,n]],[[700,1480,s]]]:soller?[[[784,1060,200],[1195,1535,200]],[[712,1012,1021]]]:
      island?[[[795,975,174],[1128,1408,174]],[[991,1535,969]]]:
      [[[502,1710,quay]],[[502,1710,1200-quay]]];
    if(soller)mole([[684,1090],[684,1030],[1028,1030],[1028,1100]],9);
    function route(row,x){
      const sign=row?1:-1;
      if(!island){
        const y=600+sign*(wide?257:west?234:248);
        return [[x,y],[485,y],[230,600+sign*142],[-110,600+sign*142]];
      }
      const y=(soller?598:568)+sign*58;
      return [[x,y],[580,y],[318,614+sign*58],[125,592+sign*58],[-110,592+sign*58]];
    }
    const moleWalks=walks.slice();
    const tram=shores[1].filter(([x])=>x>=1040).map(([x,y])=>[x+38,y+34]);
    const windowLights=[],terraceLights=[],walkingObstacles=[],hornExits=[],clipContext=document.createElement('canvas').getContext('2d');
    let clippedToLand=false;
    const obstacle=(x,y,w,h,a=0)=>{
      const cos=Math.cos(a),sin=Math.sin(a);
      if(clippedToLand&&!clipContext.isPointInPath(x+(w*cos-h*sin)/2,y+(w*sin+h*cos)/2))return;
      walkingObstacles.push([[0,0],[w,0],[w,h],[0,h]].map(([u,v])=>[x+u*cos-v*sin,y+u*sin+v*cos]));
    };
    function draw(c){
      windowLights.length=terraceLights.length=walkingObstacles.length=hornExits.length=0;
      let seed=bay?head:127;
      const rand=()=>((seed=seed*16807%2147483647)/2147483647);
      const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
      const circle=(x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();};
      function line(points,w,color){
        c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
        c.lineWidth=w;c.strokeStyle=color;c.stroke();
      }
      function roof(x,y,a,w,h,hiddenByPromenade=false){
        // The promenade is painted over background roofs; their invisible
        // collision boxes must not close the path along the waterfront.
        const cx=x+w/2,cy=y+h/2;
        const onPromenade=nearPromenade(cx,cy,82+Math.hypot(w,h)/2);
        if(!hiddenByPromenade&&!onPromenade)obstacle(x,y,w,h,a);
        c.save();c.translate(x,y);c.rotate(a);
        box(4,6,w,h,'#23343666');box(0,0,w,h,'#fff2d6');
        box(2,2,w-4,h-4,island?'#b4603d':'#435b68');
        box(2,2,w-4,h*.45,island?'#e79260':'#86a0a9');
        for(let i=4;i<w-3;i+=4)box(i,2,1,h-4,'#ffe9c533');
        box(5,5,5,5,'#fff2cf');c.restore();
      }
      c.lineJoin='round';
      box(0,0,1920,1200,island?'#008a982c':'#203d5250');
      const coast=[...shores[0],...shores[1].slice().reverse(),[-100,banks[1][0][1]],[-100,1300],[2020,1300],[2020,-100],[-100,-100],[-100,banks[0][0][1]],shores[0][0]];
      line(coast,4,'#213d4680');
      clipContext.beginPath();coast.forEach(([x,y],i)=>i?clipContext.lineTo(x,y):clipContext.moveTo(x,y));clipContext.closePath();
      clippedToLand=true;
      c.save();c.clip();box(0,0,1920,1200,island?'#818849':'#a79c86');
      for(let i=0;i<3200;i++){
        const x=rand()*1920,y=rand()*1200;
        if(!island||x>655&&rand()<.52){
          const w=23+rand()*27,h=18+rand()*15,angle=Math.sin(x*.009)*.5;
          // The paved shoreline and shop square are painted over the background roofs.
          const edge=bay?n:soller?200:174,start=bay?709:800;
          const underSquare=island&&x+w>start-8&&x<start+702&&y+h>edge-146&&y<edge-23;
          roof(x,y,angle,w,h,underSquare);
        }
        else{
          circle(x+4,y+6,17,'#24392566');
          circle(x,y,15,['#425f37','#687b36','#33553c'][i%3]);circle(x-4,y-5,9,'#94a84e77');
        }
      }
      line(coast,104,'#d5c6a9');line(coast,78,'#726e62');line(coast,47,'#e4d7b6');
      if(island)for(const bank of shores)for(const [x,y] of bank){
        const side=bank===shores[0]?-1:1;
        if(x<530){
          for(let k=0;k<8;k++)circle(x+rand()*22,y+side*rand()*35,4+rand()*9,['#88785d','#ac996f','#c6b995'][k%3]);
        }else if(x<1550&&(!soller||side===-1)&&rand()<.52){
          circle(x+4,y+side*48+6,10,'#34392e59');
          for(let k=0;k<8;k++){
            c.beginPath();c.ellipse(x+5*Math.cos(k*.8),y+side*48+5*Math.sin(k*.8),7,2.4,k*.8,0,7);
            c.fillStyle=k%2?'#497043':'#749440';c.fill();
          }
        }
      }
      if(island){
        const edge=bay?n:soller?200:174;
        const names=['Cafè Mar','Forn','Bodega','Peix fresc','Gelats','Sa Cuina','Mercat','Tapes'];
        const start=bay?709:800;
        box(start-8,edge-146,710,123,'#d9c6a5');
        for(let i=0;i<8;i++){
          const k=(i+(head||0)/10)%8,ink=['#167674','#ab4636','#32567c','#66823d'][k%4];
          const x=start+i*88,y=edge-87-(k%3)*3,w=74+(i%3)*4,h=35+9*(k%3);
          hornExits.push([x+w*.56,y+20,x+w*.56,edge-12]);
          obstacle(x,y-h-9,w,h+29);
          c.save();c.translate(x,y);
          box(5,-h+6,w,84,'#50382655');
          box(0,-h,w,h+22,['#fff0c8','#f4bf92','#efddb9','#fffcdf'][k%4]);
          box(-2,-h-9,w+4,26,'#994b34');box(-2,-h-9,w+4,12,'#dc895a');
          for(let j=0;j<w;j+=4)box(j,-h-8,1,24,'#ffdea44d');
          box(9,-h-12,7,10,'#e6c598');box(8,-h-13,9,3,'#83402e');
          for(let j=8;j<w-6;j+=17){
            box(j-3,-h+20,14,10,ink);box(j,-h+19,8,11,'#fff7dc');
            box(j+1,-h+20,6,9,'#496475');box(j+3,-h+20,1,9,'#ffefcc');
            if((i+j)%4!==0)windowLights.push([x+j+3,y-h+24,8]);
            if(h>32){box(j-1,-h+30,10,3,'#507239');circle(j+2,-h+30,1.8,'#dc4361');}
          }
          box(5,5,w-10,15,'#2c5358');
          for(let j=10;j<w-5;j+=12)windowLights.push([x+j,y+13,11]);
          for(let j=6;j<w-5;j+=12)box(j,6,2,14,'#ffeac4');
          box(2,-1,w-4,9,ink);
          for(let j=2;j<w-5;j+=8)box(j,0,4,8,'#fff4cd');
          box(9,-2,w-18,11,ink);c.fillStyle='#fffae5';c.textAlign='center';c.font='bold 8px system-ui';c.fillText(names[k],w/2,6);
          if(k===1||k===3||k===6){
            // Shopfronts with a produce stand, crates and a potted citrus tree.
            obstacle(x+8,y+28,33,12);
            obstacle(x+48,y+24,16,16);
            box(8,28,33,12,'#8e5a36');
            for(let u=0;u<7;u++)for(let v=0;v<2;v++)circle(12+4*u,32+4*v,2,['#edab38','#b6c353','#ce5840'][u%3]);
            circle(58,34,10,'#4e473866');circle(56,32,8,'#b56340');circle(56,32,7,'#406340');
            circle(54,30,5,'#85a545');circle(53,31,1.8,'#ffc056');circle(58,28,1.6,'#ffd055');
          }else for(const j of [16,54]){
            for(const side of [-1,1])box(j+side*9-2,33,5,6,'#885031');
            circle(j,36,6,'#fff6dc');circle(j+4,39,9,'#53372855');
            for(let l=0;l<8;l++){
              c.beginPath();c.moveTo(j,36);c.arc(j,36,9,l*Math.PI/4,(l+1)*Math.PI/4);
              c.fillStyle=l%2?ink:'#fff4d8';c.fill();
            }
            circle(j-9,36,2.4,'#653b2a');
            terraceLights.push([x+j+7,y+35]);
          }
          c.restore();
        }
      }
      if(soller){
        line(shores[1].filter(([x])=>x>1040),86,'#f9df9e');
        line(tram,12,'#837363');line(tram,8,'#ded2ab');line(tram,5,'#847566');
        for(const [x,y] of tram){circle(x-14,y-14,6,'#ad7645');circle(x-16,y-16,6,'#fff4d8');}
      }
      c.restore();clippedToLand=false;
      for(const p of blocks){
        line([...p,p[0]],5,'#354852');c.fillStyle='#b9ae98';c.fill();
        line([...p,p[0]],2,'#efe5c8');
      }
      if(!island){
        for(let x=704;x<1740;x+=89)for(const y of [517,644]){
          roof(x,y,0,69,46);
          for(let j=9;j<62;j+=12)windowLights.push([x+j,y+44,10]);
        }
        line([[630,600],[1810,600]],30,'#626966');
        c.setLineDash([12,10]);line([[650,600],[1810,600]],2,'#f4dda1');c.setLineDash([]);
      }
      const labels=bay?[[420,d-76,landmark]]:soller?[[175,380,'Far de sa Creu'],[152,823,'Cap Gros'],[1240,1144,'Platja d’en Repic']]:
        island?[[942,94,'Club de Vela'],[1295,1050,'Moll de pescadors'],[276,922,'La Mola']]:
        [[1020,574,west?'Westhafen Tower':'Wendebecken']];
      for(const [x,y,text] of labels){
        if(island&&x<200){
          circle(x,y-38,19,'#37454288');circle(x,y-42,16,'#fff5dc');circle(x,y-42,10,'#b74532');circle(x,y-42,6,'#ffe8a6');
        }
        c.textAlign='center';c.font='bold 19px system-ui';c.lineWidth=5;c.strokeStyle='#23383b';c.strokeText(text,x,y);
        c.fillStyle='#fff4d1';c.fillText(text,x,y);
      }
      for(const [x,y,X,Y] of moleWalks)if(island){
        circle(X,Y,7,'#233640');circle(X,Y,5,Y<600?'#ff6553':'#58edab');circle(X-1,Y-1,2,'white');
      }
    }
    if(island){
      const y=(bay?n:soller?200:174)-30;
      const start=bay?709:800;
      for(let x=start+12;x<start+690;x+=140)walks.push([x,y,Math.min(x+126,start+700),y]);
    }
    function lighting(c,t,light){
      for(const [x,y,r] of windowLights){
        if(!Luxury.visible(x,y,r))continue;
        const strength=light.lamps*(.72+.28*Math.sin(x*3+y)**2);
        Daylight.lamp(c,x,y,r,strength);
        if(strength>.15){
          c.save();c.globalAlpha=strength;c.fillStyle='#ffdc96';c.fillRect(x-2,y-2,4,4);c.restore();
        }
      }
      for(const [x,y] of terraceLights)if(Luxury.visible(x,y,14)){
        Daylight.streetLamp(c,x,y,Math.PI/2,light.lamps*.65,.75);
        for(let j=0;j<4;j++)Daylight.lamp(c,x-12+j*4,y-15+Math.sin(j)*2,6,light.lamps);
      }
      for(const [x,y,X,Y] of moleWalks){
        const angle=Math.atan2(Y-y,X-x),length=Math.hypot(X-x,Y-y);
        const strength=light.lamps*(.35+.5*Math.abs(Math.sin(x*.019+y*.03)));
        for(let d=20;d<length;d+=100){
          const px=x+Math.cos(angle)*d,py=y+Math.sin(angle)*d;
          if(!Luxury.visible(px,py,80))continue;
          for(const side of [-1,1])Daylight.streetLamp(c,px+side*7*Math.cos(angle),py+side*7*Math.sin(angle),angle,strength,.78);
        }
      }
    }
    function animate(c,t){
      if(!soller)return;
      const f=(.5-.5*Math.cos(t*.11))*(tram.length-1.001),i=Math.floor(f);
      const [x,y]=tram[i],[X,Y]=tram[i+1];
      c.save();c.translate(x+(X-x)*(f-i),y+(Y-y)*(f-i));c.rotate(Math.atan2(Y-y,X-x));
      for(const u of [-28,2]){
        c.fillStyle='#8c4225';c.fillRect(u,-8,27,16);
        c.fillStyle='#ffe5ab';c.fillRect(u+2,-5,23,10);
        for(let j=3;j<26;j+=5){c.fillStyle='#294154';c.fillRect(u+j,-7,3,2);c.fillRect(u+j,5,3,2);}
      }
      c.restore();
    }
    return {draw,animate,lighting,walkingObstacles,hornExits,groups,walks,route,island,
      shoreline:{banksEnd,shores,island,soller},entryBanks:[banks[0][0][1],banks[1][0][1]]};
  }
  return {build};
})();
