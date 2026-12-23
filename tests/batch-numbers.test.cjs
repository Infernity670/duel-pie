const {test}=require('node:test');
const assert=require('node:assert/strict');
const core=require('../core.js');
test('attached counts from screenshot and parenthetical notes',()=>{
 const r=core.parseBatch('耀圣3，光与暗3（已剑1烙印1小丑戏帮1），霍普2，杀手旋律2，卡通雷火2，空牙团，幻影骑士团，利息德，k9魔术师，奥义狱神均，闪刀姬，雷龙，召唤师，不死均塞尼特，小丑🤡，吉伯斯异虫，码丽丝，k9契约帝利，三幻魔');
 assert.deepEqual(r.errors,[]);
 assert.deepEqual(r.rows.slice(0,5),[{name:'耀圣',count:3},{name:'光与暗',count:3},{name:'霍普',count:2},{name:'杀手旋律',count:2},{name:'卡通雷火',count:2}]);
 assert.equal(r.rows.length,19);
 assert.equal(core.summarize(r.rows).total,26);
});
test('preserves numeric names and accepts fullwidth attached quantities',()=>{
 assert.deepEqual(core.parseBatch('K9，60GS，3轴，K9魔术师2，霍普２').rows.map(r=>[r.name,r.count]),[['K9',1],['60GS',1],['3轴',1],['K9魔术师',2],['霍普',2]]);
});
test('notes can contain separators, and malformed notes report errors',()=>{
 assert.deepEqual(core.parseBatch('光与暗3（烙印1，小丑2），霍普2').rows,[{name:'光与暗',count:3},{name:'霍普',count:2}]);
 assert.equal(core.parseBatch('光与暗3（烙印1，霍普2').errors.length,1);
 assert.equal(core.parseBatch('霍普0').errors.length,1);
});

