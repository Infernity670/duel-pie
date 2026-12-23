(function(root){
 const tr=s=>root.DuelI18n?.t(s)??s;
 'use strict';
 function summarize(input){
  const grouped=new Map(),errors=[];
  input.forEach((r,i)=>{
   const name=String(r.name||'').trim(),count=Number(r.count);
   if(!name||!Number.isSafeInteger(count)||count<=0){errors.push({line:i+1,message:!name?tr('请填写卡组名'):tr('数量须为正整数')});return;}
   if(grouped.has(name))grouped.get(name).count+=count;
   else grouped.set(name,{...r,name,count});
  });
  const rows=[...grouped.values()].sort((a,b)=>b.count-a.count),total=rows.reduce((s,r)=>s+r.count,0);
  if(!Number.isSafeInteger(total))errors.push({line:0,message:tr('数量总和过大')});
  return {rows:rows.map(r=>({...r,percent:(r.count/total*100).toFixed(1)})),total,errors};
 }
 function parseBatch(text){
  const rows=[],errors=[];
  text.split(/\r?\n/).forEach((line,i)=>{
   let clean='',depth=0,unbalanced=false;
   for(const char of line.normalize('NFKC')){
    if(char==='('){depth++;continue;}
    if(char===')'){if(!depth)unbalanced=true;else depth--;continue;}
    if(!depth)clean+=char;
   }
   if(depth||unbalanced){errors.push({line:i+1,message:tr('备注括号不成对，请补全括号')});return;}
   line=clean;
   const tokens=line.split(/[,，;；]/).map(s=>s.trim()).filter(Boolean);
   const numeric=s=>/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)||/^[+-]?(?:NaN|Infinity)$/i.test(s);
   const valid=s=>/^\d+$/.test(s)&&Number.isSafeInteger(Number(s))&&Number(s)>0;
   for(let j=0;j<tokens.length;j++){
    const token=tokens[j],m=token.match(/^(.*?)\s+(\S+)$/);
    let name=token,quantity='1';
    if(numeric(token)&&!m){errors.push({line:i+1,message:`「${token}」${tr("缺少卡组名或数量格式无效")}`});continue;}
    const explicit=token.match(/^(.+?)\s*[×*]\s*(\d+)\s*(?:份|人|套)?$/u)||token.match(/^(.+?)\s*(\d+)\s*(?:份|人|套)$/u);
    if(/(?:[-+]\s*\d+(?:\.\d+)?|\d+\.\d+)\s*(?:份|人|套)?$/.test(token)||/[×*]\s*$/.test(token)){
     errors.push({line:i+1,message:tr('请检查「')+token+tr('」的数量，卡组名和数量可用空格隔开')});continue;
    }
    if(explicit){name=explicit[1].trim();quantity=explicit[2];}
    else if(m&&numeric(m[2])){name=m[1].trim();quantity=m[2];}
    else {
     // A Latin letter before digits is part of a name, e.g. K9 or PSY-Frame.
     const attached=token.match(/^(.*[^\dA-Za-z\s.+-])(\d+)$/u);
     if(attached){name=attached[1].trim();quantity=attached[2];}
     else if(j+1<tokens.length&&numeric(tokens[j+1])&&!/\s/.test(tokens[j+1]))quantity=tokens[++j];
    }
    if(!name||!valid(quantity)){errors.push({line:i+1,message:`「${name}」${tr("的数量须为正整数，未写数量时默认 1")}`});continue;}
    rows.push({name,count:Number(quantity)});
   }
  });
  return {rows,errors};
 }
 function prepareBatch(existing,incoming,replace){
  const combined=replace?incoming:[...existing,...incoming],result=summarize(combined);
  return result.errors.length?{rows:null,errors:result.errors}:{rows:result.rows,errors:[]};
 }
 function sectors(rows,total){let angle=-Math.PI/2;const oi=rows.findIndex(r=>r.id==='__others__');if(oi>=0&&total>0)angle=Math.PI-(rows.slice(0,oi).reduce((n,r)=>n+r.count,0)+rows[oi].count/2)/total*Math.PI*2;return rows.map(r=>{const start=angle;angle+=r.count/total*Math.PI*2;return {...r,start,end:angle,mid:(start+angle)/2};});}
 function spreadLabels(labels,top,bottom,gap){
  const result=labels.map(l=>({...l})).sort((a,b)=>a.y-b.y);
  for(let i=0;i<result.length;i++)result[i].y=Math.max(top,result[i].y,i?result[i-1].y+gap:top);
  if(result.length&&result.at(-1).y>bottom){result.at(-1).y=bottom;for(let i=result.length-2;i>=0;i--)result[i].y=Math.min(result[i].y,result[i+1].y-gap);}
  return result;
 }
 function matchDeck(name,catalog){
  const text=String(name).trim().toUpperCase(),keys=Object.keys(catalog).sort((a,b)=>b.length-a.length);
  let match=null;
  for(let i=0;i<text.length;){
   const key=keys.find(k=>text.startsWith(k.toUpperCase(),i));
   if(key){match={key,representative:catalog[key],end:i+key.length};i+=key.length;}else i++;
  }
  return match?{...match,trailing:String(name).trim().slice(match.end).replace(/^[\s+＋/／·・、&＆\-]+|[\s+＋/／·・、&＆\-]+$/g,'')}:null;
 }
 function displaySummary(state){
 const original=summarize(state.rows);if(!state.othersEnabled||original.errors.length)return original;
 const selected=state.rows.filter(r=>r.inOthers),rows=state.rows.filter(r=>!r.inOthers);
 if(selected.length)rows.push({...state.others,id:'__others__',name:'Others',count:selected.reduce((n,r)=>n+Number(r.count),0)});
 return summarize(rows);
}
 function exportSize(format,orientation){return [3600,2200];}
 function missingArt(state,images){
  const rows=state.rows.filter(r=>!r.image||!images.has(r.image)).map(r=>r.name);
  if(state.othersEnabled&&state.rows.some(r=>r.inOthers)&&state.others?.image&&!images.has(state.others.image))rows.push('Others');
  return [...new Set(rows)];
 }
 const api={missingArt,displaySummary,exportSize,summarize,parseBatch,prepareBatch,sectors,spreadLabels,matchDeck};
 if(typeof module!=='undefined')module.exports=api;else root.DuelCore=api;
})(globalThis);
