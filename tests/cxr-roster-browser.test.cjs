'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('playwright-core');
(async()=>{const root=path.resolve(__dirname,'..'),bin=process.env.CHROME_BIN||['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/opt/google/chrome/chrome'].find(x=>fs.existsSync(x)),browser=await chromium.launch({executablePath:bin,args:['--no-sandbox']});
try{for(const [width,admin] of [[1366,true],[390,false]]){
const page=await browser.newPage({viewport:{width,height:844}});page.on('pageerror',e=>console.error('PAGE ERROR',e.message));await page.setContent('<div id="roster"></div>');await page.addScriptTag({path:path.join(root,'cxr-roster.js')});await page.evaluate(admin=>{const dates=Array.from({length:31},(_,i)=>'2026-12-'+String(i+1).padStart(2,'0')),values=dates.map((d,i)=>i===1?'F':i===2?'FC':i===3?'NT':'S');const group={dates,rows:[['TESTNV',values],['HÙNG ADMIN',values]]};const people={TESTNV:{quota:14,months:[0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0]}};window.rosterSnapshot={manager:admin,leaveAdmin:admin,rev:1,groups:[null,group],holidays:{},grants:{2026:{TESTNV:[14,3]}},leaveSources:{2026:{imported:'2026-12-19',people}}};window.CxrRoster.mount(document.querySelector('#roster'),{rpc:async()=>({data:structuredClone(window.rosterSnapshot)}),functions:{invoke:async()=>window.rosterDrive?{data:structuredClone(window.rosterDrive)}:{error:{message:'fixture offline'}}}})},admin);
await page.locator('#roster').locator('article').waitFor();assert.equal(await page.locator('.mr-person').count()>0,width<=850);assert.ok(await page.locator('#aiRoster').isVisible());assert.match(await page.locator('#aiRoster').innerText(),/AI PHÂN TÍCH & ĐỀ XUẤT/);assert.equal(await page.locator('#aiRoster button').count(),0);await page.locator('#date').fill('2026-12-19');await page.locator('#date').dispatchEvent('change');assert.ok((await page.locator('article').innerText()).includes('FC:'));assert.equal(await page.getByRole('button',{name:'Cập nhật phép Drive'}).count(),admin?1:0);assert.equal(await page.getByRole('button',{name:'Nhập Excel phép'}).count(),admin?1:0);
await page.getByRole('button',{name:'CÔNG & PHÉP',exact:true}).click();
assert.equal(await page.locator('.person').count(),1);assert.equal(await page.locator('#aiRoster').isVisible(),false);
const card=await page.locator('.person').innerText();
assert.ok(card.includes('TESTNV')&&!card.includes('HÙNG ADMIN'));
assert.match(card,/F còn\s*13/);assert.match(card,/FC còn\s*2/);
await page.locator('#prev').click();assert.equal(await page.locator('#actual').count(),admin?1:0);await page.locator('#next').click();
await page.locator('.person').click();await page.locator('#leaveDialog').waitFor({state:'visible'});assert.ok((await page.locator('#leaveDialog').innerText()).includes('2026-12'));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
assert.equal(await page.locator('#leaveDialog .leave-mobile').isVisible(),width<=600);
assert.equal(await page.locator('#leaveDialog .leave-desktop').isVisible(),width>600);
assert.ok(await page.locator('#leaveDialog').evaluate(d=>d.scrollWidth<=d.clientWidth+2));
if(width<=600){const card=page.locator('#leaveDialog .leave-month').filter({hasText:'2026-12'}).first();assert.match(await card.innerText(),/Đã nghỉ/);assert.match(await card.innerText(),/Ngày nghỉ/);assert.match(await card.innerText(),/Đối chiếu/);assert.ok(await page.locator('#leaveDialog .leave-month').evaluateAll(cards=>cards.every(c=>c.scrollWidth<=c.clientWidth+2)));await page.locator('#leaveDialog').evaluate(d=>d.scrollTop=d.scrollHeight);assert.ok(await page.getByRole('button',{name:'Đóng',exact:true}).evaluate(b=>b.getBoundingClientRect().top>=0&&b.getBoundingClientRect().bottom<=innerHeight));}
fs.mkdirSync(path.join(root,'tests/ui-artifacts'),{recursive:true});await page.screenshot({path:path.join(root,'tests/ui-artifacts','v18-leave-detail-'+width+'.png')});await page.getByRole('button',{name:'Đóng',exact:true}).click();await page.screenshot({path:path.join(root,'tests/ui-artifacts','v18-leave-'+width+'.png')});await page.getByRole('button',{name:'LỊCH LÀM',exact:true}).click();await page.getByText('Chưa đọc được lịch Google Drive.',{exact:false}).waitFor();assert.ok((await page.locator('article').innerText()).includes('FC:'));
await page.evaluate(()=>{window.rosterSnapshot.rev=2;window.rosterSnapshot.groups[1].rows.push(['TESTNEW',Array(31).fill('C')]);return document.querySelector('#roster').rosterRefresh()});
await page.locator(width<=850?'article .mr-person':'article tbody tr').filter({hasText:'TESTNEW'}).waitFor();
if(admin){
 await page.getByRole('button',{name:/Quỹ phép/}).click();await page.locator('#v0-0').fill('19');
 await page.evaluate(()=>{window.rosterSnapshot.rev=3;window.rosterSnapshot.groups[1].rows.push(['TESTLOCK',Array(31).fill('S')]);return document.querySelector('#roster').rosterRefresh()});
 assert.equal(await page.locator('#v0-0').inputValue(),'19');assert.equal(await page.locator(width<=850?'article .mr-person':'article tbody tr').filter({hasText:'TESTLOCK'}).count(),0);
 await page.getByRole('button',{name:'Đóng',exact:true}).click();await page.evaluate(()=>document.querySelector('#roster').rosterRefresh());await page.locator(width<=850?'article .mr-person':'article tbody tr').filter({hasText:'TESTLOCK'}).waitFor();
}
await page.evaluate(()=>{const g=window.rosterSnapshot.groups[1];window.rosterDrive={groups:[{dates:g.dates,rows:[['TESTCB',Array(31).fill('S')]]},{...g,rows:[...g.rows,['TESTLIVE',Array(31).fill('C')]]}],checked_at:'2026-12-27T01:30:00Z',warnings:[]};return document.querySelector('#roster').rosterRefresh()});
await page.locator(width<=850?'article .mr-person':'article tbody tr').filter({hasText:'TESTLIVE'}).waitFor();assert.match(await page.locator('#stamp').innerText(),/Drive · đã đọc lúc/);
await page.evaluate(()=>{window.rosterDrive=null;return document.querySelector('#roster').rosterRefresh()});
assert.match(await page.locator('#stamp').innerText(),/lịch lưu tạm/);assert.match(await page.locator('#aiRoster').innerText(),/lưu tạm/);assert.match(await page.locator('#msg').innerText(),/lịch Drive lưu tạm/);
assert.equal(await page.locator(width<=850?'article .mr-person':'article tbody tr').filter({hasText:'TESTLIVE'}).count(),1);
await page.close();
}console.log('PASS roster leave UI PC/mobile, details, separate F/FC and admin actions');}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});

