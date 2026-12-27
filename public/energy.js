const Energy=(()=>{
  // Keep the collection ledger across chart changes, including return visits.
  function create(){
    const taken=new Set();
    let crates=[],burst=null,count=0,refilling=false;
    function place(map,race,contact){
      crates=[];burst=null;
      function add(id,x,y){
        if(taken.has(id))return;
        crates.push({id,x,y});
      }
      if(race){
        const {start,goal,obstacles}=race.route;
        for(const t of [.29,.68]){
          const x=start[0]+t*(goal[0]-start[0]);
          const mid=race.channelCenter?.(x)??start[1]+t*(goal[1]-start[1]);
          const y=[0,125,-125,250,-250,375,-375,500,-500].map(d=>mid+d)
            .find(y=>obstacles.every(([a,b,r])=>Math.hypot(x-a,y-b)>r+85));
          if(y!==undefined)add('race'+t,x,y);
        }
      }else if(map?.gates){
        for(const i of [1,4,6]){
          const g=map.gates[i];
          add('sea'+i,g.x+190*Math.cos(g.a),g.y+190*Math.sin(g.a));
        }
      }else if(map&&!map.practice){
        const candidates=[.38,.58,.72,.47,.29,.19];
        for(let i=0;i<candidates.length;i++){
          const x=map.width*candidates[(map.index+i)%candidates.length];
          const y=map.height*(x<map.width*.2?.37:.5+.034*Math.sin(map.index+i));
          const area=[[x-36,y-36],[x+36,y-36],[x+36,y+36],[x-36,y+36]];
          if(!map.collision(area,contact)){add('port'+map.index,x,y);break;}
        }
      }
    }
    function position(box,t){
      return [box.x+11*Math.sin(t*.53+box.x),box.y+7*Math.cos(t*.8+box.y)];
    }
    function collect(hull,t,contact){
      for(const box of crates){
        const [x,y]=position(box,t);
        if(!contact(hull,[[x-12,y-12],[x+12,y-12],[x+12,y+12],[x-12,y+12]]))continue;
        taken.add(box.id);crates=crates.filter(b=>b!==box);
        burst={x,y,t};count++;return true;
      }
      return false;
    }
    function draw(c,t){
      for(const box of crates){
        c.save();c.translate(...position(box,t));c.rotate(.14*Math.sin(t*2));
        const glow=c.createRadialGradient(0,0,4,0,0,38+5*Math.sin(t*4));
        glow.addColorStop(0,'#eaffff');glow.addColorStop(.4,'#38ffedaa');glow.addColorStop(1,'#29faff00');
        c.fillStyle=glow;c.fillRect(-44,-44,88,88);
        c.fillStyle='#153662';c.strokeStyle='#adfff3';c.lineWidth=2;
        c.beginPath();c.roundRect(-12,-12,24,24,5);c.fill();c.stroke();
        c.fillStyle='#48d7cc';c.fillRect(-10,-10,20,3);c.fillRect(-10,7,20,3);
        c.fillStyle='#ffef73';c.beginPath();c.moveTo(2,-10);c.lineTo(-7,2);c.lineTo(-1,2);
        c.lineTo(-3,10);c.lineTo(7,-2);c.lineTo(1,-2);c.closePath();c.fill();
        c.fillStyle='#fff';
        for(let j=0;j<7;j++){
          c.rotate(.898);const r=21+5*Math.sin(t*3+j);
          c.fillRect(r-3,0,7,1);c.fillRect(r,-3,1,7);
        }
        c.restore();
      }
      if(!burst)return;
      const p=(t-burst.t)/.72;
      if(p>=1){burst=null;return;}
      c.save();c.translate(burst.x,burst.y);c.globalAlpha=1-p;
      c.strokeStyle='#b9ffff';c.lineWidth=4;c.beginPath();c.arc(0,0,16+75*Math.sqrt(p),0,7);c.stroke();
      for(let j=0;j<18;j++){
        c.rotate(Math.PI/9);c.fillStyle=j%2?'#fff487':'#8cfff3';c.fillRect(20+p*(65+j%5*11),0,17,3);
      }
      c.restore();
    }
    function update(ship,on,dt,drain){
      if(on){
        ship.turbo=Math.max(0,ship.turbo-drain*dt/1000);ship.turboWait=1900;
        if(!ship.turbo&&count){count--;refilling=true;}
      }else if(ship.turbo<100){
        const rate=refilling?1.5:1;
        ship.turboWait=Math.max(0,ship.turboWait-rate*dt);
        if(!ship.turboWait)ship.turbo=Math.min(100,ship.turbo+16*rate*dt/1000);
      }
      if(ship.turbo===100)refilling=false;
    }
    return {place,collect,draw,update,get count(){return count;},get refilling(){return refilling;},
      get power(){return count&&!refilling?1.5:1;}};
  }
  return {create};
})();
