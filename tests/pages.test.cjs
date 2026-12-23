const {test}=require('node:test'),assert=require('node:assert/strict');
global.DuelCore=require('../core.js');require('../chart.js');
test('adaptive page planning preserves all decks without Others',()=>{
 for(const n of [8,9,16,17,40]){const rows=Array.from({length:n},(_,i)=>({name:'卡组'+i,count:1})),p=DuelChart.pagePlan(rows);
 assert.equal(p[0].columns,n<=8?1:n<=16?2:0);
 assert.deepEqual((n>16?p.slice(1):p).flatMap(x=>x.rows),rows);
 assert.ok(p.every(x=>x.rows.length<=16));}
});

