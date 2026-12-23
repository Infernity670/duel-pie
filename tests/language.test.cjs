const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
test('English UI and chart labels use the stored setting without translating user input',()=>{
 const env={localStorage:{getItem:()=> 'en'}};
 vm.runInNewContext(fs.readFileSync('i18n.js','utf8'),env);
 assert.equal(env.DuelI18n.t('批量粘贴'),'Paste list');
 assert.equal(env.DuelI18n.t(' 位参赛者'),' players');
 assert.equal(env.DuelI18n.t('卡组明细'),'Deck list');
 assert.equal(env.DuelI18n.t('火星卡店'),'火星卡店');
});
test('a fresh browser defaults to Chinese',()=>{
 const env={};
 vm.runInNewContext(fs.readFileSync('i18n.js','utf8'),env);
 assert.equal(env.DuelI18n.t('批量粘贴'),'批量粘贴');
});
