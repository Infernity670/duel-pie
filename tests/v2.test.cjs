const {test}=require('node:test');const assert=require('node:assert/strict');
const core=require('../core.js');
test('all decks remain separate even with saved Others selections',()=>{
 const state={rows:[{name:'青眼',count:3,inOthers:true},{name:'烙印',count:2,inOthers:true},{name:'闪刀',count:5}]};
 const s=core.displaySummary(state);assert.equal(s.total,10);assert.equal(s.rows.length,3);assert.ok(!s.rows.some(r=>r.name==='Others'));
});
test('invalid selected rows remain errors instead of disappearing into Others',()=>{assert.ok(core.displaySummary({rows:[{name:'A',count:0,inOthers:true}]}).errors.length);});
test('landscape only ignores legacy orientation and format',()=>{
 assert.deepEqual(core.exportSize('poster','portrait'),[3600,2200]);assert.deepEqual(core.exportSize('poster','landscape'),[3600,2200]);assert.deepEqual(core.exportSize('banner','portrait'),[3600,2200]);assert.deepEqual(core.exportSize('banner','landscape'),[3600,2200]);
});

test('Others sector is centered on the left regardless of its rank or percentage',()=>{
 for(const count of [1,30,99]){const s=core.sectors([{id:'a',count:100-count},{id:'__others__',count}],100);const o=s.find(r=>r.id==='__others__');assert.ok(Math.abs(Math.cos(o.mid)+1)<1e-10);assert.ok(Math.abs(Math.sin(o.mid))<1e-10);}
});
test('merged Others stays at nine oclock after counts change and sorting',()=>{
 for(const count of [1,8,40,200]){
  const state={othersEnabled:true,rows:[{id:'x',name:'A',count:count,inOthers:true},{id:'y',name:'B',count:2,inOthers:true},{id:'z',name:'C',count:15},{id:'w',name:'D',count:7}]};
  const summary=core.displaySummary(state),s=core.sectors(summary.rows,summary.total),o=s.find(r=>r.id==='__others__');
  assert.equal(o.count,count+2);
  assert.ok(Math.abs(Math.cos(o.mid)+1)<1e-10);
  assert.ok(Math.abs(Math.sin(o.mid))<1e-10);
 }
});

