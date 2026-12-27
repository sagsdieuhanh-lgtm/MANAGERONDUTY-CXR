'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),a=require('../shuttle-zalo-web.js');
const date='2026-12-18',stamp='2026-12-17T12:00:00Z',rows=['DH','PVHK','KTS'].map(unit=>({unit,service_date:date,saved_at:stamp}));
assert.equal(a.tomorrow(new Date('2026-12-17T16:59:59Z')),date);assert.equal(a.tomorrow(new Date('2026-12-17T17:00:00Z')),'2026-12-19');
assert.equal(a.caption(date),'TBĐH gửi lịch xe chạy ngày mai (18/12/2026)');
assert.deepEqual(a.config({group:'  Thông báo khẩn cấp ',delay:'5',enabled:true}),{group:'Thông báo khẩn cấp',delay:5,enabled:true});
assert.equal(a.config({group:'',delay:5}),null);assert.equal(a.config({group:'Test',delay:0}),null);
assert.ok(a.confirmations(rows,date));assert.equal(a.confirmations(rows.slice(1),date),null);assert.equal(a.confirmations([...rows.slice(1),{...rows[0],unit:'QA_IT'}],date),null);assert.deepEqual(a.confirmations([...rows,{...rows[0],unit:'QA_IT'}],date),a.confirmations(rows,date));
assert.equal(a.confirmations([...rows.slice(1),{...rows[0],unit:'KHO'}],date),null);assert.deepEqual(a.confirmations([...rows,{...rows[0],unit:'KHO'}],date),a.confirmations(rows,date));
const data={rows:[{direction:'NHA_CXR',departure_min:420,line_no:0,units:[null,null,null,null]}]},sig=a.fingerprint(data,a.confirmations(rows,date));
let w=a.observe(null,sig,1000,5);assert.equal(w.ready,false);assert.equal(a.observe(w,sig,300999,5).ready,false);assert.equal(a.observe(w,sig,301000,5).ready,true);
const edited=a.fingerprint(data,a.confirmations(rows.map((r,i)=>i===0?{...r,saved_at:'2026-12-17T12:01:00Z'}:r),date));assert.notEqual(sig,edited);assert.equal(a.observe(w,edited,301000,5).ready,false);
const manifest=JSON.parse(fs.readFileSync('zalo-extension/manifest.json'));assert.deepEqual(manifest.permissions,['storage','alarms','offscreen','scripting']);assert.equal(manifest.version,'1.3.5');
const worker=fs.readFileSync('zalo-extension/worker.js','utf8'),adapter=fs.readFileSync('zalo-extension/zalo.js','utf8'),ws=fs.readFileSync('v300-workspace.js','utf8'),client=fs.readFileSync('shuttle-zalo-web.js','utf8');
assert.match(worker,/state:'SENDING'/);assert.match(worker,/verified===true\?'SENT':'DELIVERY_UNKNOWN'/);assert.match(worker,/IEND/);assert.match(adapter,/image\/png/);assert.match(adapter,/exactPreview\(v\.img,bytes\)/);assert.doesNotMatch(adapter,/document\.cookie|localStorage/);
assert.ok(ws.includes("if(!['DH','PVHK','KTS','KHO'].includes(u)&&!noException"));assert.ok(client.includes("unit===\'ADMIN\'"));assert.ok(client.includes("ops_zalo_admin_v585"));console.log('PASS ADMIN config, 3 unit confirmations including blank, KHO and QA IT excluded, stable timer, PNG and delivery guard');

const migration=fs.readFileSync('server/v591-zalo-shuttle-saves.sql','utf8');
assert.match(migration,/from manager_zalo_private\.shuttle_saves where service_date=d/);assert.doesNotMatch(migration,/ops_unit_forecasts/);assert.match(migration,/ops_internal\.has_report\(array\['shuttle'\]\)/);assert.match(migration,/if u='ADMIN' then u:='DH'/);assert.match(migration,/revoke all on manager_zalo_private\.shuttle_saves/);
require('../v21-shuttle-model.js');require('../v24-shuttle-grid.js');const save=globalThis.SagsShuttleGridV24._test.recordShuttleSave;
(async()=>{let calls=[];let rpc=async(name,args)=>{calls.push([name,args]);return {data:true}};for(const role of ['ADMIN','DH','PVHK','KTS'])assert.equal(await save(role,date,rpc),true);for(const role of ['VIEWER','QA','IT','KHO'])assert.equal(await save(role,date,rpc),false);assert.equal(calls.length,4);assert.ok(calls.every(([n,p])=>n==='ops_zalo_shuttle_saved_v591'&&p.p_date===date));await assert.rejects(()=>save('DH',date,async()=>({error:{message:'denied'}})),/chưa ghi nhận/);console.log('PASS explicit authorized shuttle saves; forecast not needed')})().catch(e=>{console.error(e);process.exitCode=1});

{
 const test=worker.slice(worker.indexOf("if(m.op==='testImage')"),worker.indexOf("if(m.op==='diagnose'"));
 assert.match(test,/pair.group!==norm\(m.group\)/);
 assert.match(test,/op:'preflight'/);
 assert.match(test,/GỬI THỬ/);
 assert.doesNotMatch(test,/rpc\(|claim/);
 const bridge=fs.readFileSync('zalo-extension/bridge.js','utf8');
 assert.match(bridge,/!e.isTrusted/);assert.match(bridge,/!confirm\(/);
}
