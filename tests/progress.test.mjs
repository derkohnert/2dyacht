import assert from 'node:assert/strict';
import test from 'node:test';
import '../public/progress.js';

const {merge}=globalThis.HarborProgress;

test('flag choice follows the latest captain edit, including removal and offline merges',()=>{
  const first={ensign:{code:'es',at:10}},later={ensign:{code:'off',at:15}};
  assert.deepEqual(merge(later,first).ensign,later.ensign);
  assert.deepEqual(merge(first,later,{}).ensign,later.ensign);
  assert.deepEqual(merge(first,{ensign:{code:'../',at:20}}).ensign,first.ensign);
  assert.deepEqual(merge(first,{ensign:{code:'fr',at:10}}),merge({ensign:{code:'fr',at:10}},first));
});

test('completed levels and log entries survive stale and disjoint snapshots',()=>{
  const first={levels:{'0:0':true,'0:1':true},log:[
    {date:'2026-12-30T12:00:00Z',name:'Weite Bucht',code:'HT-E-02'}
  ]};
  const second={levels:{'1:4':true},log:[
    {date:'2026-12-30T13:00:00Z',name:'Bojenübung',code:'HT-E-03'}
  ]};
  const merged=merge(first,second);
  assert.deepEqual(merged.levels,{'0:0':true,'0:1':true,'0:2':true,'1:4':true});
  assert.equal(merged.log.length,2);
  assert.deepEqual(merge(second,first),merged);
  assert.deepEqual(merge(merged,first),merged);
});

test('visited levels remain open and completion can be recovered from legacy records',()=>{
  const progress=merge({scenarios:{
    'level:0:1':{name:'Weite Bucht'},
    'level:0:3':{name:'Windungsfahrt',bestDifficulty:0}
  },log:[{date:'2026-12-30T12:00:00Z',name:'Fährkanal',code:'HT-G-05'}]});
  assert.equal(progress.levels['0:1'],undefined);
  assert.equal(progress.levels['0:3'],true);
  assert.equal(progress.levels['1:4'],true);
});
