'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const worker=fs.readFileSync('zalo-extension/worker.js','utf8');
const png='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jH2sAAAAASUVORK5CYII=';
function fixture({missing=true,version='1.3.4',send='verified',poll='READY',finishFail=false}={}){
 const group='TEST MANAGER',pair={group,attr:'data-conversation-id',value:'id1'},data={'sags-zalo-pair-v2':pair,'sags-zalo-device-v585':{group,token:'a'.repeat(64)}};
 const calls=[],events={};let connected=!missing;
 const chrome={storage:{local:{get:async k=>({[k]:data[k]}),set:async v=>Object.assign(data,v),remove:async ks=>ks.forEach(k=>delete data[k]),setAccessLevel:async()=>{}}},tabs:{query:async()=>[{id:11}],get:async()=>({id:11,url:'https://chat.zalo.me/'}),sendMessage:async(id,m,opt)=>{assert.equal(id,11);assert.equal(opt.frameId,0);calls.push(m.op);if(!connected)throw Error('Could not establish connection. Receiving end does not exist.');if(m.op==='ping')return {ok:true,version};if(m.op==='preflight')return {ok:true};if(m.op==='send'){if(send==='lost'){connected=false;throw Error('The message port closed before a response was received.')}return {ok:true,verified:send==='verified'}}throw Error(m.op)}},scripting:{executeScript:async x=>{calls.push('inject');assert.deepEqual(Array.from(x.target.frameIds),[0]);assert.equal(x.target.tabId,11);assert.equal(x.files[0],'zalo.js');connected=true}},runtime:{id:'fixture',getURL:p=>'chrome-extension://fixture/'+p,getContexts:async()=>[{}],sendMessage:async()=>({ok:true,base64:png}),onInstalled:{addListener:f=>events.install=f},onStartup:{addListener:f=>events.start=f},onMessage:{addListener:f=>events.message=f}},alarms:{get:async()=>null,create:async(n,o)=>{assert.equal(o.periodInMinutes,.5);calls.push('alarm')},onAlarm:{addListener:f=>events.alarm=f}},offscreen:{createDocument:async()=>{throw Error('unexpected')}}};
 const ctx=vm.createContext({chrome,Date,atob,btoa,AbortSignal,fetch:async(_url,opt)=>{const p=JSON.parse(opt.body);calls.push(p.p_action);if(p.p_action==='poll')return {ok:true,json:async()=>({state:poll,date:new Date(Date.now()+7*3600000+86400000).toISOString().slice(0,10),group,hash:'hash',data:{}})};if(p.p_action==='claim')return {ok:true,json:async()=>({state:'CLAIMED',claim:'claim'})};if(p.p_action==='finish'){calls.push(p.p_state);return {ok:!finishFail,status:500,json:async()=>({})}}throw Error(p.p_action)}});
 vm.runInContext(worker,ctx);
 const tick=async()=>{events.alarm({name:'sags-zalo-background'});await vm.runInContext('serial',ctx)};
 const msg=m=>new Promise(resolve=>events.message(m,{url:'chrome-extension://fixture/popup.html'},resolve));
 return {calls,data,tick,msg};
}
(async()=>{
 const f=fixture();await f.tick();await f.tick();
 assert.equal(f.calls.filter(x=>x==='inject').length,1);assert.equal(f.calls.filter(x=>x==='claim').length,1);assert.equal(f.calls.filter(x=>x==='send').length,1);assert.ok(f.calls.includes('SENT'));assert.ok(f.calls.indexOf('inject')<f.calls.indexOf('claim'));
 for(const send of ['lost','unverified']){const x=fixture({send});await x.tick();await x.tick();assert.equal(x.calls.filter(v=>v==='send').length,1);assert.equal(x.calls.filter(v=>v==='inject').length,1);assert.ok(x.calls.includes('DELIVERY_UNKNOWN'))}
 const failed=fixture({finishFail:true});await failed.tick();await failed.tick();assert.equal(failed.calls.filter(x=>x==='send').length,1);
 const old=fixture({missing:false,version:'1.3.3'});await old.tick();assert.ok(!old.calls.includes('claim')&&!old.calls.includes('send')&&!old.calls.includes('inject'));
 for(const poll of ['WAITING','STABILIZING','SENT','DELIVERY_UNKNOWN','DISABLED']){const x=fixture({poll});await x.tick();assert.ok(!x.calls.includes('claim')&&!x.calls.includes('send'))}
 const denied=fixture();assert.equal((await denied.msg({op:'testImage',group:'Team Coor - Điều Hành',confirmed:true})).ok,false);assert.equal((await denied.msg({op:'testImage',group:'TEST MANAGER',confirmed:false})).ok,false);assert.ok(!denied.calls.includes('send')&&!denied.calls.includes('inject'));
 console.log('PASS V1.3.4 scheduled alarm, missing receiver recovery, verified finish, timeout and lost reply no-replay, fail-closed test recipient');
})().catch(e=>{console.error(e);process.exitCode=1});
