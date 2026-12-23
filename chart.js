(function(root){
 const tr=s=>root.DuelI18n?.t(s)??s;
 'use strict';
 const colors=['#e5e5e5','#b2b2b2','#b0b0b0','#c1c1c1','#9d9d9d','#adadad','#a0a0a0','#bcbcbc','#aaaaaa','#aaaaaa'];
 function fit(ctx,image,x,y,w,h,crop={}){
  const zoom=Number(crop.zoom)||1,s=Math.max(w/image.width,h/image.height)*zoom;
  const dw=image.width*s,dh=image.height*s,px=crop.x??.5,py=crop.y??.5;
  ctx.drawImage(image,x-(dw-w)*px,y-(dh-h)*py,dw,dh);
 }
 function bounds(s,cx,cy,r){
  const angles=[s.start,s.end];for(let a=-Math.PI*2;a<=Math.PI*4;a+=Math.PI/2)if(a>s.start&&a<s.end)angles.push(a);
  const xs=[cx,...angles.map(a=>cx+Math.cos(a)*r)],ys=[cy,...angles.map(a=>cy+Math.sin(a)*r)];
  const x=Math.min(...xs),y=Math.min(...ys);return {x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y};
 }
 function isManual(crop={}){return crop.mode==='manual'||(crop.mode!=='auto'&&((crop.zoom??1)!==1||(crop.x??.5)!==.5||(crop.y??.5)!==.5));}
 function artPlacement(image,s,cx,cy,r,crop={}){
  const b=bounds(s,cx,cy,r);
  if(isManual(crop)){
   const scale=Math.max(b.w/image.width,b.h/image.height)*(Number(crop.zoom)||1),w=image.width*scale,h=image.height*scale;
   return {x:b.x-(w-b.w)*(crop.x??.5),y:b.y-(h-b.h)*(crop.y??.5),w,h};
  }
  // Place the illustration center along the wedge bisector, not its bounding-box center.
  // The circular-segment centroid moves smoothly to the chart center for a full circle.
  const span=Math.min(Math.PI*2,s.end-s.start);
  const distance=span>=Math.PI*2-1e-8?0:r*(crop.mode==="focus"&&span>=.115*2*Math.PI?.46:.58)*Math.sin(span/2)/(span/2);
  const tx=cx+Math.cos(s.mid)*distance,ty=cy+Math.sin(s.mid)*distance;
  if(crop.mode==='focus'){
   const fx=Math.min(.98,Math.max(.02,crop.fx)),fy=Math.min(.98,Math.max(.02,crop.fy));
   const base=Math.max(b.w/image.width,b.h/image.height);
   const z=Math.min(2.5*base,Math.max(base,(tx-b.x)/(fx*image.width),(b.x+b.w-tx)/((1-fx)*image.width),(ty-b.y)/(fy*image.height),(b.y+b.h-ty)/((1-fy)*image.height)));
   const w=image.width*z,h=image.height*z;
   return {w,h,x:Math.min(b.x,Math.max(b.x+b.w-w,tx-fx*w)),y:Math.min(b.y,Math.max(b.y+b.h-h,ty-fy*h))};
  }
  const scale=Math.max(2*Math.max(tx-b.x,b.x+b.w-tx)/image.width,2*Math.max(ty-b.y,b.y+b.h-ty)/image.height);
  const w=image.width*scale,h=image.height*scale;
  return {x:tx-w/2,y:ty-h/2,w,h};
 }
 function lines(ctx,text,maxWidth){const result=[];let line='';for(const char of text){if(line&&ctx.measureText(line+char).width>maxWidth){result.push(line);line=char;}else line+=char;}if(line)result.push(line);return result;}
 function rounded(ctx,x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}
 function labelPlan(sectors,total,cx,cy,r,measure){
  const accepted=[];
  return sectors.map((s,index)=>({...s,index})).sort((a,b)=>(b.id==='__others__')-(a.id==='__others__')).map(s=>{
   const single=sectors.length===1,rr=r*.76;
   const wrapped=[];let line='';for(const ch of s.name){if(line&&measure(line+ch)>168){wrapped.push(line);line=ch;}else line+=ch;}if(line)wrapped.push(line);
   const p={...s,x:single?cx:cx+Math.cos(s.mid)*rr,y:single?cy+r*.67:cy+Math.sin(s.mid)*rr,w:Math.max(128,...wrapped.map(t=>measure(t)+28)),h:wrapped.length*27+78};
   p.panelOnly=s.id==='__others__'&&s.count/total<.09;
   p.external=!p.panelOnly&&(s.name.length>12||s.count/total<.09);
   if(!p.external&&!p.panelOnly){
    const overlaps=accepted.some(a=>Math.abs(a.x-p.x)<(a.w+p.w)/2+8&&Math.abs(a.y-p.y)<(a.h+p.h)/2+8);
    if(overlaps&&s.id!=='__others__')p.external=true;
    else accepted.push(p);
   }
   return p;
  }).sort((a,b)=>a.index-b.index);
 }
 function draw(canvas,state,images,scale=1,bare=false,showLabels=false){
  const summary=DuelCore.displaySummary(state),sectors=DuelCore.sectors(summary.rows,summary.total);
  const measureCtx=canvas.getContext('2d');measureCtx.font='600 23px "DuelExport",sans-serif';
  let outside=labelPlan(sectors,summary.total,600,500,315,t=>measureCtx.measureText(t).width);
  if(bare&&!showLabels)outside=sectors.map((s,index)=>({...s,index,external:false}));
  if(showLabels)outside.forEach(s=>{if(s.panelOnly){s.panelOnly=false;s.external=true;}});
  const left=outside.filter(s=>s.external&&Math.cos(s.mid)<0),right=outside.filter(s=>s.external&&Math.cos(s.mid)>=0);
  const labelHeight=s=>Math.max(104,Math.ceil(s.name.length/6)*25+62);
  const gap=Math.max(82,...outside.filter(s=>s.external).map(labelHeight));
  const height=Math.max(1020,Math.max(left.length,right.length)*gap+290);
  canvas.width=1200*scale;canvas.height=height*scale;
  const ctx=canvas.getContext('2d');ctx.scale(scale,scale);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.fillStyle='#1f1f1f';ctx.fillRect(0,0,1200,height);
  const glow=ctx.createRadialGradient(600,height/2,60,600,height/2,650);glow.addColorStop(0,'#3d3d3d');glow.addColorStop(1,'#1f1f1f');if(!bare){ctx.fillStyle=glow;ctx.fillRect(0,0,1200,height);}
  const brand=images.get('brand:logo');if(brand&&!bare){ctx.save();ctx.beginPath();ctx.arc(98,87,38,0,Math.PI*2);ctx.clip();ctx.drawImage(brand,60,49,76,76);ctx.restore();}
  ctx.textAlign='center';ctx.fillStyle='#dddddd';ctx.font='500 16px "DuelExport",sans-serif';
  ctx.fillStyle='#f3f3f3';ctx.font='600 35px "DuelExport",sans-serif';const titleLines=lines(ctx,state.title||tr('游戏王赛事卡组分布'),850);if(!bare)titleLines.slice(0,3).forEach((l,i)=>ctx.fillText(l,600,112+i*43));
  const headEnd=125+Math.min(titleLines.length-1,2)*43;
  ctx.fillStyle='#b6b6b6';ctx.font='18px "DuelExport",sans-serif';if(!bare)ctx.fillText([state.date,`${summary.total} ${tr("位参赛者")}`].filter(Boolean).join('   /   '),600,headEnd+27);
  const cx=600,cy=(headEnd+75+height-145)/2,r=outside.some(s=>s.external)?315:370;
  outside.forEach(s=>{const single=outside.length===1;s.x=single?cx:cx+Math.cos(s.mid)*r*.76;s.y=single?cy+r*.67:cy+Math.sin(s.mid)*r*.76;});
  if(summary.errors.length||!summary.total){ctx.font='24px "DuelExport",sans-serif';ctx.fillText(summary.errors.length?tr('请先修正输入数据'):tr('等待添加卡组'),600,cy);return {summary,height,cx,cy,r,external:outside.some(s=>s.external)};}
  outside.forEach((s,i)=>{
   ctx.save();ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,r,s.start,s.end);ctx.closePath();ctx.clip();
   const b=bounds(s,cx,cy,r),image=images.get(s.image);
   ctx.fillStyle=s.id==='__others__'?'#e8e8e5':colors[i%colors.length];ctx.fillRect(b.x,b.y,b.w,b.h);
   if(image){const p=artPlacement(image,s,cx,cy,r,s.crop);ctx.drawImage(image,p.x,p.y,p.w,p.h);}
   else if(s.id!=='__others__'&&!bare){ctx.fillStyle='#1c1c1c88';ctx.fillRect(b.x,b.y,b.w,b.h);ctx.fillStyle='#ffffff25';ctx.font='160px serif';ctx.textAlign='center';ctx.fillText('◈',b.x+b.w/2,b.y+b.h/2+40);}
   const shade=ctx.createRadialGradient(cx,cy,r*.65,cx,cy,r);shade.addColorStop(0,'#10101000');shade.addColorStop(1,'#10101024');ctx.fillStyle=shade;ctx.fillRect(cx-r,cy-r,2*r,2*r);ctx.restore();
   ctx.beginPath();if(outside.length>1)ctx.moveTo(cx,cy);ctx.arc(cx,cy,r,s.start,s.end);ctx.closePath();ctx.strokeStyle='#1f1f1f';ctx.lineWidth=2;ctx.stroke();
  });
  ctx.beginPath();ctx.arc(cx,cy,r+6,0,Math.PI*2);ctx.strokeStyle='#81818160';ctx.lineWidth=1;ctx.stroke();
  if(!bare||showLabels)outside.filter(s=>!s.external&&!s.panelOnly).forEach(s=>{
   const {x,y}=s;ctx.font='600 23px "DuelExport",sans-serif';const textLines=lines(ctx,s.name,168),w=Math.max(128,...textLines.map(t=>ctx.measureText(t).width+28)),h=textLines.length*27+78;
   rounded(ctx,x-w/2,y-h/2,w,h,10);ctx.fillStyle='#101010d9';ctx.fill();ctx.textAlign='center';ctx.fillStyle='#ededed';textLines.forEach((l,i)=>ctx.fillText(l,x,y-h/2+26+i*27));ctx.font='800 38px "DuelExport",sans-serif';ctx.fillStyle='#ffffff';ctx.fillText(`${s.count}`,x,y+h/2-34);ctx.font='500 18px "DuelExport",sans-serif';ctx.fillStyle='#bcbcbc';if(!showLabels)ctx.fillText(s.percent+'%',x,y+h/2-11);
  });
  const externalBoxes=[];
  [left,right].forEach((group,side)=>{
   const positioned=DuelCore.spreadLabels(group.map(s=>({...s,y:cy+Math.sin(s.mid)*r})),headEnd+100,height-165,gap);
   positioned.forEach(s=>{
    const ax=cx+Math.cos(s.mid)*(r+9),ay=cy+Math.sin(s.mid)*(r+9),edge=side?960:240,tx=side?984:26,tw=190;
    ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(side?940:260,s.y);ctx.lineTo(edge,s.y);ctx.strokeStyle=colors[s.index%colors.length];ctx.lineWidth=1.5;ctx.stroke();
    const image=images.get(s.image);if(image){ctx.save();rounded(ctx,side?tx:tx+140,s.y-28,50,50,7);ctx.clip();fit(ctx,image,side?tx:tx+140,s.y-28,50,50);ctx.restore();}
    const textX=side?tx+60:tx+130;ctx.textAlign=side?'left':'right';ctx.font='600 18px "DuelExport",sans-serif';ctx.fillStyle='#f2f2f2';
    const ns=lines(ctx,s.name,130);ns.forEach((l,i)=>ctx.fillText(l,textX,s.y-12+i*25));ctx.font='800 26px "DuelExport",sans-serif';ctx.fillStyle='#ffffff';ctx.fillText(`${s.count}`,textX,s.y+ns.length*25-6);ctx.font='500 16px "DuelExport",sans-serif';ctx.fillStyle='#bcbcbc';if(!showLabels)ctx.fillText(s.percent+'%',textX,s.y+ns.length*25+17);externalBoxes.push({x:tx,y:s.y-35,w:tw,h:ns.length*25+58});
   });
  });
  
  return {summary,height,cx,cy,r,external:outside.some(s=>s.external),externalBoxes};
 }
 function rankingLayout(ctx,entries){
  const font=76;ctx.font='600 '+font+'px "DuelExport",sans-serif';
  const rows=entries.map(e=>{const text=lines(ctx,e.name,950);return {e,lines:text,height:Math.max(200,text.length*96+70)};});
  return {font,rows,height:Math.max(2400,rows.reduce((n,r)=>n+r.height,0)+650)};
 }
 function pagePlan(rows){
  if(rows.length<=16)return [{rows,columns:rows.length<=8?1:2,kind:'combined'}];
  const pages=[{rows:[],columns:0,kind:'overview'}];
  for(let i=0;i<rows.length;i+=12)pages.push({rows:rows.slice(i,i+12),columns:2,kind:'detail'});
  return pages;
 }
 function othersRows(state){
  if(!state.othersEnabled)return [];
  const total=DuelCore.summarize(state.rows).total;
  return DuelCore.summarize(state.rows.filter(r=>r.inOthers)).rows.map(r=>({...r,percent:(r.count/total*100).toFixed(1)}));
 }
 function contentBounds(result){
  const boxes=[{x:result.cx-result.r-18,y:result.cy-result.r-18,w:result.r*2+36,h:result.r*2+36},...(result.externalBoxes||[])];
  const x=Math.min(...boxes.map(b=>b.x))-16,y=Math.min(...boxes.map(b=>b.y))-16;
  return {x,y,w:Math.max(...boxes.map(b=>b.x+b.w))+16-x,h:Math.max(...boxes.map(b=>b.y+b.h))+16-y};
 }
 function tableBoxes(page,header){
  const detail=page.kind==='detail',cols=page.columns||1,n=Math.ceil(page.rows.length/cols)||1;
  const w=detail?1670:cols===2?510:810,gap=detail?60:18;
  const start=header+110,available=2040-start,h=Math.min(detail?260:cols===2?165:152,Math.floor(available/n));
  const y=start+(available-h*n)/2;
  return page.rows.map((e,i)=>({e,x:90+Math.floor(i/n)*(w+gap),y:y+(i%n)*h,w,h}));
 }
 function reportPages(state){
  const pages=pagePlan(othersRows(state));
  const summary=DuelCore.displaySummary(state);
  if(summary.rows.length>20||state.numbered||state.details){
   const rows=summary.rows.filter(r=>r.id!=='__others__');
   if(state.details){
    const members=othersRows(state);
    if(members.length>16)pages.splice(1);
    rows.push(...members.map(r=>({...r,member:true})));
   }
   for(let i=0;i<rows.length;i+=12)pages.push({kind:'detail',full:true,columns:2,rows:rows.slice(i,i+12),offset:i});
  }
  return pages;
 }
 function compose(canvas,state,images,resolution=1){
  const [width,height]=DuelCore.exportSize(),summary=DuelCore.displaySummary(state);
  const pages=reportPages(state),pageIndex=Math.max(0,Math.min(state.chartPage||0,pages.length-1)),page=pages[pageIndex];
  if(page.kind==='combined'&&page.rows.length<=12)page.columns=1;
  const W=Math.round(width*resolution),H=Math.round(height*resolution);
  if(canvas.width!==W)canvas.width=W;if(canvas.height!==H)canvas.height=H;
  const ctx=canvas.getContext('2d');ctx.setTransform(resolution,0,0,resolution,0,0);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  const rect=(x,y,w,h,c,r=0)=>{ctx.fillStyle=c;if(r){rounded(ctx,x,y,w,h,r);ctx.fill();}else ctx.fillRect(x,y,w,h);};
  const font=(size,bold=600)=>ctx.font=bold+' '+size+'px "DuelExport",sans-serif';
  function text(str,x,y,size,color='#fff',align='left',max=3400,weight=600){
   font(size,weight);ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(String(str),x,y,max);
  }
  function thumb(im,x,y,w){
   ctx.save();rounded(ctx,x,y,w,w,12);ctx.clip();if(im)fit(ctx,im,x,y,w,w);else rect(x,y,w,w,'#65666a');ctx.restore();
  }
  rect(0,0,width,height,'#18191b');
  const logo=images.get('brand:logo'),shop=images.get('brand:name');
  if(logo){
   const scale=Math.min(252/logo.width,(shop?164:218)/logo.height);
   const w=scale*logo.width,h=scale*logo.height;
   ctx.drawImage(logo,212-w/2,(shop?135:155)-h/2,w,h);
  }
  if(shop)text(shop,212,logo?254:153,52,'#eee','center',292);
  let fs=116,ts;do{font(fs,800);ts=lines(ctx,state.title||tr('游戏王赛事卡组分布'),2850);if(ts.length<=2)break;fs-=4;}while(fs>20);
  const header=ts.length>1?420:330;
  ts.forEach((t,i)=>text(t,1800,ts.length>1?104+i*(fs+8):132,fs,'white','center',2860,800));
  text([state.date,summary.total+tr(' 位参赛者')].filter(Boolean).join('   /   '),1800,header-83,52,'#b9bdc3','center');
  rect(88,header-18,3424,3,'#3e4044');
  if(pages.length>1)text((pageIndex+1)+' / '+pages.length,3510,165,52,'#c3c5ca','right');
  if(!summary.total||summary.errors.length){text(tr('请检查卡组名称与数量'),1800,1100,84,'#ccc','center');return {width,height,summary};}
  const detail=page.kind==='detail',others=summary.rows.find(s=>s.id==='__others__');
  const embedded=!!(others&&!others.image&&others.count/summary.total>=.46&&page.rows.length<=9&&page.rows.length&&page.kind==='combined');
  let boxes=tableBoxes(page,header);
  function table(list,inside=false){
   if(!list.length)return;
   const dark=inside?'#1c2026':'#f6f6f7',muted=inside?'#646a72':'#b8bdc6';
   text(page.full?tr('卡组明细'):inside?'Others  ·  '+others.count:tr('Others  /  卡组明细'),list[0].x,list[0].y-(detail?66:48),detail?76:inside?62:52,inside?dark:muted);
   list.forEach(({e,x,y,w,h},i)=>{
    const t=detail?128:inside?47:w<600?54:76,pad=detail?30:15;
    const size=detail?112:inside?48:w<600?43:61,number=detail?122:inside?52:w<600?50:72;
    const numberWidth=Math.max(number*1.35,Math.min(w*.28,String(e.count).length*number*.68));
    rect(x,y,w,h-9,inside?'#d9dce0':e.member?'#30363e':'#26282c',14);
    thumb(images.get(e.image),x+pad,y+(h-9-t)/2,t);
    const nx=x+pad*2+t,nw=w-pad-numberWidth-(nx-x);
    const name=(page.full?(page.offset+i+1)+'  ':'')+e.name;
    font(size);let ls=lines(ctx,name,nw);let f=size;
    while(ls.length>2&&f>24){f-=3;font(f);ls=lines(ctx,name,nw);}
    f=Math.min(f,(h-24)/ls.length/1.1);
    ls.forEach((l,j)=>text(l,nx,y+h/2-8+(j-(ls.length-1)/2)*f*1.1,f,dark,'left',nw));
    text(e.count,x+w-pad,y+h/2-8,number,dark,'right',numberWidth,800);
    rect(nx,y+h-20,nw,4,inside?'#c0c5cb':'#42464c');
    rect(nx,y+h-20,nw*e.count/summary.total,4,inside?'#515962':'#d8dbdf');
   });
  }
  if(detail){table(boxes);return {width,height,summary,boxes};}
  const sectors=DuelCore.sectors(summary.rows,summary.total), numbered=state.numbered||sectors.length>20;
  const left=[],right=[],inner=[],start=embedded||!boxes.length?80:boxes.at(-1).x+boxes.at(-1).w+60;
  const bottom=pages.length>1?2020:2120,cy=(header+bottom)/2;
  let rank=0;
  for(const s of sectors){
   if(s.id!=='__others__')s.rank=++rank;
   if(s.id==='__others__'&&embedded)continue;
   if((numbered&&s.rank)||s.count/summary.total>=.115&&s.name.length<=10)inner.push(s);
   else (Math.cos(s.mid)<0?left:right).push(s);
  }
  const sideW=Math.min(740,(3520-start)*.235);
  const edgeL=start+(left.length?sideW:0),edgeR=3520-(right.length?sideW:0);
  const cx=(edgeL+edgeR)/2,r=Math.min((bottom-header)/2-20,(edgeR-edgeL)/2-64);
  for(const [i,s] of sectors.entries()){
   ctx.save();ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,r,s.start,s.end);ctx.closePath();ctx.clip();
   const im=images.get(s.image);
   rect(cx-r,cy-r,2*r,2*r,s.id==='__others__'?'#eff0f2':colors[i%colors.length]);
   if(im){
    const p=artPlacement(im,s,cx,cy,r,s.crop);ctx.drawImage(im,p.x,p.y,p.w,p.h);
    if(s.crop?.mode==='focus')s.focalPoint={x:p.x+s.crop.fx*p.w,y:p.y+s.crop.fy*p.h};
   }
   ctx.restore();ctx.beginPath();if(sectors.length>1)ctx.moveTo(cx,cy);ctx.arc(cx,cy,r,s.start,s.end);ctx.closePath();ctx.strokeStyle='#18191b';ctx.lineWidth=6;ctx.stroke();
  }
  for(const s of inner){
   const num=numbered&&s.rank,one=sectors.length===1;
   
   const dist=one?0:r*(num?.83:.79);
   let x=cx+Math.cos(s.mid)*dist,y=one?cy+r*.71:cy+Math.sin(s.mid)*dist;
   const unit=Math.min(1,r/780),w=num?Math.min(108,r*.59*(s.end-s.start)):Math.min(590,Math.max(280,s.name.length*74+48),r*.66*(s.end-s.start)/unit)*unit;
   if(num&&w<53){
    const gap=Math.max(1,Math.ceil(76/(r*.8*(s.end-s.start))));
    if((s.rank-1)%gap)continue;
    ctx.beginPath();ctx.arc(x,y,34,0,Math.PI*2);ctx.fillStyle='rgba(10,12,16,.9)';ctx.fill();
    text(s.rank,x,y,38,'white','center',60);continue;
   }
   const h=num?w:182*unit;
   const f=s.focalPoint;
   if(f&&Math.abs(f.x-x)<w/2+r*.065&&Math.abs(f.y-y)<h/2+r*.065){
    if(one)y=cy-r*.68;
    else if(num||s.end-s.start>1.12){
     x=cx+Math.cos(s.mid)*r*.44;y=cy+Math.sin(s.mid)*r*.44;
    }
   }
   rect(x-w/2,y-h/2,w,h,'rgba(10,12,16,.86)',Math.min(22,h/3));
   if(num)text(s.rank,x,y,w*.58,'white','center',w*.86);
   else{text(s.name,x,y-40*unit,68*unit,'#fff','center',w-28);text(s.count,x,y+40*unit,92*unit,'#fff','center',w-28,800);}
  }
  for(const [side,items] of [[-1,left],[1,right]]){
   items.sort((a,b)=>Math.sin(a.mid)-Math.sin(b.mid));
   const step=Math.min(252,(bottom-header-20)/Math.max(1,items.length));
   items.forEach((s,i)=>{
    const y=cy+(i-(items.length-1)/2)*step,tx=side<0?start:3520-sideW+66;
    const ax=cx+Math.cos(s.mid)*(r+9),ay=cy+Math.sin(s.mid)*(r+9),end=side<0?edgeL-35:edgeR+35;
    ctx.beginPath();ctx.moveTo(ax,ay);
    const shoulder=cx+side*(r+12);
    ctx.lineTo(shoulder,ay);ctx.lineTo(end,y);ctx.strokeStyle='#a3a7ad';ctx.lineWidth=4;ctx.stroke();
    const t=Math.min(112,step*.7);thumb(images.get(s.image),tx,y-t/2,t);
    const nx=tx+t+22,nw=sideW-t-96;
    text(s.name,nx,y-step*.166,Math.min(70,step*.34),'#f8f8fa','left',nw);
    text(s.count,nx,y+step*.19,Math.min(84,step*.36),'white','left',nw,800);
   });
  }
  if(embedded){
   const h=Math.min(124,r*1.20/boxes.length),w=r*.63;
   boxes=boxes.map((b,i)=>({...b,w,h,x:cx-r*.73,y:cy+42+(i-boxes.length/2)*h}));
   table(boxes,true);
  }else table(boxes);
  if(pages.length>1)text(numbered?tr('编号按顺时针排列 · 完整卡组见后续页'):page.kind==='overview'&&!state.details?tr('Others 明细见后续页'):tr('卡组明细见后续页'),1800,2115,54,'#c7cbd1','center');
  return {width,height,summary,boxes,embedded};
 }
 root.DuelChart={reportPages,tableBoxes,contentBounds,othersRows,pagePlan,rankingLayout,compose,draw,fit,colors,artPlacement,isManual,labelPlan};
})(globalThis);
