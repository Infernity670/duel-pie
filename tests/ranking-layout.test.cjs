const {test}=require('node:test'),assert=require('node:assert/strict');
global.DuelCore=require('../core.js');require('../chart.js');
test('ranking preserves large type and grows for crowded lists',()=>{
 const ctx={measureText:t=>({width:t.length*76})},rows=Array.from({length:24},(_,i)=>({name:'卡组'+i,count:1}));
 const a=DuelChart.rankingLayout(ctx,rows.slice(0,4)),b=DuelChart.rankingLayout(ctx,rows);
 assert.equal(a.font,76);assert.equal(b.font,76);assert.ok(b.height>a.height);
 assert.ok(DuelChart.rankingLayout(ctx,[{name:'很长的混合卡组名称'.repeat(5)}]).rows[0].lines.length>1);
});

