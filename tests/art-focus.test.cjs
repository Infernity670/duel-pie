const {test}=require('node:test'),assert=require('node:assert/strict');
global.DuelCore=require('../core.js');require('../chart.js');
test('picked focus moves framing towards selected upper face',()=>{
 const img={width:500,height:500},s={start:0,end:Math.PI/2,mid:Math.PI/4};
 const calc=c=>DuelChart.artPlacement(img,s,0,0,100,c);
 const a=calc({}),b=calc({mode:'focus',fx:.5,fy:.25});
 assert.ok(b.y+b.h*.25>a.y+a.h*.25);
});

