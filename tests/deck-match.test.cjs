const {test}=require('node:test');
const assert=require('node:assert/strict');
const core=require('../core.js');
const catalog={'青眼':['青眼白龙',1],'烙印':['阿不思',2],'闪刀':['零衣',3],'闪刀姬':['零衣',3],'魔术师':['慧眼',4],'黑魔术师':['黑魔术师',5],'HERO':['新宇侠',6],'烙印死狱乡':['阿不思',2]};
test('mixed names select the last field and preserve longest overlapping names',()=>{
 for(const [name,expected] of [['烙印青眼','青眼'],['青眼 烙印 闪刀姬','闪刀姬'],['烙印+黑魔术师','黑魔术师'],['青眼/hero','HERO'],['60烙印死狱乡','烙印死狱乡'],['青眼烙印青眼','青眼']]){
  assert.equal(core.matchDeck(name,catalog).key,expected);
 }
});
test('exact names, unknown names and unknown trailing fields are distinguished',()=>{
 assert.equal(core.matchDeck(' 黑魔术师 ',catalog).key,'黑魔术师');
 assert.equal(core.matchDeck('未知字段',catalog),null);
 assert.equal(core.matchDeck('青眼未知字段',catalog).trailing,'未知字段');
 assert.equal(core.matchDeck('青眼',catalog).trailing,'');
});

