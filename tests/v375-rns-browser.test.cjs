'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright-core');
const root=path.resolve(__dirname,'..'),cmd=process.env.CHROME_BIN||['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/opt/google/chrome/chrome'].find(x=>fs.existsSync(x));
const fixture='<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/rns/native.css"><div id="managerRnsNative"></div><script>window.SagsManagerRnsSession=async()=>({access_token:"fixture-token",userId:"fixture-user"});</script><script type="module">import {mount} from "/rns/native.js";mount(document.getElementById("managerRnsNative"),"fixture-user");</script>';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png'};
const server=http.createServer((req,res)=>{try{const u=new URL(req.url,'http://localhost');if(u.pathname==='/fixture.html'){res.writeHead(200,{'Content-Type':mime['.html']});return res.end(fixture)}const p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+path.sep)||!fs.statSync(p).isFile())throw Error('missing');res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(res)}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;try{browser=await chromium.launch({executablePath:cmd,headless:true,args:['--no-sandbox']});const c=await browser.newContext();let active=true,role='viewer',calls=[];await c.route('https://ivixjhwghprfxdtaupxc.supabase.co/**',async r=>{const q=r.request(),url=new URL(q.url());if(q.method()==='OPTIONS'){return r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-headers':'authorization, apikey, content-type'}})}calls.push(url.pathname);assert.equal(q.headers().authorization,'Bearer fixture-token');let body=[];if(url.pathname==='/auth/v1/user')body={id:'fixture-user',email:'qa@example.invalid',app_metadata:{}};else if(url.pathname==='/rest/v1/sags_docs_members')body=[{user_id:'fixture-user',role,active}];else if(url.pathname==='/rest/v1/sags_docs_documents')body=[{drive_file_id:'a1',title:'Quy trình phục vụ Vietjet',group_code:'VJ',folder_year:'2026',document_number:'WI-01',mime_type:'application/pdf',drive_url:'https://drive.google.com/file/d/a1/view'},{drive_file_id:'a2',title:'Hướng dẫn xe giao ca',group_code:'SAGS',folder_year:'2025',mime_type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',drive_url:'https://drive.google.com/file/d/a2/view'}];else if(url.pathname==='/rest/v1/sags_docs_attachments')body=[];else if(url.pathname.includes('/functions/'))body={connected:true,configured:true};await r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(body)})});const p=await c.newPage(),origin='http://127.0.0.1:'+server.address().port;await p.goto(origin+'/fixture.html');const panel=p.locator('#managerRnsNative');
await panel.locator('.library-document').first().waitFor();
assert.equal(await panel.locator('.library-document').count(),2);
assert.equal(await panel.locator('iframe').count(),0);
assert.equal(await panel.getByRole('button',{name:'READ & SIGN',exact:true}).count(),0);
assert.equal(await panel.getByRole('heading',{name:'Giao văn bản READ & SIGN',exact:true}).count(),0);
assert.equal(await panel.getByRole('link',{name:'Mở văn bản: Quy trình phục vụ Vietjet'}).getAttribute('href'),'https://drive.google.com/file/d/a1/view');
await panel.locator('#query').fill('quy trinh vietjet');assert.equal(await panel.locator('.library-document').count(),1);
await panel.getByRole('button',{name:'Chi tiết: Quy trình phục vụ Vietjet'}).click();await panel.locator('#doc-detail h2').first().waitFor();
await panel.getByRole('button',{name:'Xóa bộ lọc'}).click();assert.equal(await panel.locator('.library-document').count(),2);
await panel.locator('#format').selectOption('excel');assert.equal(await panel.locator('.library-document').count(),1);
assert.ok(calls.includes('/rest/v1/sags_docs_members'));assert.ok(!calls.some(x=>x.includes('/auth/v1/token')||x.includes('readsign')));
role='admin';await p.reload();await panel.getByText('Quản lý nguồn văn bản · ADMIN',{exact:true}).waitFor();
for(const width of [390,320]){await p.setViewportSize({width,height:844});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2));assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.library-actions .btn')].every(x=>x.getBoundingClientRect().height>=43)));}
active=false;await p.reload();await panel.getByText('Tài khoản chưa được ADMIN cấp quyền tra cứu văn bản.',{exact:true}).waitFor();assert.equal(await panel.locator('#query').count(),0);
for(const width of [360,1280]){
 const ui=await browser.newPage({viewport:{width,height:740}});
 ui.setDefaultTimeout(4500);
 await ui.setContent('<div id="rnsSharedList"></div><div id="rosterAccess"></div>');
 await ui.evaluate(w=>{
   document.documentElement.dataset.managerTheme=w===360?'dark':'light';
   window.unit='ADMIN';window.confirm=()=>true;
   const user={id:'u',display_name:'Nguyễn Văn An',email:'user@example.com',radar_unit:'KTS',radar_active:true};
   window.sb={functions:{invoke:async(_,{body})=>{
     if(body.action==='set_app_access'){
       window.saved=body;user.report_permissions=body.report_permissions;user.rns_active=body.rns_active;
     }
     return {data:{success:true,users:[user]}};
   }},rpc:async()=>({data:[{user_id:'u'}]})};
 },width);
 for(const file of ['rns-admin.css','manager-theme.css'])await ui.addStyleTag({path:path.join(root,file)});
 for(const file of ['v406-report-permissions.js','cxr-roster.js'])await ui.addScriptTag({path:path.join(root,file)});
 await ui.addScriptTag({content:fs.readFileSync(path.join(root,'rns-admin.js'),'utf8').replace('window.RnsRadarAdmin={','window.RnsRadarAdmin={openSharedAccess,')});
 await ui.evaluate(async()=>{await RnsRadarAdmin.loadShared();RnsRadarAdmin.openSharedAccess('u')});
 assert.match(await ui.innerText('#paCount'),/3\/7/);
 await ui.click('#paToggle');
 assert.match(await ui.innerText('#paCount'),/7\/7/);
 assert.ok(await ui.locator('.paBody').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
 await ui.click('#sharedRnsCheck');await ui.selectOption('#sharedRnsRole','editor');
 await ui.click('#sharedAccessSave');
 await ui.waitForFunction(()=>window.saved?.rns_role==='editor'&&window.saved.report_permissions.length===7);
 await ui.keyboard.press('Escape');await ui.locator('dialog').waitFor({state:'hidden'});
 await ui.evaluate(()=>CxrRoster.admin(document.querySelector('#rosterAccess'),{rpc:async(_,o)=>({data:[{uid:'1',name:'Đức',unit:'DH',enabled:!!o.payload.enabled}]})}));
 await ui.click('#rosterAccess summary');await ui.fill('input[type=search]','duc');
 await ui.evaluate(()=>{window.confirm=()=>false});await ui.click('.staffList button');
 assert.equal(await ui.getAttribute('.staffList button','aria-pressed'),'false');
 await ui.evaluate(()=>{window.confirm=()=>true});await ui.click('.staffList button');
 await ui.locator('.staffList button[aria-pressed=true]').waitFor();
 await ui.close();
}
console.log('PASS document-only search, filters, direct open, detail, mobile, admin and denied access');
}finally{if(browser)await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
