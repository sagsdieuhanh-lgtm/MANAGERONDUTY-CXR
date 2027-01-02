'use strict';
// Pure viewer selection test, no personal data and no Supabase/IndexedDB writes.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('v371-ereport.js','utf8');
const dates=src.slice(src.indexOf(' const archiveDayOf='),src.indexOf(' function archiveTable('));
const header=src.slice(src.indexOf(' function archiveDayView('),src.indexOf('   function draw(){backupContext(uid)'));
function selectDay(source,local=[],fixed=''){
 let selection=null,buttons=0,options=[];
 const mock={validDay:x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x),owner:'test',row:()=>({}),field:(_h,_l,c)=>c,select:(opts,v)=>{options=opts;selection=v;return {value:v}},el:()=>({}),button:()=>buttons++};
 vm.runInNewContext(dates+header+'\n}\narchiveDayView(host,source,local,fixed);',{...mock,host:{append:()=>{}},source,local,fixed});
 return {selection,buttons,options};
}
const s={ops_flights:[{service_date:'2026-12-29'}],ops_shift_report_history:[{service_date:'2026-12-27'},{service_date:'2026-12-28'}]};
assert.equal(selectDay(s).selection,'2026-12-28');
assert.equal(selectDay(s).buttons,1);
assert.match(selectDay(s).options.find(x=>x[0]==='2026-12-28')[1],/Có báo cáo nhanh/);
assert.equal(selectDay(s,[],'2026-12-29').selection,'2026-12-29','Explicit daily snapshot remains on its requested day');
assert.equal(selectDay({ops_flights:s.ops_flights}).selection,'2026-12-29');
assert.equal(selectDay({}).selection,null);
assert.equal(selectDay({ops_flights:s.ops_flights}).buttons,0);
for(const arg of process.argv.slice(2)){
 const data=JSON.parse(fs.readFileSync(arg,'utf8')),source=data.cloud.tables,local=data.ereport_local.records;
 const rows=source.ops_shift_report_history,expected=rows.map(r=>r.service_date).sort().at(-1);
 const actual=selectDay(source,local).selection;assert.equal(actual,expected);
 console.log('Private backup:',rows.length,'rows; selected latest quick day',actual,'with',rows.filter(r=>r.service_date===actual).length,'reports');
}
console.log('PASS quick archive default, explicit date, labels and no-report fallback');
