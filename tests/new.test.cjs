const {test}=require('node:test'),assert=require('node:assert/strict');
const c=global.DuelCore=require('../core');require('../chart');
test('unit and multiplier parsing; malformed quantities stop import',()=>{
 assert.deepEqual(c.parseBatch('闪刀姬 2份，烙印×3，K9，雷龙2人').rows.map(r=>[r.name,r.count]),[['闪刀姬',2],['烙印',3],['K9',1],['雷龙',2]]);
 for(const q of ['闪刀姬-1','烙印×0','雷龙1.5'])assert.ok(c.parseBatch(q).errors.length);
});
test('default Others does not hide missing member artwork',()=>{
 const state={rows:[{name:'A',inOthers:true,image:'a'},{name:'B',inOthers:true}],othersEnabled:true,others:{}};
 assert.deepEqual(c.missingArt(state,new Map([['a',1]])),['B']);
});
test('all detail rows stay above footer',()=>{
 for(const n of [1,6,9,12,13,16,17,26,60])for(const p of DuelChart.pagePlan(Array.from({length:n},(_,i)=>({name:String(i)})))){
 const boxes=DuelChart.tableBoxes(p,420);assert.equal(boxes.length,p.rows.length);
 for(const b of boxes)assert.ok(b.y>=420&&b.y+b.h<=2050&&b.x+b.w<=3560);
 }
});
