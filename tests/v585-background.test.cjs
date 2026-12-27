'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('zalo-extension/worker.js','utf8'),sql=fs.readFileSync('server/v585-zalo-background.sql','utf8'),patch=fs.readFileSync('server/v588-zalo-three-units.sql','utf8');
assert.match(sql,/m\.user_id=auth\.uid\(\) and m\.active and m\.unit='ADMIN'/);
assert.match(sql,/primary key\(service_date,group_name\)/);
assert.match(sql,/token_hash=encode\(sha256/);
assert.match(sql,/for update/);
assert.match(patch,/unit in \('DH','PVHK','KTS'\)/);assert.match(patch,/if n<>3 then/);assert.doesNotMatch(patch,/'KHO'/);assert.match(patch,/unit in \('DH','PVHK','KTS','QA_IT'\)/);
assert.match(sql,/on conflict\(service_date,group_name\) do nothing/);
assert.match(sql,/revoke all on all tables in schema manager_zalo_private from public,anon,authenticated/);
const token='a'.repeat(64),group='Nhóm thử AUTO ZALO',date=new Date(Date.now()+7*3600000+86400000).toISOString().slice(0,10),pair={group,attr:'data-conversation-id',value:'g123'};
const stores={'sags-zalo-device-v585':{token,group},'sags-zalo-pair-v2':pair},events=[],calls=[];
let stage='WAITING',sends=0,renderer=0,claims=0,finishes=0,simulateUnknown=false,contextCreated=false;
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jH2sAAAAASUVORK5CYII=','base64').toString('base64');
const event=()=>({addListener:f=>events.push(f)});
const chrome={storage:{local:{get:async k=>({[k]:stores[k]}),set:async o=>Object.assign(stores,o),remove:async keys=>{for(const k of [].concat(keys))delete stores[k]},setAccessLevel:async()=>{}}},tabs:{query:async filter=>{assert.equal(filter.url,'https://chat.zalo.me/*');return [{id:9}]},sendMessage:async(id,m)=>{assert.equal(id,9);if(m.op==='ping')return {ok:true,version:'1.3.5'};assert.equal(m.pair.group,group);if(m.op==='preflight')return {ok:true};if(m.op==='send'){sends++;assert.equal(m.payload.base64,png);assert.equal(m.payload.date,date);assert.equal(m.payload.group,group);return simulateUnknown?{verified:false,error:'unknown'}:{verified:true}}throw Error(m.op)}},runtime:{getURL:s=>'chrome-extension://test/'+s,getContexts:async()=>contextCreated?[{}]:[],sendMessage:async m=>{assert.equal(m.target,'render-v585');renderer++;return {ok:true,base64:png}},onInstalled:event(),onStartup:event(),onMessage:event()},offscreen:{createDocument:async()=>{contextCreated=true}},alarms:{get:async()=>null,create:async()=>{},onAlarm:event()}};
const fetch=async(url,opt)=>{assert.match(url,/ops_zalo_device_v585$/);const p=JSON.parse(opt.body);assert.equal(p.p_token,token);calls.push(p.p_action);let result;
 if(p.p_action==='poll')result={state:stage,group,date,count:2,remaining:12,...(stage==='READY'?{hash:'f'.repeat(64),data:{date,rows:[],extra:[]}}:{})};
 else if(p.p_action==='claim'){claims++;assert.equal(p.p_hash,'f'.repeat(64));result={state:'CLAIMED',claim:'id',group,date};}
 else if(p.p_action==='finish'){finishes++;assert.equal(p.p_claim,'id');stage=p.p_state;result={state:stage};}
 else throw Error('unknown action');return {ok:true,json:async()=>result}};
const context=vm.createContext({chrome,fetch,Date,JSON,Promise,Uint8Array,atob,AbortSignal,console,Error,Number,String,Array,URL});
vm.runInContext(source+';globalThis.test={tick,handle};',context);
(async()=>{await context.test.tick();assert.equal(sends,0);assert.match(stores['sags-zalo-status-v585'],/2\/3/);stage='STABILIZING';await context.test.tick();assert.equal(sends,0);assert.match(stores['sags-zalo-status-v585'],/3\/3/);stage='READY';await context.test.tick();assert.equal(renderer,1);assert.equal(claims,1);assert.equal(sends,1);assert.equal(finishes,1);assert.equal(stage,'SENT');await context.test.tick();assert.equal(sends,1);assert.equal(claims,1);
 assert.equal(await context.test.handle({op:'status',payload:{}},{url:'chrome-extension://test/popup.html'}).then(r=>r.paired),true);
 await assert.rejects(()=>context.test.handle({op:'send',payload:{}},{url:'https://sagsdieuhanh-lgtm.github.io/MANAGERONDUTY-CXR/'}),/Không cho gửi trực tiếp/);
 // Lost/unknown delivery remains locked, even if server subsequently says READY.
 delete stores['sags-zalo-delivery-v2:'+date+':'+pair.attr+':'+pair.value];stage='READY';simulateUnknown=true;await context.test.tick();assert.equal(stage,'DELIVERY_UNKNOWN');assert.equal(sends,2);stage='READY';await context.test.tick();assert.equal(sends,2);
 console.log('PASS background worker without Manager tab, wait/claim/PNG, server result, duplicate and direct-send guards (simulated)');
})().catch(e=>{console.error(e);process.exitCode=1});
