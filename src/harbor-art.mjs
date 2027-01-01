// Offline illustration tools. The bow is at x=1000. Raised parts project
// toward the far gunwale, leaving room for the visible starboard hull.
import {createCanvas,Path2D} from '@napi-rs/canvas';

export const ivory='#ffebc5',white='#fff9ea',ink='#19242b',teal='#126369',
  red='#cf4327',navy='#183c52',tan='#ce9059',oak='#9d4821',gold='#c18b3b',
  steel='#a6b1b1',rubber='#343a3c';

function mix(color,k){
  const n=parseInt(color.slice(1),16);
  return '#'+[16,8,0].map((shift,i)=>{
    const v=n>>shift&255;
    return Math.round(v*(1-Math.abs(k))+(k>0?[255,251,228]:[14,10,14])[i]*Math.abs(k)).toString(16).padStart(2,'0');
  }).join('');
}
export function artist(id){
  const canvas=createCanvas(2000,750),c=canvas.getContext('2d');
  const windows=createCanvas(1024,384),light=windows.getContext('2d');
  light.scale(1.024,1.024);light.fillStyle='#ffbc5c';
  c.scale(2,2);c.lineJoin=c.lineCap='round';
  let seed=817;
  for(const s of id)seed=seed*31+s.charCodeAt(0)|0;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rect=(x,y,w,h,r=0)=>{const p=new Path2D();p.roundRect(x,y,w,h,r);return p;};
  const oval=(x,y,r,h=r)=>{const p=new Path2D();p.ellipse(x,y,r,h,0,0,Math.PI*2);return p;};
  const path=p=>typeof p==='string'?new Path2D(p):p;
  const moved=(x,y,fn,angle=0)=>{c.save();c.translate(x,y);c.rotate(angle);fn();c.restore();};
  function grad(x,y,X,Y,...colors){
    const g=c.createLinearGradient(x,y,X,Y);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  const shade=(col,y,h,...stops)=>grad(0,y,0,y+h,...stops.map(v=>mix(col,v)));
  const metal=(y,h,col=steel)=>shade(col,y,h,-.62,.26,.88,.05,-.36,-.75,.22,-.35);
  function paint(p,fill,border,width=2){
    p=path(p);
    if(fill){c.fillStyle=fill;c.fill(p);}
    if(border){c.strokeStyle=border;c.lineWidth=width;c.stroke(p);}
  }
  const line=(p,col,w=2)=>paint(p,null,col,w);
  const clip=(p,fn)=>{c.save();c.clip(path(p));fn();c.restore();};
  function cast(p,d=8,alpha=.55){
    c.save();c.shadowColor='rgba(28,12,8,'+alpha+')';c.shadowBlur=d*1.65;
    c.shadowOffsetX=.68*d;c.shadowOffsetY=1.5*d;paint(p,'#321f18');c.restore();
  }
  function bevel(p,fill,b=3,edge='#341d13'){
    paint(p,fill,edge,b);
    clip(p,()=>{
      moved(0,b*.66,()=>line(p,'#37130665',b*1.2));
      moved(-b*.24,-b,()=>line(p,'#5a2a1766',b*1.6));
      moved(.2*b,b*.58,()=>line(p,'#fff9cbaf',b*.85));
    });
  }
  function panel(x,y,w,h,col=white,r=8,d=6){
    const p=rect(x,y,w,h,r);
    if(d)cast(p,d);
    bevel(p,shade(col,y,h,.04,.32,.06,-.12,-.36),Math.min(3,h*.11),mix(col,-.75));
  }
  function stud(x,y,r,col=gold){
    const g=c.createRadialGradient(x-.32*r,y-.5*r,.06*r,x,y,r);
    [1,.41,0,-.32,-.7,.15].forEach((v,i)=>g.addColorStop(i/5,mix(col,v)));
    paint(oval(x+1,y+2,r+1),'#27150e9d');paint(oval(x,y,r),g,mix(col,-.74),1.25);
  }
  function capstan(x,y,r=14){
    cast(oval(x,y,r*1.24),r*.47);stud(x,y,r*1.24);stud(x,y-r*.55,r,steel);stud(x,y-r*.81,r*.61);
  }
  function cleat(x,y,col=gold){
    panel(x-14,y-4,28,12,col,3,3);
    for(const s of [-1,1])stud(x+s*9,y,3.8,col);
    panel(x-21,y-7,42,6,col,3,2);
  }
  function rope(x,y,r=28){
    cast(oval(x,y,r,r*.86),5);
    for(let i=0;i<4;i++){
      const a=r*(1-i*.205),p=oval(x,y,a,.86*a);
      line(p,'#452717',r*.26);line(p,'#ac7946',r*.185);
      moved(-1,-1.7,()=>line(p,'#f3d9a0',r*.074));
      const count=Math.ceil(a*1.1);
      for(let j=0;j<count;j++){
        const t=2*Math.PI*j/count;
        moved(x+a*Math.cos(t),y+.86*a*Math.sin(t),()=>{
          line(`M${-r*.09} -1.7L${r*.09} 1.7`,'#4e280c99',1.25);
        },t);
      }
    }
  }
  function wood(p,col=tan,step=22){
    clip(p,()=>{
      paint(p,col);
      for(let y=-2;y<380;y+=step){
        const base=mix(col,rand()*.16-.09);
        paint(rect(0,y,1000,step),shade(base,y,step,.15,0,-.04,-.13));
        line('M0 '+y+'h1000','#3d170eaa',1.8);
        for(let x=rand()*280;x<1000;x+=330){
          line('M'+x+' '+y+'v'+step,'#3f210f91',1.3);
          for(const j of [-5,5])paint(oval(x+j,y+step/2,1.3),'#391b0cac');
        }
        for(let j=0;j<90;j++){
          const x=rand()*1000,v=y+rand()*step;
          line('M'+x+' '+v+'q60 '+(rand()*4-2)+' '+(rand()*164)+' 0',rand()<.5?'#ffda911f':'#38120224',rand()*1.45);
        }
      }
      paint(p,grad(0,0,930,310,'#40180848','#ffd98722','#682c152a','#ffe9b835','#43160030'));
    });
  }
  function windowPane(p,x,y,w,h,trim=gold){
    const pane=path(p);
    light.fill(pane);
    line(pane,ink,8);line(pane,metal(y,h,trim),5);
    paint(pane,grad(x,y,x+w*.25,y+h,'#061e26','#0a3442','#28596a','#387c86','#11282d'),ink,1.6);
    clip(pane,()=>{
      for(const [a,b] of [[.66,.19],[.95,.05],[.21,.025]]){
        line('M'+(x+a*w)+' '+y+'l'+(-h*.87)+' '+h,'#c6faff38',w*b);
      }
      moved(1,3,()=>line(pane,'#03161da1',5));
    });
  }
  const windowAt=(x,y,w,h,trim)=>windowPane(rect(x,y,w,h,Math.min(w,h)*.15),x,y,w,h,trim);
  function vent(x,y,w,h,col=steel,count=7){
    panel(x,y,w,h,col,5,3);
    for(let i=0;i<count;i++){
      const u=x+6+(w-10)*i/count;
      line('M'+u+' '+(y+5)+'v'+(h-10),ink,(w-10)*.52/count);
    }
  }
  function cushion(x,y,w,h,col=ivory,n=4){
    const p=rect(x,y,w,h,Math.min(w,h)*.24);
    cast(p,8);
    bevel(p,shade(col,y,h,-.13,.14,.08,-.08,-.4),3,mix(col,-.68));
    clip(p,()=>{
      for(let i=1;i<n;i++){
        const s=y+h*i/n;
        line('M'+x+' '+s+'h'+w,'#4e251858',2);
        line('M'+x+' '+(s+1.6)+'h'+w,'#ffffde8a',1);
      }
      paint(p,grad(x,0,x+w,0,'#2d160b66','#fff2c92a','#fff2c900','#4e1b1444'));
    });
    c.setLineDash([3,3]);line(rect(x+5,y+5,w-10,h-10,Math.min(w,h)*.2),'#fff4c78c',1);c.setLineDash([]);
  }
  function bench(x,y,w,h,col){
    cushion(x,y,w,h,col,Math.ceil(h/28));cushion(x-6,y-2,w*.29,h+2,col,1);
  }
  function wheel(x,y,r=20){
    const p=oval(x,y,r,r*.9);line(p,ink,8);line(p,metal(y-r,r*2),4);
    for(let i=0;i<3;i++)moved(x,y,()=>line('M0 0h'+r,steel,4),i*2.094);
    stud(x,y,r*.33);
  }
  function motor(x,y,w,h,col=ink){
    panel(x+w*.6,y-h*.33,w*.6,h*.66,steel,5);
    const p=rect(x,y-h/2,w,h,[h*.37,9,9,h*.37]);
    cast(p,6);bevel(p,shade(col,y-h/2,h,-.6,.24,.05,0,-.42),3,ink);
    for(const s of [-1,1]){
      const v=y+h*.3*s;
      line('M'+(x+w*.21)+' '+v+'h'+w*.64,'#e95231',4);
      line('M'+(x+w*.32)+' '+(v-s*4)+'h'+w*.53,white,2);
    }
    vent(x+w*.17,y-h*.18,w*.32,h*.36,rubber,4);
  }
  // Loft the two chines separately. A stack of displaced profiles gives a
  // dark keel, painted freeboard and laminated gunwale with a recessed deck.
  function hull({start=12,stern=115,shoulder=560,bow=790,point=8,depth=52,beam=145,
      color=navy,rail=ivory,deck=tan,plank=20,tube=false}={}){
    const center=(375-depth)/2;
    const profile=(dy=0,inset=0)=>{
      const x=start+inset+dy*.12,b=beam-inset,a=stern-inset,e=996-inset*1.6-dy*.91,t=center+dy;
      return new Path2D(`M${x} ${t} Q${x} ${t-a} ${x+24} ${t-a-4} C${x+90} ${t-b} ${shoulder-180} ${t-b} ${shoulder} ${t-b} Q${bow} ${t-b} ${e} ${t-point} Q${e+4} ${t} ${e} ${t+point} Q${bow} ${t+b} ${shoulder} ${t+b} C${shoulder-180} ${t+b} ${x+90} ${t+b} ${x+24} ${t+a+4} Q${x} ${t+a} ${x} ${t}Z`);
    };
    // Rake the stem toward the waterline so the exposed side is continuous.
    const side=profile(depth);
    const sidePaint=col=>grad(0,0,1000,0,...[-.67,-.05,-.18,.03,-.12,-.04,-.3].map(v=>mix(col,v)));
    paint(side,sidePaint(ink),ink,4);
    for(const [z,col] of [[.85,color],[.46,rail],[.35,color]]){
      const d=depth*z;
      paint(profile(d),sidePaint(col),mix(col,-.5),2);
    }
    if(rail===rubber)line(profile(depth*.49),'#c3d6c6b5',2.4);
    clip(side,()=>{
      for(let i=0;i<100;i++){
        const x=rand()*990,y=286+rand()*80;
        line(`M${x} ${y}l${rand()*13} ${rand()*2-2}`,i%2?'#fff5c933':'#341e1838',1.25);
      }
    });
    const top=profile(),rim=profile(0,tube?25:10);
    paint(top,sidePaint(rail),mix(rail,-.7),3);
    line(rim,'#241610',tube?51:20);
    const surface=profile(0,tube?49:18);
    if(plank)wood(surface,deck,plank);else paint(surface,shade(deck,15,295,-.52,.04,.2,-.18,-.34));
    clip(surface,()=>{
      for(const [w,col] of [[65,'#3915091b'],[43,'#2513072a'],[25,'#270f0a4f'],[11,'#1c0c0684']])line(surface,col,w);
    });
    const radius=tube?24:9;
    for(const [k,v] of [[1,-.58],[.87,-.25],[.64,0],[.4,.15],[.19,.47],[.09,.75]]){
      moved(0,-radius*(1-k)*.44,()=>line(rim,mix(rail,v),radius*2*k));
    }
    if(tube){
      c.setLineDash([3,114]);line(rim,'#25180e9c',47);c.setLineDash([]);
    }
    return {top,surface,center};
  }
  function finish(){
    // Small-scale pigment grain plus broad patches of uneven weathering.
    const data=c.getImageData(0,0,2000,750),p=data.data;
    const cloud=Array.from({length:128*50},()=>rand()-.5);
    for(let y=0;y<750;y++)for(let x=0;x<2000;x++){
      const i=4*(y*2000+x);
      if(!p[i+3])continue;
      const a=x/16,b=y/16,u=a%1,v=b%1,j=(a|0)+(b|0)*128;
      const tint=((cloud[j]*(1-u)+cloud[j+1]*u)*(1-v)+(cloud[j+128]*(1-u)+cloud[j+129]*u)*v)*11;
      const grain=(rand()+rand()-1)*21+tint;
      for(let k=0;k<3;k++)p[i+k]+=grain;
    }
    c.putImageData(data,0,0);
    return {canvas,windows};
  }
  return {c,paint,line,grad,rect,oval,moved,clip,shade,metal,cast,bevel,panel,stud,capstan,cleat,rope,wood,
    windowAt,windowPane,vent,cushion,bench,wheel,motor,hull,finish};
}
