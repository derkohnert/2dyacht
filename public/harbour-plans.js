/* Local coordinates keep the sea on the left. Sampled banks are shared by
   the chart, the promenade and the convex strips used for hull contacts. */
const HarbourPlans=(()=>{
  function build(style,walls,length){
    const soller=style==='soller',island=soller||style==='andratx';
    const west=style==='west',wide=length>90;
    const quay=wide?115:190;
    const banks=soller?[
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
    const end=shores[0].at(-1)[0];
    const blocks=[],walks=[];
    function strip(a,b){
      for(let i=1;i<a.length;i++)walls.push([a[i-1],a[i],b[i],b[i-1]]);
    }
    shores.forEach((s,row)=>strip(s,s.map(([x])=>[x,row*1200])));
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
    if(soller){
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
    const groups=soller?[[[784,1060,200],[1195,1535,200]],[[712,1012,1021]]]:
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
    const tram=shores[1].filter(([x])=>x>=1040).map(([x,y])=>[x+38,y+34]);
    function draw(c){
      let seed=127;
      const rand=()=>((seed=seed*16807%2147483647)/2147483647);
      const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
      const circle=(x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();};
      function line(points,w,color){
        c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
        c.lineWidth=w;c.strokeStyle=color;c.stroke();
      }
      function roof(x,y,a,w,h){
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
      for(const [w,color] of [[152,'#54dfca27'],[80,'#74f3cc40'],[26,'#d0fff368'],[8,'#213d46']])line(coast,w,color);
      c.save();c.clip();box(0,0,1920,1200,island?'#818849':'#a79c86');
      for(let i=0;i<3200;i++){
        const x=rand()*1920,y=rand()*1200;
        if(!island||x>655&&rand()<.52)roof(x,y,Math.sin(x*.009)*.5,23+rand()*27,18+rand()*15);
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
      if(soller){
        line(shores[1].filter(([x])=>x>1040),86,'#f9df9e');
        line(tram,12,'#837363');line(tram,8,'#ded2ab');line(tram,5,'#847566');
        for(const [x,y] of tram){circle(x-14,y-14,6,'#ad7645');circle(x-16,y-16,6,'#fff4d8');}
      }
      c.restore();
      for(const p of blocks){
        line([...p,p[0]],5,'#354852');c.fillStyle='#b9ae98';c.fill();
        line([...p,p[0]],2,'#efe5c8');
      }
      if(!island){
        for(let x=704;x<1740;x+=89)for(const y of [517,644])roof(x,y,0,69,46);
        line([[630,600],[1810,600]],30,'#626966');
        c.setLineDash([12,10]);line([[650,600],[1810,600]],2,'#f4dda1');c.setLineDash([]);
      }
      const labels=soller?[[175,380,'Far de sa Creu'],[152,823,'Cap Gros'],[1240,1144,'Platja d’en Repic']]:
        island?[[942,94,'Club de Vela'],[1295,1050,'Moll de pescadors'],[276,922,'La Mola']]:
        [[1020,574,west?'Westhafen Tower':'Wendebecken']];
      for(const [x,y,text] of labels){
        if(island&&x<200){
          circle(x,y-38,19,'#37454288');circle(x,y-42,16,'#fff5dc');circle(x,y-42,10,'#b74532');circle(x,y-42,6,'#ffe8a6');
        }
        c.textAlign='center';c.font='bold 19px system-ui';c.lineWidth=5;c.strokeStyle='#23383b';c.strokeText(text,x,y);
        c.fillStyle='#fff4d1';c.fillText(text,x,y);
      }
      for(const [x,y,X,Y] of walks)if(island){
        circle(X,Y,7,'#233640');circle(X,Y,5,Y<600?'#ff6553':'#58edab');circle(X-1,Y-1,2,'white');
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
    return {draw,animate,groups,walks,route,island,entryBanks:[banks[0][0][1],banks[1][0][1]]};
  }
  return {build};
})();
