'use strict';
const tr=DuelI18n.t;
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const uuid=()=>crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const catalog=DuelCatalog.entries,catalogIndex=DuelCatalogTools.build(catalog);
const matchDeck=name=>DuelCatalogTools.match(name,catalogIndex);
let state={title:'',date:'',rows:[]},custom={},db,activeId=null,view='edit',saveTimer,toastTimer,drawTimer;
const images=new Map(),pending=new Map(),failed=new Set();
const sample=()=>({sample:true,title:tr('周末决斗大会'),date:new Date().toLocaleDateString('en-CA'),rows:[['青眼',8],['黑魔导',4],['闪刀姬',3],['烙印',3]].map(([name,count])=>({id:uuid(),name,count,crop:{zoom:1,x:.5,y:.5}}))});
function toast(message){$('#toast').textContent=message;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').hidden=true,3500);}
const artTable=globalThis.DuelAssets||{}, userPics=new Map(),picURLs=new Map(),queued=new Map();
const srcFor=key=>picURLs.get(key)||artTable[key]||(key?.startsWith('art/')&& !libraryAvailable?null:key);
let libraryAvailable=!!globalThis.DuelAssets;
const byPath=new Map(catalog.map(e=>[e.image,e]));
const detected=new Map();
const defaultCrop=key=>{const f=byPath.get(key)?.focus||detected.get(key);return f?{mode:'focus',fx:f[0],fy:f[1],automatic:true}:{mode:'auto',zoom:1,x:.5,y:.5};};
let inFlight=0,loaded=false,saveAllowed=false,historyList=[],undoStack=[],lastSerialized='',saving=0,exporting=false;
function snapshot(){return structuredClone({state,custom});}
function checkpoint(){undoStack.push(snapshot());if(undoStack.length>20)undoStack.shift();$('#undo').disabled=false;}
function setSnapshot(s){
 const copy=structuredClone(s);state=copy.state;custom=copy.custom||{};state.rows.forEach(r=>r.resolving=false);
 setFields();persist();requestDraw();
}
function putPhoto(key,blob){
 userPics.set(key,blob);picURLs.set(key,URL.createObjectURL(blob));queued.set(key,blob);return key;
}
function refs(s){return [...s.state.rows,s.state.others,...Object.values(s.custom||{})].filter(Boolean);}
function openDB(){return new Promise((resolve,reject)=>{
 const r=indexedDB.open('duel-pie-v1',1);
 r.onupgradeneeded=()=>r.result.createObjectStore('workspace');
 r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
});}
function getStored(key){return new Promise((resolve,reject)=>{
 const r=db.transaction('workspace').objectStore('workspace').get(key);
 r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
});}
async function hydrate(s){
 for(const r of refs(s)){
  if(r.image?.startsWith('upload:')&&!userPics.has(r.image)){
   const b=await getStored(r.image);if(b){putPhoto(r.image,b);queued.delete(r.image);}
  }
 }
}
function persist(){
 if(!loaded)return;
 clearTimeout(saveTimer);$('#save-state').textContent=saveAllowed?tr('正在保存…'):tr('请用赛事备份保存');
 if(saveAllowed)saveTimer=setTimeout(flush,300);
}
function flush(){
 if(!loaded||!saveAllowed)return;
 clearTimeout(saveTimer);
 const data=snapshot(),key=JSON.stringify(data),id=++saving;
 if(!inFlight&&key===lastSerialized&&!queued.size){$('#save-state').textContent=tr('已保存到本机');return;}
 try{
  const tx=db.transaction('workspace','readwrite'),store=tx.objectStore('workspace'),pics=[...queued.keys()];
  for(const [k,v] of queued)store.put(v,k);
  if(lastSerialized)store.put(JSON.parse(lastSerialized),'previous');
  store.put(data,'current');
  inFlight++;tx.oncomplete=()=>{inFlight--;for(const k of pics)queued.delete(k);lastSerialized=key;if(id===saving)$('#save-state').textContent=tr('已保存到本机');};
  tx.onabort=()=>{inFlight--;$('#save-state').textContent=tr('未保存，请备份赛事');};
 }catch{$('#save-state').textContent=tr('未保存，请备份赛事');}
}
window.addEventListener('pagehide',flush);
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();});
function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
function readPhoto(b){return new Promise((resolve,reject)=>{const f=new FileReader();f.onload=()=>resolve(f.result);f.onerror=reject;f.readAsDataURL(b);});}
function showHistory(){
 const area=$('#history-list');area.replaceChildren();
 for(const [i,item] of historyList.entries()){
  const b=document.createElement('button');b.className='secondary';
  b.textContent=(item.state.title||tr('未命名赛事'))+' · '+(item.state.date||tr('未设日期'))+' · '+DuelCore.summarize(item.state.rows).total;
  b.onclick=async()=>{try{await hydrate(item);checkpoint();setSnapshot(item);$('#history-dialog').close();}catch{toast(tr('读取赛事失败'));}};area.append(b);
 }
 if(!historyList.length)area.textContent=tr('暂无已归档赛事');
}
async function archive(){
 const data=snapshot(),next=[data,...historyList].slice(0,30);
 if(!saveAllowed){$('#history-status').textContent=tr('无法归档，请先下载备份');return false;}
 try{const tx=db.transaction('workspace','readwrite'),store=tx.objectStore('workspace');
 for(const [k,b] of queued)store.put(b,k);store.put(next,'history');
 await new Promise((ok,fail)=>{tx.oncomplete=ok;tx.onabort=fail;});
 historyList=next;showHistory();$('#history-status').textContent=tr('已归档到本机');return true;
 }catch{$('#history-status').textContent=tr('归档失败，请下载备份');return false;}
}
$('#history').onclick=()=>{showHistory();$('#history-dialog').showModal();};
$('#archive').onclick=archive;
$('#undo').onclick=()=>{if(undoStack.length)setSnapshot(undoStack.pop());$('#undo').disabled=!undoStack.length;};
$('#previous').onclick=async()=>{try{const s=db&&await getStored('previous');if(!s)throw Error();await hydrate(s);checkpoint();setSnapshot(s);$('#history-dialog').close();}catch{$('#history-status').textContent=tr('暂无可恢复的上一份草稿');}};
$('#new-event').onclick=async()=>{if(state.rows.length&&!await archive())return;checkpoint();state={...sample(),sample:false,title:'',rows:[]};setFields();persist();$('#history-dialog').close();};
$('#backup').onclick=async()=>{
 try{
 const data=snapshot();data.custom={};const photos={};
 for(const r of refs(data))if(r.image?.startsWith('upload:')&&!photos[r.image])photos[r.image]=await readPhoto(userPics.get(r.image));
 download(new Blob([JSON.stringify({format:'DuelPieV1',state:data.state,photos})],{type:'application/json'}),(state.title||tr('赛事'))+'.duel.json');
 }catch{$('#history-status').textContent=tr('备份失败，请检查上传图片');}
};
$('#restore').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
 const data=JSON.parse(await f.text()),s=data.state;
 if(!['DuelPieV1','BG25'].includes(data.format)||!Array.isArray(s.rows)||typeof s.title!=='string'||typeof s.date!=='string'||s.rows.length>1000)throw Error();
 const ids=new Map(),pendingPics=[];
 for(const row of [...s.rows,...(s.others?[s.others]:[])]){
  if(!row||typeof row.name!=='string'||row.name.length>200||!['string','number'].includes(typeof row.count)&&row!==s.others)throw Error();
  row.id=row===s.others?'__others__':uuid();row.resolving=false;
  if(row.crop&&['x','y','zoom','fx','fy'].some(k=>row.crop[k]!=null&&!Number.isFinite(row.crop[k])))throw Error();
  if(row.image&&!byPath.has(row.image)){
   const url=data.photos?.[row.image];if(!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(url)||!row.image.startsWith('upload:'))throw Error();
   if(!ids.has(row.image)){const k='upload:'+uuid();ids.set(row.image,k);pendingPics.push([k,await (await fetch(url)).blob()]);}
   row.image=ids.get(row.image);
  }
 }
 s.chartPage=0;for(const [k,b] of pendingPics)putPhoto(k,b);
 checkpoint();setSnapshot({state:s,custom});$('#history-dialog').close();toast(tr('赛事已恢复，可撤销'));
 }catch{$('#history-status').textContent=tr('无法读取此备份，原赛事已保留');}
};


