const {test}=require('node:test'),assert=require('node:assert/strict');
global.DuelCore=require('../core.js');require('../chart.js');
test('side table contains only merged decks with overall percentages',()=>{
 const s={othersEnabled:true,rows:[{name:'A',count:2,inOthers:true},{name:'B',count:8}]};
 assert.deepEqual(DuelChart.othersRows(s).map(r=>[r.name,r.percent]),[['A','20.0']]);
 assert.deepEqual(DuelChart.othersRows({...s,othersEnabled:false}),[]);
});

