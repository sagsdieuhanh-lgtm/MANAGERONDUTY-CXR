'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('bao-cao-nhanh-ca-truc.html','utf8');
const workspace=fs.readFileSync('v300-workspace.js','utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length,1,'Expected single self-contained app script');
new vm.Script(scripts[0][1],{filename:'bao-cao-nhanh-ca-truc.html'});
for(const id of ['companyLogo','date','shift','reporter','items','criteria','progress','save','json','fastExport','chooseDisk','reconnectDisk','disconnectDisk','pngFull','previewQuick','previewFull','import','backup','historyView']){
  assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,'Missing/duplicate id '+id);
}
for(const tab of ['editor','preview','history'])assert.ok(html.includes('data-tab="'+tab+'"'));
assert.ok(html.includes('data:image/png;base64,'));assert.ok(html.includes('function prepareExport()'));assert.ok(html.includes('button.fast-option.exception[aria-pressed="true"]'));assert.ok(html.includes('compact-dock'));
assert.ok(html.includes('class="disk-settings"'));
assert.ok(workspace.includes('quickContext'));assert.ok(workspace.includes('v368QuickFrame'));
assert.ok(html.includes('ops_shift_report_latest'));assert.ok(html.includes('ops_shift_report_history'));assert.ok(!workspace.includes("window.open('./bao-cao-nhanh-ca-truc.html'"));
assert.ok(workspace.includes("const shiftColumn="),'Detailed PVSĐ staffing must be preserved');
assert.ok(fs.readFileSync('.github/workflows/pages.yml','utf8').includes('cp index.html bao-cao-nhanh-ca-truc.html'));
console.log('Quick shift report: source, controls, logo, route, publish staging passed');

