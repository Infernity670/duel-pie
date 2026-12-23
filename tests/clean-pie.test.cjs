const {test}=require('node:test'),assert=require('node:assert/strict');
global.DuelCore=require('../core.js');require('../chart.js');
test('bare pie has no labels',()=>{const texts=[];const ctx=new Proxy({}, {get:(o,k)=>k in o?o[k]:k==='fillText'?(t)=>texts.push(t):k==='measureText'?()=>({width:20}):k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{}});DuelChart.draw({getContext:()=>ctx},{rows:[{id:'a',name:'测试',count:8}]},new Map(),1,true);assert.deepEqual(texts,[]);});

