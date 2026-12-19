'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright-core');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const manager='https://sagsdieuhanh-lgtm.github.io/MANAGERONDUTY-CXR/';
const base='https://web.sagscxr.vn/FDS/FileDoc/', detail=base+'DisplayPage.aspx?id=832921';
const source={service_date:'2026-12-12',arrival:'TW037',departure:'TW038',arrival_route:'TAE-CXR',departure_route:'CXR-TAE',aircraft_reg:'HL8379',sta_min:1395,std_min:1475};
const pdf=Buffer.from('%PDF-1.4\nmock fixture, not a company document\n%%EOF').toString('base64');
(async()=>{
 const b=await chromium.launch({headless:true,args:['--no-sandbox'],executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome'});
 try{
 const page=await b.newPage();await page.route('**/*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><meta charset="utf-8"><body>Local isolated mock</body>'}));await page.goto(manager);
 await page.addScriptTag({content:read('v510-fds-targets.js')});
 await page.evaluate(()=>{window.importScripts=()=>{};let listener;const store={};window.chrome=window.chrome||{};window.chrome.runtime={getURL:p=>'chrome-extension://test/'+p,onMessage:{addListener:f=>listener=f}};window.chrome.storage={session:{set:async x=>Object.assign(store,x),get:async k=>({[k]:store[k]})}};window.__autoTabs=[];window.__closed=[];window.__tabInfo={};window.chrome.webNavigation={onCreatedNavigationTarget:{addListener:f=>window.__newTarget=f},getFrame:async ({tabId})=>({url:window.__tabInfo[tabId]?.url})};window.chrome.tabs={create:async opts=>{window.__autoTabs.push(opts);return {id:2}},update:async(id,opts)=>{if(opts.url)window.__tabInfo[id]={...window.__tabInfo[id],url:opts.url};window.__autoTabs.push({id,...opts});return {id}},get:async id=>({id,...window.__tabInfo[id]}),remove:async id=>{window.__closed.push(id);delete window.__tabInfo[id]}};window.__fdsSend=(message,sender)=>new Promise(resolve=>listener(message,sender,resolve))});
 await page.addScriptTag({content:read('fds-extension/worker.js')});
 const result=await page.evaluate(async ({source,pdf,manager,base,detail})=>{
  const send=(m,url,tab=1)=>window.__fdsSend(m,{url,tab:{id:tab}});
  const payload={base64:pdf,filename:'42.1_TEST.pdf',flight:source,form:'42.1'};
  const bad=await send({op:'enqueue',payload},'https://example.com/');
  const first=await send({op:'enqueue',payload},manager);
  const duplicate=await send({op:'enqueue',payload},manager);
  let {jobs}=await send({op:'list'},base);
  const dep=jobs.find(j=>j.target.kind==='DEP'),arr=jobs.find(j=>j.target.kind==='ARR');
  const wrong=await send({op:'review',id:dep.id,url:detail,row:{...dep.target,date:'2026-12-12'},status:'Thiếu: CR'},base);
  const existing=await send({op:'review',id:dep.id,url:detail,row:dep.target,status:'Thiếu: LS'},base);
  const review=await send({op:'review',id:dep.id,url:detail,row:dep.target,status:'Thiếu: CR'},base);
  const wrongClaim=await send({op:'claim',id:dep.id,heading:'TW038 / 12 Dec 2026'},detail);
  const claim=await send({op:'claim',id:dep.id,heading:'TW038 / 13 Dec 2026'},detail);
  const retry=await send({op:'claim',id:dep.id,heading:'TW038 / 13 Dec 2026'},detail);
  const falseVerify=await send({op:'verify',id:dep.id,heading:'TW038 / 13 Dec 2026',confirmed:false},detail);
  const verified=await send({op:'verify',id:dep.id,heading:'TW038 / 13 Dec 2026',confirmed:true},detail);
  jobs=(await send({op:'list'},base)).jobs;
  return {bad,first,duplicate,wrong,existing,review,wrongClaim,claim,retry,falseVerify,verified,jobs,arr};
 },{source,pdf,manager,base,detail});
 assert.equal(result.bad.ok,false);assert.equal(result.first.count,2);assert.equal(result.duplicate.count,2);assert.equal(result.jobs.length,2);
 assert.equal(result.wrong.ok,false);assert.equal(result.existing.ok,false);assert.equal(result.review.ok,true);assert.equal(result.wrongClaim.ok,false);assert.equal(result.claim.base64,pdf);assert.equal(result.retry.ok,false);assert.equal(result.falseVerify.ok,false);assert.equal(result.verified.ok,true);assert.equal(result.jobs.find(j=>j.target.kind==='ARR').state,'pending');
 // Automatic worker path: one opened tab, exact heading and file, one claim, sequential ARR/DEP.
 const auto=await page.evaluate(async ({source,pdf,manager,base,detail})=>{
  const send=(m,url,tab=2)=>window.__fdsSend(m,{url,tab:{id:tab}});
  const payload={base64:btoa(atob(pdf)+'%AUTO'),filename:'42.1_AUTO_TEST.pdf',flight:source,form:'42.1',auto:true};
  const start=await send({op:'enqueue',payload},manager,1),duplicate=await send({op:'enqueue',payload},manager,1);
  const ctx=await send({op:'autoContext'},base),j=ctx.job;
  const unrelated=await send({op:'autoContext'},base,99);
  const phase=(from,to)=>send({op:'autoPhase',id:j.id,from,to},base);
  const invalid=await phase('mode','detail');
  await phase('mode','filter');await phase('filter','match');
  const review=await send({op:'review',id:j.id,url:detail,row:j.target,status:'Thiếu: CR'},base);
  await phase('match','detail');
  const h=j.target.flight+' / '+window.SagsFdsV51.dateLabel(j.target.date);
  const early=await send({op:'autoVerify',id:j.id,heading:h,filename:j.filename},detail);
  const claim=await send({op:'claim',id:j.id,heading:h},detail);
  const repeat=await send({op:'claim',id:j.id,heading:h},detail);
  await send({op:'autoPhase',id:j.id,from:'detail',to:'verify'},detail);
  const wrongName=await send({op:'autoVerify',id:j.id,heading:h,filename:'WRONG.pdf'},detail);
  const verified=await send({op:'autoVerify',id:j.id,heading:h,filename:j.filename},detail);
  const next=await send({op:'autoNext',id:j.id},detail),dep=await send({op:'autoContext'},base);
  await send({op:'autoStop',id:dep.job.id,reason:'Test: unknown DOM'},base);
  const stopped=await send({op:'autoContext'},base);
  const reopened=await send({op:'enqueue',payload},manager,1),resumed=await send({op:'autoContext'},base);
  return {start,duplicate,ctx,unrelated,invalid,review,early,claim,repeat,wrongName,verified,next,dep,stopped,reopened,resumed,tabs:window.__autoTabs};
 },{source,pdf,manager,base,detail});
 assert.equal(auto.start.auto.started,true);assert.equal(auto.duplicate.auto.queued,true);assert.equal(auto.reopened.auto.started,true);assert.equal(auto.resumed.job.target.kind,'DEP');assert.deepEqual(auto.tabs,[{url:'about:blank',active:true},{id:2,url:base},{id:2,active:true},{id:2,url:'about:blank'},{id:2,url:base,active:true},{url:'about:blank',active:true},{id:2,url:base}]);
 assert.equal(auto.ctx.job.target.kind,'ARR');assert.equal(auto.unrelated.job,null);assert.equal(auto.invalid.ok,false);assert.equal(auto.review.ok,true);assert.equal(auto.early.ok,false);assert.equal(auto.claim.ok,true);assert.equal(auto.repeat.ok,false);assert.equal(auto.wrongName.ok,false);assert.equal(auto.verified.job.state,'verified');assert.equal(auto.next.done,false);assert.equal(auto.dep.job.target.kind,'DEP');assert.equal(auto.stopped.job,null);
 const recovery=await page.evaluate(async ({source,pdf,manager,base,detail})=>{
  const send=(m,url,tab=2)=>window.__fdsSend(m,{url,tab:{id:tab}});
  const old=await send({op:'autoContext'},base);if(old.job)await send({op:'autoStop',id:old.job.id,reason:'End preceding test'},base);
  const payload={base64:btoa(atob(pdf)+'%RECOVERY'),filename:'RECOVERY.pdf',flight:source,form:'42.1',auto:true};
  await send({op:'enqueue',payload},manager,1);
  async function claimCurrent(url){
   const j=(await send({op:'autoContext'},base)).job,h=j.target.flight+' / '+window.SagsFdsV51.dateLabel(j.target.date);
   const premature=await send({op:'autoUnconfirmed',id:j.id,reason:'not yet sent'},base);
   await send({op:'autoPhase',id:j.id,from:'mode',to:'filter'},base);await send({op:'autoPhase',id:j.id,from:'filter',to:'match'},base);
   await send({op:'review',id:j.id,url,row:j.target,status:'Thiếu: CR'},base);await send({op:'autoPhase',id:j.id,from:'match',to:'detail'},base);
   const claim=await send({op:'claim',id:j.id,heading:h},url);await send({op:'autoPhase',id:j.id,from:'detail',to:'verify'},url);
   return {j,h,claim,premature}
  }
  const arr=await claimCurrent(detail);window.__tabInfo[77]={openerTabId:2,url:detail};const child=(m,url=detail,opener=2)=>window.__fdsSend(m,{url,tab:{id:77,openerTabId:opener}});const receipt=await child({op:'autoContext'}),badReceipt=await child({op:'autoPopupReceipt',id:arr.j.id,heading:'WRONG / 12 Dec 2026'}),wrongOpener=await child({op:'autoPopupReceipt',id:arr.j.id,heading:arr.h},detail,99),childClaim=await child({op:'claim',id:arr.j.id,heading:arr.h});const popup=await child({op:'autoPopupReceipt',id:arr.j.id,heading:arr.h});const advance=await send({op:'autoUnconfirmed',id:arr.j.id,reason:'FDS renamed file'},detail);
  const retry=await send({op:'claim',id:arr.j.id,heading:arr.h},detail);
  const depURL=base+'DisplayPage.aspx?id=832922',dep=await claimCurrent(depURL);
  const verified=await send({op:'autoVerify',id:dep.j.id,heading:dep.h,filename:dep.j.filename},depURL);
  const done=await send({op:'autoNext',id:dep.j.id},depURL),jobs=(await send({op:'list'},base)).jobs;
  return {arr,advance,retry,dep,verified,done,receipt,badReceipt,wrongOpener,childClaim,popup,closed:window.__closed,arrFinal:jobs.find(j=>j.id===arr.j.id)}
 },{source,pdf,manager,base,detail});
 assert.equal(recovery.receipt.receiptOnly,true);assert.equal(recovery.badReceipt.ok,false);assert.equal(recovery.wrongOpener.ok,false);assert.equal(recovery.childClaim.ok,false);assert.equal(recovery.popup.handled,true);assert.deepEqual(recovery.closed,[77]);assert.equal(recovery.arr.j.target.kind,'ARR');assert.equal(recovery.arr.premature.ok,false);assert.equal(recovery.arr.claim.ok,true);assert.equal(recovery.advance.done,false);assert.equal(recovery.retry.ok,false);assert.equal(recovery.dep.j.target.kind,'DEP');assert.equal(recovery.dep.claim.ok,true);assert.equal(recovery.verified.ok,true);assert.equal(recovery.done.done,true);assert.deepEqual(recovery.done.results.map(x=>[x.kind,x.state]),[['ARR','submitted'],['DEP','verified']]);assert.equal(recovery.arrFinal.state,'submitted');
 // FDS may open an exact detail in a noopener tab; browser source event is authoritative.
 const tracked=await page.evaluate(async ({source,pdf,manager,base,detail})=>{
  const send=(m,url,tab=2)=>window.__fdsSend(m,{url,tab:{id:tab}});
  await send({op:'enqueue',payload:{base64:btoa(atob(pdf)+'%TRACKED'),filename:'TRACKED.pdf',flight:source,form:'42.1',auto:true}},manager,1);
  const j=(await send({op:'autoContext'},base)).job,h=j.target.flight+' / '+window.SagsFdsV51.dateLabel(j.target.date);
  await send({op:'autoPhase',id:j.id,from:'mode',to:'filter'},base);await send({op:'autoPhase',id:j.id,from:'filter',to:'match'},base);
  await send({op:'review',id:j.id,url:detail,row:j.target,status:'Thiếu: CR'},base);await send({op:'autoPhase',id:j.id,from:'match',to:'detail'},base);await send({op:'claim',id:j.id,heading:h},detail);
  window.__tabInfo[88]={url:detail};window.__tabInfo[89]={url:detail};window.__newTarget({sourceFrameId:0,sourceTabId:2,tabId:88,url:detail});window.__newTarget({sourceFrameId:0,sourceTabId:99,tabId:89,url:detail});
  const context=await send({op:'autoContext'},detail,88),unrelated=await send({op:'autoContext'},detail,89),wrong=await send({op:'autoPopupReceipt',id:j.id,heading:'OTHER / 12 Dec 2026',filename:j.filename},detail,88);
  const receipt=await send({op:'autoPopupReceipt',id:j.id,heading:h,filename:j.filename},detail,88),dep=await send({op:'autoContext'},base);
  const old=await send({op:'autoNext',id:j.id},detail);
  await send({op:'autoStop',id:dep.job.id,reason:'End test'},base);
  return {context,unrelated,wrong,receipt,dep,old,closed:window.__closed};
 },{source,pdf,manager,base,detail});
 assert.equal(tracked.context.receiptOnly,true);assert.equal(tracked.unrelated.job,null);assert.equal(tracked.wrong.ok,false);assert.equal(tracked.receipt.done,false);assert.equal(tracked.dep.job.target.kind,'DEP');assert.equal(tracked.old.ok,false);assert.ok(tracked.closed.includes(88));assert.ok(!tracked.closed.includes(89));
 const skipped=await page.evaluate(async ({source,pdf,manager,base,detail})=>{
  const send=(m,url,tab=2)=>window.__fdsSend(m,{url,tab:{id:tab}});
  await send({op:'enqueue',payload:{base64:btoa(atob(pdf)+'%SKIP'),filename:'SKIP.pdf',flight:source,form:'42.1',auto:true}},manager,1);
  const arr=(await send({op:'autoContext'},base)).job;
  const pre=await send({op:'autoSkip',id:arr.id,reason:'not in match'},base);
  await send({op:'autoPhase',id:arr.id,from:'mode',to:'filter'},base);await send({op:'autoPhase',id:arr.id,from:'filter',to:'match'},base);
  const wrong=await send({op:'review',id:arr.id,url:detail,row:{...arr.target,route:'HAN-CXR'},status:'Thiếu: CR'},base);
  const advance=await send({op:'autoSkip',id:arr.id,reason:'CHẶNG EREPORT TAE-CXR / FDS HAN-CXR'},base);
  const dep=(await send({op:'autoContext'},base)).job;
  await send({op:'autoPhase',id:dep.id,from:'mode',to:'filter'},base);await send({op:'autoPhase',id:dep.id,from:'filter',to:'match'},base);
  const depURL=base+'DisplayPage.aspx?id=832923',review=await send({op:'review',id:dep.id,url:depURL,row:{...dep.target,reg:'VNA677'},status:'Thiếu: CR'},base);
  const h=dep.target.flight+' / '+window.SagsFdsV51.dateLabel(dep.target.date);
  const early=await send({op:'claim',id:dep.id,heading:h},depURL);
  await send({op:'autoPhase',id:dep.id,from:'match',to:'detail'},base);
  const claim=await send({op:'claim',id:dep.id,heading:h},depURL);
  await send({op:'autoPhase',id:dep.id,from:'detail',to:'verify'},depURL);
  await send({op:'autoVerify',id:dep.id,heading:h,filename:dep.filename},depURL);
  const done=await send({op:'autoNext',id:dep.id},depURL);return {pre,wrong,advance,review,early,claim,done}
 },{source,pdf,manager,base,detail});
 assert.equal(skipped.pre.ok,false);assert.equal(skipped.wrong.ok,false);assert.equal(skipped.advance.done,false);assert.equal(skipped.review.ok,true);assert.match(skipped.review.regWarning,/HL8379.*VNA677/);assert.equal(skipped.early.ok,false);assert.equal(skipped.claim.ok,true);assert.deepEqual(skipped.done.results.map(x=>[x.kind,x.state]),[['ARR','pending'],['DEP','verified']]);assert.match(skipped.done.results[1].regWarning,/HL8379.*VNA677/);
 const replacement=await page.evaluate(async ({source,pdf,manager,base,detail})=>{
  const send=(m,url,tab=2)=>window.__fdsSend(m,{url,tab:{id:tab}});
  const payload={base64:pdf,filename:'42.1_TEST_V2.pdf',flight:source,form:'42.1',auto:true};
  const result=await send({op:'enqueue',payload},manager,1);
  const arr=(await send({op:'autoContext'},base)).job,h=arr.target.flight+' / '+window.SagsFdsV51.dateLabel(arr.target.date);
  await send({op:'autoPhase',id:arr.id,from:'mode',to:'filter'},base);await send({op:'autoPhase',id:arr.id,from:'filter',to:'match'},base);
  const review=await send({op:'review',id:arr.id,url:detail,row:arr.target,status:'Thiếu: LS',replacement:true},base);
  await send({op:'autoPhase',id:arr.id,from:'match',to:'detail'},base);
  const req={op:'autoReplaceBegin',id:arr.id,heading:h,control:'ctl22_ImageButton1',confirmed:true,oldFile:'42.1_TEST.pdf'};
  const bad=await send({...req,confirmed:false},detail),wrong=await send({...req,control:'other'},detail);
  const begin=await send(req,detail),repeat=await send(req,detail),early=await send({op:'claim',id:arr.id,heading:h},detail);
  const refreshed=await send({op:'autoReplaceRefresh',id:arr.id,heading:h},detail);
  const notEmpty=await send({op:'autoReplaceReady',id:arr.id,heading:h,vacant:false},detail);
  const ready=await send({op:'autoReplaceReady',id:arr.id,heading:h,vacant:true},detail);
  const claim=await send({op:'claim',id:arr.id,heading:h},detail);
  await send({op:'autoStop',id:arr.id,reason:'End replacement test'},detail);
  return {result,arr,review,bad,wrong,begin,repeat,early,notEmpty,ready,claim,refreshed}
 },{source,pdf,manager,base,detail});
 assert.equal(replacement.refreshed.ok,true);assert.equal(replacement.refreshed.navigated,true);assert.equal(replacement.result.auto.started,true);assert.equal(replacement.arr.filename,'42.1_TEST_V2.pdf');assert.equal(replacement.arr.target.kind,'ARR');assert.equal(replacement.review.ok,true);assert.equal(replacement.bad.ok,false);assert.equal(replacement.wrong.ok,false);assert.equal(replacement.begin.ok,true);assert.equal(replacement.repeat.ok,false);assert.equal(replacement.early.ok,false);assert.equal(replacement.notEmpty.ok,false);assert.equal(replacement.ready.ok,true);assert.equal(replacement.claim.ok,true);
 // Explicit close of a real FDS popup must not close the CR delete control or an unrelated tab.
 const finishPopup=await page.evaluate(async ({source,pdf,manager,base,detail})=>{
  const send=(m,url,tab=2)=>window.__fdsSend(m,{url,tab:{id:tab}});
  await send({op:'enqueue',payload:{base64:btoa(atob(pdf)+'%CLOSEPOP'),filename:'CLOSEPOP.pdf',flight:source,form:'42.1'}},manager,1);
  const j=(await send({op:'list'},base)).jobs.find(k=>k.filename==='CLOSEPOP.pdf'&&k.target.kind==='ARR');
  const h=j.target.flight+' / '+window.SagsFdsV51.dateLabel(j.target.date);
  await send({op:'review',id:j.id,url:detail,row:j.target,status:'Thiếu: CR'},base,70);
  await send({op:'claim',id:j.id,heading:h},detail,70);
  window.__tabInfo[71]={url:base};window.__tabInfo[70]={url:detail,openerTabId:71};
  const close=(m)=>window.__fdsSend(m,{url:detail,tab:{id:70,openerTabId:71}});
  const wrong=await close({op:'closeDetail',id:j.id,heading:'OTHER / 12 Dec 2026',confirmed:true,continue:true});
  const result=await close({op:'closeDetail',id:j.id,heading:h,confirmed:true,continue:true,verified:false});
  const dep=await send({op:'autoContext'},base,71),jobs=(await send({op:'list'},base)).jobs;
  await send({op:'autoStop',id:dep.job.id,reason:'End close test'},base,71);
  return {wrong,result,dep,closed:window.__closed,arr:jobs.find(k=>k.id===j.id)};
 },{source,pdf,manager,base,detail});
 assert.equal(finishPopup.wrong.ok,false);assert.equal(finishPopup.result.continued,true);assert.equal(finishPopup.dep.job.target.kind,'DEP');assert.equal(finishPopup.arr.state,'submitted');assert.ok(finishPopup.closed.includes(70));assert.ok(!finishPopup.closed.includes(71));
 // Owned small popup: exact intent transferred, old list cannot claim, closes after each endpoint.
 const small=await page.evaluate(async ({source,pdf,manager,base,detail})=>{
  const send=(m,url,tab=2)=>window.__fdsSend(m,{url,tab:{id:tab}});
  let winId=300,tabId=100;const created=[];window.chrome.windows={create:async opts=>{created.push(opts);const id=++tabId,w=++winId;window.__tabInfo[id]={url:'about:blank',windowId:w};return {id:w,tabs:[{id}]} }};
  const oldUpdate=window.chrome.tabs.update;window.chrome.tabs.update=async(id,o)=>{if(o.url)window.__tabInfo[id]={...window.__tabInfo[id],url:o.url};return oldUpdate(id,o)};
  await send({op:'enqueue',payload:{base64:btoa(atob(pdf)+'%SMALL'),filename:'SMALL.pdf',flight:source,form:'42.1',auto:true}},manager,1);
  async function open(url){
   const j=(await send({op:'autoContext'},base)).job,h=j.target.flight+' / '+window.SagsFdsV51.dateLabel(j.target.date);
   await send({op:'autoPhase',id:j.id,from:'mode',to:'filter'},base);await send({op:'autoPhase',id:j.id,from:'filter',to:'match'},base);
   await send({op:'review',id:j.id,url,row:j.target,status:'Thiếu: CR'},base);await send({op:'autoPhase',id:j.id,from:'match',to:'detail'},base);
   const bad=await send({op:'autoOpenDetail',id:j.id,url:base+'DisplayPage.aspx?id=999'},base);
   const opened=await send({op:'autoOpenDetail',id:j.id,url},base),child=tabId;
   const wrong=await send({op:'claim',id:j.id,heading:h},url),claim=await send({op:'claim',id:j.id,heading:h},url,child);
   return {j,h,bad,opened,wrong,claim,child}
  }
  const arr=await open(detail);await send({op:'autoPhase',id:arr.j.id,from:'detail',to:'verify'},detail,arr.child);const wrongProof=await send({op:'autoFinishReceipt',id:arr.j.id,heading:'WRONG',proof:'occupied',filename:''},detail,arr.child);const advance=await send({op:'autoFinishReceipt',id:arr.j.id,heading:arr.h,proof:'occupied',filename:''},detail,arr.child);
  const depURL=base+'DisplayPage.aspx?id=832922',dep=await open(depURL);
  await send({op:'autoPhase',id:dep.j.id,from:'detail',to:'verify'},depURL,dep.child);
  await send({op:'autoVerify',id:dep.j.id,heading:dep.h,filename:dep.j.filename},depURL,dep.child);
  const done=await send({op:'autoNext',id:dep.j.id},depURL,dep.child),summary=await send({op:'autoContext'},base);
  return {created,arr,dep,advance,done,summary,wrongProof,closed:window.__closed,nav:window.__autoTabs}
 },{source,pdf,manager,base,detail});
 assert.ok(small.nav.some((x,i,a)=>x.id===2&&x.url==='about:blank'&&a[i+1]?.id===2&&a[i+1]?.url===base));assert.equal(small.created.length,2);assert.ok(small.created.every(x=>x.type==='popup'&&x.width===700&&x.height===700));assert.equal(small.arr.bad.ok,false);assert.equal(small.wrongProof.ok,false);assert.equal(small.arr.wrong.ok,false);assert.equal(small.arr.claim.ok,true);assert.equal(small.advance.done,false);assert.equal(small.dep.j.target.kind,'DEP');assert.equal(small.done.done,true);assert.ok(small.closed.includes(small.arr.child)&&small.closed.includes(small.dep.child)&&!small.closed.includes(2));assert.deepEqual(small.summary.summary.results.map(x=>x.state),['submitted','verified']);assert.equal(small.summary.summary.results[0].receipt,'occupied');
 await page.close();
 // Exercise content-script adapter with synthetic FDS list and detail; no live FDS connection.
 const p=await b.newPage();const target=require('../v510-fds-targets.js').targets(source)[1];
 const job={id:'synthetic',filename:'42.1_TEST.pdf',target,state:'pending'};
 await p.addInitScript(({job,pdf,detail})=>{
  window.chrome=window.chrome||{};
  window.chrome.runtime={sendMessage:async m=>{const j=JSON.parse(sessionStorage.getItem('job')||JSON.stringify(job));if(m.op==='list')return {ok:true,jobs:[j]};if(m.op==='review'){sessionStorage.setItem('intent','yes');return {ok:true,url:detail}}if(m.op==='intent')return {ok:true,job:sessionStorage.getItem('intent')?j:null};if(m.op==='claim'){j.state='submitted';j.detailURL=detail;sessionStorage.setItem('job',JSON.stringify(j));return {ok:true,base64:pdf,filename:j.filename}}if(m.op==='verify'){j.state='verified';sessionStorage.setItem('job',JSON.stringify(j));return {ok:true,job:j}}return {ok:false,error:'mock unexpected request'}}};
 },{job,pdf,detail});
 const scripts='<script>'+read('fds-extension/targets.js')+'</script><script>'+read('fds-extension/fds.js')+'</script>';
 const list=status=>'<button>departure</button><input value="12-Dec-2026"><table><tr><th>Flight No.</th><th>C.OFF</th><th>Route</th><th>Reg.</th><th>File</th><th>Status</th></tr><tr><td>TW038</td><td>0035+</td><td>CXR-TAE</td><td>HL8379</td><td><a href="'+detail+'">PDF</a></td><td>'+status+'</td></tr></table>';
 let existing=true;
 await p.route('**/*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><meta charset="utf-8"><body>'+(r.request().url()===detail?'<h1>TW038 / 13 Dec 2026</h1><div><span>CR</span><button>UpLoad</button><input id="crFile" type="file"></div><div><span>GD</span><button>UpLoad</button><input id="otherFile" type="file"></div>':list(existing?'Thiếu: LS':'Thiếu: GD,CR.'))+scripts+'</body>'}));
 p.on('pageerror',e=>console.error('FDS mock page error:',e.message));
 p.on('dialog',d=>d.accept());
 const expand=async page=>{const toggle=page.locator('#sags-fds-toggle');await toggle.waitFor();assert.equal(await toggle.getAttribute('aria-expanded'),'false');assert.equal(await page.locator('#sags-fds-details').isVisible(),false);await toggle.click();assert.equal(await toggle.getAttribute('aria-expanded'),'true');};
 await p.goto(base);await p.locator('#sags-fds-assistant').waitFor();await expand(p);await p.getByRole('button',{name:'ĐỐI CHIẾU DEP → CR',exact:true}).click();await p.getByText('CR không được xác nhận đang thiếu.',{exact:false}).waitFor();assert.equal(p.url(),base);
 existing=false;await p.reload();await expand(p);await p.getByRole('button',{name:'ĐỐI CHIẾU DEP → CR',exact:true}).click();await p.waitForURL(detail);await expand(p);
 await p.getByRole('button',{name:'GỬI PDF VÀO CR',exact:true}).click();
 await p.waitForFunction(()=>document.querySelector('#crFile').files.length===1);
 assert.equal(await p.locator('#crFile').evaluate(n=>n.files[0].name),'42.1_TEST.pdf');assert.equal(await p.locator('#otherFile').evaluate(n=>n.files.length),0);
 await p.getByRole('button',{name:'TÔI ĐÃ ĐỐI CHIẾU FILE CR',exact:true}).click();await p.getByText('Đã ghi nhận xác nhận của nhân viên.',{exact:true}).waitFor();
 // Full automatic adapter: no clicks from the operator, exact filter fields, CR only,
 // explicit filename appears in CR after reload. No request ever goes to a live site.
 for(const iconCase of ['upload','pdf-missing','pdf-existing']){
 const p2=await b.newPage();await p2.addInitScript({content:read('fds-extension/warning.js')});
 const autoJob={...job,id:'auto-synthetic',filename:'42.1_AUTO_TEST.pdf'};
 await p2.addInitScript(({job,pdf,detail})=>{
  const save=(k,v)=>sessionStorage.setItem(k,JSON.stringify(v)),load=(k,v)=>JSON.parse(sessionStorage.getItem(k)||JSON.stringify(v));
  window.chrome=window.chrome||{};window.chrome.runtime={sendMessage:async m=>{
   const j=load('auto-job',job),phase=load('auto-phase','mode');
   if(m.op==='autoContext')return {ok:true,job:j,phase};
   if(m.op==='autoPhase'){if(m.from!==phase)return {ok:false,error:'Wrong phase'};save('auto-phase',m.to);return {ok:true}}
   if(m.op==='review'){if(m.row.flight!==j.target.flight||m.row.date!==j.target.date||!(m.status===''&&m.upload===true||m.status==='Thiếu: CR'&&m.upload===false||m.status===''&&m.replacement===true))return {ok:false,error:'Wrong row'};return {ok:true,url:detail}}
   if(m.op==='autoOpenDetail'){location.assign(detail);return {ok:true,opened:true}}if(m.op==='claim'){if(j.state!=='pending')return {ok:false,error:'Duplicate'};j.state='submitted';save('auto-job',j);save('claims',load('claims',0)+1);return {ok:true,base64:pdf,filename:j.filename}}
   if(m.op==='autoReloadReceipt'){if(phase!=='detail'||j.state!=='submitted')return {ok:false,error:'Wrong receipt phase'};save('auto-phase','verify');return {ok:true,navigated:false}}
   if(m.op==='autoVerify'){if(phase!=='verify'||j.state!=='submitted'||m.filename!==j.filename||load('uploaded','')!==m.filename)return {ok:false,error:'Not verified'};j.state='verified';save('auto-job',j);save('warningSeen',m.warning);return {ok:true,job:j}}
   if(m.op==='autoFinishReceipt'){if(phase!=='verify'||j.state!=='submitted'||m.proof!=='filename'||m.filename!==j.filename||load('uploaded','')!==m.filename)return {ok:false,error:'Not verified'};j.state='verified';save('auto-job',j);save('warningSeen',m.warning);return {ok:true,done:true,results:[{kind:j.target.kind,flight:j.target.flight,date:j.target.date,state:'verified',receipt:'filename'}]}}
   if(m.op==='autoNext')return {ok:true,done:true};
   if(m.op==='autoStop'){save('stop',m.reason);return {ok:true}}
   return {ok:false,error:'mock unexpected request'}
  }};
 },{job:autoJob,pdf,detail});
 const autoList="<input type=\"image\" name=\"ImageButton1\" id=\"ImageButton1\" title=\"D\" src=\"../Images/dep.png\" width=\"140\" height=\"30\"><input id=\"GMDatePicker1\" name=\"GMDatePicker1$ctl00\" type=\"text\" value=\"11-Dec-2026\"><input id=\"txtFlightNo\" name=\"txtFlightNo\" value=\"5200\" type=\"text\"><input type=\"submit\" name=\"Button1\" id=\"Button1\" value=\"Refresh\"><div id=\"results\"></div><script>const q=new URLSearchParams(location.search),mode=q.get(\"mode\")||\"ARR\",filtered=q.get(\"filtered\")===\"1\";const date=document.getElementById(\"GMDatePicker1\"),flight=document.getElementById(\"txtFlightNo\"),img=document.getElementById(\"ImageButton1\"),refresh=document.getElementById(\"Button1\");img.src=mode===\"ARR\"?\"../Images/dep.png\":\"../Images/arr.png\";img.onclick=e=>{e.preventDefault();location.assign(\"?mode=\"+(mode===\"ARR\"?\"DEP\":\"ARR\"))};if(filtered){date.value=q.get(\"date\");flight.value=q.get(\"flight\")}flight.onchange=()=>{sessionStorage.setItem(\"unexpectedPostback\",\"yes\")};refresh.onclick=e=>{e.preventDefault();if(mode===\"DEP\"&&date.value===\"12-Dec-2026\"&&flight.value===\"038\"){sessionStorage.setItem(\"filterOK\",\"yes\");location.assign(\"?mode=DEP&filtered=1&date=\"+encodeURIComponent(date.value)+\"&flight=\"+flight.value)}};results.innerHTML=mode===\"ARR\"?\"<table><tr><th>Flight No.</th><th>C.ON</th><th>ETD</th><th>Route</th><th>Reg.</th><th>File</th><th>Status</th></tr></table>\":filtered?\"<table><tr><th>Flight No.</th><th>C.OFF</th><th>Route</th><th>Reg.</th><th>File</th><th>Status</th></tr><tr><td>TW038</td><td>0035+</td><td>CXR-TAE</td><td>VNA677</td><td><img width=\\\"50\\\" height=\\\"20\\\" src=\\\"../Images/selection_up.png\\\" onclick=\\\"javascript:openWin('DisplayPage.aspx?id=832921','700','700')\\\"></td><td></td></tr></table>\":\"<table><tr><th>Flight No.</th><th>C.OFF</th><th>Route</th><th>Reg.</th><th>File</th><th>Status</th></tr></table>\";</script>";
 const autoDetail="<h1>TW038 / 13 Dec 2026</h1><table><tr id=\"cr\"><td>CR</td><td onclick=\"$('#ctl22_FileUploadControl').click();\">UpLoad</td><td id=\"receipt\"></td></tr><tr><td>GD</td><td onclick=\"$('#otherFile').click();\">UpLoad</td></tr></table><input id=\"ctl22_FileUploadControl\" type=\"file\" style=\"display:none\"><input id=\"otherFile\" type=\"file\" style=\"display:none\"><script>function showReceipt(){let v=JSON.parse(sessionStorage.getItem(\"uploaded\")||\"null\");if(v){let a=document.createElement(\"a\");a.href=\"#saved\";a.textContent=v;receipt.replaceChildren(a)}}showReceipt();document.getElementById(\"ctl22_FileUploadControl\").onchange=()=>{sessionStorage.setItem(\"uploaded\",JSON.stringify(document.getElementById(\"ctl22_FileUploadControl\").files[0].name));sessionStorage.setItem(\"otherCount\",String(otherFile.files.length));alert(\"Thiếu dữ liệu: GD, LS, PM\");const post=document.createElement(\"form\");post.method=\"POST\";post.action=location.href;document.body.append(post);post.submit()};</script>";
 const listFixture=iconCase==='upload'?autoList:autoList.replace('selection_up.png','Icon-PDF.gif').replace('<td></td></tr></table>',iconCase==='pdf-missing'?'<td>Thiếu: CR</td></tr></table>':'<td></td></tr></table>');
 const methods=[];await p2.route('**/*',r=>{if(r.request().url()===detail&&r.request().isNavigationRequest())methods.push(r.request().method());return r.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><meta charset="utf-8"><body>'+(r.request().url()===detail?autoDetail:listFixture)+scripts+'</body>'})});
 let dialogs=0;p2.on('dialog',d=>{dialogs++;d.dismiss()});
 await p2.goto(base);
 const warning=p2.locator('#sags-fds-registration-warning');await warning.waitFor({timeout:20000});assert.match(await warning.innerText(),/HL8379/);assert.match(await warning.innerText(),/VNA677/);
 await p2.getByText('AUTO FDS: đã xác minh toàn bộ đích.',{exact:true}).waitFor({timeout:45000,state:'attached'});assert.equal(await p2.locator('#sags-fds-toggle').getAttribute('aria-expanded'),'false');assert.equal(await p2.locator('#sags-fds-details').isVisible(),false);
 const resultDialog=p2.locator('#sags-fds-result-popup[open]');await resultDialog.getByRole('heading',{name:'UPLOAD HOÀN THÀNH',exact:true}).waitFor();assert.ok(await resultDialog.getByText('DEP · TW038',{exact:true}).isVisible());await resultDialog.getByRole('button',{name:'ĐÃ BIẾT',exact:true}).click();await resultDialog.waitFor({state:'detached'});
 assert.equal(dialogs,0);assert.deepEqual(methods,['GET','POST','GET']);assert.match(await p2.evaluate(()=>JSON.parse(sessionStorage.getItem('warningSeen'))),/Thiếu dữ liệu/);assert.equal(await p2.evaluate(()=>sessionStorage.getItem('filterOK')),'yes');assert.equal(await p2.evaluate(()=>sessionStorage.getItem('unexpectedPostback')),null);assert.equal(await p2.evaluate(()=>JSON.parse(sessionStorage.getItem('claims'))),1);assert.equal(await p2.evaluate(()=>JSON.parse(sessionStorage.getItem('uploaded'))),autoJob.filename);assert.equal(await p2.evaluate(()=>sessionStorage.getItem('otherCount')),'0');assert.equal(await p2.evaluate(()=>JSON.parse(sessionStorage.getItem('auto-job')).state),'verified');
 await p2.close();console.log('PASS DEP control '+iconCase);
 }
 console.log('PASS FDS isolated Chromium: opt-in automatic tab, strict filter, one claim, exact CR file persisted after reload, sequential ARR/DEP, assisted fallback.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
