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

 // Execute the actual Edge handler without using external credentials, DB, network or Zalo.
(async()=>{
 const vm=require('node:vm'),{stripTypeScriptTypes}=require('node:module');
 const source=fs.readFileSync('supabase/functions/sags-shuttle-zalo/index.ts','utf8').replace(/^import[^\n]*\n/,'');
 const code=stripTypeScriptTypes(source);
 const env={SUPABASE_URL:'https://fixture.invalid',SUPABASE_SERVICE_ROLE_KEY:'mock-service',SUPABASE_ANON_KEY:'mock-anon',SHUTTLE_ZALO_BOT_TOKEN:'mock-token',SHUTTLE_ZALO_GROUP_CHAT_ID:'mock-id',SHUTTLE_ZALO_GROUP_NAME:'TEST MANAGER',SHUTTLE_ZALO_ENABLED:'true'};
 let handler,cap='view',rpcError=false,role='DH',active=true,authenticated=true,writes=0,sends=0,scopedChecks=0;
 const ok=data=>Promise.resolve({data,error:null});
 const db={auth:{getUser:()=>ok({user:authenticated?{id:'fixture',app_metadata:{}}:null})},from(table){
   if(table==='ops_members'){const q={select:()=>q,eq:()=>q,maybeSingle:()=>ok({unit:role,active})};return q}
   assert.equal(table,'ops_shuttle_zalo_delivery');const q={insert:()=>{writes++;return q},select:()=>q,single:()=>ok({id:1}),update:()=>{writes++;return q},eq:()=>ok(null)};return q;
 }};
 const createClient=(url,key,options)=>{assert.equal(url,'https://fixture.invalid');if(key==='mock-service')return db;assert.equal(key,'mock-anon');assert.equal(options.global.headers.Authorization,'Bearer mock-user');return {rpc(name,args){scopedChecks++;if(rpcError)return Promise.resolve({data:null,error:{message:'offline'}});if(name==='manager_permission_snapshot_v407')return ok({unit:role,permissions:['shuttle'],caps:cap?{shuttle:cap}:{}});assert.equal(name,'manager_module_authorize_write');assert.equal(args.p_key,'shuttle');return ok(cap==='manage'||cap==='admin'||cap===null)}}};
 const fakeFetch=async(url,options)=>{sends++;assert.match(url,/sendFile$/);assert.equal(options.body.get('chat_id'),'mock-id');return new Response(JSON.stringify({ok:true,result:{message_id:'fixture-only'}}),{status:200})};
 vm.runInNewContext(code,{createClient,Deno:{serve:fn=>handler=fn,env:{get:k=>env[k]}},Response,Request,File,FormData,Blob,crypto,TextEncoder,TextDecoder,Uint8Array,AbortSignal,fetch:fakeFetch});
 const req=(kind,origin='https://sagsdieuhanh-lgtm.github.io')=>{const headers={origin,authorization:'Bearer mock-user'};if(kind==='options')return new Request('https://fixture.invalid',{method:'OPTIONS',headers});if(kind==='status')return new Request('https://fixture.invalid',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({action:'status'})});const f=new FormData(),gif=new Uint8Array(40);gif.set(new TextEncoder().encode('GIF89a'));gif[39]=59;f.set('action','send');f.set('service_date','2027-01-02');f.set('confirm_group','TEST MANAGER');f.set('file',new File([gif],'fixture.gif',{type:'image/gif'}));return new Request('https://fixture.invalid',{method:'POST',headers,body:f})};
 for(const origin of ['https://sagsdieuhanh-lgtm.github.io','https://sagsdieuhanh-gif.github.io']){const r=await handler(req('options',origin));assert.equal(r.status,204);assert.equal(r.headers.get('Access-Control-Allow-Origin'),origin)}
 assert.equal((await handler(req('options','https://unapproved.invalid'))).status,403);
 assert.equal((await handler(req('status'))).status,200);
 for(const level of ['view','none']){cap=level;assert.equal((await handler(req('send'))).status,403)}
 assert.equal((await handler(req('status'))).status,403);
 rpcError=true;assert.equal((await handler(req('send'))).status,503);rpcError=false;
 active=false;assert.equal((await handler(req('send'))).status,403);active=true;
 authenticated=false;assert.equal((await handler(req('send'))).status,401);authenticated=true;
 role='PVHK';assert.equal((await handler(req('send'))).status,403);role='DH';
 assert.equal(writes,0);assert.equal(sends,0);
 cap='manage';const success=await handler(req('send'));assert.equal(success.status,200);assert.equal((await success.json()).message_id,'fixture-only');
 assert.equal(writes,2);assert.equal(sends,1);assert.ok(scopedChecks>=5);
 console.log('PASS Edge Zalo: approved origins, real handler caller JWT, view/none/locked denied, error fail-closed, mock manage delivery only');
})().catch(e=>{console.error(e);process.exitCode=1});
