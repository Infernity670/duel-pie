(function(root){
 'use strict';
 const norm=s=>String(s||'').normalize('NFKC').trim().toUpperCase();
 function build(entries){
  const aliases=new Map();
  // Exact canonical names take priority over overlapping community aliases.
  entries.forEach(entry=>aliases.set(norm(entry.name),entry));
  entries.forEach(entry=>(entry.aliases||[]).forEach(a=>{if(a&&!aliases.has(norm(a)))aliases.set(norm(a),entry);}));
  return {aliases,keys:[...aliases.keys()].filter(k=>k.length>1).sort((a,b)=>b.length-a.length)};
 }
 function match(name,index){
  const text=norm(name);
  if(index.aliases.has(text))return {entry:index.aliases.get(text),key:text,trailing:''};
  let found=null;
  for(let i=0;i<text.length;){
   const key=index.keys.find(k=>text.startsWith(k,i));
   if(key){found={entry:index.aliases.get(key),key,end:i+key.length};i+=key.length;}else i++;
  }
  return found?{...found,trailing:text.slice(found.end).replace(/^[\s+＋/／·・、&＆\-]+|[\s+＋/／·・、&＆\-]+$/g,'')}:null;
 }
 function search(query,entries){
  const q=norm(query);if(!q)return [];
  return entries.filter(e=>[e.name,e.cardName,String(e.id),...(e.aliases||[])].some(s=>norm(s).includes(q))).sort((a,b)=>Number(norm(b.name)===q)-Number(norm(a.name)===q));
 }
 function currentImage(row,entries){
  const local=String(row.image||'').match(/^art\/(\d+)\.(?:webp|jpg|png)$/);
  const entry=local?entries.find(e=>String(e.id)===local[1]||String(e.previousId)===local[1]):row.matchedDeck?entries.find(e=>e.name===row.matchedDeck&&(e.cardName===row.cardName||e.previousCardName===row.cardName)):null;
  return entry?.image||row.image;
 }
 const api={build,match,search,currentImage};if(typeof module!=='undefined')module.exports=api;else root.DuelCatalogTools=api;
})(globalThis);
