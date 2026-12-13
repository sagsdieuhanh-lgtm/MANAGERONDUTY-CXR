'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('bao-cao-nhanh-ca-truc.html','utf8');
const workspace=fs.readFileSync('v300-workspace.js','utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length,1,'Expected single self-contained app script');
new vm.Script(scripts[0][1],{filename:'bao-cao-nhanh-ca-truc.html'});
for(const id of ['companyLogo','date','shift','reporter','items','criteria','progress','save','json','pngQuick','chooseDisk','reconnectDisk','disconnectDisk','word','pngFull','fastWord','import','backup','csv','historyView']){
  assert.equal([...html.matchAll(new RegExp('id="'+id+'"','g'))].length,1,'Missing/duplicate id '+id);
}
for(const tab of ['editor','preview','history'])assert.ok(html.includes('data-tab="'+tab+'"'));
assert.ok(html.includes('data:image/png;base64,'));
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
 for(const [dir,name] of [['ANH_BAO_CAO','a.png'],['WORD','b.docx'],['ANH_BAO_CAO','c.png'],['JSON','d.json']])assert.equal(await write(fake,dir,name,'test'),fake.name+' / '+dir+' / '+name);
 assert.equal(records.length,8);
 await assert.rejects(write({...fake,queryPermission:async()=> 'denied'},'JSON','x.json','test'),/Cần cấp lại quyền/);

 assert.ok(html.includes('id="exportFiles"'));assert.ok(!html.includes('id="pdfFile"'));assert.ok(!html.includes('data-tab="forecast"'));assert.ok(html.includes('a.textContent=\'Tải lại\''));
 const sandbox={document:{getElementById:()=>({})},TextEncoder,TextDecoder,Uint8Array,DataView,atob,Blob,console};
 const script=scripts[0][1].replace(/if\(typeof document!==['"]undefined['"]\)\{start\(\);[^\n]*\}/,'');
 vm.runInNewContext(script+'\n;globalThis.qa={blank,wordReport,rows,conclusion,ITEMS,C,writeCloud,latestCloud,canonical,REPORT_STYLE,reportGroups,reportStatusColor};',sandbox);
 const {qa}=sandbox,r=qa.blank();r.date='2026-12-10';r.reporter='QA & <test>';r.items.forEach((x,i)=>x.status=qa.ITEMS[i][2][0]);r.criteria.forEach(x=>x.result='Phù hợp');r.criteria[0].result='Không phù hợp';r.criteria[0].remark='Kiểm tra & xử lý\nDòng thứ hai';
 const out=Buffer.from(qa.wordReport(r));assert.equal(out.readUInt32LE(0),0x04034b50);
 const entries={};let p=0;while(out.readUInt32LE(p)===0x04034b50){let size=out.readUInt32LE(p+18),n=out.readUInt16LE(p+26),e=out.readUInt16LE(p+28),name=out.subarray(p+30,p+30+n).toString();let start=p+30+n+e;entries[name]=out.subarray(start,start+size);p=start+size}
 for(const name of ['[Content_Types].xml','_rels/.rels','word/document.xml','word/_rels/document.xml.rels','word/media/logo.png'])assert.ok(entries[name],name);
 const doc=entries['word/document.xml'].toString();assert.ok(doc.includes('Đánh giá / Dự báo khai thác'));assert.ok(doc.includes('QA &amp; &lt;test&gt;'));assert.ok(doc.includes('Kiểm tra &amp; xử lý'));assert.ok(doc.includes('Không phù hợp'));assert.ok(doc.includes('w:val="A92727"'));assert.ok(doc.includes('w:val="146C43"'));assert.ok(doc.includes('w:fill="DCE9F5"'));assert.ok(doc.includes('w:fill="F5F8FB"'));assert.equal(qa.reportGroups(r,false)[0].rows.length,9);assert.equal(qa.reportGroups(r,true)[1].rows.length,10);assert.equal(qa.reportStatusColor('Không phù hợp'),qa.REPORT_STYLE.bad);assert.equal((doc.match(/<w:tbl>/g)||[]).length,3);assert.equal((doc.match(/<w:tr>/g)||[]).length,22);assert.equal(entries['word/media/logo.png'].subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 const shared=[];
 const db={from(name){const query={select(){return this},eq(k,v){this[k]=v;return this},async maybeSingle(){assert.equal(name,'ops_shift_report_latest');return {data:shared.filter(x=>x.service_date===this.service_date&&x.shift===this.shift).at(-1)||null,error:null}},insert(row){assert.equal(name,'ops_shift_report_history');this.row=row;return this},async single(){const row=this.row;if(shared.some(x=>x.service_date===row.service_date&&x.shift===row.shift&&x.revision===row.revision))return {data:null,error:{code:'23505'}};const data={...row,saved_at:new Date().toISOString()};shared.push(data);return {data,error:null}}};return query}};
 const machineA={db,userId:'A'},machineB={db,userId:'B'};
 const v1=await qa.writeCloud(machineA,r,0);assert.equal(v1.revision,1);
 const readB=await qa.latestCloud(machineB,r);assert.equal(readB.reporter,r.reporter);assert.equal(readB.revision,1);
 await assert.rejects(qa.writeCloud(machineB,r,0),/Có bản mới hơn/);
 const v2=await qa.writeCloud(machineB,{...readB,reporter:'B'},1);assert.equal(v2.revision,2);assert.equal(shared.length,2);assert.equal(shared[0].report_data.reporter,r.reporter);
 console.log('V1.2: Word/PNG, 9 + 10 rows, shared cloud client simulation, revision protection passed');

})().catch(e=>{console.error(e);process.exitCode=1});