(async()=>{
 const part=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
 const write=new Function(part('async function writeExport(','async function persistExport(')+';return writeExport;')();
 const records=[];
 const fake={name:'BAO_CAO_NHANH_CA_TRUC',queryPermission:async()=> 'granted',getDirectoryHandle:async(folder,opt)=>{
   assert.equal(opt.create,true);records.push(folder);
   return {getFileHandle:async(name,opt)=>{assert.equal(opt.create,true);return {createWritable:async()=>({write:async data=>assert.equal(data,'test'),close:async()=>records.push(name)})}}};
 }};
 for(const [dir,name] of [['ANH_BAO_CAO','a.png'],['ANH_BAO_CAO','c.png'],['JSON','d.json']])assert.equal(await write(fake,dir,name,'test'),fake.name+' / '+dir+' / '+name);
 assert.equal(records.length,6);
 await assert.rejects(write({...fake,queryPermission:async()=> 'denied'},'JSON','x.json','test'),/Cần cấp lại quyền/);

 assert.ok(html.includes('id="exportFiles"'));assert.ok(!html.includes('id="pdfFile"'));assert.ok(!html.includes('data-tab="forecast"'));assert.ok(html.includes('a.textContent=\'Tải lại\''));
 const sandbox={document:{getElementById:()=>({})},TextEncoder,TextDecoder,Uint8Array,DataView,atob,Blob,console};
 const script=scripts[0][1].replace(/if\(typeof document!==['"]undefined['"]\)\{start\(\);[^\n]*\}/,'');
 vm.runInNewContext(script+'\n;globalThis.qa={flushDraft,blank,rows,conclusion,strict,ITEMS,C,writeCloud,latestCloud,canonical,REPORT_STYLE,reportGroups,reportStatusColor,ensureExportRevision,sameReport};',sandbox);
 const {qa}=sandbox,r=qa.blank();r.date='2026-12-10';r.reporter='QA & <test>';r.items.forEach((x,i)=>x.status=qa.ITEMS[i][2][0]);r.criteria.forEach(x=>x.result='Phù hợp');r.criteria[0].result='Không phù hợp';r.criteria[0].remark='Kiểm tra & xử lý\nDòng thứ hai';
 assert.ok(!html.includes('id="word"')&&!html.includes('id="fastWord"')&&!html.includes('id="csv"'));assert.ok(!html.includes('function wordReport(')&&!html.includes('function exportWord('));assert.equal(qa.reportGroups(r,false)[0].rows.length,9);assert.equal(qa.reportGroups(r,true)[1].rows.length,10);assert.equal(qa.reportStatusColor('Không phù hợp'),qa.REPORT_STYLE.bad);assert.equal(qa.reportStatusColor('Phù hợp'),qa.REPORT_STYLE.good);assert.equal(qa.REPORT_STYLE.columns.reduce((a,b)=>a+b,0),qa.REPORT_STYLE.width-2*qa.REPORT_STYLE.margin);assert.ok(html.includes('const {canvas}=await reportPNG(r,full,true)'));
 // New reports never generate the retired heading or fallback; old saved JSON is readable.
 const modern=qa.canonical(r),detail=qa.conclusion(r).detail;
 assert.equal(detail,'• '+qa.C[0][0]+': '+r.criteria[0].remark);
 assert.equal(qa.reportGroups(r,true)[1].headers[3],'NHẬN XÉT');
 assert.equal(qa.rows(r).find(x=>x.id===8).detail,detail);
 assert.equal(qa.strict(modern).criteria[0].remark,r.criteria[0].remark);
 const old=JSON.parse(JSON.stringify(modern));old.items.find(x=>x.id===8).detail=old.conclusion.detail='RÚT KINH NGHIỆM:\n'+detail;
 assert.equal(qa.canonical(qa.strict(old)).conclusion.detail,detail);
 const noNotes=JSON.parse(JSON.stringify(r));noNotes.criteria.forEach(x=>{x.result='Phù hợp';x.remark=''});const noNotesNew=qa.canonical(noNotes);
 assert.equal(noNotesNew.conclusion.detail,'');assert.equal(noNotesNew.items.find(x=>x.id===8).detail,'');
 const noNotesOld=JSON.parse(JSON.stringify(noNotesNew));noNotesOld.items.find(x=>x.id===8).detail=noNotesOld.conclusion.detail='Không có nội dung rút kinh nghiệm.';
 assert.equal(qa.canonical(qa.strict(noNotesOld)).conclusion.detail,'');
 old.items.find(x=>x.id===8).detail=old.conclusion.detail='Nội dung không khớp';assert.throws(()=>qa.strict(old),/Mục 8 không khớp/);
 console.log('PASS quick report: no generated legacy heading, blank when no notes, old JSON remains readable');
 const shared=[];
 const db={from(name){const query={select(){return this},eq(k,v){this[k]=v;return this},async maybeSingle(){assert.equal(name,'ops_shift_report_latest');return {data:shared.filter(x=>x.service_date===this.service_date&&x.shift===this.shift).at(-1)||null,error:null}},insert(row){assert.equal(name,'ops_shift_report_history');this.row=row;return this},async single(){const row=this.row;if(shared.some(x=>x.service_date===row.service_date&&x.shift===row.shift&&x.revision===row.revision))return {data:null,error:{code:'23505'}};const data={...row,saved_at:new Date().toISOString()};shared.push(data);return {data,error:null}}};return query}};
 const machineA={db,userId:'A'},machineB={db,userId:'B'};
 const v1=await qa.writeCloud(machineA,r,0);assert.equal(v1.revision,1);
 const readB=await qa.latestCloud(machineB,r);assert.equal(readB.reporter,r.reporter);assert.equal(readB.revision,1);
 await assert.rejects(qa.writeCloud(machineB,r,0),/Có bản mới hơn/);
 const v2=await qa.ensureExportRevision(machineB,{...readB,reporter:'B'});assert.equal(v2.revision,2);assert.equal(shared.length,2);assert.equal(shared[0].report_data.reporter,r.reporter);assert.equal((await qa.ensureExportRevision(machineB,v2)).revision,2);assert.equal(shared.length,2);await assert.rejects(qa.ensureExportRevision(machineA,{...r,reporter:'conflicting'}),/Không ghi đè/);assert.equal(shared.length,2);
 
 // Two clients, stale update, disconnected save and retry.
 let remote=null,offline=false,serial=0;
 const draftDb={from(table){
   assert.equal(table,'ops_quick_personal_draft');
   let fields,insert=false,where={};
   return {insert(v){fields=v;insert=true;return this},update(v){fields=v;return this},
    select(){return this},eq(k,v){where[k]=v;return this},
    async maybeSingle(){
     if(offline)throw Error('offline');
     if(insert&&remote)return {error:{code:'23505'}};
     if(!insert&&(!remote||Object.keys(where).some(k=>where[k]!==remote[k])))return {data:null};
     if(fields)remote={...remote,...fields};
     return {data:remote};
    }};
 }};
 sandbox.window={parent:{SagsWorkspaceV300:{quickContext:()=>({userId:'u',db:draftDb})}}};
 sandbox.crypto={randomUUID:()=>String(++serial)};
 const draft=qa.blank(),a={owner:'u',date:draft.date,shift:draft.shift,pending:qa.canonical(draft)};
 await qa.flushDraft(a);
 assert.equal(a.pending,null);
 const b={...a};
 a.pending=qa.canonical({...draft,reporter:'PC'});
 offline=true;await qa.flushDraft(a);assert.ok(a.pending);
 offline=false;await qa.flushDraft(a);assert.equal(remote.report_data.reporter,'PC');
 b.pending=qa.canonical({...draft,reporter:'Mobile'});
 await qa.flushDraft(b);assert.ok(b.pending);assert.equal(remote.report_data.reporter,'PC');
 delete sandbox.window;
 console.log('V1.4: PNG-only, 9 + 10 rows, shared cloud client simulation, revision protection passed');

})().catch(e=>{console.error(e);process.exitCode=1});
