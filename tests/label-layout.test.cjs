const {test}=require('node:test');
const assert=require('node:assert/strict');
const core=require('../core.js');
require('../chart.js');
test('dense and long labels stay readable without overlapping internal labels',()=>{
 for(const counts of [[12,10,8,6,4],[1,1,1,1,1,1,1,1,1,1,1,1],[80,1,1,1,1]]){
  const total=counts.reduce((a,b)=>a+b,0);
  const sectors=core.sectors(counts.map((count,i)=>({id:String(i),name:i===1?'这是一个包含多个字段的很长卡组名称':'卡组'+i,count})),total);
  assert.equal(typeof DuelChart.labelPlan,'function');
  const plan=DuelChart.labelPlan(sectors,total,600,500,315,t=>t.length*23);
  const inside=plan.filter(p=>!p.external);
  for(let i=0;i<inside.length;i++)for(let j=i+1;j<inside.length;j++){
   const a=inside[i],b=inside[j];
   assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2+8 || Math.abs(a.y-b.y)>=(a.h+b.h)/2+8);
  }
  assert.ok(plan.find(p=>p.id==='1').external);
 }
});
test('small Others remains connected to the left without a large badge over adjacent art',()=>{
 assert.equal(typeof DuelChart.labelPlan,'function');
 const sectors=core.sectors([{id:'a',name:'青眼',count:99},{id:'__others__',name:'Others',count:1}],100);
 const o=DuelChart.labelPlan(sectors,100,600,500,315,t=>t.length*23).find(p=>p.id==='__others__');
 assert.equal(o.panelOnly,true);assert.equal(o.external,false);
});

