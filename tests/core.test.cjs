const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const file=path.join(__dirname,'../core.js');
const core=fs.existsSync(file)?require(file):{};
test('comma-separated names default to one and mix with explicit counts',()=>{
 const r=core.parseBatch('青眼，黑魔导,青眼\n闪刀姬 3,烙印');
 assert.equal(r.errors.length,0);
 assert.deepEqual(r.rows.map(x=>[x.name,x.count]),[['青眼',1],['黑魔导',1],['青眼',1],['闪刀姬',3],['烙印',1]]);
});
test('names with spaces remain intact and blank separators are ignored',()=>{
 assert.deepEqual(core.parseBatch(' 青眼 烙印, ,黑魔导,\n').rows.map(x=>[x.name,x.count]),[['青眼 烙印',1],['黑魔导',1]]);
});
test('numeric prefixes in actual deck names are preserved',()=>{
 const r=core.parseBatch('60GS,3轴,青眼 2');assert.equal(r.errors.length,0);assert.equal(r.rows[0].name,'60GS');
});
test('explicit invalid comma quantities and standalone numbers are errors',()=>{
 assert.equal(core.parseBatch('青眼,0\n黑魔导,-1\n烙印 1.5\n4').errors.length,4);
});
test('append rejects existing invalid rows without mutating or losing them',()=>{
 const before=[{name:'青眼',count:0,image:'custom.png'},{name:'黑魔导',count:4}];
 const snapshot=JSON.stringify(before);
 const r=core.prepareBatch(before,[{name:'烙印',count:2}],false);
 assert.ok(r.errors.length);assert.equal(JSON.stringify(before),snapshot);assert.equal(r.rows,null);
});
test('valid append merges counts and keeps the original custom image',()=>{
 const r=core.prepareBatch([{name:'青眼',count:2,image:'custom.png'}],[{name:'青眼',count:1}],false);
 assert.equal(r.rows[0].count,3);assert.equal(r.rows[0].image,'custom.png');
});
test('explicit replacement may replace invalid old data',()=>{
 const r=core.prepareBatch([{name:'青眼',count:0}],[{name:'黑魔导',count:1}],true);
 assert.equal(r.errors.length,0);assert.equal(r.rows[0].name,'黑魔导');
});
test('counts, percentages and descending order',()=>{
 const r=core.summarize([{name:'黑魔导',count:4},{name:'青眼',count:8}]);
 assert.equal(r.total,12);assert.equal(r.rows[0].name,'青眼');assert.equal(r.rows[0].percent,'66.7');
});
test('merge exact names but preserve hybrid decks',()=>{
 const r=core.summarize([{name:' 青眼 ',count:2},{name:'青眼',count:3},{name:'青眼 烙印',count:1}]);
 assert.equal(r.rows.length,2);assert.equal(r.rows[0].count,5);
});
test('batch input accepts spaces, commas and tabs including names with spaces',()=>{
 assert.deepEqual(core.parseBatch('青眼 8\n黑魔导，4\n纯爱妖精\t2\n青眼 烙印 3').rows.map(r=>[r.name,r.count]),[['青眼',8],['黑魔导',4],['纯爱妖精',2],['青眼 烙印',3]]);
});
test('invalid input reports original line without partial silent success',()=>{
 const r=core.parseBatch('青眼 8\n\n黑魔导 0\n烙印 -1\n闪刀 1.5\n4');
 assert.deepEqual(r.errors.map(e=>e.line),[3,4,5,6]);
});
test('empty or invalid rows cannot render misleading totals',()=>{
 assert.equal(core.summarize([]).total,0);
 assert.equal(core.summarize([{name:'',count:3},{name:'青眼',count:'NaN'}]).errors.length,2);
});
test('single deck is a whole circle and multi deck closes circle',()=>{
 const r=core.summarize([{name:'青眼',count:8}]);const s=core.sectors(r.rows,r.total);
 assert.ok(Math.abs(s[0].end-s[0].start-2*Math.PI)<1e-9);
});
test('crowded external labels stay separated within canvas',()=>{
 const labels=Array.from({length:20},(_,i)=>({y:400+i*.1,index:i}));
 const r=core.spreadLabels(labels,160,1800,72);
 for(let i=1;i<r.length;i++)assert.ok(r[i].y-r[i-1].y>=71.99);
 assert.ok(r[0].y>=160);assert.ok(r.at(-1).y<=1800);
});

