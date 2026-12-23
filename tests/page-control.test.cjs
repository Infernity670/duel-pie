const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('repeated preview refresh never creates another page selector',()=>{
 const src=fs.readFileSync('app.js','utf8'),body=src.slice(src.indexOf('function renderChart(){'),src.indexOf('function rowStatus'));
 let labels=0;const nodes=new Map();const get=k=>{if(!nodes.has(k))nodes.set(k,{parentElement:{before(){}},replaceChildren(){},setAttribute(){},append(){}});return nodes.get(k);};
 const box={tr:s=>s,$:get,$$:()=>[],state:{rows:[]},exporting:false,DuelCore:{summarize:()=>({rows:[]}),missingArt:()=>[],exportSize:()=>[3600,2200],displaySummary:()=>({rows:[],total:0,errors:[]})},DuelChart:{othersRows:()=>[],reportPages:()=>[{kind:'combined'}]},document:{createElement:t=>{if(t==='label')labels++;return {append(){}};}},images:new Map(),pending:new Map(),activeId:null};
 vm.createContext(box);vm.runInContext(body,box);for(let i=0;i<20;i++)box.renderChart();assert.equal(labels,0);assert.equal(get('#chart-page').parentElement.hidden,true);
});


