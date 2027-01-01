// Offline orthographic rasterizer. Only the resulting WebPs ship to browsers.
import {createCanvas,loadImage,Path2D} from '@napi-rs/canvas';
import {finishDeck} from './deck-finish.mjs';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {boat} from './boat.js';

const dir='public/assets/hulls';
mkdirSync(dir,{recursive:true});
const scripts=['luxury','marinas','watersports','speedboats'].map(name=>readFileSync('public/'+name+'.js','utf8'));
const {Marinas,WaterSports,Speedboats}=runInNewContext(scripts.join('\n')+'\n;({Marinas,WaterSports,Speedboats})',{document:{querySelectorAll:()=>[]}});
const models=new Map();
for(const type of [...Marinas.fleet,...Marinas.localBoats])models.set(type[0],Marinas.seaModel(type));
for(const type of WaterSports.choices())models.set(type.special??(type.jet?'jet':type.glider?'glider':type.offshore?'offshore':type.tow?'tow':'sport'),type);
for(const [id,color] of Object.entries({torpedo:'#52676f',pilot:'#eb7131',canoe:'#ffa531',enemy0:'#ba4339',enemy1:'#257387',enemy2:'#635684',ski:'#23adc4'})){
  const yacht=id.startsWith('enemy')?id==='enemy2'?'assault':'patrol':id==='ski'?undefined:id==='torpedo'?'assault':id;
  models.set(id,{...Speedboats.boats[0],yacht,color});
}
const W=1536,H=576,N=W*H;
const sheet=createCanvas(8*200,Math.ceil(models.size/8)*104),small=sheet.getContext('2d');
const info={};
function raster(model){
  const depth=new Float32Array(N).fill(-10),normal=new Float32Array(N*3),rgb=new Uint8ClampedArray(N*3);
  const surface=new Uint8Array(N);
  // Project exactly down the Y axis. Preserve the game's independent beam scale.
  for(const mesh of model.children){
    if(!mesh.isMesh)continue;
    const {position:p,normal:n,uv}=mesh.geometry.attributes;
    const {color,map,name}=mesh.material;
    const base=color.clone().convertLinearToSRGB().toArray().map(v=>v*255);
    const kind=['paint','glass','wood','metal','fabric','carbon'].indexOf(name);
    const sx=(W-12)/8,sy=(H-12)/(model.userData.metric?model.userData.metric.halfBeam*model.userData.metric.scale*2:2.86);
    for(let i=0;i<p.count;i+=3){
      const x=W/2+p.getX(i)*sx,y=H/2+p.getZ(i)*sy;
      const ax=(p.getX(i+1)-p.getX(i))*sx,ay=(p.getZ(i+1)-p.getZ(i))*sy;
      const bx=(p.getX(i+2)-p.getX(i))*sx,by=(p.getZ(i+2)-p.getZ(i))*sy;
      const det=ax*by-ay*bx;
      if(Math.abs(det)<.0001)continue;
      const left=Math.max(0,Math.ceil(x+Math.min(0,ax,bx))),right=Math.min(W-1,x+Math.max(0,ax,bx));
      const top=Math.max(0,Math.ceil(y+Math.min(0,ay,by))),bottom=Math.min(H-1,y+Math.max(0,ay,by));
      for(let v=top;v<=bottom;v++)for(let u=left;u<=right;u++){
        const a=((u-x)*by-(v-y)*bx)/det,b=((v-y)*ax-(u-x)*ay)/det,c=1-a-b;
        if(Math.min(a,b,c)<-1e-6)continue;
        const k=v*W+u,h=p.getY(i)*c+p.getY(i+1)*a+p.getY(i+2)*b;
        if(h<-.015||h<depth[k])continue;
        depth[k]=h;surface[k]=kind;
        let tex=1;
        if(map){
          const tx=Math.floor(256*(uv.getX(i)*c+uv.getX(i+1)*a+uv.getX(i+2)*b))&255;
          const ty=Math.floor(256*(uv.getY(i)*c+uv.getY(i+1)*a+uv.getY(i+2)*b))&255;
          tex=map.image.data[4*(ty*256+tx)]/(kind===2?216:243);
        }
        for(let j=0;j<3;j++){
          normal[3*k+j]=n.array[3*i+j]*c+n.array[3*i+3+j]*a+n.array[3*i+6+j]*b;
          rgb[3*k+j]=base[j]*tex;
        }
      }
    }
  }
  const canvas=createCanvas(W,H),ctx=canvas.getContext('2d'),pixels=ctx.createImageData(W,H);
  const mask=ctx.createImageData(W,H),outline=[];
  // Sample the height field in rings for diffuse occlusion, including handrails.
  const rings=[3,9,24,61].map(r=>Array.from({length:8},(_,i)=>Math.round(r*Math.cos(i*.7854))+W*Math.round(r*Math.sin(i*.7854))));
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=y*W+x,h=depth[i];
    if(h<-.1)continue;
    let ao=0;
    for(let r=0;r<4;r++)for(const d of rings[r]){
      const delta=depth[i+d]-h;
      if(delta>0)ao+=Math.min(1,delta*[60,19,7,3][r])*.024;
    }
    const sign=normal[i*3+1]<0?-1:1;
    const nx=normal[i*3]*sign,ny=normal[i*3+1]*sign,nz=normal[i*3+2]*sign;
    const kind=surface[i],glass=kind===1;
    const light=(.56+.48*ny-.19*nx-.28*nz)*(1-ao);
    const spec=Math.pow(Math.max(0,.935*ny-.185*nx-.303*nz),kind===3?24:48);
    const sky=glass?(.52+.28*Math.sin(.025*x+.014*y)+.19*Math.sin(.071*x+.035*y)):0;
    for(let j=0;j<3;j++){
      const shine=glass?sky*[75,125,133][j]:spec*[54,95,14,132,7,29][kind];
      pixels.data[4*i+j]=rgb[i*3+j]*light+shine*(1-ao);
      mask.data[4*i+j]=glass?[255,185,90][j]:0;
    }
    pixels.data[i*4+3]=255;
    mask.data[i*4+3]=glass?226:0;
  }
  for(let s=0;s<=20;s++){
    const x=Math.round(7+s*(W-15)/20);
    let extent=0;
    for(let y=0;y<H;y++)if(depth[y*W+x]>-.1)extent=Math.max(extent,Math.abs(y-H/2));
    outline.push(Math.round(200*extent/H));
  }
  ctx.putImageData(pixels,0,0);
  return {canvas,mask,outline};
}
for(const [id,type] of models){
  const model=boat(type),index=Object.keys(info).length;
  const {canvas,mask,outline}=raster(model);
  const out=createCanvas(1024,384),ctx=out.getContext('2d');
  ctx.imageSmoothingQuality='high';ctx.drawImage(canvas,0,0,1024,384);
  const photo=Marinas.fleet.find(m=>m[0]===id)?.[7];
  if(photo?.crop||id==='taxi'||id==='pilot'||id==='torpedo'){
    const img=await loadImage('public/assets/'+id+(photo?'.png':'-boat.webp'));
    ctx.clearRect(0,0,1024,384);
    ctx.save();
    if(photo){
      const [x,y,w,h]=photo.crop;
      ctx.scale(-1024/w,-384/h);ctx.translate(-x-w,-y-h);
      if(photo.mask)ctx.clip(new Path2D(photo.mask));
      ctx.drawImage(img,0,0);
    }else if(id==='torpedo'){
      ctx.scale(1024/120,384/47);
      ctx.clip(new Path2D('M120 23.5L108 34.5L92 42.5L78 47H26L12 43.5L0 36.5V10.5L12 3.5L26 0H78L92 4.5L108 12.5Z'));
      ctx.drawImage(img,46,41,676,210,0,0,120,47);
    }else ctx.drawImage(img,0,0,1024,384);
    ctx.restore();
    const data=ctx.getImageData(0,0,1024,384).data;
    for(let i=0;i<=20;i++){
      const column=Math.round(i*1021/20)+1;
      let edge=0;
      for(let y=0;y<384;y++)if(data[4*(y*1024+column)+3]>96)edge=Math.max(edge,Math.abs(y-192));
      outline[i]=Math.round(edge/1.92);
    }
    for(let i=0;i<mask.data.length;i+=4){
      const j=4*(Math.floor(Math.floor(i/4/W)*384/H)*1024+Math.floor(i/4%W*1024/W));
      mask.data[i]=255;mask.data[i+1]=188;mask.data[i+2]=92;
      mask.data[i+3]=data[j+3]&&data[j+2]>data[j]+12&&data[j+2]<154?160:0;
    }
  }else finishDeck(ctx,id,outline);
  writeFileSync(dir+'/'+id+'.webp',out.toBuffer('image/webp',94));
  const x=index%8*200+2,y=Math.floor(index/8)*104+2;
  small.imageSmoothingQuality='high';small.drawImage(out,x,y,192,72);
  canvas.getContext('2d').putImageData(mask,0,0);
  small.drawImage(canvas,x,y+76,64,24);
  small.drawImage(out,x+68,y+76,64,24);
  small.drawImage(out,x+136,y+76,32,12);
  info[id]=[x,y,outline];
}
writeFileSync(dir+'/fleet.webp',sheet.toBuffer('image/webp',94));
writeFileSync('public/hull-data.js','// Generated by npm run build:boats\nconst HullData='+JSON.stringify(info,null,0)+';\n');
