const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../catalog.json');
const tools=require('../catalog-tools.js');
test('requested OCG series use Chinese names and retain alternate input names',()=>{
 const index=tools.build(data.entries);
 for(const [alias,name] of [['白鴉','白鸦'],['リインゼルム','轮回虫龙'],['太陽神','太阳神'],['セネト','塞尼特'],['升月','盈彩月夜'],['加辉瑞月','盈彩月夜'],['異解△','异解△'],['アルス＝マグナ','奥艺'],['无垢大艺术','奥艺']])assert.equal(tools.match(alias,index)?.entry.name,name,alias);
});
test('Rush Duel exclusive themes are absent from built-in catalog',()=>{
 for(const name of ['小人','黒刹','黑刹','αバーン','千年原人','ロストリーム'])assert.ok(!data.entries.some(e=>e.name===name||e.aliases.includes(name)),name);
});

