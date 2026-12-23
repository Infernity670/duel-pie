const {test}=require('node:test'),assert=require('node:assert/strict');
global.DuelCore=require('../core.js');require('../chart.js');
test('chart crop excludes unused left label column but includes every visible label',()=>{
 const r={cx:600,cy:500,r:315,externalBoxes:[{x:984,y:200,w:190,h:100},{x:984,y:800,w:190,h:100}]};
 const b=DuelChart.contentBounds(r);assert.ok(b.x>200);assert.ok(b.x+b.w>=1174);assert.ok(b.y+b.h>=900);
});

