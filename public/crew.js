// Passengers brace on fast small boats. All dimensions use the boat's local coordinates.
const BoatCrew=(()=>{
  function drawLocal(c,length,width,speed,t,waves=0){
    const intensity=Math.max(0,Math.min(1,(speed-.30)/.24));
    if(intensity<=0)return;
    c.save();c.globalAlpha*=intensity;
    const size=Math.max(3,Math.min(6,length*.055)),sway=Math.sin(t*5.2)*.7+Math.sin(t*8.3)*Math.min(2,Math.abs(waves)*4);
    for(let i=0;i<2;i++){
      const x=-length*.22+sway*(i?-.8:1),y=(i?1:-1)*width*.20;
      const waving=Math.sin(t*.57+i*2.7)>.79;
      c.save();c.translate(x,y);c.rotate(-.16*intensity+Math.sin(t*5+i)*.12*intensity);
      c.lineCap='round';c.lineWidth=size*.35;c.strokeStyle='#e7ae80';c.beginPath();
      c.moveTo(-size*.1,-size*.34);c.lineTo(size*.5,-size*.75);
      c.moveTo(-size*.1,size*.34);
      if(waving)c.lineTo(size*(.6+.35*Math.sin(t*12)),size*(1.1+.35*Math.cos(t*12)));
      else c.lineTo(-size*.5,size*.8);
      c.stroke();c.fillStyle=i?'#ef7155':'#e6d9a1';c.beginPath();c.ellipse(0,0,size*.58,size*.46,0,0,Math.PI*2);c.fill();
      c.fillStyle='#eec09a';c.beginPath();c.arc(size*.45,0,size*.35,0,Math.PI*2);c.fill();
      c.fillStyle=i?'#5e3a2b':'#aa8051';c.beginPath();c.arc(size*.52,-size*.07,size*.24,0,Math.PI*2);c.fill();c.restore();
    }
    c.restore();
  }
  function draw(c,boat,length,width,max,t){
    const speed=Math.hypot(boat.v??boat.speed??0,boat.sway??0)/max;
    c.save();c.translate(boat.x,boat.y);c.rotate(boat.a);drawLocal(c,length,width,speed,t,boat.waveRoll??boat.roll??0);c.restore();
  }
  return {draw,drawLocal};
})();
