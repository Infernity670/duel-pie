// A V1 library is a flat set of local image files under art/ in a ZIP.
// Accept stored ZIP entries only. Never extract paths onto the filesystem.
(function(root) {
 'use strict';
 const types={webp:'image/webp',jpg:'image/jpeg',svg:'image/svg+xml'};
 function valid(bytes,ext){
  const ascii=(i,j)=>String.fromCharCode(...bytes.subarray(i,j));
  if(ext==='jpg')return bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
  if(ext==='webp')return ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP';
  return ext==='svg'&&/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="364" height="364" viewBox="58 128 364 364"><image width="480" height="700" href="data:image\/jpeg;base64,[A-Za-z0-9+/=]+" *\/><\/svg>$/.test(new TextDecoder().decode(bytes).trim());
 }
 async function unpack(file,catalog,zip){
  if(!file.size||file.size>96*1024*1024)throw Error(tr('图库需小于 96 MB。'));
  const keys=new Set(catalog.map(e=>e.image)),seen=new Set();
  let entries;
  try{
   entries=zip.unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:e=>{
    if(!keys.has(e.name))return false;
    if(seen.has(e.name)||e.compression!==0||e.size!==e.originalSize||e.size>5*1024*1024)throw Error();
    seen.add(e.name);return true;
   }});
  }catch{throw Error(tr('请选择 V1 图库 ZIP（仅存储）。'));}
  const result=[];
  for(const path of keys){
   const bytes=entries[path],ext=path.split('.').pop();
   if(!bytes||!valid(bytes,ext))throw Error(tr('缺少或无法识别 ')+path);
   const blob=new Blob([bytes],{type:types[ext]});
   if(typeof Image!=='undefined'){
    const url=URL.createObjectURL(blob);
    try{
     const im=new Image();im.src=url;await im.decode();
     if(!im.naturalWidth||im.naturalWidth*im.naturalHeight>16000000)throw Error();
    }catch{throw Error(tr('无法解码 ')+path);}
    finally{URL.revokeObjectURL(url);}
   }
   result.push([path,blob]);
  }
  return result;
 }
 root.DuelLibrary={unpack};
})(globalThis);
