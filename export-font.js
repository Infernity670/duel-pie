globalThis.DuelExportFontReady=(async()=>{
 const face=new FontFace('DuelExport','url(fonts/export.woff2)');
 await face.load();document.fonts.add(face);return true;
})();DuelExportFontReady.catch(()=>{});