const {test}=require('node:test'),assert=require('node:assert/strict');
const zip=require('../fflate.js'),catalog=require('../catalog.json');
require('../catalog.js');require('../library.js');
test('browser and builder share the same image-free index',()=>{
 assert.deepEqual(DuelCatalog,catalog);
 assert.equal(catalog.entries.length,392);
 assert.equal(new Set(catalog.entries.map(e=>e.image)).size,386);
 for(const e of catalog.entries)assert.match(e.image,/^art\/[\w.-]+\.(webp|jpg|svg)$/);
});
const list=[{image:'art/card.jpg'},{image:'art/card.jpg'}];
const jpeg=Uint8Array.of(255,216,255,224);
const pack=(files,level=0)=>new Blob([zip.zipSync(files,{level})]);
test('only known local paths are read and duplicates share one blob',async()=>{
 const rows=await DuelLibrary.unpack(pack({'art/card.jpg':jpeg,'extra':jpeg}),list,zip);
 assert.equal(rows.length,1);assert.equal(rows[0][0],list[0].image);
 assert.equal(rows[0][1].type,'image/jpeg');
});
test('rejects missing images, unsupported content and compressed entries',async()=>{
 for(const bad of [pack({}),pack({'art/card.jpg':new Uint8Array(10)}),pack({'art/card.jpg':jpeg},6)])
  await assert.rejects(DuelLibrary.unpack(bad,list,zip));
});
