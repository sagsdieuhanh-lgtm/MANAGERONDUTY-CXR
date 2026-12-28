'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const html=fs.readFileSync('bao-cao-nhanh-ca-truc.html'),theme=fs.readFileSync('manager-theme.css');
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(path.join(dir,x.name)):x.name.endsWith('.json')?[path.join(dir,x.name)]:[])}
const actual=process.env.BACKUP_TEST_DIR?walk(process.env.BACKUP_TEST_DIR).sort():[];
const uid=actual.length?JSON.parse(fs.readFileSync(actual[0])).owner_uid:'qa-local-owner';
const cmd=process.env.CHROME_BIN||['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/opt/google/chrome/chrome'].find(x=>fs.existsSync(x));
const shell='<!doctype html><script>window.writes=0; const db={from(){return {select(){return this},eq(){return this},gte(){return this},order(){return this},range(){return Promise.resolve({data:[],error:null})},maybeSingle(){return Promise.resolve({data:null,error:null})},insert(){writes++;throw Error("No writes in archive test")},update(){writes++;throw Error("No writes in archive test")}}}};window.SagsWorkspaceV300={quickContext:()=>({userId:'+JSON.stringify(uid)+',reporter:"QA",db}),go(){}}</script><iframe src="/bao-cao-nhanh-ca-truc.html" style="width:100%;height:100vh"></iframe>';
const server=http.createServer((req,res)=>{if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end(shell)}else if(req.url.startsWith('/manager-theme.css')){res.setHeader('Content-Type','text/css');res.end(theme)}else if(req.url==='/bao-cao-nhanh-ca-truc.html'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html)}else{res.writeHead(404);res.end()}});
(async()=>{await new Promise(ok=>server.listen(0,'127.0.0.1',ok));let browser;
try{
 browser=await chromium.launch({executablePath:cmd,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const viewport of (actual.length?[{width:1440,height:900}]:[{width:1440,height:900},{width:390,height:844}])){
  const ctx=await browser.newContext({viewport,acceptDownloads:true,timezoneId:'Asia/Ho_Chi_Minh'}),p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.goto('http://127.0.0.1:'+server.address().port+'/');let f=p.frames()[1];await f.locator('#import').count();
  const fixture=await f.evaluate(()=>{const r=blank();r.date='2026-12-12';r.reporter='QA SAMPLE';for(const [i,x] of r.items.entries()){x.status=ITEMS[i][2][0]}for(const x of r.criteria)x.result='Phù hợp';r.revision=1;r.savedAt=r.updatedAt='2026-12-12T01:00:00Z';const a=canonical(r),b=canonical({...r,revision:2,reporter:'QA REV 2'});return {schema:'sags-manager-full-backup-v1',owner_uid:context().userId,cloud:{schema:'sags-manager-cloud-full-v1',tables:{ops_shift_report_history:[a,b].map(x=>({service_date:x.date,shift:x.shift,revision:x.revision,report_data:x}))}}}});
  const files=actual.length?actual:[{name:'full-test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))}];const n=actual.length?58:2;
  await f.locator('[data-tab="history"]').click();await f.locator('#file').setInputFiles(files);await f.waitForFunction(n=>archiveRows.length===n&&!cloudBusy,n);
  assert.equal(await f.locator('[data-archive]').count(),n);
  const mismatch=JSON.parse(JSON.stringify(fixture));mismatch.owner_uid='other';
  await f.locator('#file').setInputFiles({name:'wrong-owner.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(mismatch))});await f.waitForFunction(()=>!cloudBusy&&document.getElementById('archiveNotice').textContent.includes('không thuộc'));
  await f.locator('#file').setInputFiles(files);await f.waitForFunction(()=>!cloudBusy&&document.getElementById('archiveNotice').textContent.includes('trùng'));
  assert.equal(await f.locator('[data-archive]').count(),n);
  await f.locator('[data-archive]').first().click();assert.ok(await f.locator('#reporter').isVisible());assert.equal(await f.evaluate(()=>archiveEdit),true);
  await f.locator('[data-tab="preview"]').click();await f.locator('#canonicalPreview').waitFor();await f.locator('[data-tab="editor"]').click();
  await f.locator('#reporter').fill('QA LOCAL EDIT');await f.locator('#save').click();await f.waitForFunction(n=>archiveRows.length===n+1&&!dirty&&!cloudBusy,n);
  assert.equal(await p.evaluate(()=>writes),0);
  await f.locator('#fastExport').click();await f.locator('#imageReady').waitFor();await f.waitForFunction(()=>!exportBusy);
  assert.equal(await f.evaluate(()=>!!preparedImage?.blob?.size),true);assert.equal(await p.evaluate(()=>writes),0);
  await p.reload();f=p.frames()[1];await f.locator('[data-tab="history"]').click();await f.waitForFunction(n=>archiveRows.length===n+1,n);
  assert.ok(await f.locator('#archiveView').innerText().then(x=>x.includes('QA LOCAL EDIT')));
  const legacy=await f.evaluate(()=>payload([archiveRows[0].report]));await f.locator('#file').setInputFiles({name:'v32.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(legacy))});await f.waitForFunction(()=>!cloudBusy&&document.getElementById('archiveNotice').textContent.includes('v32.json'));assert.equal(await f.evaluate(()=>archiveRows.length),n+1);
  assert.equal(await p.evaluate(()=>writes),0);assert.deepEqual(errors,[]);await ctx.close();
 }
 console.log('PASS isolated full/legacy backup import, dedup, all revisions, view, edit, PNG, reload, owner check; no cloud writes'+(actual.length?' (4 real files)':''));
}finally{if(browser)await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
