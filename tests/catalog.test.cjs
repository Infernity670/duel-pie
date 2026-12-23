const {test}=require('node:test'),assert=require('node:assert/strict');
const tools=require('../catalog-tools.js');
const rows=[{name:'黑魔导',aliases:['黑魔术师'],cardName:'黑魔术师',id:1,image:'art/1.jpg'},
 {name:'魔术师',aliases:[],cardName:'慧眼之魔术师',id:2,image:'art/2.jpg'},
 {name:'青眼',aliases:['白龙'],cardName:'青眼白龙',id:3,image:'art/3.jpg'},
 {name:'罪/Sin',aliases:['罪','Sin'],cardName:'罪 星尘龙',id:4,image:'art/4.jpg'}];
test('catalog finds final field, preserves whole names and does not match single-character fragments',()=>{
 const index=tools.build(rows);
 assert.equal(tools.match('青眼黑魔术师',index).entry.id,1);
 assert.equal(tools.match('罪宝青眼',index).entry.id,3);
 assert.equal(tools.match('犯罪',index),null);
 assert.equal(tools.match('罪',index).entry.id,4);
 assert.equal(tools.match('青眼魔术师',index).entry.id,2);
 assert.equal(tools.match('未知卡组',index),null);
});
test('offline search accepts deck aliases, card names and ids',()=>{
 assert.equal(tools.search('白龙',rows)[0].id,3);
 assert.equal(tools.search('慧眼',rows)[0].id,2);
 assert.equal(tools.search('1',rows)[0].id,1);
 assert.equal(tools.search('not found',rows).length,0);
});

