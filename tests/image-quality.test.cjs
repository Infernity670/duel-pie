const {test}=require('node:test');
const assert=require('node:assert/strict');
global.DuelCore=require('../core.js');
require('../chart.js');
const catalogTools=require('../catalog-tools.js');
test('upgrades stored default artwork while preserving uploaded pictures',()=>{
 const entries=[{id:123,name:'青眼',cardName:'青眼白龙',image:'art/123.jpg'}];
 assert.equal(catalogTools.currentImage({image:'art/123.webp'},entries),'art/123.jpg');
 assert.equal(catalogTools.currentImage({image:'data:old',matchedDeck:'青眼',cardName:'青眼白龙'},entries),'art/123.jpg');
 assert.equal(catalogTools.currentImage({image:'data:upload',cardName:'my.png'},entries),'data:upload');
});
test('chart explicitly uses high quality resampling at export resolution',()=>{
 const ctx=new Proxy({}, {get:(o,k)=>k in o?o[k]:k==='createRadialGradient'?()=>({addColorStop(){}}):k==='measureText'?()=>({width:10}):()=>{}});
 const canvas={getContext:()=>ctx};
 DuelChart.draw(canvas,{rows:[],title:'测试'},new Map(),2);
 assert.equal(ctx.imageSmoothingEnabled,true);
 assert.equal(ctx.imageSmoothingQuality,'high');
 assert.equal(canvas.width,2400);
});

