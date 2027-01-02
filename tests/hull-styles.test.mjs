import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createCanvas,loadImage} from '@napi-rs/canvas';

const read=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');
const data=read('hull-data.js')+'\n'+read('harbor-data.js')+'\n'+read('enthusiast-data.js');
const {HullData,HarborProfiles,EnthusiastProfiles}=runInNewContext(data+'\n({HullData,HarborProfiles,EnthusiastProfiles})');
const asset=(folder,id)=>loadImage(new URL('../public/assets/'+folder+'/'+id+'.webp',import.meta.url));

for(const style of ['harbor','enthusiast'])test(style+' has three atlas sizes and a matching transparent close-up per model',async()=>{
  const sheet=await asset(style,'fleet');
  const profiles=style==='harbor'?HarborProfiles:EnthusiastProfiles;
  const detail=createCanvas(1024,384).getContext('2d');
  const c=createCanvas(sheet.width,sheet.height).getContext('2d');
  c.drawImage(sheet,0,0);
  for(const [id,[x,y]] of Object.entries(HullData)){
    const shared=style==='harbor'&&['taxi','pilot','torpedo'].includes(id);
    assert.equal(!!profiles[id],!shared,id);
    if(!shared){
      assert.equal(profiles[id].length,21);
      assert.ok(profiles[id].every(v=>v>=0&&v<=100),id);
    }
    const image=await asset(shared?'hulls':style,id);
    assert.deepEqual([image.width,image.height],[1024,384],id);
    detail.clearRect(0,0,1024,384);
    detail.drawImage(image,0,0);
    for(const [u,v] of [[0,0],[1023,0],[0,383],[1023,383]]){
      assert.equal(detail.getImageData(u,v,1,1).data[3],0,id);
    }
    for(const [u,v,w] of [[x,y,192],[x+68,y+76,64],[x+136,y+76,32]]){
      const pixels=c.getImageData(u,v,w,w*3/8).data;
      let solid=0;
      for(let i=3;i<pixels.length;i+=4)if(pixels[i]>120)solid++;
      assert.ok(solid>pixels.length*.06&&solid<pixels.length*.25,id+' '+w);
    }
  }
});

test('a late atlas load cannot overwrite the latest choice or its previews',()=>{
  const requests=[],choices=['harbor','hulls','enthusiast'].map(value=>({
    value,addEventListener(_,listener){this.change=listener;}
  }));
  const preview={},storage=new Map(),paint={drawImage(){},fillRect(){}};
  const context={
    Image:class {constructor(){requests.push(this);}},
    document:{
      createElement:()=>({getContext:()=>paint}),
      querySelectorAll:selector=>selector.startsWith('input')?choices:[preview]
    },
    localStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)}
  };
  const script=data+'\n'+read('hulls.js')+'\nHulls';
  const hulls=runInNewContext(script,context);
  let updates=0;
  hulls.preview(preview,()=>updates++);
  assert.match(requests[0].src,/enthusiast\/fleet/);
  choices[1].change();
  assert.match(requests[1].src,/hulls\/fleet/);
  requests[1].onload();
  requests[0].onload();
  assert.equal(updates,2);
  assert.equal(choices[1].checked,true);
  runInNewContext(script,{...context});
  assert.match(requests[2].src,/hulls\/fleet/);
  choices[0].change();
  requests[3].onload();
  runInNewContext(script,{...context});
  assert.match(requests[4].src,/harbor\/fleet/);
});
