import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const crew=vm.runInNewContext(readFileSync(new URL('../public/crew.js',import.meta.url),'utf8')+'\nBoatCrew');

test('individual waves raise and lower gradually with independent starts and speeds',()=>{
  const starts=[],movements=[];
  for(let id=0;id<6;id++){
    let start=null,previous=0;
    for(let i=0;i<2000;i++){
      const {amount}=crew.waveMotion(i*.05,id);
      assert.ok(Math.abs(amount-previous)<.16||i===0);
      if(start===null&&amount>.10&&previous<=.10)start=i*.05;
      previous=amount;
    }
    starts.push(start);
    movements.push(crew.waveMotion(20,id,1.5).swing);
    assert.equal(crew.waveMotion(20,id,-1).amount,0);
    assert.equal(crew.waveMotion(20,id,8).amount,0);
  }
  assert.equal(new Set(starts).size,6);
  assert.equal(new Set(movements).size,6);
});
