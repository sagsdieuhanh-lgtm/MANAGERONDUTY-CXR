'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path'),{chromium}=require('playwright-core');
const root=path.resolve(__dirname,'..');
const app=http.createServer((req,res)=>{const filename=new URL(req.url,'http://localhost').pathname;const p=path.resolve(root,'.'+filename);try{if(!p.startsWith(root+path.sep))throw Error('path');res.setHeader('Content-Type',{'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8'}[path.extname(p)]||'application/octet-stream');res.end(fs.readFileSync(p))}catch{res.writeHead(404);res.end('not found')}});
(async()=>{
 await new Promise(ok=>app.listen(0,'127.0.0.1',ok));
 const origin='http://127.0.0.1:'+app.address().port;
 const executablePath=process.env.CHROME_BIN||['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(fs.existsSync);let browser;
 try{
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
 for(const viewport of [{width:360,height:640},{width:1280,height:800}]){
 const mobile=viewport.width<500;
 const ctx=await browser.newContext({viewport,hasTouch:mobile,isMobile:mobile,permissions:['camera'],timezoneId:'Asia/Ho_Chi_Minh'});
 await ctx.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
 await ctx.addInitScript(()=>{
 const held='2026-12-22T18:15:00+07:00',old='2026-12-21T18:15:00+07:00',uid='mock-user';
 const devices=[{code:'DH01',available:true,holder_id:null},{code:'DH02',available:true,holder_id:uid,holder_shift:'PM',held_at:held}];
 const board=[{code:'DH01',held_at:null},{code:'DH02',name:'Tôi',shift:'PM',held_at:held},{code:'DH03',name:'Nhân viên ca tối',shift:'PM',held_at:held},{code:'DH04',name:'Nhân viên ca trước',shift:'PM',held_at:old},{code:'DH05',name:null,shift:'PM',held_at:held}];
 const result=data=>Promise.resolve({data,error:null});
 window.__qaCalls=[];
 window.supabase={createClient:()=>({
  auth:{getUser:()=>result({user:{id:uid,app_metadata:{}}}),onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})},
  from(t){return {select(){return this},eq(){return this},maybeSingle(){assertTable('ops_members',t);return result({active:true,unit:'DH',display_name:'Tôi'})},single(){assertTable('manager_radio_config',t);return result({enabled:true})},order(){assertTable('manager_radio_devices',t);return result(devices)}}},
  rpc(n,args){if(n==='manager_report_tiers_me')return result(window.__qaRadioTier?{'radio-custody':window.__qaRadioTier}:{});if(n==='manager_radio_can_sign')return result(true);if(n==='manager_radio_can_manage')return result(false);if(n==='manager_radio_board')return result(board);if(n==='manager_radio_pending_devices')return result(board.filter(x=>x.held_at).map(({code,held_at})=>({code,held_at})));if(n==='manager_radio_sign'){window.__qaCalls.push(args);return result({ok:true,signed_at:held})}throw Error(n)}
 })};function assertTable(want,got){if(want!==got)throw Error(got)}
 });
 const page=await ctx.newPage();page.clock.setFixedTime(new Date('2026-12-23T01:00:00+07:00'));
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin+'/radio/index.html');await page.locator('#work').waitFor({state:'visible'});
 assert.equal(await page.locator('html').getAttribute('data-radio-layout'),mobile?'mobile':'pc');
 assert.equal(await page.locator(mobile?'#more13 #manageTab':'#radioNav > #manageTab').count(),1);
 assert.equal(await page.locator('#freeCount').innerText(),'1');assert.equal(await page.locator('#heldCount').innerText(),'1');
 assert.equal(await page.locator('#pendingBox').getAttribute('open'),null);
 await page.locator('#pendingSummary').click();
 assert.equal(await page.locator('#pendingList .device').count(),3);
 assert.equal(await page.locator('#pendingList .device').filter({hasText:'ĐH02'}).count(),0);
 assert.equal(await page.locator('#pendingList .device').filter({hasText:'ĐH05'}).getByRole('button',{name:'Nhận tiếp'}).isDisabled(),true);
 const openReceive=async code=>page.locator('#pendingList .device').filter({hasText:code}).getByRole('button',{name:'Nhận tiếp'}).click();
 await openReceive('ĐH03');assert.equal(await page.locator('#submit').isDisabled(),true);
 assert.match(await page.locator('#receiveHolder').innerText(),/Nhân viên ca tối · Ca tối/);
 await page.locator('#shift').selectOption('PM');
 assert.match(await page.locator('#receiveHeading').innerText(),/CÙNG CA/);
 assert.equal(await page.locator('#receiveWarning').getAttribute('data-same-duty'),'true');
 assert.equal(await page.locator('#submit').isDisabled(),true);
 await page.locator('#receiveAck').check();assert.equal(await page.locator('#submit').isEnabled(),true);
 await page.locator('#shift').selectOption('AM');
 assert.equal(await page.locator('#receiveAck').isChecked(),false);
 assert.equal(await page.locator('#submit').isDisabled(),true);
 assert.equal(await page.locator('#receiveWarning').getAttribute('data-same-duty'),'false');
 await page.locator('#shift').selectOption('PM');await page.locator('#receiveAck').check();
 await page.evaluate(()=>{const c=document.createElement('canvas');c.width=640;c.height=480;const g=c.getContext('2d');g.fillStyle='#27ae60';g.fillRect(0,0,640,480);const stream=c.captureStream(10);Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async()=>stream});});
 await page.getByRole('button',{name:'Chụp ảnh trực tiếp'}).click();
 await page.locator('#camera[open]').waitFor();await page.waitForFunction(()=>document.querySelector('#video').videoWidth>0&&document.querySelector('#video').readyState>=2);
 await page.locator('#snap').click();await page.locator('#photo-old').waitFor({state:'visible'});
 const b=await page.locator('#submit').boundingBox(),ack=await page.locator('#receiveAckWrap').boundingBox();
 assert.ok(b.y+b.height<=viewport.height+1&&b.width<=viewport.width&&ack.y+ack.height<=b.y,'footer visible');
 await page.locator('#receiveAck').uncheck();
 // Even direct submit dispatch cannot bypass the checkbox.
 await page.locator('#signForm').evaluate(f=>f.dispatchEvent(new Event('submit',{cancelable:true})));
 assert.equal(await page.evaluate(()=>window.__qaCalls.length),0);
 await page.locator('#receiveAck').check();await page.locator('#submit').click();await page.locator('#done').waitFor({state:'visible'});
 const calls=await page.evaluate(()=>window.__qaCalls);
 assert.equal(calls.length,1);assert.equal(calls[0].p_code,'DH03');assert.equal(calls[0].p_shift,'PM');assert.match(calls[0].p_note,/^@R29\|.*\|Đã xác nhận nhận bàn giao trực tiếp\. Nhận tiếp cùng ca\./);
 await page.locator('#ack').click();await page.waitForFunction(()=>!document.querySelector('#refresh').disabled);
 await openReceive('ĐH04');await page.locator('#shift').selectOption('PM');assert.equal(await page.locator('#receiveWarning').getAttribute('data-same-duty'),'false');assert.equal(await page.locator('#submit').isDisabled(),true);await page.locator('#cancel').click();
 await page.locator('#devices .device').filter({hasText:'ĐH01'}).getByRole('button',{name:'Ký nhận'}).click();assert.equal(await page.locator('#receiveWarning').isVisible(),false);assert.equal(await page.locator('#receiveAckWrap').isVisible(),false);await page.locator('#cancel').click();
 await page.locator('#devices .device').filter({hasText:'ĐH02'}).getByRole('button',{name:'Ký trả'}).click();assert.equal(await page.locator('#receiveAckWrap').isVisible(),false);await page.locator('#cancel').click();
 // Downgrade during the same login; reload permissions without touching real DB.
 await page.evaluate(()=>{window.__qaRadioTier='view'});
 await page.locator('#refresh').click();
 await page.waitForFunction(()=>document.querySelector('#account').textContent.includes('CHỈ XEM')&&!document.querySelector('#refresh').disabled);
 assert.equal(await page.locator('#devices .device').count(),2);
 assert.equal(await page.locator('#devices button,#pendingList button').count(),0);
 assert.equal(await page.evaluate(()=>window.__qaCalls.length),1);
 assert.deepEqual(errors,[]);await ctx.close();
 }
 console.log('PASS V2.15 radio receiving warnings and photo flow on mobile and desktop (mocked backend)');
 }finally{if(browser)await browser.close();app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
