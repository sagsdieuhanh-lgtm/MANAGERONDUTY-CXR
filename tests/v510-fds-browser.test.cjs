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
 await page.evaluate(()=>{window.importScripts=()=>{};let listener;const store={};window.chrome=window.chrome||{};window.chrome.runtime={getURL:p=>'chrome-extension://test/'+p,onMessage:{addListener:f=>listener=f}};window.chrome.storage={session:{set:async x=>Object.assign(store,x),get:async k=>({[k]:store[k]})}};window.__fdsSend=(message,sender)=>new Promise(resolve=>listener(message,sender,resolve))});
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
 await p.goto(base);await p.locator('#sags-fds-assistant').waitFor();await p.getByRole('button',{name:'ĐỐI CHIẾU DEP → CR',exact:true}).click();await p.getByText('CR không được xác nhận đang thiếu.',{exact:false}).waitFor();assert.equal(p.url(),base);
 existing=false;await p.reload();await p.getByRole('button',{name:'ĐỐI CHIẾU DEP → CR',exact:true}).click();await p.waitForURL(detail);
 await p.getByRole('button',{name:'GỬI PDF VÀO CR',exact:true}).click();
 await p.waitForFunction(()=>document.querySelector('#crFile').files.length===1);
 assert.equal(await p.locator('#crFile').evaluate(n=>n.files[0].name),'42.1_TEST.pdf');assert.equal(await p.locator('#otherFile').evaluate(n=>n.files.length),0);
 await p.getByRole('button',{name:'TÔI ĐÃ ĐỐI CHIẾU FILE CR',exact:true}).click();await p.getByText('Đã ghi nhận xác nhận của nhân viên.',{exact:true}).waitFor();
 console.log('PASS V5.1 isolated Chromium: persistent local queue, duplicate guard, wrong target rejected, exact CR file only, independent ARR/DEP, manual receipt');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
