const Energy=(()=>{
  // Keep the collection ledger across chart changes, including return visits.
  function create(){
    const taken=new Set();
    let crates=[],burst=null,count=0,refilling=false,rechargePause=0;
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
    function collect(hull,t,contact,ship){
      for(const box of crates){
        const [x,y]=position(box,t);
        if(!contact(hull,[[x-12,y-12],[x+12,y-12],[x+12,y+12],[x-12,y+12]]))continue;
        taken.add(box.id);crates=crates.filter(b=>b!==box);
        burst={x,y,t};
        if(!count&&!refilling){ship.turbo=100;ship.turboWait=0;}
        count++;return true;
      }
      return false;
    }
    function draw(c,t){
      for(const box of crates){
        c.save();c.translate(...position(box,t));c.rotate(.14*Math.sin(t*2));
        const glow=c.createRadialGradient(0,0,4,0,0,38+5*Math.sin(t*4));
        glow.addColorStop(0,'#eaffff');glow.addColorStop(.4,'#38ffedaa');glow.addColorStop(1,'#29faff00');
        c.fillStyle=glow;c.fillRect(-44,-44,88,88);
        // A floating wooden shipping chest with slatted lid and metal corners.
        c.fillStyle='#103d40a0';c.beginPath();c.ellipse(2,7,19,14,0,0,7);c.fill();
        c.strokeStyle='#c0fff0a0';c.lineWidth=1.2;c.beginPath();c.ellipse(1,7,20,13,0,0,7);c.stroke();
        function face(points,fill){
          c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
          c.fillStyle=fill;c.fill();c.strokeStyle='#513520';c.lineWidth=1;c.stroke();
        }
        face([[-15,-8],[9,-11],[16,-4],[16,10],[-8,16],[-15,8]],'#89603c');
        face([[-15,-8],[-8,-1],[-8,16],[-15,8]],'#755034');
        face([[-8,-1],[16,-4],[16,10],[-8,16]],'#b77e45');
        face([[-15,-8],[9,-11],[16,-4],[-8,1]],'#d5a467');
        for(let i=0;i<4;i++){
          const x=-14+i*6;
          c.strokeStyle='#80532d';c.lineWidth=.8;
          c.beginPath();c.moveTo(x,-8-i*.8);c.lineTo(x+7,-1-i*.9);c.stroke();
          c.beginPath();c.moveTo(x+7,2-i*.8);c.lineTo(x+7,14-i*1.4);c.stroke();
        }
        for(const x of [-7,11]){
          face([[x,-1],[x+3,-2],[x+3,12-(x+7)*.23],[x,13-(x+7)*.23]],'#695c49');
          c.fillStyle='#c7b28a';c.fillRect(x+1,2,1.3,1.3);c.fillRect(x+1,8,1.3,1.3);
        }
        c.strokeStyle='#a5fff0';c.lineWidth=1.6;c.shadowColor='#65ffe5';c.shadowBlur=6;
        c.beginPath();c.moveTo(-14,-7);c.lineTo(9,-10);c.lineTo(15,-4);c.lineTo(-8,0);c.closePath();c.stroke();c.shadowBlur=0;
        c.fillStyle='#e7d9a1';c.fillRect(1,1,6,6);c.fillStyle='#5e4930';c.fillRect(3,3,2,3);
        c.strokeStyle='#d2ffeb';c.lineWidth=1.5;
        for(let j=0;j<4;j++){
          c.beginPath();const a=t*1.4+j*Math.PI/2,r=21+3*Math.sin(t*3+j);
          const x=r*Math.cos(a),y=r*Math.sin(a);
          c.moveTo(x-2,y);c.lineTo(x+2,y);c.moveTo(x,y-2);c.lineTo(x,y+2);c.stroke();
        }
        c.restore();
      }
      if(!burst)return;
      const elapsed=t-burst.t,p=Math.min(1,elapsed/.72);
      if(elapsed>=1.55){burst=null;return;}
      c.save();c.translate(burst.x,burst.y);c.globalAlpha=1-p;
      c.strokeStyle='#b9ffff';c.lineWidth=4;c.beginPath();c.arc(0,0,16+75*Math.sqrt(p),0,7);c.stroke();
      for(let j=0;j<18;j++){
        c.rotate(Math.PI/9);c.fillStyle=j%2?'#fff487':'#8cfff3';c.fillRect(20+p*(65+j%5*11),0,17,3);
      }
      c.restore();
      c.save();c.translate(burst.x,burst.y);
      const transform=c.getTransform(),zoom=Math.hypot(transform.a,transform.b);
      c.rotate(-Math.atan2(transform.b,transform.a));c.scale(1/zoom,1/zoom);
      c.globalAlpha=Math.min(1,(1.55-elapsed)/.35);
      c.font='900 22px system-ui';c.textAlign='center';c.textBaseline='middle';
      c.lineJoin='round';c.lineWidth=5;c.strokeStyle='#103d40';
      c.strokeText('SUPER BOOSTER',0,-32-elapsed*18);
      c.fillStyle='#fff4a8';c.fillText('SUPER BOOSTER',0,-32-elapsed*18);
      c.restore();
    }
    function update(ship,on,dt,drain){
      if(refilling){
        rechargePause=Math.max(0,rechargePause-dt);
        if(!rechargePause){ship.turbo=100;ship.turboWait=0;refilling=false;}
        return;
      }
      if(on){
        ship.turbo=Math.max(0,ship.turbo-drain*dt/1000);ship.turboWait=1900;
        if(!ship.turbo&&count){count--;if(count){refilling=true;rechargePause=300;}}
      }else if(ship.turbo<100){
        if(count)return;
        ship.turboWait=Math.max(0,ship.turboWait-dt);
        if(!ship.turboWait)ship.turbo=Math.min(100,ship.turbo+16*dt/1000);
      }
    }
    return {place,collect,draw,update,get count(){return count;},get refilling(){return refilling;},
      get power(){return count&&!refilling?1.5:1;}};
  }
  return {create};
})();