function resizeNames(){
 const fields=$$('.deck-name');for(const n of fields)n.style.height='auto';
 const heights=fields.map(n=>Math.max(44,n.scrollHeight+2));fields.forEach((n,i)=>n.style.height=heights[i]+'px');
}
function setView(next){view=next;document.body.dataset.view=next;$$('[data-view]').filter(e=>e.tagName==='BUTTON').forEach(b=>{b.classList.toggle('active',b.dataset.view===next);b.setAttribute('aria-pressed',String(b.dataset.view===next));});$('#dock-switch').textContent=next==='edit'?tr('查看预览 ↗'):tr('← 返回编辑');if(next==='preview')requestDraw();else resizeNames();}
function requestDraw(){clearTimeout(drawTimer);drawTimer=setTimeout(renderChart,30);}
function renderChart(){
 $('#clear-art').hidden=!state.others?.image;
 $('#sample-note').hidden=!state.sample;
 $('#numbered').checked=!!state.numbered;$('#details').checked=!!state.details;

 const size=DuelCore.exportSize();$('#layout-size').textContent=`${tr("导出")} ${size[0]} × ${size[1]} PNG` ;$('#others-summary').textContent=`${tr("已选择")} ${state.rows.filter(r=>r.inOthers).length} ${tr("项 ·")} ${state.rows.filter(r=>r.inOthers).reduce((n,r)=>n+(Number(r.count)||0),0)} ${tr("人")}`;
 const s=DuelCore.displaySummary(state),valid=s.total>0&&!s.errors.length;
 $('#total-count').textContent=s.errors.length?'—':s.total;$('#deck-count').textContent=DuelCore.summarize(state.rows).rows.length;
 $('#validation').hidden=!s.errors.length;$('#validation').textContent=s.errors.map(e=>lineError(e)).join('；');
 $('#empty-state').hidden=state.rows.length>0;$('#chart').hidden=!state.rows.length;
 const pages=DuelChart.reportPages(state);
 const picker=$('#chart-page');picker.replaceChildren(...pages.map((p,i)=>{const o=document.createElement('option');o.value=i;o.textContent=(i+1)+' / '+pages.length+' · '+(p.kind==='detail'?(p.full?tr('卡组名单'):tr('Others 明细')):tr('饼图总览'));return o;}));state.chartPage=Math.min(state.chartPage||0,pages.length-1);picker.value=state.chartPage;picker.parentElement.hidden=pages.length===1;
 $('#all-pages').hidden=pages.length<2;$('#all-pages').disabled=exporting||!valid;
 $('#page-note').textContent=exporting?tr('正在生成图片…'):pages.length>1?tr('第 ')+(state.chartPage+1)+' / '+pages.length+tr(' 张 · 可保存当前页或全部打包'):'';
 if(state.rows.length&&(view==='preview'||!matchMedia('(max-width:760px)').matches))DuelChart.compose($('#chart'),state,images,.4);
 $('#chart').setAttribute('aria-label',valid?`${tr("卡组分布：")}${s.rows.map(r=>`${r.name} ${r.count} ${r.percent}%`).join('，')}`:tr('等待有效数据'));
 $('#legend').replaceChildren();if(valid&&!$('#legend').hidden)s.rows.forEach((r,i)=>{const e=document.createElement('div');e.className='legend-item';const dot=document.createElement('i');dot.style.background=DuelChart.colors[i%DuelChart.colors.length];const name=document.createElement('span');name.textContent=r.name;const count=document.createElement('b');count.textContent=r.count+tr(' 人 · ')+r.percent+'%';e.append(dot,name,count);$('#legend').append(e);});
$$('.export-button').forEach(b=>b.disabled=!valid||exporting);
 const missingNames=DuelCore.missingArt(state,images),missing=missingNames.length;
 $('#image-status').textContent=pending.size?`${tr("正在载入")} ${pending.size} ${tr("张卡图…")}`:missing&&valid?`${missing} ${tr("个卡组尚无卡图")}（${missingNames.join('、')}）${tr("，在编辑区点击图片可选择、上传或重试。")}`:'卡图自动适配扇区 · 无需在线查卡';
 if(!pending.size&&valid&&missing){
  const fix=document.createElement('button');fix.className='text-button';fix.textContent=tr('补第一张图');
  fix.onclick=()=>{const r=state.rows.find(r=>!r.image||!images.has(r.image));openCard(r?.id||'__others__');};
  $('#image-status').append(' ',fix);
 }
 if(activeId&&$('#card-dialog').open)renderCrop();
 if(!exporting){
  const keep=new Set(['brand:logo','brand:name',...state.rows.map(r=>r.image),state.others?.image]);
  for(const k of images.keys())if(!keep.has(k)&&!k.startsWith('blob:'))images.delete(k);
 }
}
function rowStatus(row){if(row.image&&!srcFor(row.image))return tr('待导入图库或上传卡图');if(row.resolving)return tr('正在匹配代表卡…');if(!row.image)return row.note||tr('点击选择代表卡');if(failed.has(row.image))return tr('加载失败 · 点击重试');if(!images.has(row.image))return tr('正在载入卡图…');return row.matchWarning||(row.matchedDeck&&row.matchedDeck!==row.name.trim()?row.matchedDeck+' · '+row.cardName:row.cardName)||tr('自定义卡图');}
function refreshRow(row){
 const el=document.getElementById('row-'+row.id);if(!el)return;
 const button=el.querySelector('.art-button');button.replaceChildren();
 if(row.image&&images.has(row.image)){const img=document.createElement('img');img.src=srcFor(row.image);img.alt=row.cardName||row.name;button.append(img);}else button.textContent='◈';
 el.querySelector('.row-status').textContent=tr(rowStatus(row));el.querySelector('.row-status').classList.toggle('failed',failed.has(row.image));
}
function renderRows(){
 $('#deck-list').replaceChildren();state.rows.forEach(row=>{
  const el=document.createElement('div');el.className='deck-row';el.id='row-'+row.id;
  const art=document.createElement('button');art.className='art-button';art.setAttribute('aria-label',`${tr("更换")} ${row.name||'新卡组'}${DuelI18n.en?"":" 的卡图"}`);art.onclick=()=>openCard(row.id);
  const middle=document.createElement('div');middle.style.minWidth='0';const name=document.createElement('textarea');name.rows=1;name.className='deck-name';name.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();name.blur();}};name.value=row.name;name.placeholder=tr('输入卡组名');name.maxLength=60;name.setAttribute('aria-label',tr('卡组名称'));
  const toggle=document.createElement('label');toggle.className='others-toggle';const check=document.createElement('input');check.type='checkbox';check.checked=!!row.inOthers;check.onchange=()=>{checkpoint();state.othersEnabled=true;row.inOthers=check.checked;persist();requestDraw();};toggle.append(check,document.createTextNode(tr('合并到 Others')));
  const resizeName=()=>{name.style.height='auto';name.style.height=Math.max(44,name.scrollHeight+2)+'px';};
  name.onfocus=()=>{checkpoint();resizeName();};name.oninput=()=>{if(name.value.includes('\n'))name.value=name.value.replace(/\n+/g,' ');resizeName();row.name=name.value;state.sample=false;
   if(!row.manual){row.image=null;row.cardName='';row.matchedDeck='';row.matchWarning='';row.note='';row.crop={mode:'auto'};refreshRow(row);}art.setAttribute('aria-label',`${tr("更换")} ${row.name||'新卡组'}${DuelI18n.en?"":" 的卡图"}`);count.setAttribute('aria-label',`${row.name||tr('卡组')} ${tr("参赛人数")}`);remove.setAttribute('aria-label',`${tr("删除")} ${row.name||'新卡组'}`);persist();requestDraw();};name.onchange=()=>{row.name=name.value.trim();resolveRow(row);refreshRow(row);persist();requestDraw();};
  const status=document.createElement('span');status.className='row-status';middle.append(name,status,toggle);
  const count=document.createElement('input');count.className='deck-count';count.type='number';count.inputMode='numeric';count.min='1';count.step='1';count.value=row.count;count.setAttribute('aria-label',`${row.name||tr('卡组')} ${tr("参赛人数")}`);count.onfocus=()=>checkpoint();count.oninput=()=>{state.sample=false;row.count=count.value;persist();requestDraw();};
  const remove=document.createElement('button');remove.className='remove-deck';remove.textContent='×';remove.setAttribute('aria-label',`${tr("删除")} ${row.name||'新卡组'}`);remove.onclick=()=>{checkpoint();state.rows=state.rows.filter(r=>r.id!==row.id);renderRows();persist();requestDraw();};
  el.append(art,middle,count,remove);$('#deck-list').append(el);refreshRow(row);
 });resizeNames();requestDraw();
}
function loadImage(src){
 if(!srcFor(src))return Promise.reject(Error(tr('请导入图库或单张上传')));
 if(images.has(src))return Promise.resolve(images.get(src));if(pending.has(src))return pending.get(src);
 const promise=new Promise((resolve,reject)=>{const img=new Image();const timer=setTimeout(()=>{img.onload=null;img.onerror=null;img.src='';failed.add(src);reject(Error(tr('卡图加载超时，请重试')));},35000);img.onload=()=>{clearTimeout(timer);images.set(src,img);failed.delete(src);resolve(img);};img.onerror=()=>{clearTimeout(timer);failed.add(src);reject(Error(tr('图片加载失败')));};img.src=srcFor(src);});
 pending.set(src,promise);requestDraw();promise.finally(()=>{pending.delete(src);state.rows.filter(r=>r.image===src).forEach(refreshRow);requestDraw();}).catch(()=>{});return promise;
}
async function apiSearch(q){return DuelCatalogTools.search(q,catalog).filter(e=>e.image).slice(0,60).map(e=>({...e,name:e.cardName,deckName:e.name}));}
async function resolveRow(row){
 const name=row.name.trim();if(!name)return;
 if(row.image){loadImage(row.image).catch(()=>{});return;}
 const chosen=Object.hasOwn(custom,name)?custom[name]:null;if(chosen?.image){Object.assign(row,structuredClone(chosen));loadImage(row.image).catch(()=>{});refreshRow(row);persist();return;}
 const matched=matchDeck(name);if(!matched){row.note=tr('未收录 · 点击上传或选择卡图');refreshRow(row);return;}
 if(!matched.entry.image){row.note=matched.entry.name+tr(' · 默认卡图待补充，请上传');refreshRow(row);return;}
 row.resolving=true;refreshRow(row);
 try{
  const card={name:matched.entry.cardName,image:matched.entry.image};
  if(row.name.trim()!==name)return;
  if(!card){row.note=tr('待选择 · 点击搜索代表卡');return;}
  row.image=card.image;row.crop=defaultCrop(row.image);row.cardName=card.name;row.matchedDeck=matched.entry.name;row.matchWarning=matched.trailing?tr('末尾字段未收录，暂用 ')+matched.entry.name+tr(' 的卡图'):'';await loadImage(row.image);
 }catch{row.note=tr('卡图读取失败 · 可上传图片');}
 finally{row.resolving=false;refreshRow(row);persist();requestDraw();}
}
function setFields(){if(state.others?.image)loadImage(state.others.image).catch(()=>{});$('#event-title').value=state.title;$('#event-date').value=state.date;renderRows();state.rows.forEach(resolveRow);}
function useSample(){checkpoint();state=sample();setFields();persist();toast(tr('已载入示例，可直接修改卡组和人数'));}
$('#event-title').onfocus=$('#event-date').onfocus=()=>checkpoint();$('#event-title').oninput=e=>{state.sample=false;state.title=e.target.value;persist();requestDraw();};$('#event-date').oninput=e=>{state.date=e.target.value;persist();requestDraw();};
$('#add-deck').onclick=()=>{checkpoint();const row={id:uuid(),name:'',count:1,crop:{zoom:1,x:.5,y:.5}};state.rows.push(row);renderRows();persist();document.getElementById('row-'+row.id).querySelector('.deck-name').focus();};
$('#example').onclick=()=>{if(!state.rows.length||confirm(tr('载入示例会替换当前赛事数据，是否继续？')))useSample();};$('#empty-example').onclick=useSample;
$$('button[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));$('#dock-switch').onclick=()=>{setView(view==='edit'?'preview':'edit');$('.mobile-tabs').scrollIntoView({behavior:'smooth',block:'start'});};
$$('.close-dialog').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('#batch-open').onclick=()=>{$('#batch-error').hidden=true;previewBatch();$('#batch-dialog').showModal();};
function applyBatch(replace){const result=DuelCore.parseBatch($('#batch-text').value);if(result.errors.length||!result.rows.length){$('#batch-error').hidden=false;$('#batch-error').textContent=result.errors.map(e=>lineError(e)).join('；')||tr('请先输入至少一行卡组数据');return;}
 const incoming=result.rows.map(r=>({...r,id:uuid(),crop:{zoom:1,x:.5,y:.5}}));
 const prepared=DuelCore.prepareBatch(state.rows,incoming,replace);
 if(prepared.errors.length){$('#batch-error').hidden=false;$('#batch-error').textContent=tr('未修改任何数据。请先修正编辑区的错误：')+prepared.errors.map(e=>lineError(e)).join('；');return;}
 const uncertain=result.rows.filter(r=>/[A-Za-z]\d+$/.test(r.name)&&r.count===1&&!matchDeck(r.name));
 if(uncertain.length&&!confirm(tr('以下名称末尾的数字已保留为卡组名的一部分，数量按 1 计算。若要表示数量，请取消并在数字前加空格。\n')+uncertain.map(r=>r.name).join('、')+tr('\n继续录入吗？')))return;
 checkpoint();state.sample=false;state.chartPage=0;state.rows=prepared.rows;renderRows();state.rows.forEach(resolveRow);persist();$('#batch-dialog').close();toast(tr('已更新卡组数据'));}
$('#batch-append').onclick=()=>applyBatch(false);$('#batch-replace').onclick=()=>applyBatch(true);
function activeRow(){return activeId==='__others__'?getOthers():state.rows.find(r=>r.id===activeId);}
function getOthers(){state.others ||= {image:null,crop:{mode:'auto'}};return Object.assign(state.others,{id:'__others__',name:'Others'});}
function openCard(id){$('#focus-box').hidden=true;activeId=id;const row=activeRow();$('#card-heading').textContent=(row.name||tr('新卡组'))+tr(' · 代表卡图');$('#card-query').value=row.cardName||matchDeck(row.name)?.entry.cardName||row.name;$('#search-results').replaceChildren();$('#search-status').textContent=tr('搜索内置卡组、别名或代表卡名，也可上传自己的图片。');const c=row.crop||{};$('#crop-zoom').value=c.zoom||1;$('#crop-x').value=c.x??.5;$('#crop-y').value=c.y??.5;$('#card-dialog').showModal();renderCrop();}
$('#pick-focus').onclick=()=>{const row=activeRow();if(!row?.image||!srcFor(row.image)){toast(tr('请先选择或上传卡图'));return;}$('#focus-img').src=srcFor(row.image);$('#focus-box').hidden=!$('#focus-box').hidden;markFocus(row);};
$('#focus-img').onclick=e=>{const row=activeRow(),b=e.currentTarget.getBoundingClientRect();if(!row||!b.width||!b.height)return;
 checkpoint();row.crop={mode:'focus',fx:(e.clientX-b.left)/b.width,fy:(e.clientY-b.top)/b.height,zoom:1,x:.5,y:.5};
 $('#crop-zoom').value=1;$('#crop-x').value=.5;$('#crop-y').value=.5;markFocus(row);remember(row);renderCrop();requestDraw();toast(tr('已记住焦点'));};
function renderCrop(){
 const row=activeRow();if(!row)return;
 const canvas=$('#crop-canvas'),hint=$('#crop-hint');
 const summary=DuelCore.displaySummary(state);
 const visible=summary.rows.some(s=>s.id===row.id||s.name===row.name.trim());
 if(visible&&summary.total&&!summary.errors.length){
  DuelChart.compose(canvas,{...state,chartPage:0},images,.28);
  hint.textContent=row.crop?.mode==='focus'?(row.crop.automatic?tr('已自动定位焦点，可点选修改'):tr('已按所选焦点构图')):DuelChart.isManual(row.crop)?tr('手动构图 · 可恢复自动适配'):tr('按扇区大小和方向自动构图');
 }else{
  canvas.width=480;canvas.height=300;
  const im=images.get(row.image);if(im)DuelChart.fit(canvas.getContext('2d'),im,90,0,300,300);
  hint.textContent=row.inOthers?tr('已合并至 Others，明细中使用缩略图'):tr('请先填好卡组名与数量');
 }
}
$('#crop-auto').onclick=async()=>{const row=activeRow();if(!row)return;checkpoint();if(row.image?.startsWith('upload:')&&!detected.has(row.image)&&images.has(row.image)){
  try{const key=row.image,crop=row.crop;detected.set(key,await DuelFace(images.get(key)));if(row!==activeRow()||key!==row.image||crop!==row.crop)return;}catch{}
 }
 row.crop=defaultCrop(row.image);markFocus(row);$('#crop-zoom').value=1;$('#crop-x').value=.5;$('#crop-y').value=.5;remember(row);renderCrop();requestDraw();};

function remember(row){if(row.image&&row.name.trim()&&row.id!=='__others__'&&row.name.trim()!=='__proto__')custom[row.name.trim()]={manual:!!row.manual,image:row.image,cardName:row.cardName,crop:{...row.crop}};persist();}
async function chooseCard(card){searchToken++;$('#focus-box').hidden=true;const row=activeRow();if(!row)return;checkpoint();row.manual=true;row.image=card.image;row.cardName=card.name;row.note='';row.matchedDeck='';row.matchWarning='';row.crop=defaultCrop(card.image);$('#crop-zoom').value=1;$('#crop-x').value=.5;$('#crop-y').value=.5;remember(row);refreshRow(row);requestDraw();try{await loadImage(row.image);$('#search-status').textContent=tr('已选用「')+card.name+tr('」，已自动适配扇区。');}catch{$('#search-status').textContent=tr('该卡图加载失败，请重试或上传图片。');}renderCrop();}
let searchToken=0;
$('#search-form').onsubmit=async e=>{e.preventDefault();const q=$('#card-query').value.trim();if(!q)return;const token=++searchToken;$('#search-status').textContent=tr('正在搜索卡组索引…');$('#search-results').replaceChildren();try{const cards=await apiSearch(q);if(token!==searchToken)return;$('#search-status').textContent=cards.length?`${tr("找到")} ${cards.length} ${tr("张卡片，点击即可选用。")}`:'索引暂无匹配，请上传自己的卡图。';cards.forEach(card=>{const b=document.createElement('button');b.className='search-card';const img=document.createElement('img');img.loading='lazy';if(srcFor(card.image))img.src=srcFor(card.image);else img.hidden=true;img.alt=card.name;const name=document.createElement('span');name.textContent=card.deckName+' · '+card.name;b.append(img,name);b.onclick=()=>{if(srcFor(card.image))chooseCard(card);else $('#search-status').textContent=tr('该卡图还未导入，请先导入图库或上传单张图片。');};$('#search-results').append(b);});}catch(error){if(token===searchToken)$('#search-status').textContent=error.message.includes('timeout')?tr('连接超时，请重试或上传图片。'):error.message;}};
$('#card-dialog').addEventListener('close',()=>{searchToken++;activeId=null;$('#crop-canvas').width=1;$('#search-results').replaceChildren();$('#focus-img').removeAttribute('src');});
$('#upload').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;if(file.size>20*1024*1024){toast(tr('请选择 20 MB 以内的图片'));return;}
 const id=activeId,token=++searchToken,src=URL.createObjectURL(file);$('#search-status').textContent=tr('正在处理图片并寻找焦点…');try{const img=await loadImage(src);const c=document.createElement('canvas'),ratio=Math.min(1,1400/Math.max(img.width,img.height));c.width=Math.round(img.width*ratio);c.height=Math.round(img.height*ratio);c.getContext('2d').drawImage(img,0,0,c.width,c.height);const blob=await new Promise((ok,fail)=>c.toBlob(b=>b?ok(b):fail(Error()),'image/jpeg',.92));
 if(activeId!==id)return;
 const key='upload:'+uuid();
 let f;try{f=await DuelFace(c);}catch{}
 if(token!==searchToken||activeId!==id)return;
 putPhoto(key,blob);if(f)detected.set(key,f);
 c.width=c.height=1;await chooseCard({name:file.name,image:key});
 }catch{toast(tr('无法读取该图片，请使用 JPG、PNG 或 WebP'));}finally{URL.revokeObjectURL(src);images.delete(src);}
};
for(const key of ['zoom','x','y']){
 const slider=$('#crop-'+key);
 slider.onpointerdown=checkpoint;slider.onkeydown=e=>{if(!e.repeat)checkpoint();};
 slider.oninput=e=>{const row=activeRow();if(!row)return;row.crop={...(row.crop||{}),mode:'manual',[key]:Number(e.target.value)};markFocus(row);remember(row);requestDraw();};
}
$('#retry-image').onclick=async()=>{const row=activeRow();if(!row)return;if(!row.image){await resolveRow(row);if(!row.image)$('#search-status').textContent=tr('请搜索具体卡名并选择，或上传图片。');}else{failed.delete(row.image);try{await loadImage(row.image);toast(tr('卡图已加载'));}catch{toast(tr('仍然无法加载，请上传图片替代'));}}};
$('#clear-art').onclick=()=>{checkpoint();state.others=null;persist();requestDraw();};
$('#others-art').onclick=()=>openCard('__others__');
$('#others-clear').onclick=()=>{checkpoint();state.rows.forEach(r=>r.inOthers=false);renderRows();persist();};


