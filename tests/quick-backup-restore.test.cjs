'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('bao-cao-nhanh-ca-truc.html','utf8'),source=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const context={document:{getElementById:()=>({})},TextEncoder,TextDecoder,Uint8Array,DataView,atob,Blob,console,crypto:globalThis.crypto};
vm.runInNewContext(source+'\n;globalThis.qa={parseBackupReports,archiveIdentity,canonical,strict,validate,blank,ITEMS};',context);
const q=context.qa;
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(path.join(dir,x.name)):x.name.endsWith('.json')?[path.join(dir,x.name)]:[])}
(async()=>{
 const r=q.blank();r.date='2026-12-10';r.reporter='QA';r.revision=1;r.items.forEach((x,i)=>x.status=q.ITEMS[i][2][0]);r.criteria.forEach(x=>x.result='Phù hợp');
 const raw=q.canonical(r),row={service_date:r.date,shift:r.shift,revision:1,report_data:raw};
 const full={schema:'sags-manager-full-backup-v1',owner_uid:'qa',cloud:{schema:'sags-manager-cloud-full-v1',tables:{ops_shift_report_history:[row,{...row,revision:2}]}}};
 assert.throws(()=>q.parseBackupReports(full,'other'),/không thuộc/);
 let a=q.parseBackupReports(full,'qa');assert.equal(a.reports.length,1);assert.equal(a.errors.length,1);
 assert.equal(await q.archiveIdentity(a.reports[0]),await q.archiveIdentity(q.strict(raw)));
 const draft=q.blank();draft.date=r.date;
 const old=q.parseBackupReports({schema:'sags-cxr.shift-report',schemaVersion:1,templateVersion:'V32',reports:[q.canonical(draft),raw]},'qa');
 assert.equal(old.reports.length,2);assert.ok(q.validate(old.reports[0]).length);
 assert.equal(await q.archiveIdentity(old.reports[1]),await q.archiveIdentity(a.reports[0]));
 assert.notEqual(await q.archiveIdentity({...a.reports[0],reporter:'changed'}),await q.archiveIdentity(a.reports[0]));
 if(process.env.BACKUP_TEST_DIR){
  let unique=new Set(),counts=[];
  for(const file of walk(process.env.BACKUP_TEST_DIR).sort((x,y)=>path.basename(x).localeCompare(path.basename(y)))){
   const data=JSON.parse(fs.readFileSync(file));const {reports,errors}=q.parseBackupReports(data,data.owner_uid);assert.equal(errors.length,0);counts.push(reports.length);
   for(const report of reports){assert.deepEqual(q.strict(q.canonical(report)),report);unique.add(await q.archiveIdentity(report))}
  }
  assert.deepEqual(counts,[49,52,55,58]);assert.equal(unique.size,58);console.log('PASS real backup 25–28: 214 rows, 58 unique versions, exact round-trip');
 }
 console.log('PASS full/legacy parser, owner check, draft, invalid row isolation, deterministic dedup');
})().catch(e=>{console.error(e);process.exitCode=1});
