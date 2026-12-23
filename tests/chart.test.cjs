const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../chart.js');
test('automatic artwork covers sectors for portrait, landscape and square images',()=>{
 for(const width of [200,600,1200])for(const span of [.03,.3,1.4,Math.PI,5,Math.PI*2])for(const start of [-Math.PI/2,0,2,4]){
  const s={start,end:start+span,mid:start+span/2};
  const p=DuelChart.artPlacement({width,height:600},s,600,500,315);
  assert.ok([p.x,p.y,p.w,p.h].every(Number.isFinite));
  for(let a=start;a<=s.end;a+=span/100){
   const x=600+315*Math.cos(a),y=500+315*Math.sin(a);
   assert.ok(x>=p.x-1e-6&&x<=p.x+p.w+1e-6&&y>=p.y-1e-6&&y<=p.y+p.h+1e-6);
  }
 }
});
test('square artwork center is inside a narrow diagonal wedge instead of outside it',()=>{
 const s={start:.55,end:.85,mid:.7};
 const p=DuelChart.artPlacement({width:600,height:600},s,0,0,315);
 const a=Math.atan2(p.y+p.h/2,p.x+p.w/2);
 assert.ok(a>=s.start&&a<=s.end);
});
test('full-circle image remains centered and manual placement remains available',()=>{
 const s={start:0,end:Math.PI*2,mid:Math.PI};
 const p=DuelChart.artPlacement({width:900,height:600},s,600,500,315);
 assert.equal(p.x+p.w/2,600);assert.equal(p.y+p.h/2,500);
 const m=DuelChart.artPlacement({width:900,height:600},s,600,500,315,{mode:'manual',zoom:2,x:0,y:0});
 assert.equal(m.x,285);assert.equal(m.y,185);assert.equal(m.h,1260);
});