function markFocus(row){
 const el=$('#mark'),c=row.crop||{};el.hidden=c.mode!=='focus';
 if(!el.hidden){el.style.left=c.fx*100+'%';el.style.top=c.fy*100+'%';}
}
function previewBatch(){
 $('#batch-error').hidden=true;const parsed=DuelCore.parseBatch($('#batch-text').value),s=DuelCore.summarize(parsed.rows);
 const labels=s.rows.map(r=>{const m=matchDeck(r.name),saved=Object.hasOwn(custom,r.name)&&custom[r.name]?.image;
  return r.name+' × '+r.count+(saved?tr(' · 已保存卡图'):!m?tr(' · 待配图'):m.trailing?tr(' · 部分匹配 ')+m.entry.name:m.entry.name!==r.name?' · '+m.entry.name:tr(' · 精确匹配'));});
 const ambiguous=s.rows.filter(r=>/[A-Za-z]\d+$/.test(r.name)&&r.count===1&&!matchDeck(r.name));
 if(ambiguous.length)labels.unshift(tr('请核对 ')+ambiguous.map(r=>r.name).join('、')+tr('，末尾数字暂按名称处理。表示数量时请在数字前加空格。'));
 $('#batch-info').textContent=[...parsed.errors.map(e=>lineError(e)),s.total+tr(' 人 · ')+s.rows.length+tr(' 种 · 合并重复 ')+(parsed.rows.length-s.rows.length)+tr(' 项'),...labels].join('\n');
}
$('#batch-text').oninput=previewBatch;$('#quick').onclick=()=>$('#batch-open').click();
$('#singles').onclick=()=>{
 checkpoint();state.othersEnabled=true;
 const single=new Set(DuelCore.summarize(state.rows).rows.filter(r=>r.count===1).map(r=>r.name));
 state.rows.forEach(r=>{if(single.has(r.name.trim()))r.inOthers=true;});renderRows();persist();
};
for(const k of ['numbered','details'])$('#'+k).onchange=e=>{state[k]=e.target.checked;state.chartPage=0;requestDraw();persist();};
$('#zoom').onclick=$('#chart').onclick=()=>{
 if(!state.rows.length)return;
 const c=$('#large');DuelChart.compose(c,state,images,.75);$('.pan').classList.remove('fit');$('#zoom-toggle').textContent=tr('适应屏幕');$('#zoom-dialog').showModal();
};
$('#zoom-dialog').onclose=()=>{$('#large').width=1;$('#large').height=1;};
$('#zoom-toggle').onclick=()=>{$('#zoom-toggle').textContent=$('.pan').classList.toggle('fit')?tr('放大查看'):tr('适应屏幕');};
let layoutWidth=window.innerWidth;window.addEventListener('resize',()=>{if(layoutWidth===innerWidth)return;layoutWidth=innerWidth;resizeNames();requestDraw();});
const pageControl=document.createElement('label');pageControl.textContent=tr('预览 / 导出页面 ');
const pageSelect=document.createElement('select');pageSelect.id='chart-page';pageControl.append(pageSelect);$('#chart').parentElement.before(pageControl);
pageSelect.onchange=()=>{state.chartPage=Number(pageSelect.value);requestDraw();};
let exportURL=null;
$('#export-dialog').addEventListener('close',()=>{if(exportURL){URL.revokeObjectURL(exportURL);exportURL=null;$('#export-image').removeAttribute('src');}});
async function exportPNG(all=false){
 if(exporting)return;
 const s=DuelCore.displaySummary(state);if(!s.total||s.errors.length)return toast(tr('请先检查卡组和人数'));
 if(pending.size)return toast(tr('请等待卡图载入'));
 const missing=DuelCore.missingArt(state,images);
 if(missing.length&&!confirm(tr('以下卡组将用色块代替图片：')+missing.join('、')+tr('。继续导出？')))return;
 const frozen=structuredClone(state),pages=DuelChart.reportPages(frozen),safe=(state.title||tr('游戏王赛事卡组分布')).replace(/[\\/:*?"<>|]/g,'_');
 exporting=true;renderChart();
 const c=document.createElement('canvas'),files={};
 try{
  await DuelExportFontReady;
  const indices=all?pages.map((p,i)=>i):[Math.min(frozen.chartPage||0,pages.length-1)];
  let blob,filename;
  for(const i of indices){
   $('#page-note').textContent=tr('生成第 ')+(i+1)+' / '+pages.length+tr(' 张');
   DuelChart.compose(c,{...frozen,chartPage:i},images);
   blob=await new Promise((ok,fail)=>c.toBlob(b=>b?ok(b):fail(Error(tr('无法生成图片'))),'image/png'));
   filename=safe+'-'+String(i+1).padStart(2,'0')+'.png';
   if(all)files[filename]=[new Uint8Array(await blob.arrayBuffer()),{level:0}];
  }
  if(all){download(new Blob([fflate.zipSync(files)],{type:'application/zip'}),safe+'.zip');toast(tr('已生成 ')+indices.length+tr(' 张图片的 ZIP 文件'));}
  else{
   if(exportURL)URL.revokeObjectURL(exportURL);exportURL=URL.createObjectURL(blob);
   const a=$('#download-link');a.href=exportURL;a.download=filename;
   $('#export-image').src=exportURL;$('#export-dialog').showModal();
  }
 }catch(error){toast(tr('导出失败：')+error.message);}
 finally{c.width=c.height=1;exporting=false;requestDraw();}
}
$$('.export-button').forEach(b=>b.onclick=()=>exportPNG(false));$('#all-pages').onclick=()=>exportPNG(true);
(async()=>{
 try{
  document.body.inert=true;db=await openDB();const saved=await getStored('current');historyList=await getStored('history')||[];
  if(saved?.state?.rows){await hydrate(saved);state=saved.state;custom=saved.custom||{};lastSerialized=JSON.stringify(saved);}
  else state=sample();saveAllowed=true;
 }catch{state=sample();saveAllowed=false;$('#save-state').textContent=tr('读取失败，请用赛事备份保存');}
 state.rows.forEach(r=>r.resolving=false);
 try{
  await setupArtLibrary();
 }catch{$('#art-info').textContent=tr('未能加载图库，可重新导入或逐张上传');}
 try{
  const profile=saveAllowed?await getStored('shop'):null;
  $('#shop-name').value=profile?.name||'';
  images.set('brand:name',$('#shop-name').value.trim());
  await showShopLogo(profile?.logo);
 }catch{await showShopLogo(null);$('#shop-status').textContent=tr('请重新上传店铺 Logo');}
 loaded=true;document.body.inert=false;setView('edit');setFields();persist();
})();
DuelExportFontReady.then(()=>requestDraw()).catch(()=>toast(tr('导出字体载入失败，请重新打开文件')));

async function setupArtLibrary(){
 const info=$('#art-info'),field=$('#art-file');
 function showReady(){
  info.textContent=tr('已载入本机图库 · ')+catalog.length+tr(' 个主题');
 }
 function activate(blobs){
  for(const [key,blob] of blobs){
   if(picURLs.has(key))URL.revokeObjectURL(picURLs.get(key));
   picURLs.set(key,URL.createObjectURL(blob));images.delete(key);failed.delete(key);
  }
  libraryAvailable=true;showReady();
 }
 field.onchange=async()=>{
  const file=field.files[0];field.value='';if(!file)return;
  field.disabled=true;info.textContent=tr('正在本机校验图库…');
  try{
   const blobs=await DuelLibrary.unpack(file,catalog,fflate);
   let saved=false;
   if(saveAllowed){
    try{
     await new Promise((ok,fail)=>{
      const tx=db.transaction('workspace','readwrite');
      tx.objectStore('workspace').put(blobs,'artLibraryV1');
      tx.oncomplete=ok;tx.onabort=fail;
     });
     saved=true;
    }catch{}
   }
   activate(blobs);setFields();requestDraw();
   if(!saved)info.textContent+=tr(' · 仅本次有效，重开后请重新导入');
  }catch(error){info.textContent=tr('导入失败，原图库已保留。')+error.message;}
  finally{field.disabled=false;}
 };
 if(libraryAvailable){showReady();$('#art-library').hidden=true;return;}
 if(saveAllowed){
  const saved=await getStored('artLibraryV1');
  if(saved&&saved.length&&new Set(saved.map(([key])=>key)).size===byPath.size){activate(saved);return;}
 }
 const probe=new Image();
 libraryAvailable=await new Promise(ok=>{probe.onload=()=>ok(true);probe.onerror=()=>ok(false);probe.src=catalog[0].image;});
 if(libraryAvailable)showReady();
}

let shopLogo=null;
const shopIcon='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="white" d="M29 5A27 27 0 1 0 59 35H29Z"/><path fill="#999" d="M35 5V29H59A27 27 0 0 0 35 5"/></svg>');
async function showShopLogo(blob){
 let url;
 if(blob){
  url=URL.createObjectURL(blob);
  try{
   const image=new Image();image.src=url;await image.decode();images.set('brand:logo',image);
  }catch(e){URL.revokeObjectURL(url);throw e;}
 }else images.delete('brand:logo');
 const logo=$('#brand-logo');
 if(logo.src?.startsWith('blob:'))URL.revokeObjectURL(logo.src);
 logo.src=url||shopIcon;shopLogo=blob||null;
 $('#shop-clear').hidden=!blob;requestDraw();
}
function saveShop(){
 const status=$('#shop-status');
 const name=$('#shop-name').value.trim();
 images.set('brand:name',name);requestDraw();
 if(!saveAllowed){status.textContent=tr('店铺设置仅本次有效');return;}
 try{
  const tx=db.transaction('workspace','readwrite');
  tx.objectStore('workspace').put({name,logo:shopLogo},'shop');
  tx.oncomplete=()=>status.textContent=tr('店铺设置已保存在本机，所有赛事共用。');
  tx.onabort=()=>status.textContent=tr('店铺设置保存失败');
 }catch{status.textContent=tr('店铺设置保存失败');}
}
$('#shop-name').oninput=saveShop;
$('#shop-clear').onclick=async()=>{await showShopLogo(null);saveShop();};
$('#shop-file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 if(f.size>10*1024*1024||!['image/png','image/webp','image/jpeg'].includes(f.type)){
  $('#shop-status').textContent=tr('请选择 10 MB 以内的 JPG、PNG 或 WebP 图片');return;
 }
 const url=URL.createObjectURL(f);
 try{
  const im=new Image();im.src=url;await im.decode();
  const c=document.createElement('canvas'),r=Math.min(1,640/Math.max(im.width,im.height));
  c.width=Math.max(1,Math.round(im.width*r));c.height=Math.max(1,Math.round(im.height*r));
  c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  const blob=await new Promise(ok=>c.toBlob(ok,'image/png'));if(!blob)throw Error();
  await showShopLogo(blob);saveShop();
 }catch{$('#shop-status').textContent=tr('无法加载店铺标志，请换一张图片');}
 finally{URL.revokeObjectURL(url);}
};

function lineError(e){return DuelI18n.en?'Line '+e.line+': '+e.message:'第 '+e.line+' 行：'+e.message;}
$('#language').onclick=()=>{
 DuelI18n.toggle();
 if(state.sample){state.title=DuelI18n.en?'Weekend Duel Tournament':'周末决斗大会';$('#event-title').value=state.title;}
 pageControl.firstChild.nodeValue=tr('预览 / 导出页面 ');
 if(libraryAvailable)$('#art-info').textContent=tr('已载入本机图库 · ')+catalog.length+tr(' 个主题');
 persist();
 setView(view);renderRows();renderChart();previewBatch();showHistory();
};
