'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
const cmd=process.env.CHROME_BIN||['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/opt/google/chrome/chrome'].find(x=>fs.existsSync(x));
const html=fs.readFileSync('bao-cao-nhanh-ca-truc.html'),theme=fs.readFileSync('manager-theme.css');
const server=http.createServer((req,res)=>{if(req.url.startsWith('/manager-theme.css')){res.writeHead(200,{'Content-Type':'text/css'});res.end(theme);return}if(req.url!=='/bao-cao-nhanh-ca-truc.html'){res.writeHead(404);res.end();return}res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(html)});
(async()=>{await new Promise(ok=>server.listen(0,'127.0.0.1',ok));let browser;
try{browser=await chromium.launch({executablePath:cmd,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:640}]){
 const ctx=await browser.newContext({viewport,acceptDownloads:true,locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh'});
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(String(e)));
 await p.goto('http://127.0.0.1:'+server.address().port+'/bao-cao-nhanh-ca-truc.html');
 assert.ok((await p.locator('header').innerText()).includes('V1.8'));
 await p.evaluate(()=>{let r=blank();r.date='2026-12-09';r.reporter='QA - DỮ LIỆU MÔ PHỎNG';load(r)});
 assert.equal(await p.evaluate(()=>current.items.filter(x=>x.status).length+current.criteria.filter(x=>x.result).length),0,'No automatic positive confirmation');
 await p.locator('[data-fast-kind="item"][data-fast-index="1"] .fast-option.exception').click();
 await p.locator('#n1').fill('QA: tình huống mô phỏng');
 await p.locator('[data-fast-kind="criterion"][data-fast-index="0"] .fast-option.exception').click();
 await p.locator('#r0').fill('QA: nhận xét mô phỏng');
 await p.locator('[data-fast-kind="criterion"][data-fast-index="1"] [data-fast-note-toggle]').click();
 await p.locator('#r1').fill('QA: phải xác nhận riêng');
 p.once('dialog',d=>d.dismiss());await p.locator('#confirmAllRemaining').click();
 assert.equal(await p.evaluate(()=>current.criteria.filter(x=>x.result).length),1,'Cancel must preserve pending');
 p.once('dialog',d=>d.accept());await p.locator('#confirmAllRemaining').click();
 const result=await p.evaluate(()=>({items:current.items.map(x=>x.status),criteria:current.criteria.map(x=>x.result),errors:validate(current),remarks:current.criteria.map(x=>x.remark)}));
 assert.equal(result.items[1],'Có chuyến delayed');assert.equal(result.criteria[0],'Không phù hợp');
 assert.equal(result.criteria[1],'');assert.equal(result.remarks[1],'QA: phải xác nhận riêng');assert.ok(result.errors.length);
 await p.locator('[data-fast-kind="criterion"][data-fast-index="1"] .fast-option:not(.exception)').click();
 assert.equal(await p.evaluate(()=>validate(current).length),0);
 assert.equal(await p.evaluate(()=>conclusion(current).status),'Không phù hợp');assert.ok(!(await p.locator('#item8detail').innerText()).toUpperCase().includes('RÚT KINH NGHIỆM'));assert.equal(await p.evaluate(()=>reportGroups(current,true)[1].headers[3]),'NHẬN XÉT');
 assert.ok(await p.locator('#editor').isVisible());assert.ok(await p.locator('#forecast').isVisible());
 assert.equal(await p.locator('[data-tab="forecast"]').count(),0);assert.equal(await p.locator('#pdfFile').count(),0);
 assert.equal(await p.locator('#v409ShiftExport').count(),0,'No duplicated export toolbar');assert.ok(await p.locator('#pngFull').isVisible());
 for(const theme of ['light','dark']){await p.evaluate(t=>document.documentElement.dataset.managerTheme=t,theme);assert.equal(await p.locator('[data-fast-kind="item"][data-fast-index="1"] .fast-option.exception').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(167, 46, 56)');assert.equal(await p.locator('[data-fast-kind="item"][data-fast-index="0"] .fast-option:not(.exception)').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(8, 115, 69)');assert.equal(await p.locator('[data-fast-kind="item"][data-fast-index="0"] .fast-option.exception').getAttribute('aria-pressed'),'false')}

 const repeat=await p.evaluate(async()=>{const a=await reportPNG(current,false,true),b=await reportPNG(current,false,true);return {same:a.canvas.toDataURL()===b.canvas.toDataURL(),rows:a.rowEnds.length,width:a.canvas.width}});assert.deepEqual(repeat,{same:true,rows:9,width:1440});
 assert.equal(await p.locator('#fastWord,#word,#csv').count(),0);
 assert.ok(await p.locator('#n1').isVisible());assert.ok(!(await p.locator('#n0').isVisible()));
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+3),'Mobile layout must not overflow horizontally');
 await p.evaluate(()=>{let r=blank();r.date='2026-12-09';r.reporter='QA - DỮ LIỆU MÔ PHỎNG';load(r)});p.once('dialog',d=>d.dismiss());await p.locator('#fastExport').click();assert.equal(await p.evaluate(()=>remainingFor('all').length),18);assert.ok(!(await p.locator('#imageReady').isVisible()));
 for(const full of [false,true]){
 const target=full?'#pngFull':'#fastExport';
 if(!full){p.once('dialog',d=>d.accept())}else{assert.ok(await p.locator('#editor').isVisible(),'Direct full export without switching tabs');}
 await p.locator(target).click();
 await p.locator('#imageReady').waitFor({state:'visible'});
 await p.waitForFunction(full=>!exportBusy&&document.getElementById('imagePreview').naturalWidth===1440&&document.getElementById('imageDownload').download.includes(full?'_DAY_DU_':'_NHANH_'),full);
 const download=await Promise.all([p.waitForEvent('download',{timeout:15000}),p.locator('#imageDownload').click()]).then(x=>x[0]);
 const name=download.suggestedFilename();assert.ok(name.endsWith('.png'));assert.ok(name.includes(full?'_DAY_DU_':'_NHANH_'));
 const bytes=fs.readFileSync(await download.path());assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.ok(bytes.length>1000);if(full){await p.locator('[data-tab="preview"]').click();await p.locator('#previewFull').click();await p.locator('#canonicalPreview').waitFor();assert.equal(await p.evaluate(async()=>{const c=document.getElementById('canonicalPreview'),img=document.getElementById('imagePreview');await img.decode();const copy=document.createElement('canvas');copy.width=img.naturalWidth;copy.height=img.naturalHeight;copy.getContext('2d').drawImage(img,0,0);return c.toDataURL()===copy.toDataURL()}),true,'Preview and exported full PNG pixels must match');}
 await p.waitForFunction(()=>!exportBusy);
 }
 assert.deepEqual(errors,[]);
 await ctx.close();
 }
 console.log('V1.4 actual Chromium PNG-only download and exact preview: desktop and mobile PASS');
}finally{if(browser)await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});

