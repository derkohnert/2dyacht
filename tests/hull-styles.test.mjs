import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createCanvas,loadImage} from '@napi-rs/canvas';

const read=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8');
const data=read('hull-data.js')+'\n'+read('harbor-data.js');
const {HullData,HarborProfiles}=runInNewContext(data+'\n({HullData,HarborProfiles})');
const asset=(folder,id)=>loadImage(new URL('../public/assets/'+folder+'/'+id+'.webp',import.meta.url));

test('each 2D model has an illustration, three atlas sizes and a matching close-up',async()=>{
  const sheet=await asset('harbor','fleet');
  const c=createCanvas(sheet.width,sheet.height).getContext('2d');
  c.drawImage(sheet,0,0);
  for(const [id,[x,y]] of Object.entries(HullData)){
    const shared=['taxi','pilot','torpedo'].includes(id);
    assert.equal(!!HarborProfiles[id],!shared,id);
    if(!shared){
      assert.equal(HarborProfiles[id].length,21);
      assert.ok(HarborProfiles[id].every(v=>v>=0&&v<=100),id);
    }
    const image=await asset(shared?'hulls':'harbor',id);
    assert.deepEqual([image.width,image.height],[1024,384],id);
    for(const [u,v,w] of [[x,y,192],[x+68,y+76,64],[x+136,y+76,32]]){
      const pixels=c.getImageData(u,v,w,w*3/8).data;
      let solid=0;
      for(let i=3;i<pixels.length;i+=4)if(pixels[i]>120)solid++;
      assert.ok(solid>pixels.length*.06&&solid<pixels.length*.25,id+' '+w);
    }
  }
});

test('a late atlas load cannot overwrite the latest choice or its previews',()=>{
  const requests=[],choices=['harbor','hulls'].map(value=>({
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
  assert.match(requests[0].src,/harbor\/fleet/);
  choices[1].change();
  assert.match(requests[1].src,/hulls\/fleet/);
  requests[1].onload();
  requests[0].onload();
  assert.equal(updates,2);
  assert.equal(choices[1].checked,true);
  runInNewContext(script,{...context});
  assert.match(requests[2].src,/hulls\/fleet/);
});
