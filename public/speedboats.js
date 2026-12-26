const Speedboats=(()=>{
  // Navigation coordinates are larger than the 960 × 600 playing viewport.
  const routes=[
    {name:'Blaue Passage',width:4400,height:2750,start:[310,2180],goal:[4080,570],
      obstacles:[[1050,1820,210],[2100,1370,290],[2980,850,180],[3400,1700,320],[1520,590,160]]},
    {name:'Inselrennen',width:5200,height:3250,start:[420,2600],goal:[4770,600],
      obstacles:[[1150,2230,300],[1900,1280,370],[2740,1840,260],[3600,1010,350],[4280,2120,300],[780,850,170]]},
    {name:'Riffpassage',width:6000,height:3750,start:[480,680],goal:[5540,3060],
      obstacles:[[1350,970,260],[2020,1640,360],[3000,1190,240],[3500,2590,390],[4380,2120,270],[4850,1270,340],[1850,2950,250]]}
  ];
  const boats=[
    {name:'Sportboot',category:'Wendig',length:70,width:27,max:9,accel:1.55,turn:1.8,color:'#ffad55'},
    {name:'Offshore-Racer',category:'Rennboot',length:92,width:31,max:11.5,accel:1.75,turn:1.45,color:'#ec6363'},
    {name:'Hydro-Gleiter',category:'Gleitboot',length:94,width:37,max:14.5,accel:1.85,turn:1.32,color:'#78e5db',glider:true}
  ];
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));

  function hull(type){
    const l=type.length/2,w=type.width/2;
    return [[l,0],[l*.55,w*.72],[0,w],[-l,w*.87],[-l,-w*.87],[0,-w],[l*.55,-w*.72]];
  }
  function drawBoat(c,ship,type,lift=0){
    c.save();c.translate(ship.x,ship.y);c.rotate(ship.a);
    const l=type.length/2,w=type.width/2;
    // The displaced shadow and widening gap make the raised hull readable from above.
    c.fillStyle='rgba(3,28,40,.34)';
    c.beginPath();c.ellipse(-3+lift*6,7+lift*17,l*.94,w*.83,0,0,Math.PI*2);c.fill();
    c.translate(0,-lift*9);
    if(type.glider){
      c.strokeStyle='#9caeb1';c.lineWidth=3;
      c.beginPath();c.moveTo(-l*.58,-w*.5);c.lineTo(-l*.64,-w-5);
      c.moveTo(-l*.58,w*.5);c.lineTo(-l*.64,w+5);c.stroke();
      for(const side of [-1,1]){
        c.fillStyle='#e5fbef';
        c.beginPath();c.ellipse(-l*.54,side*w*.82,l*.37,4.5,0,0,Math.PI*2);c.fill();
      }
    }
    const poly=hull(type);
    c.beginPath();poly.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
    c.fillStyle='#f8f6e5';c.fill();c.strokeStyle='#173e4c';c.lineWidth=1.6;c.stroke();
    c.fillStyle=type.color;
    c.beginPath();c.moveTo(l*.84,0);c.lineTo(l*.24,w*.62);c.lineTo(-l*.85,w*.55);
    c.lineTo(-l*.85,-w*.55);c.lineTo(l*.24,-w*.62);c.closePath();c.fill();
    c.fillStyle='#173d52';c.beginPath();c.ellipse(-l*.05,0,l*.28,w*.48,0,0,Math.PI*2);c.fill();
    c.fillStyle='#b9e4e6';c.fillRect(l*.03,-w*.37,l*.14,w*.74);
    c.fillStyle='#f6eed5';c.fillRect(-l*.72,-w*.43,l*.25,w*.86);
    if(type.glider&&lift>.1){
      c.strokeStyle='rgba(219,255,255,.82)';c.lineWidth=2;
      for(const side of [-1,1]){c.beginPath();c.moveTo(-l*.62,side*w*.9);c.lineTo(-l*1.35,side*w*1.25);c.stroke();}
    }
    c.restore();
  }

  function island(c,obstacle){
    const [x,y,r]=obstacle;
    c.fillStyle='#b0e5c688';c.beginPath();c.arc(x,y,r+20,0,Math.PI*2);c.fill();
    c.fillStyle='#d5c695';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    c.fillStyle='#658453';c.beginPath();c.arc(x,y,r*.76,0,Math.PI*2);c.fill();
    c.fillStyle='#3e684c';
    for(let i=0;i<7;i++){
      const a=i*2.39,x1=x+Math.sin(a)*r*.48,y1=y+Math.cos(a)*r*.48;
      c.beginPath();c.arc(x1,y1,r*.14,0,Math.PI*2);c.fill();
    }
  }
  function marker(c,point,label,finish,radius){
    const [x,y]=point;
    c.fillStyle=finish?'#ffe28740':'#86f4b740';
    c.beginPath();c.arc(x,y,radius,0,Math.PI*2);c.fill();
    c.strokeStyle=finish?'#ffe28b':'#9af3ac';c.lineWidth=radius*.11;
    c.setLineDash(finish?[radius*.27,radius*.14]:[]);c.stroke();c.setLineDash([]);
    c.textAlign='center';c.font='bold '+Math.round(radius*.45)+'px system-ui';
    c.fillStyle=finish?'#fff1c1':'#d7ffe2';c.fillText(label,x,y-radius*1.25);
    c.beginPath();c.arc(x,y,radius*.13,0,Math.PI*2);c.fill();
  }
  function paintMap(c,route,view,preview){
    const {x,y,width,height}=view;
    c.fillStyle='#206c7c';c.fillRect(x,y,width,height);
    const step=preview?170:105;
    c.strokeStyle='#a1e5d923';c.lineWidth=preview?5:1.3;
    for(let wy=Math.max(50,Math.floor(y/step)*step);wy<Math.min(route.height,y+height+step);wy+=step){
      for(let wx=Math.max(50,Math.floor(x/step)*step);wx<Math.min(route.width,x+width+step);wx+=step){
        const offset=Math.sin(wx*.013+wy*.008)*24;
        c.beginPath();c.moveTo(wx,wy+offset);c.quadraticCurveTo(wx+step*.25,wy+offset-12,wx+step*.5,wy+offset);c.stroke();
      }
    }
    c.fillStyle='#9baf83';
    c.fillRect(0,0,route.width,24);c.fillRect(0,route.height-24,route.width,24);
    c.fillRect(0,0,24,route.height);c.fillRect(route.width-24,0,24,route.height);
    if(preview){
      c.strokeStyle='#d6f1dc99';c.lineWidth=9;c.setLineDash([35,26]);
      c.beginPath();c.moveTo(...route.start);c.lineTo(...route.goal);c.stroke();c.setLineDash([]);
    }
    for(const obstacle of route.obstacles){
      const [ox,oy,r]=obstacle;
      if(ox+r+25>=x&&ox-r-25<=x+width&&oy+r+25>=y&&oy-r-25<=y+height)island(c,obstacle);
    }
    const radius=preview?140:100;
    marker(c,route.start,'START',false,radius);
    marker(c,route.goal,'ZIEL',true,radius);
  }
  function overview(canvas,route){
    const c=canvas.getContext('2d'),scale=canvas.width/route.width;
    c.save();c.scale(scale,scale);
    paintMap(c,route,{x:0,y:0,width:route.width,height:route.height},true);
    c.restore();
  }
  function create(index,type){
    const route=routes[index],obstacles=route.obstacles.map(([x,y,r])=>
      Array.from({length:32},(_,i)=>[x+Math.cos(i*Math.PI/16)*r,y+Math.sin(i*Math.PI/16)*r]));
    const start={x:route.start[0],y:route.start[1],a:Math.atan2(route.goal[1]-route.start[1],route.goal[0]-route.start[0])};
    const distance=ship=>Math.hypot(ship.x-route.goal[0],ship.y-route.goal[1]);
    return {route,type,start,distance,
      hull:()=>hull(type),
      collision(poly,contact){
        for(const [x,y] of poly){
          if(x<24)return {nx:1,ny:0,depth:24-x};
          if(x>route.width-24)return {nx:-1,ny:0,depth:x-route.width+24};
          if(y<24)return {nx:0,ny:1,depth:24-y};
          if(y>route.height-24)return {nx:0,ny:-1,depth:y-route.height+24};
        }
        for(const obstacle of obstacles){const hit=contact(poly,obstacle);if(hit)return hit;}
        return null;
      },
      draw(c,ship,view,drawWake,victory){
        const scale=960/view.width;
        c.save();c.scale(scale,scale);c.translate(-view.x,-view.y);
        paintMap(c,route,view,false);drawWake();
        drawBoat(c,ship,type,ship.lift??0);c.restore();
        const sx=(ship.x-view.x)*scale,sy=(ship.y-view.y)*scale;
        const gx=(route.goal[0]-view.x)*scale,gy=(route.goal[1]-view.y)*scale;
        if(!victory&&(gx<58||gx>902||gy<72||gy>528)){
          // Intersect the actual screen edge with the bearing from the boat.
          const dx=gx-sx,dy=gy-sy,originX=clamp(sx,70,890),originY=clamp(sy,84,516);
          const k=Math.min(dx>0?(890-originX)/dx:dx<0?(70-originX)/dx:Infinity,
            dy>0?(516-originY)/dy:dy<0?(84-originY)/dy:Infinity);
          const px=originX+dx*k,py=originY+dy*k;
          c.save();c.translate(px,py);c.rotate(Math.atan2(dy,dx));
          c.fillStyle='#ffe28b';c.strokeStyle='#173e4c';c.lineWidth=3;
          c.beginPath();c.moveTo(20,0);c.lineTo(-13,-12);c.lineTo(-7,0);c.lineTo(-13,12);c.closePath();c.fill();c.stroke();c.restore();
          c.font='bold 14px system-ui';c.textAlign='center';c.fillStyle='#fff4c9';
          c.strokeStyle='#173e4c';c.lineWidth=4;c.strokeText('ZIEL',px,py-18);c.fillText('ZIEL',px,py-18);
        }
        c.fillStyle='#0c3545e8';c.fillRect(14,14,230,62);
        c.textAlign='left';c.fillStyle='#e9f8ef';c.font='bold 24px system-ui';
        const pct=clamp(Math.round(Math.max(0,ship.v)/type.max*100),0,100);
        c.fillText(pct+' % Tempo',26,42);
        c.fillStyle='#426c75';c.fillRect(26,53,204,8);
        c.fillStyle=type.glider&&(ship.lift??0)>.12?'#8af5df':'#ffce87';c.fillRect(26,53,204*pct/100,8);
        if(type.glider){
          c.fillStyle='#0c3545e8';c.fillRect(14,80,230,30);
          c.font='bold 14px system-ui';c.fillStyle='#a1f3e5';
          c.fillText(ship.lift>.85?'GLEITFAHRT':ship.lift>.05?'HEBT SICH AUS DEM WASSER':'GLEITER · AB 60 %',26,100);
        }
        if(victory){
          c.fillStyle='#103947e8';c.fillRect(315,258,330,84);
          c.font='bold 30px system-ui';c.textAlign='center';c.fillStyle='#ffe899';c.fillText('Ziel erreicht!',480,308);
        }
      }
    };
  }
  function choose(parent,onStart){
    const dialog=document.querySelector('#speed-dialog'),grid=dialog.querySelector('.fleet-grid');
    let index=0,selected=0;
    function open(routeIndex,typeIndex=0,callback=onStart){
      index=routeIndex;selected=typeIndex;
      dialog.querySelector('h2').textContent=routes[index].name;
      overview(dialog.querySelector('#speed-map'),routes[index]);
      function populate(){
        grid.replaceChildren();
        boats.forEach((type,i)=>{
          const button=document.createElement('button'),preview=document.createElement('canvas'),detail=document.createElement('small');
          preview.width=120;preview.height=44;
          drawBoat(preview.getContext('2d'),{x:60,y:22,a:0},type);
          button.setAttribute('aria-pressed',String(i===selected));
          detail.textContent=type.category+(type.glider?' · hebt ab 60 % ab':'');
          button.append(preview,type.name,detail);
          button.onclick=()=>{selected=i;populate();};
          grid.append(button);
        });
      }
      populate();
      dialog.querySelector('#speed-start').onclick=()=>{
        dialog.close();if(parent.open)parent.close();callback({index,type:boats[selected]});
      };
      dialog.showModal();dialog.scrollTop=0;
    }
    const heading=document.createElement('h3');heading.textContent='Speedboot';parent.append(heading);
    routes.forEach((route,i)=>{
      const b=document.createElement('button'),detail=document.createElement('small');
      b.textContent=route.name;detail.textContent=['Lange Gerade mit Inseln','Weite Inselpassage','Längste Strecke · Riffe'][i];
      b.append(detail);b.onclick=()=>open(i);parent.append(b);
    });
    return open;
  }
  return {create,choose,boats,routes,angleDiff,clamp};
})();
