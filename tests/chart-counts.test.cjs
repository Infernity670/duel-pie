const {test}=require('node:test');
const assert=require('node:assert/strict');
global.DuelCore=require('../core.js');
require('../chart.js');
test('rendered internal and external labels include count and percentage',()=>{
 const text=[];
 const ctx=new Proxy({measureText:t=>({width:t.length*18}),fillText:t=>text.push(t),createRadialGradient:()=>({addColorStop(){}})}, {get:(o,k)=>k in o?o[k]:()=>{}});
 DuelChart.draw({getContext:()=>ctx},{rows:[{name:'青眼',count:17},{name:'黑魔导',count:1}]},new Map());
 assert.ok(text.includes('17'),'large sector count is visible');
 assert.ok(text.includes('1'),'external label count is visible');
 assert.ok(text.includes('94.4%'));
 assert.ok(text.includes('5.6%'));
});

