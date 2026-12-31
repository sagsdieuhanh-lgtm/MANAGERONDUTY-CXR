'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path'),{chromium}=require('playwright-core');
const root=path.resolve(__dirname,'..');
const app=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);try{if(!p.startsWith(root+path.sep))throw Error('path');res.setHeader('Content-Type',{'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8'}[path.extname(p)]||'application/octet-stream');res.end(fs.readFileSync(p))}catch{res.writeHead(404);res.end('not found')}});
(async()=>{
 await new Promise(ok=>app.listen(0,'127.0.0.1',ok));const origin='http://127.0.0.1:'+app.address().port;
 const executablePath=process.env.CHROME_BIN||['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(fs.existsSync);
 let browser;
 try{
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const viewport of [{width:360,height:640},{width:1280,height:800}]){
  const ctx=await browser.newContext({viewport,acceptDownloads:true,timezoneId:'Asia/Ho_Chi_Minh'});await ctx.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
  await ctx.addInitScript(()=>{
   const uid='mock-user',result=data=>Promise.resolve({data,error:null});
   const devices=Array.from({length:17},(_,i)=>({code:'DH'+String(i+1).padStart(2,'0'),available:true,holder_id:null}));
   const rows=Array.from({length:34},(_,i)=>({device:devices[i%17].code,duty_day:'2026-12-30',shift:i<17?'AM':'PM',actor_name:'Nguyễn Trọng Đạt',actor_id:uid,request_id:'id-'+i,signed_at:i<17?'2026-12-30T08:15:00+07:00':'2026-12-30T18:15:00+07:00',returned_by:'Nguyễn Trung Kiên',returned_at:i<17?'2026-12-30T18:15:00+07:00':'2026-12-31T08:15:00+07:00',return_id:'return-'+i,state:'PROXY',due_at:'2026-12-31T08:30:00+07:00'})).reverse();
   window.print=()=>{throw Error('Unexpected print dialog')};
   window.supabase={createClient:()=>({
    auth:{getUser:()=>result({user:{id:uid,app_metadata:{}}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
    from(t){const q={select(){return q},eq(){return q},gte(){return q},lte(){return q},lt(){return q},like(){return q},or(){return q},order(){return q},maybeSingle(){return result({active:true,unit:'DH',display_name:'Test'})},single(){return result(t==='manager_radio_config'?{enabled:true}:{photo:null,signature:null,new_photo:null})},range(a,b){return result((t==='manager_radio_ledger'?rows:[]).slice(a,b+1))},then(ok,bad){return result(t==='manager_radio_devices'?devices:[]).then(ok,bad)}};return q},
    rpc(n){if(n==='manager_radio_can_manage'||n==='manager_radio_can_sign')return result(true);return result([])}
   })};
  });
  const page=await ctx.newPage();page.clock.setFixedTime(new Date('2026-12-31T09:00:00+07:00'));const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin+'/radio/index.html');await page.locator('#work').waitFor({state:'visible'});await page.locator('#pdfTab').click();
  await page.locator('#from13').fill('2026-12-30');await page.locator('#to13').fill('2026-12-31');
  for(let i=0;i<2;i++){
   const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#options13 button[type=submit]').click()]);
   const bytes=fs.readFileSync(await download.path());assert.match(download.suggestedFilename(),/\.pdf$/);assert.equal(bytes.subarray(0,8).toString(),'%PDF-1.4');assert.match(bytes.toString('latin1'),/\/Count 1 \/Kids/);
   await page.locator('#book13 a').waitFor({state:'visible'});assert.match(await page.locator('#note13').innerText(),/1 trang/);
  }
  await page.locator('#traceTab').click();await page.locator('#reportPrint').waitFor({state:'visible'});
  await page.waitForFunction(()=>!document.querySelector('#reportPrint').disabled);
  const [trace]=await Promise.all([page.waitForEvent('download'),page.locator('#reportPrint').click()]);assert.match(trace.suggestedFilename(),/\.pdf$/);assert.equal(fs.readFileSync(await trace.path()).subarray(0,8).toString(),'%PDF-1.4');
  assert.deepEqual(errors,[]);await ctx.close();
 }
 console.log('PASS direct radio PDF download on desktop and mobile (mock backend), 34 paired rows on one page, repeated export and trace');
 }finally{if(browser)await browser.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

