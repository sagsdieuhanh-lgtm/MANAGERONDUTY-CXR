'use strict';
/* V3.39: Actual Chromium smoke test. Runs against a local static copy of the
   Pages deployment; external Supabase requests are disabled and no account
   or operational data is accessed. */
const assert=require('node:assert/strict');
const http=require('node:http');
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
 '.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png'};
function server(){
 return http.createServer((req,res)=>{
   let target;
   try{
     const url=new URL(req.url,'http://localhost');
     target=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
     if(!target.startsWith(root+path.sep)||!fs.statSync(target).isFile())throw Error('not a file');
     res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream',
       'Cache-Control':'no-store'});
     fs.createReadStream(target).pipe(res);
   }catch(e){res.writeHead(404);res.end('Not found');}
 });
}
const cmd=process.env.CHROME_BIN||[
 '/usr/bin/google-chrome','/usr/bin/google-chrome-stable',
 '/usr/bin/chromium','/opt/google/chrome/chrome'
].find(f=>fs.existsSync(f));
if(!cmd)throw Error('Chromium/Chrome missing on runner; browser QA cannot be skipped');
const dir=path.join(root,'tests','ui-artifacts');fs.mkdirSync(dir,{recursive:true});
(async()=>{
 const app=server();await new Promise(ok=>app.listen(0,'127.0.0.1',ok));
 const port=app.address().port;
 let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:cmd,
    args:['--no-sandbox','--disable-dev-shm-usage']});
  const failures=[],results=[];
  await require('./cxr-roster-browser.cjs')(browser,dir);
  for(const [label,width,height] of [['largeDesktop',2560,1440],['desktop',1440,900],['tablet',768,1024],['phone',390,844],['smallphone',320,640]]){
   const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,
     locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh',reducedMotion:'reduce'});
   await context.addInitScript(()=>{
     const RealDate=Date;
     class QAClock extends RealDate{static now(){return RealDate.parse('2026-12-10T02:00:00Z')}}
     window.Date=QAClock;
   });
   await context.route('**/cdn.jsdelivr.net/**',r=>r.fulfill({
     status:200,contentType:'text/javascript',body:'window.supabase=undefined;'}));
   await context.route('**/supabase.co/**',r=>r.abort());
   // Simulate a failed first SDK request and local retry; recover using the identical bundled fallback.
   let sdkBlocked=0;
   if(label==='tablet')await context.route('**/vendor/supabase.js?**',r=>{sdkBlocked++;return r.fulfill({status:404,body:'Not found'});});
   const page=await context.newPage(),runtimeErrors=[];
   page.on('pageerror',e=>runtimeErrors.push(String(e)));
   const origin='http://127.0.0.1:'+port;
   // Real app: login with no external authentication or data connections.
   await page.goto(origin+'/index.html',{waitUntil:'load',timeout:25000});
   await page.waitForFunction(()=>typeof window.supabase?.createClient==='function'&&typeof sb!=='undefined'&&!!sb,{},{timeout:20000});
   if(label==='tablet')assert.ok(sdkBlocked>=2,'Primary SDK and retry must fail before bundled fallback succeeds');
   await page.waitForTimeout(180);
   if(label==='desktop'){
    const png=await page.evaluate(async()=>{
      const logo=new Image();logo.src='./assets/logo-sags.png';await logo.decode();
      const api=window.SagsShuttleExport._test,rows=api.normalize([],[],'2027-01-28');
      const art=await api.loadPremiumArt();if(!art?.header?.naturalWidth||!art?.footer?.naturalWidth)throw Error('Missing approved Tet artwork');
      const canvas=api.draw({date:'2027-01-28',rows},logo,'tet2027',art);
      const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG failed')),'image/png'));
      if(blob.type!=='image/png')throw Error('Unexpected image type');
      const url=URL.createObjectURL(blob);try{const image=new Image();image.src=url;await image.decode();return {w:image.naturalWidth,h:image.naturalHeight,size:blob.size,bytes:Array.from(new Uint8Array(await blob.arrayBuffer()))};}finally{URL.revokeObjectURL(url);}
    });
    assert.equal(png.w,1300);assert.ok(png.h>=915&&png.size>1000);assert.equal(Buffer.from(png.bytes.slice(0,8)).toString('hex'),'89504e470d0a1a0a');
    fs.writeFileSync(path.join(dir,'premium-shuttle-sample.png'),Buffer.from(png.bytes));
   }
   const real=await page.evaluate(()=>{
     const card=document.getElementById('authpanel').getBoundingClientRect();
     const head=document.querySelector('body>header');
     const width=window.innerWidth;
     return {
       season:document.documentElement.getAttribute('data-sags-season'),
       headerHidden:head&&getComputedStyle(head).display==='none',
       card:{x:card.x,y:card.y,right:card.right,bottom:card.bottom,width:card.width,height:card.height},
       htmlWidth:document.documentElement.scrollWidth,
       extraGreeting:document.querySelectorAll('.sags-festive-banner,.sags-festive-login-greet').length,
       loginBrand:document.querySelectorAll('#authpanel .manager-login-brand').length,
       uiScripts:!!window.SagsFestiveThemeV337,logoLoaded:document.querySelector('#authpanel .manager-login-brand img')?.naturalWidth>0,
       hasAuthInputs:!!document.getElementById('email')&&!!document.getElementById('password'),
       sdkLoaded:!!window.supabase?.createClient,
       loginStatus:(document.getElementById('authErr')?.textContent||'').trim(),
       loginBackdrop:getComputedStyle(document.querySelector('main.layout')).backgroundImage,
       emailStyle:{size:getComputedStyle(document.getElementById('email')).fontSize,color:getComputedStyle(document.getElementById('email')).webkitTextFillColor,bg:getComputedStyle(document.getElementById('email')).backgroundColor},
       passwordStyle:{size:getComputedStyle(document.getElementById('password')).fontSize,color:getComputedStyle(document.getElementById('password')).webkitTextFillColor}
     };
   });
   const problems=[];
   if(parseFloat(real.emailStyle.size)<18||real.emailStyle.color!=='rgb(21, 50, 75)'||real.emailStyle.bg!=='rgb(255, 255, 255)'||parseFloat(real.passwordStyle.size)<18||real.passwordStyle.color!=='rgb(21, 50, 75)')problems.push('Login input contrast or font regression: '+JSON.stringify(real.emailStyle));
   if(real.season!==null)problems.push('Main season missing: '+real.season);
   if(!real.headerHidden)problems.push('Header visible on login');
   if(real.extraGreeting!==0)problems.push('Duplicate greeting nodes '+real.extraGreeting);
   if(real.loginBrand!==1||!real.logoLoaded)problems.push('Original SAGS login brand not loaded');
   if(real.uiScripts||!real.hasAuthInputs)problems.push('Login core scripts or controls missing');
   if(!real.sdkLoaded)problems.push('Locally bundled Supabase auth library not loaded');
   if(/Không (kết nối|tải) được thư viện/.test(real.loginStatus))
    problems.push('Auth library load error visible: '+real.loginStatus);
   if(real.card.width<220||real.card.x<0||real.card.right>width+3)
    problems.push('Login card extends beyond viewport: '+JSON.stringify(real.card));
   if(real.htmlWidth>width+3)problems.push('Horizontal overflow: '+real.htmlWidth+' / '+width);
   // Login field geometry and actual theme switching, with no Auth/network traffic.
   {
     const a=await page.evaluate(()=>{
       const card=document.getElementById('authpanel'),email=document.getElementById('email'),pw=document.getElementById('password'),eye=document.getElementById('managerPasswordToggle'),btn=document.getElementById('signin');
       const r=n=>n.getBoundingClientRect(),c=r(card),e=r(email),p=r(pw),t=r(eye);
       return {glass:getComputedStyle(card).backgroundColor,blur:getComputedStyle(card).backdropFilter,fg:getComputedStyle(email).color,paddingLeft:parseFloat(getComputedStyle(email).paddingLeft),paddingRight:parseFloat(getComputedStyle(pw).paddingRight),fieldWidth:e.width,pwWidth:p.width,buttonWidth:r(btn).width,eyeInside:t.left>=p.left&&t.right<=p.right+1,overflow:document.documentElement.scrollWidth-innerWidth,inside:e.left>=c.left&&e.right<=c.right+1};
     });
     if(!a.glass.startsWith('rgba(')||!a.blur.includes('blur(')||a.fg!=='rgb(21, 50, 75)'||a.paddingLeft<42||a.paddingRight<46||!a.eyeInside||!a.inside||a.overflow>3||Math.abs(a.fieldWidth-a.pwWidth)>2||Math.abs(a.fieldWidth-a.buttonWidth)>2)problems.push('Login field geometry/theme '+JSON.stringify(a));
   }
   await page.locator('#managerPasswordToggle').click();assert.equal(await page.locator('#password').getAttribute('type'),'text');await page.locator('#managerPasswordToggle').click();assert.equal(await page.locator('#password').getAttribute('type'),'password');
   assert.equal(await page.locator('#managerCopyright').innerText(),'Copyright by Nguyễn Trung Kiên');assert.ok(await page.locator('#managerCopyright').isVisible());await page.screenshot({path:path.join(dir,label+'-login.png'),fullPage:true});
   // Exercise the ACTUAL workspace mount using only a synthetic in-memory
   // identity. Network reads are blocked. This does not sign in or write data.
   let simulated;
   try{
     simulated=await page.evaluate(async()=>{
       me={id:'synthetic-ui-test',email:'qa@example.invalid',app_metadata:{},user_metadata:{}};
       managerMemberIdentity={userId:me.id,fullName:'Nguyễn Văn Test'};
       unit='ADMIN';managerReportPermissions=window.SagsReportPermissionsV406.all.slice();
       // This fixture supplies a real successful empty tier response, not a
       // network error interpreted as legacy permission.
       const baseRpc=sb.rpc.bind(sb);
       const tierSnapshot=()=>({unit,permissions:window.SagsReportPermissionsV406.effective(unit,managerReportPermissions),caps:{},can_cbtt:false});
       window.__qaTierSnapshot=tierSnapshot;
       sb.rpc=(name,...args)=>name==='manager_report_tiers_me'?Promise.resolve({data:{},error:null}):name==='manager_permission_snapshot_v407'?Promise.resolve({data:tierSnapshot(),error:null}):baseRpc(name,...args);
       document.getElementById('sessionLabel').textContent='QA UI – ADMIN';
       document.getElementById('signout').classList.remove('hidden');
       window.SagsManagerPasskey?.show();
       document.getElementById('authpanel').classList.add('hidden');
       document.getElementById('app').classList.remove('hidden');
       const legacyBefore=[...document.querySelectorAll('#managerCompat > *')].filter(x=>x.getClientRects().length).length;
       const ok=window.SagsWorkspaceV300?.mount();
       if(window.SagsWorkspaceV300.ereportContext()?.accountFullName!=='Nguyễn Văn Test')throw Error('EREPORT did not use ops_members full name');
       switchTab('radar');
       const legacyAfter=[...document.querySelectorAll('#managerCompat > *')].filter(x=>x.getClientRects().length).length;
       const outer=document.querySelector('main.layout');
       const shell=document.querySelector('#v300Root .v300-shell');
       const hero=document.querySelector('#v300Root .sags-premium-hero');
       const bounds=x=>{const r=x?.getBoundingClientRect();return r?{left:r.left,right:r.right,width:r.width,height:r.height}:null};
       return {
         navFont:getComputedStyle(document.querySelector('#v300Nav button strong')).fontSize,dayFont:getComputedStyle(document.getElementById('day')).fontSize,
         mounted:ok,legacyBefore,legacyAfter,oldShell:!!document.getElementById('v220Nav')||!!document.getElementById('v220Hub'),bodyReady:document.body.classList.contains('v300-ready'),
         outer:bounds(outer),shell:bounds(shell),
         winWidth:window.innerWidth,docWidth:document.documentElement.scrollWidth,
         heroImage:hero?getComputedStyle(hero).backgroundImage:'',
         heroVisible:hero?getComputedStyle(hero).display!=='none':false,
         heroOldBrand:hero?.querySelector('small')?getComputedStyle(hero.querySelector('small')).display:'none',
         headlineRepeat:hero?.querySelector('h2 span')?getComputedStyle(hero.querySelector('h2 span')).display:'none'
       };
     });
     if(parseFloat(simulated.navFont)<16||parseFloat(simulated.dayFont)<17)problems.push('Workspace navigation/date fonts too small');
     if(simulated.legacyBefore||simulated.legacyAfter||simulated.oldShell)problems.push('Legacy UI leaked into authenticated view');
     if(!simulated.mounted||!simulated.bodyReady)problems.push('Production workspace mount did not enter authenticated layout');
     if(!simulated.shell||Math.abs(simulated.shell.width-width)>3)
       problems.push('Actual authenticated workspace not full width: '+JSON.stringify(simulated.shell));
     if(!simulated.outer||Math.abs(simulated.outer.width-width)>3)
       problems.push('Application outer layout still constrained by 1680px cap: '+JSON.stringify(simulated.outer));
     if(simulated.docWidth>width+3)problems.push('Authenticated workspace horizontally overflows: '+simulated.docWidth);
     if(simulated.heroVisible)problems.push('Decorative hero must not take space on dashboard');assert.equal(await page.locator('#v300Root .sags-premium-hero,#v300Root .v300-kicker').count(),0,'No legacy promotional banner or duplicated kicker in actual shell');
     assert.ok(await page.locator('#managerCopyright').isVisible(),'Copyright visible on home');if(label==='desktop')assert.equal(await page.locator('#managerCopyright').evaluate(e=>getComputedStyle(e).position),'static','Dashboard credit never overlays content on PC');assert.equal(await page.locator('.v407-module').count(),12,'ADMIN sees twelve available modules including night report');
     assert.equal(await page.locator('.v407-module small, #v300Nav button small, #v300Subheading').count(),0,'Navigation shows action names without captions');
     assert.equal(await page.locator('html').getAttribute('data-manager-theme'),'dark');
     assert.equal(await page.locator('#managerThemeToggle').count(),0);
     await page.evaluate(async()=>{
       const box=document.createElement('div');box.className='manager-rns';box.id='rnsProbe';document.querySelector('#v300Page').prepend(box);
       const lib=await import('/rns/library.js');await lib.default({shell:()=>box,el:id=>box.querySelector('#'+id),esc:x=>String(x||''),normal:x=>String(x||'').toLowerCase(),fmt:String,safeUrl:String,admin:()=>false,note:String,rest:async t=>t==='sags_docs_documents'?[{title:'Quy trình phục vụ chuyến bay và an toàn sân đỗ CXR 2026',drive_file_id:'test',drive_url:'https://example.org',group_code:'CXR',folder_year:'2026',mime_type:'application/pdf'}]:[]});
     });
     for(const theme of ['light','dark']){
      await page.evaluate(t=>document.documentElement.dataset.managerTheme=t,theme);await page.waitForTimeout(350);
      await page.locator('#rnsProbe #query').fill('cxr');await page.locator('#rnsProbe #clear-filters').click();
      const bad=await page.locator('#rnsProbe').evaluate(box=>{
       const lum=c=>c.match(/[\d.]+/g).slice(0,3).reduce((a,v,i)=>{v/=255;return a+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)},0);
       const results=[];for(const node of box.querySelectorAll('h2,label,.library-document-info strong,small,.library-actions .btn,input,select')){
        if(!node.offsetWidth)continue;let bg=node;while(bg&&getComputedStyle(bg).backgroundColor==='rgba(0, 0, 0, 0)')bg=bg.parentElement;
        const a=lum(getComputedStyle(node).webkitTextFillColor),b=lum(getComputedStyle(bg).backgroundColor);if((Math.max(a,b)+.05)/(Math.min(a,b)+.05)<4.5||node.getBoundingClientRect().right>innerWidth+1)results.push(node.outerHTML.slice(0,65))
       }return results
      });assert.deepEqual(bad,[],'RNS '+theme+' '+width+' '+JSON.stringify(bad));
     }
     await page.locator('#rnsProbe [data-document]').click();await page.locator('#rnsProbe #at-count').waitFor({state:'attached',timeout:3000});await page.evaluate(()=>{document.querySelector('#rnsProbe').remove();window.scrollTo(0,0)});console.log('PASS RNS contrast '+width);
     const glass=await page.locator('.v407-module').first().evaluate(button=>{
       const style=getComputedStyle(button);
       return {image:style.backgroundImage,fill:style.backgroundColor,blur:style.backdropFilter,shadow:style.boxShadow};
     });
     assert.ok(glass.image.includes('gradient')&&glass.fill.startsWith('rgba(')&&glass.blur.includes('blur(')&&glass.shadow!=='none',JSON.stringify(glass));
     assert.equal(await page.locator('#managerAccountDialog').isVisible(),false,'Account actions stay closed');
     assert.equal(await page.locator('#signout').isVisible(),false,'Logout does not occupy header');
     assert.equal(await page.locator('#managerSecurity').isVisible(),false,'Passkey does not occupy header');
     await page.locator('#managerAccountOpen').click();assert.ok(await page.locator('#managerAccountDialog').isVisible());assert.ok(await page.locator('#signout').isVisible());assert.ok(await page.locator('#managerSecurity').isVisible());await page.locator('#managerAccountClose').click();
     await page.locator('#managerAccountOpen').click();
     const appearance=page.locator('#sapphireAppearance');
     await appearance.click();
     assert.equal(await page.locator('html').getAttribute('data-manager-theme'),'light');
     await appearance.click();
     assert.equal(await page.locator('html').getAttribute('data-manager-theme'),'dark');
     await page.locator('#managerAccountClose').click();
     assert.ok(await page.locator('.v407-welcome').evaluate(async el=>{
       const img=new Image();
       img.src='./assets/holiday/cxr-sapphire.webp';
       await img.decode();
       return img.naturalWidth>0 && getComputedStyle(el).backgroundImage.includes('cxr-sapphire.webp');
     }),'Sapphire station artwork loads');
     if(width<=767){const m=await page.evaluate(()=>({h:document.querySelector('body>header').getBoundingClientRect().height,home:document.querySelector('.v407-module').getBoundingClientRect().top,bar:getComputedStyle(document.querySelector('.v407-bottom-nav')).position}));assert.ok(m.h<=76&&m.home<245&&m.bar==='fixed','Compact mobile shell '+JSON.stringify(m));const glass=await page.evaluate(()=>{const n=document.querySelector('.v407-bottom-nav'),r=n.getBoundingClientRect(),s=getComputedStyle(n),b=[...n.querySelectorAll('button')].map(x=>({r:x.getBoundingClientRect(),s:getComputedStyle(x)})),cards=[...document.querySelectorAll('.v407-module')].map(x=>Math.round(x.getBoundingClientRect().height));return {inset:r.left>=9&&r.right<=innerWidth-9&&r.bottom<=innerHeight-7,barHeight:r.height,radius:parseFloat(s.borderRadius),buttons:b.every(x=>x.r.height>=44&&x.r.height<=48&&x.s.fontSize==='11px'&&x.s.borderRadius==='15px'),equal:Math.max(...b.map(x=>x.r.width))-Math.min(...b.map(x=>x.r.width))<1,cardHeights:new Set(cards).size}});assert.ok(glass.inset&&glass.barHeight<=58&&glass.radius>=20&&glass.buttons&&glass.equal&&glass.cardHeights===1,'V5.81 compact floating nav and equal home cards '+JSON.stringify(glass));}
     assert.equal(await page.locator('#v300Root .v300-logo img').count(),0,'Sidebar must not duplicate logo');
     // Test the production screen in both theme states, not only the preview fixture.
     {
       const check=await page.evaluate(()=>{
         const color=v=>(v.match(/[\d.]+/g)||[]).slice(0,3).map(Number);
         const lum=arr=>arr.map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
         const ratio=(fg,bg)=>{const a=lum(color(fg)),b=lum(color(bg));return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
         const header=document.querySelector('body>header'),main=document.querySelector('#v300Root .v300-main'),title=header.querySelector('h1'),label=header.querySelector('#sessionLabel'),heading=main.querySelector('.v300-top h1');
         return {active:document.documentElement.hasAttribute('data-sags-season'),header:ratio(getComputedStyle(title).color,getComputedStyle(header).backgroundColor),account:ratio(getComputedStyle(label).color,getComputedStyle(header).backgroundColor),heading:ratio(getComputedStyle(heading).color,getComputedStyle(main).backgroundColor),overflow:document.documentElement.scrollWidth-window.innerWidth};
       });
       if(check.active||check.header<4.5||check.account<4.5||check.heading<4.5||check.overflow>3)problems.push('Production contrast / width '+JSON.stringify(check));
     }
     await page.screenshot({path:path.join(dir,label+'-real-workspace.png'),fullPage:true});
     if(label==='desktop'){await page.getByRole('button',{name:'E-REPORT',exact:true}).click();await page.locator('.er20-date-heading').waitFor();assert.equal(await page.getByRole('button',{name:'Tải lịch bay',exact:true}).count(),0);await page.locator('.er20-date-heading').waitFor();await page.waitForFunction(()=>/ROSTER trên máy|Chưa có ROSTER|Không cập nhật được ROSTER/.test(document.getElementById('er371Msg')?.textContent||''));const erpMenu=page.locator('.er20-more');if(!await erpMenu.evaluate(e=>e.open))await erpMenu.locator('summary').click();await erpMenu.getByRole('button',{name:'TẠO BIỂU MẪU THỦ CÔNG',exact:true}).waitFor();await erpMenu.locator('summary').click();assert.ok(await page.locator('#v300Page').getByLabel('Ngày khai thác',{exact:true}).isVisible(),'Actual Manager E-REPORT must mount');assert.equal(await page.locator('#v300Page').getByLabel('Ngày khai thác',{exact:true}).inputValue(),await page.locator('#day').inputValue());assert.ok(!(await page.locator('.v300-tools').isVisible()),'No duplicate Manager date in ERP');assert.ok(!(await page.locator('#v300Root .v300-sidebar').isVisible()),'ERP must hide Manager sidebar on desktop');await page.screenshot({path:path.join(dir,'desktop-ereport-full-width.png'),fullPage:true});await page.getByRole('button',{name:'‹ VỀ MANAGER',exact:true}).click();assert.ok(await page.locator('#v300Root .v300-sidebar').isVisible(),'Manager sidebar restored after leaving ERP');await page.getByRole('button',{name:'TRA CỨU VĂN BẢN',exact:true}).click();await page.locator('#managerRnsAccess').waitFor();await page.getByRole('button',{name:'Báo cáo BTGĐ',exact:true}).first().click();}
     if(width<=767){
       const toggle=page.locator('.v348-mobile-menu');
       await toggle.click();
       await page.keyboard.press('Escape');
       assert.equal(await toggle.getAttribute('aria-expanded'),'false');
       assert.ok(await toggle.evaluate(b=>document.activeElement===b),'Esc returns focus to menu toggle');
       await toggle.click();
       await page.locator('.v407-bottom-nav [data-v300-command="account-menu"]').click();
       assert.equal(await toggle.getAttribute('aria-expanded'),'false');
       assert.ok(await page.locator('#managerAccountDialog').isVisible());
       await page.keyboard.press('Escape');
       await page.locator('#managerAccountDialog').waitFor({state:'hidden'});
       for(const route of ['ereport','data-storage','viber-report','quick-shift-report','night-report','shuttle','read-sign','admin','report']){
         const menu=page.locator('.v348-mobile-menu');if(await menu.getAttribute('aria-expanded')!=='true')await menu.click();
         const link=page.locator('#v300Nav [data-v300-route="'+route+'"]');await link.click();
         await page.waitForFunction(r=>document.querySelector('.v300-main')?.dataset.v380View===r,route==='report'?'sources':route);
         if(route==='shuttle'){
           const grid=page.locator('#tab-shuttle-report .v24-wrap');
           await grid.locator('input[data-v24-value]').first().waitFor({timeout:5000});
           const fit=await grid.evaluate(g=>[...g.querySelectorAll('.v24-table-scroll,input[data-v24-value]')].filter(el=>{const r=el.getBoundingClientRect();return r.left<0||r.right>innerWidth+1||el.scrollWidth>el.clientWidth+2||el.matches('input')&&r.height<44}).map(el=>[el.className,el.clientWidth,el.scrollWidth,el.getBoundingClientRect().right]));
           assert.deepEqual(fit,[],'Shuttle fit '+width+' '+JSON.stringify(fit));
           const inputs=grid.locator('input[data-v24-value]');await inputs.first().fill('12');await inputs.first().press('Enter');assert.ok(await inputs.nth(1).evaluate(e=>e===document.activeElement));await inputs.first().fill('');console.log('PASS shuttle mobile input '+width);
         }
         if(route==='report'){assert.equal(await page.locator('#v370ReportNav .v370-nav-buttons button').first().getAttribute('data-v300-route'),'sources');await page.locator('#exFile').waitFor();const styles=await page.locator('#exFile').evaluate(e=>[getComputedStyle(e,'::file-selector-button').color,getComputedStyle(e,'::file-selector-button').backgroundColor]);assert.notEqual(styles[0],styles[1],'File picker contrast');await page.locator('#v370ReportNav [data-v300-route="report"]').click();await page.waitForFunction(()=>document.querySelector('.v300-main')?.dataset.v380View==='report');}assert.equal(await page.locator('#v300Root .sags-premium-hero,#v300Root .v300-kicker').count(),0,'No promotional header in '+route); 
         if(route==='ereport'){
           await page.locator('.er20-date-heading').waitFor();await page.waitForFunction(()=>/ROSTER trên máy|Chưa có ROSTER|Không cập nhật được ROSTER/.test(document.getElementById('er371Msg')?.textContent||''));const erpMenu=page.locator('.er20-more');if(!await erpMenu.evaluate(e=>e.open))await erpMenu.locator('summary').click();await erpMenu.getByRole('button',{name:'TẠO BIỂU MẪU THỦ CÔNG',exact:true}).waitFor();await erpMenu.locator('summary').click();
           const layout=await page.evaluate(()=>{const panel=document.querySelector('.er386'),nav=panel.querySelector('.er401-nav'),dates=panel.querySelector('.er20-days'),b=[...nav.querySelectorAll('button')].filter(n=>n.getClientRects().length).map(n=>n.getBoundingClientRect()),p=panel.getBoundingClientRect();return {duplicate:getComputedStyle(document.querySelector('.v300-tools')).display,columns:getComputedStyle(nav).gridTemplateColumns.split(' ').length,dates:getComputedStyle(dates).gridTemplateColumns.split(' ').length,fit:b.every(r=>r.left>=p.left-1&&r.right<=p.right+1&&r.height>=43),sameRow:Math.abs(b[0].top-b[1].top)<2,width:document.documentElement.scrollWidth,win:innerWidth}});assert.equal(layout.duplicate,'none');assert.equal(layout.columns,2);assert.equal(layout.dates,3);assert.ok(layout.fit&&layout.sameRow&&layout.width<=layout.win+3,'Mobile EREPORT grid '+JSON.stringify(layout));
         }
         if(route==='viber-report'){
           const d1=await page.evaluate(()=>new Date(Date.now()+7*3600000+86400000).toISOString().slice(0,10));
           assert.equal(await page.locator('#viberServiceDate').inputValue(),d1);
           const common=await page.locator('#day').inputValue();
           await page.locator('#viberServiceDate').fill('2027-01-02');
           await page.locator('#viberServiceDate').dispatchEvent('change');
           assert.equal(await page.locator('#viberServiceDate').inputValue(),'2027-01-02');
           assert.equal(await page.locator('#day').inputValue(),common);
           assert.match(await page.locator('#v367ProductionMessage').inputValue(),/02\/01\/2027/);
           await page.locator('#viberServiceDate').fill(d1);await page.locator('#viberServiceDate').dispatchEvent('change');
           await page.getByText('Bổ sung hãng hàng không',{exact:true}).click();
           const code=page.locator('#v62AirlineCode'),name=page.locator('#v62AirlineName');
           await code.fill('zz');await name.fill('New airline');await page.locator('#v62AirlineSave').click();await page.getByText('ZZ – New airline · PAX quốc tế',{exact:true}).waitFor();
           await page.getByRole('button',{name:'Sửa hãng ZZ',exact:true}).click();await page.locator('#v62AirlineGroup').selectOption('AIRLINE');await page.locator('#v62AirlineSave').click();await page.getByText('ZZ – New airline · Dòng hãng riêng',{exact:true}).waitFor();
           await page.getByRole('button',{name:'Xóa hãng ZZ',exact:true}).click();await page.getByText('Đã xóa ZZ',{exact:true}).waitFor();
           await page.getByText('Bổ sung chuyến phát sinh (nhập tay)',{exact:true}).click();await page.locator('#v12ManualNo').fill('JG1234');await page.locator('#v12ManualAirport').fill('CGO');await page.locator('#v12ManualType').fill('B738');await page.locator('#v12ManualTime').fill('08:40');await page.locator('#v12ManualNature').selectOption('CGO');await page.locator('#v12ManualAdd').click();await page.getByText('Đã thêm chuyến.',{exact:true}).waitFor();await page.getByRole('button',{name:'Xóa chuyến JG1234',exact:true}).click();assert.equal(await page.locator('#v12ManualRows button').count(),0);
         }
         if(route==='data-storage'){await page.getByRole('heading',{name:'SAO LƯU TOÀN BỘ MANAGER',exact:true}).waitFor();await page.getByRole('button',{name:'XUẤT JSON NGAY',exact:true}).waitFor();assert.equal(await page.getByRole('button',{name:'E-REPORT · 7 MẪU',exact:true}).count(),0);assert.ok(await page.getByLabel('Mở file JSON để truy soát').isVisible());}
         if(route==='quick-shift-report')await page.locator('#v368QuickFrame').waitFor();
         if(route==='night-report'){await page.locator('#nrDay').waitFor();await page.getByRole('button',{name:'XUẤT WORD ĐÚNG MẪU',exact:true}).waitFor();assert.ok(await page.locator('.nr-shell').isVisible());assert.equal(await page.locator('.nr-shell .nr-body>section').count(),6);}
         const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(overflow<=3,'Mobile route overflow '+route+' '+overflow);
       }
       console.log('PASS mobile actual routes at '+width+'px: EREPORT, Viber, quick shift, shuttle, RNS, admin, BTGD');
     }
     {
       // Exercise the production radio script in its iframe against a deterministic
       // synthetic SDK. No real radio account, proof or operational database.
       const radioFixture=()=>{
         const pixel='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=';
         const event={request_id:'synthetic-radio-event',actor_name:'Nguyễn Văn Test',action:'ISSUE',code:'DH01',new_code:null,shift:'AM',signed_at:'2026-12-10T02:00:00Z',note:'QA only'};
         const queryCalls=[];
         const ok=data=>({data,error:null});
         const makeQuery=table=>{
           let columns='';const q={select(c){columns=c;return q},eq(k,v){queryCalls.push(['eq',k,v]);return q},like(){return q},ilike(k,v){queryCalls.push(['ilike',k,v]);return q},or(v){queryCalls.push(['or',v]);return q},gte(){return q},lt(){return q},lte(){return q},order(){return q},range(){return Promise.resolve(ok(table==='manager_radio_ledger'?[{...event,device:'DH01',actor_id:'synthetic',state:'MISSING',duty_day:'2026-12-10'}]:[event]))},maybeSingle(){return q.single()},single(){return Promise.resolve(ok(table==='ops_members'?{unit:'ADMIN',display_name:'QA',active:true}:table==='manager_radio_config'?{enabled:true}:{photo:pixel,signature:pixel,new_photo:null}))},then(resolve,reject){return Promise.resolve(ok(table==='manager_radio_devices'?[{code:'DH01',available:true,holder_id:null}]:[])).then(resolve,reject)}};
           return q;
         };
         window.__radioFixtureClient={auth:{getUser:async()=>ok({user:{id:'synthetic-ui-test',app_metadata:{}}}),onAuthStateChange:()=>({})},from:makeQuery,rpc:async(name,args)=>{if(name==='manager_report_tiers_me')return ok({});if(name==='manager_permission_snapshot_v407')return ok(window.__qaTierSnapshot());if(name==='manager_radio_board')return ok([{code:'DH02',name:'QA Holder',shift:'PM',held_at:event.signed_at}]);if(name==='manager_radio_pending_devices')return ok([{code:'DH02',held_at:event.signed_at}]);if(name==='manager_radio_sign'){window.__radioQARequest=args;return ok({ok:true,signed_at:event.signed_at})}return ok(true)}};
         window.__radioFixtureCalls=queryCalls;
         window.print=()=>{window.__radioPrinted={images:document.querySelectorAll('.report-photo-pages img').length,photos:document.body.classList.contains('print-radio-photos')}};
       };
       await page.evaluate(radioFixture);
       await page.evaluate(()=>{window.__radioOldClient=sb;sb=window.__radioFixtureClient;});
       // The embedded screen must work without loading its own SDK.
       await context.route('**/vendor/supabase.js?**',route=>route.abort());
       await context.route('**/radio/sign-only.js?**',route=>route.fulfill({status:200,contentType:'text/javascript',body:'window.print=()=>{window.__radioPrinted={images:document.querySelectorAll(".report-photo-pages img").length,photos:document.body.classList.contains("print-radio-photos")}};\n'+fs.readFileSync(path.join(root,'radio/sign-only.js'),'utf8')}));
       const pageCount=context.pages().length;
       await page.evaluate(()=>window.SagsWorkspaceV300.go('radio-custody'));
       await page.locator('#managerRadioFrame').waitFor();
       assert.equal(context.pages().length,pageCount,'Radio opens within the current Manager tab');
       const radio=page.frameLocator('#managerRadioFrame');
       await radio.locator('#signTab').click();
       await radio.locator('#devices button').first().waitFor();
       await radio.locator('#pendingBox > summary').waitFor();
       assert.equal(await radio.locator('#pendingBox').getAttribute('open'),null,'Pending devices are collapsed until explicitly opened');
       await radio.locator('#pendingBox > summary').click();await radio.locator('#pendingBox[open] > summary').waitFor();
       assert.match(await radio.locator('#pendingList').innerText(),/Nhận tiếp/);assert.match(await radio.locator('#pendingList').innerText(),/QA Holder/);
       const cameraFrame=page.frames().find(f=>f.url().includes('/radio/index.html'));
       await cameraFrame.evaluate(()=>{const c=document.createElement('canvas');c.width=640;c.height=480;const g=c.getContext('2d');g.fillStyle='#27ae60';g.fillRect(0,0,640,480);const stream=c.captureStream(10);window.__qaCameraStream=stream;Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async()=>stream});});
       await radio.locator('#devices button').first().click();
       await radio.locator('#sign[open]').waitFor();assert.equal(await radio.locator('#photoRows input[type=file]').count(),0);
       await radio.getByRole('button',{name:'Chụp ảnh trực tiếp',exact:true}).click();await radio.locator('#camera[open]').waitFor();
       await cameraFrame.waitForFunction(()=>document.getElementById('video').videoWidth>0&&document.getElementById('video').readyState>=2);
       await radio.locator('#snap').click();await radio.locator('#photo-old').waitFor();
       assert.match(await radio.locator('#photo-time-old').innerText(),/\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}:\d{2} \(GMT\+7\)/);
       await cameraFrame.waitForFunction(()=>{const im=document.getElementById('photo-old');return im.naturalHeight>480&&im.src.startsWith('data:image/jpeg')&&window.__qaCameraStream.getTracks().every(t=>t.readyState==='ended')});
       if(width<=767){
         const rect=await radio.locator('#submit').boundingBox();
         const size=page.viewportSize();
         assert.ok(rect && rect.y>=0 && rect.y+rect.height<=size.height && rect.height>=44,'Mobile confirmation in viewport '+JSON.stringify(rect));
         assert.ok(await page.evaluate(()=>{const el=document.querySelector('#managerRadioFrame'),r=el.getBoundingClientRect();return document.elementFromPoint(innerWidth/2,r.bottom-35)===el && !document.querySelector('.v407-bottom-nav')?.getClientRects().length}),'Radio dialog above navigation');
       }
       assert.equal(await radio.locator('#signature').count(),0);await radio.locator('#shift').selectOption('AM');await radio.locator('#submit').click();await radio.locator('#done[open]').waitFor();const submitted=await page.evaluate(()=>window.__radioQARequest);assert.equal(submitted.p_signature,null);assert.ok(submitted.p_photo.startsWith('data:image/jpeg;base64,'));assert.equal(submitted.p_code,'DH01');await radio.locator('#ack').click();
       if(width<=767)await page.locator('#managerRadioFrame:not([data-radio-modal])').waitFor();
       await radio.locator('#pdfTab').click();
       await radio.locator('#from13').fill('2026-12-10');
       await radio.locator('#to13').fill('2026-12-10');
       await radio.locator('body').evaluate(()=>{window.savedPrint=window.print;window.print=()=>{throw Error('Unexpected print dialog')};const build=window.RadioReportPDF.build;window.RadioReportPDF.build=opts=>{window.pdfRows=opts.rows;window.pdfProofs=opts.proofs;return build(opts)}});
       const [pdfDownload]=await Promise.all([page.waitForEvent('download'),radio.locator('#options13 button').click()]);
       await radio.locator('#book13 a[download]').waitFor();
       assert.equal(fs.readFileSync(await pdfDownload.path()).subarray(0,8).toString(),'%PDF-1.4');
       assert.ok(await radio.locator('body').evaluate(()=>{window.print=window.savedPrint;return window.pdfRows.some(x=>x.label==='Không ký trả')}));
       await radio.locator('#traceTab').click();
       await radio.locator('#reportCode').selectOption('DH01');
       await radio.locator('#ledger .entry29').first().waitFor();
       const metrics=await radio.locator('#ledger > .actions').evaluate(bar=>{
        const box=bar.getBoundingClientRect();
        return Array.from(bar.querySelectorAll('button'),b=>{
         const r=b.getBoundingClientRect(),s=getComputedStyle(b);
         return {label:b.innerText,width:r.width,height:r.height,overflow:b.scrollWidth>b.clientWidth+1||r.right>box.right+1||r.left<box.left-1,wrap:s.overflowWrap};
        });
       });
       assert.equal(metrics.length,5);
       assert.ok(metrics.every(m=>m.width>=70&&m.height>=44&&m.height<=85&&!m.overflow&&m.wrap==='normal'),JSON.stringify(metrics));
       console.log('Radio controls '+width,JSON.stringify(metrics));
       assert.match(await radio.locator('#ledger .entry29').first().innerText(),/Không ký trả/);
       await radio.locator('#reportRows .report-event').waitFor();
       await radio.locator('.trace-filters summary').click();
       await radio.locator('#reportPerson').fill('Nguyễn');
       await radio.locator('#reportAction').selectOption('ISSUE');
       await radio.locator('#traceAll').check();
       await radio.locator('#reportLoad').click();
       await radio.locator('#reportRows .report-event').waitFor();
       assert.match(await radio.locator('#reportRows').innerText(),/Nguyễn Văn Test/);
       await radio.locator('#reportRows .proof-button').click();
       await radio.locator('#proofBody img').first().waitFor();
       assert.equal(await radio.locator('#proofBody a[download]').count(),2);
       await radio.locator('#proofClose').click();
       const [evidenceDownload]=await Promise.all([page.waitForEvent('download'),radio.locator('#reportPhotoPrint').click()]);
       const radioFrame=page.frames().find(f=>f.url().includes('/radio/index.html'));
       assert.equal(fs.readFileSync(await evidenceDownload.path()).subarray(0,8).toString(),'%PDF-1.4');
       assert.equal(await radioFrame.evaluate(()=>window.pdfProofs.flatMap(x=>x.parts).filter(x=>x.image).length),2);
       assert.ok(await page.evaluate(()=>window.__radioFixtureCalls.some(x=>x[0]==='or'&&String(x[1]).includes('actor_name.ilike')&&String(x[1]).includes('returned_for_name.ilike'))));assert.ok(await radioFrame.evaluate(()=>typeof window.supabase==='undefined'),'Embedded radio must use parent authenticated client, not its own SDK');
       await page.evaluate(()=>{sb=window.__radioOldClient;delete window.__radioOldClient;});
       await context.unroute('**/vendor/supabase.js?**');
       await context.unroute('**/radio/sign-only.js?**');
     }
     if(label==='desktop'||label==='phone'){
       // Real permission center, isolated fixture API; assert all nine caps and distinct special grants.
       const oldRoute=await page.evaluate(()=>document.querySelector('.v300-main')?.dataset.v380View||'home-dashboard');
       await page.evaluate(async()=>{
         await window.RnsRadarAdmin.loadShared();
         window.__qaPermissionRestore={rpc:sb.rpc,functions:Object.getOwnPropertyDescriptor(sb,'functions'),confirm:window.confirm};
         const users=[
           {id:'matrix-a',email:'a@example.invalid',display_name:'Nguyễn Văn Test A',email_confirmed:true,radar_unit:'DH',radar_active:true,rns_active:true,rns_role:'viewer',report_permissions:null},
           {id:'matrix-b',email:'b@example.invalid',display_name:'Trần Văn Test B',email_confirmed:true,radar_unit:'PVHK',radar_active:true,rns_active:false,report_permissions:['report']},
           {id:'matrix-admin',email:'admin@example.invalid',display_name:'Bảo vệ ADMIN',email_confirmed:true,radar_unit:'ADMIN',radar_active:true,rns_active:true,rns_role:'admin',report_permissions:null}
         ];
         const caps=new Map([['matrix-a:report','view'],['matrix-a:ereport','manage'],['matrix-b:report','admin']]);
         window.__qaMatrix={active:false,writes:[],audit:[],confirm:false,prompts:[]};window.confirm=message=>{window.__qaMatrix.prompts.push(String(message));return window.__qaMatrix.confirm};
         const ok=data=>Promise.resolve({data,error:null});
         Object.defineProperty(sb,'functions',{configurable:true,value:{invoke:async(name,{body})=>{if(body.action==='set_app_access'){const u=users.find(x=>x.id===body.user_id);if(!u)return {data:{success:false},error:null};u.radar_active=body.manager_active;u.radar_unit=body.manager_unit;u.rns_active=body.rns_active;u.rns_role=body.rns_role;u.report_permissions=body.report_permissions;window.__qaMatrix.legacySaved=true;}return {data:{success:true,users,events:[]},error:null}}}});
         const original=sb.rpc;
         sb.rpc=function(name,args){
           if(name==='manager_radio_permission_list')return ok(users.map(x=>({user_id:x.id,granted:x.id==='matrix-a'})));
           if(name==='cxr_roster_api'&&args?.op==='accounts')return ok(users.map(x=>({uid:x.id,enabled:x.id==='matrix-a'})));
           if(name==='manager_report_tiers_list'&&window.__qaMatrix.unavailable)return Promise.resolve({data:null,error:{message:'Unavailable'}});
           if(name==='manager_report_tiers_list')return ok(window.__qaMatrix.active?Array.from(caps,([k,level])=>({user_id:k.split(':')[0],module_key:k.split(':')[1],level})):null);
           if(name==='manager_report_tiers_set'){let q=args.p_changes;if(!window.__qaMatrix.active||q.some(c=>(caps.get(c.user_id+':'+c.module)??null)!==c.expected))return Promise.resolve({data:null,error:{message:'STALE_CAP'}});window.__qaMatrix.writes.push(q);for(const c of q){const k=c.user_id+':'+c.module;if(c.level===null)caps.delete(k);else caps.set(k,c.level);window.__qaMatrix.audit.push({module_key:c.module,old_level:c.expected,new_level:c.level,actor_id:'matrix-admin',target_id:c.user_id,changed_at:'2027-01-02T07:00:00Z'})}return ok(q.length)}
           if(name==='manager_report_tiers_audit')return ok(window.__qaMatrix.audit);
           if(name==='manager_roster_permission_audit')return ok([]);
           return original.call(this,name,args);
         };
         window.SagsRoleAccessV225.apply();window.SagsWorkspaceV300.go('admin');await window.RnsRadarAdmin.loadShared();
       });
       await page.locator('.paMatrixHeader').waitFor();
       assert.match(await page.locator('.paTierStatus').innerText(),/chưa kích hoạt/i);
       assert.ok(!(await page.locator('.paBulkDisclosure').evaluate(e=>e.open)),'Initial permissions view has collapsed bulk controls');
       assert.ok(!(await page.locator('.rnsAdminHeader').isVisible()),'Duplicate admin heading removed');
       assert.equal(await page.locator('#paStatsDisclosure').evaluate(e=>e.open),label==='desktop','Account totals available but collapsed on mobile');
       assert.ok(!(await page.locator('.paFilterDisclosure').evaluate(e=>e.open)),'Advanced filters initially collapsed');
       assert.ok(!(await page.locator('#alcoholV221Status').isVisible()),'Permissions page does not show unrelated alcohol automation');
       assert.ok(!(await page.locator('#shuttleZaloSetup').isVisible()),'Permissions page does not show unrelated Zalo automation');
       await page.locator('.paQuickBase[data-shared-access="matrix-b"]').click();
       assert.ok(await page.locator('#sharedAccessOverlay').isVisible());
       if(label==='phone'){const body=page.locator('#sharedAccessOverlay .paBody');const scroll=await body.evaluate(e=>{e.scrollTop=e.scrollHeight;return {top:e.scrollTop,max:e.scrollHeight-e.clientHeight}});assert.ok(scroll.max>0&&scroll.top>0,'Mobile permission dialog must scroll');assert.ok(await page.locator('#sharedAccessSave').isVisible());}
       assert.equal(await page.locator('#sharedManagerReports input[data-report-key="report"]').isChecked(),true);
       await page.locator('#sharedManagerReports input[data-report-key="analysis"]').check();
       await page.evaluate(()=>window.__qaMatrix.confirm=true);
       await page.locator('#sharedAccessSave').click();
       await page.waitForFunction(()=>window.__qaMatrix.legacySaved&&document.getElementById('rnsSharedStatus').textContent.includes('ĐÃ LƯU'));
       assert.ok(await page.locator('#sharedManagerReports input[data-report-key="analysis"]').isChecked());
       await page.locator('#sharedAccessClose').click();
       assert.equal(await page.locator('#sharedAccessOverlay').isVisible(),false);
       await page.evaluate(()=>{window.__qaMatrix.prompts=[];window.__qaMatrix.confirm=false});
       assert.equal(await page.locator('select[data-tier-account]').count(),0,'Preview must never allow cap change');
       assert.ok(await page.locator('#paTierApply').isDisabled());
       if(label==='desktop'){
         await page.locator('#paMatrixNext').click();
         assert.ok(await page.locator('.paMatrixWrap').evaluate(e=>e.scrollLeft>0),'Right button must actually scroll');
         await page.locator('#paMatrixPrev').click();
         assert.equal(await page.locator('.paMatrixWrap').evaluate(e=>e.scrollLeft),0);
       }
       await page.locator('#paMatrixModule').selectOption('cbtt-special');
       if(label==='desktop'){assert.equal(await page.locator('.paMatrix thead th').count(),2);assert.match(await page.locator('.paMatrix thead').innerText(),/CBTT/)}
       else{assert.equal(await page.locator('[data-pa-expand="matrix-a"] .paMobilePermission').count(),1);assert.match(await page.locator('[data-pa-expand="matrix-a"] .paMobilePermission').innerText(),/CBTT/)}
       await page.locator('#paMatrixModule').selectOption('all');
       await page.screenshot({path:path.join(dir,label+'-permissions-preview.png'),fullPage:true});
       await page.evaluate(async()=>{window.__qaMatrix.unavailable=true;await window.RnsRadarAdmin.loadShared()});
       assert.match(await page.locator('.paTierStatus').innerText(),/Chưa xác minh mức quyền/);
       assert.equal(await page.locator('select[data-tier-account]').count(),0);
       assert.match(await page.locator('[data-tier-account="matrix-a"][data-tier-module="report"]').textContent(),/CHƯA XÁC MINH/);
       await page.evaluate(async()=>{window.__qaMatrix.unavailable=false;window.__qaMatrix.active=true;await window.RnsRadarAdmin.loadShared()});
       const a=page.locator('[data-tier-account="matrix-a"][data-tier-module="report"]');
       const b=page.locator('[data-tier-account="matrix-b"][data-tier-module="report"]');
       const protectedAccount=page.locator('[data-tier-account="matrix-admin"][data-tier-module="report"]');
       await a.waitFor({state:'attached'});
       if(label==='phone'){
         assert.equal(await page.locator('.paMatrix').count(),0);
         assert.equal(await page.locator('.paMobileCard').count(),3);
         for(const id of ['matrix-a','matrix-b','matrix-admin']){const d=page.locator('[data-pa-expand="'+id+'"]');if(!await d.evaluate(e=>e.open))await d.locator('summary').click()}
         assert.equal(await page.locator('[data-pa-expand="matrix-a"] .paMobilePermission').count(),11);
       }else{
         assert.equal(await page.locator('.paMatrix thead th').count(),12);
         assert.equal(await page.locator('.paMatrix tbody tr').count(),3);
         const dim=await page.locator('.paMatrixWrap').evaluate(e=>({scroll:e.scrollWidth,width:e.clientWidth,doc:document.documentElement.scrollWidth,viewport:innerWidth}));assert.ok(dim.scroll>dim.width&&dim.doc<=dim.viewport+3,'Matrix scroll isolated '+JSON.stringify(dim));
       }
       assert.equal(await a.inputValue(),'view');assert.equal(await b.inputValue(),'admin');
       assert.equal(await protectedAccount.innerText(),'ADMIN HỆ THỐNG');
       assert.equal(await page.locator('[data-tier-account="matrix-b"][data-tier-module="ereport"]').innerText(),'KHÔNG CẤP');
       await page.evaluate(()=>window.__qaMatrix.confirm=false);await a.selectOption('manage');
       await page.waitForFunction(()=>document.querySelector('[data-tier-account="matrix-a"][data-tier-module="report"]')?.value==='view');
       assert.equal(await page.evaluate(()=>window.__qaMatrix.writes.length),0);
       await page.evaluate(()=>window.__qaMatrix.confirm=true);await a.selectOption('manage');
       await page.waitForFunction(()=>document.getElementById('rnsSharedStatus').textContent.includes('Đã xác minh 1 thay đổi'));
       assert.equal(await a.inputValue(),'manage');
       for(const id of ['matrix-a','matrix-b'])await page.locator('input[data-bulk-radio="'+id+'"]').check();
       await page.locator('#paTierModule').selectOption('report');await page.locator('#paTierLevel').selectOption('view');
       await page.locator('#paTierApply').click();
       await page.waitForFunction(()=>document.getElementById('rnsSharedStatus').textContent.includes('Đã xác minh 2 thay đổi'));
       assert.equal(await a.inputValue(),'view');assert.equal(await b.inputValue(),'view');
       assert.deepEqual(await page.evaluate(()=>window.__qaMatrix.writes.map(q=>q.length)),[1,2]);assert.equal(await page.evaluate(()=>window.__qaMatrix.prompts.length),3);
       assert.equal(await a.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(225, 239, 255)','Editable view color must match legend');
       assert.equal(await a.evaluate(e=>getComputedStyle(e).webkitTextFillColor),'rgb(38, 93, 159)','Editable label must retain contrast in dark theme');
       const selectMetrics=await page.locator('select.paTierSelect').evaluateAll(els=>els.map(e=>{const s=getComputedStyle(e);const c=document.createElement('canvas').getContext('2d');c.font=s.font;return {nowrap:s.whiteSpace,width:e.clientWidth,text:c.measureText(e.selectedOptions[0].textContent).width,pad:parseFloat(s.paddingLeft)+parseFloat(s.paddingRight),size:s.fontSize}}));
       assert.ok(selectMetrics.every(m=>m.nowrap==='nowrap'&&m.text+m.pad+17<=m.width+1),'Permission label must fit '+JSON.stringify(selectMetrics));
       const geo=await page.evaluate(()=>({doc:document.documentElement.scrollWidth,viewport:innerWidth}));assert.ok(geo.doc<=geo.viewport+3,'No page overflow '+JSON.stringify(geo));
       await page.screenshot({path:path.join(dir,label+'-permissions-matrix.png'),fullPage:true});
       await page.locator('[data-admin-tab="audit"]').click();
       await page.locator('#managerAdminTierAudit .paAuditRow').first().waitFor();
       assert.equal(await page.locator('#managerAdminTierAudit .paAuditRow').count(),3);
       await page.screenshot({path:path.join(dir,label+'-permissions-audit.png'),fullPage:true});
       await page.locator('[data-admin-tab="accounts"]').click();
       await page.locator('[data-pa-layout="accounts"]').click();
       assert.ok(await page.locator(label==='phone'?'.paMobileCard .rnsAccountActions':'.rnsAccountTable').first().isVisible());
       await page.locator('[data-pa-layout="matrix"]').click();
       await page.evaluate(route=>{const p=window.__qaPermissionRestore;window.confirm=p.confirm;sb.rpc=p.rpc;if(p.functions)Object.defineProperty(sb,'functions',p.functions);else delete sb.functions;window.SagsWorkspaceV300.go(route)},oldRoute);
       console.log('PASS permission matrix '+label+': preview lock, 9 modules, special grants, protected accounts, cancel, direct edit, bulk, audit and separate layout');
     }
     if(label==='phone'){
       // Exercise the actual account renderer with a synthetic API response.
       // With network blocked, the empty list has no height before data arrives.
       await page.evaluate(async()=>{
         await window.RnsRadarAdmin.loadShared();
         const oldRpc=sb.rpc,descriptor=Object.getOwnPropertyDescriptor(sb,'functions');
         const account={id:'synthetic-account',email:'very-long-synthetic-account@example.invalid',display_name:'Nguyễn Văn Test',email_confirmed:true,radar_unit:'PVHK',radar_active:true,rns_active:false,report_permissions:['ereport']};
         Object.defineProperty(sb,'functions',{configurable:true,value:{invoke:async()=>({data:{success:true,users:[account]},error:null})}});
         sb.rpc=function(name,...args){if(name==='manager_radio_permission_list')return Promise.resolve({data:[{user_id:account.id,granted:false}],error:null});return oldRpc.call(this,name,...args)};
         // Apply the same role guard as a real ADMIN login; never remove the production CSS guard.
         try{window.SagsRoleAccessV225.apply();window.SagsWorkspaceV300.go('admin');await window.RnsRadarAdmin.loadShared();}
         finally{sb.rpc=oldRpc;if(descriptor)Object.defineProperty(sb,'functions',descriptor);else delete sb.functions}
       });
       await page.waitForFunction(()=>document.querySelector('.v300-main')?.dataset.v380View==='admin');
       assert.ok(!(await page.locator('#shuttleZaloSetup').isVisible()),'AUTO ZALO must not occupy permissions workspace');
       await page.locator('[data-admin-tab="system"]').click();
       assert.ok(await page.locator('#shuttleZaloSetup summary').isVisible(),'AUTO ZALO remains available in system settings');
       assert.ok(await page.locator('#alcoholV221Status').isVisible(),'Alcohol status remains available in system settings');
       await page.locator('#shuttleZaloSetup summary').click();
       assert.ok(await page.locator('#shuttleZaloCheck').isVisible());
       await page.locator('#shuttleZaloSetup summary').click();
       await page.locator('[data-admin-tab="accounts"]').click();
       await page.evaluate(()=>window.SagsShuttleZaloWeb.bind());
       assert.ok(!(await page.locator('#shuttleZaloSetup').isVisible()),'Background bind must not reopen Zalo');
       assert.ok(!(await page.locator('#alcoholV221Status').isVisible()),'Alcohol status must stay in system settings');
       await page.locator('#rnsSharedList .paMobileCard').waitFor();
       await page.locator('#rnsLookup').fill('nguyen van test');
       assert.equal(await page.locator('#rnsSharedList .paMobileCard').count(),1,'Accent-insensitive employee search');
       const mobileAdmin=await page.evaluate(()=>{
         const el=document.getElementById('rnsSharedList'),t=el.querySelector('.paMobileList'),r=el.querySelector('.paMobileCard'),a=el.querySelector('.rnsAccountActions'),bounds=t.getBoundingClientRect();
         return {separate:!el.querySelector('table'),display:getComputedStyle(t).display,actions:getComputedStyle(a).display,overflow:document.documentElement.scrollWidth-innerWidth,fit:bounds.left>=0&&bounds.right<=innerWidth+1,buttons:[...a.querySelectorAll('button')].every(b=>{const rect=b.getBoundingClientRect();return rect.width>0&&rect.left>=0&&rect.right<=innerWidth+1})};
       });
       assert.equal(mobileAdmin.display,'grid');assert.equal(mobileAdmin.actions,'grid');assert.ok(mobileAdmin.separate&&mobileAdmin.fit&&mobileAdmin.buttons&&mobileAdmin.overflow<=3,'Mobile account cards '+JSON.stringify(mobileAdmin));
       await page.locator('#rnsLookup').fill('');
       console.log('PASS embedded radio, trace, proof PDF and populated mobile admin account cards');
       await page.evaluate(()=>window.SagsWorkspaceV300.go('ereport'));assert.ok(!(await page.locator('#managerCopyright').isVisible()),'Copyright hidden inside EREPORT');await page.evaluate(()=>window.SagsWorkspaceV300.go('home-dashboard'));assert.ok(await page.locator('#managerCopyright').isVisible());
       await page.evaluate(()=>{const original=sb.rpc;window.__radioTestOriginalRpc=original;sb.rpc=function(name,...args){if(name==='manager_radio_can_manage')return Promise.resolve({data:window.__radioTestGrant===true,error:null});return original.call(this,name,...args)}});
       const matrix=[['DH',['viber-report'],false,false,['viber-report']],['DH',['quick-shift-report'],false,false,['quick-shift-report','night-report']],['PVHK',['quick-shift-report'],false,false,['quick-shift-report']],['PVHK',['report','shuttle'],false,false,['report','shuttle']],['VIEWER',['analysis'],true,false,['analysis','read-sign']],['VIEWER',['ereport'],false,false,['ereport','radio-custody']],['KTS',['ereport'],false,false,['ereport','radio-custody']],['VIEWER',[],false,true,['radio-custody']],['PVHK',['ereport'],false,true,['ereport','radio-custody']],['VIEWER',[],false,false,[]],['RNS_ONLY',[],true,false,['read-sign']]];
       // Include a manager -> non-manager transition on the same simulated account to catch stale permissions.
       for(const [role,grants,rns,manage,expected] of matrix){
         if(role!=='RNS_ONLY')expected.splice(expected.includes('read-sign')?expected.indexOf('read-sign'):expected.length,0,'work-roster');
         await page.evaluate(({role,grants,rns,manage})=>{window.__radioTestGrant=manage;unit=role;managerReportPermissions=grants;managerRnsAllowed=rns;document.getElementById('sessionLabel').textContent='QA quyền – '+role;if(role==='RNS_ONLY')window.SagsWorkspaceV300.mountRnsOnly();else window.SagsWorkspaceV300.mount();},{role,grants,rns,manage});
         await page.waitForFunction(expected=>JSON.stringify([...document.querySelectorAll('.v407-module')].map(x=>x.dataset.v300Route))===JSON.stringify(expected),expected);
         const visible=await page.locator('.v407-module').evaluateAll(xs=>xs.map(x=>x.dataset.v300Route));assert.deepEqual(visible,expected,role+' home permissions');assert.deepEqual(await page.locator('#v300Nav [data-v300-route]').evaluateAll(xs=>xs.map(x=>x.dataset.v300Route)),['home-dashboard',...expected],role+' sidebar permissions; EREPORT='+grants.includes('ereport')+' radio manager='+manage);
         assert.equal(await page.locator('#v300Nav [data-v300-route="admin"]').count(),0);
         await page.evaluate(()=>window.SagsWorkspaceV300.go('admin'));assert.equal(await page.locator('.v407-home-page').count(),1,'Denied direct route remains on home');
         assert.ok(await page.locator('#managerAccountOpen').isVisible());assert.ok(!(await page.locator('#signout').isVisible()));
       }
       await page.evaluate(()=>{sb.rpc=window.__radioTestOriginalRpc;delete window.__radioTestOriginalRpc;delete window.__radioTestGrant});
       console.log('PASS unified home: EREPORT signing, independent radio management, permission removal, and RNS-only');
     }
     const returned=await page.evaluate(()=>{
       me=null;
       showLoginScreen();
       return {
         ready:document.body.classList.contains('v300-ready'),
         login:document.getElementById('authpanel').classList.contains('hidden'),
         header:getComputedStyle(document.querySelector('body>header')).display,
         app:document.getElementById('app').classList.contains('hidden')
       };
     });
     if(returned.ready||returned.login||returned.header!=='none'||!returned.app)
       problems.push('Login screen did not recover after exit: '+JSON.stringify(returned));
   }catch(err){console.error(err);problems.push('Production workspace simulation error: '+String(err).slice(0,300));}


   // Actual independently authored preview: all 3 tabs and theme switching.
   await page.goto(origin+'/festive-preview-v339.html',{waitUntil:'load',timeout:25000});
   await page.waitForTimeout(100);
   let preview=await page.evaluate(()=>({
     bannerCount:document.querySelectorAll('.sags-festive-banner').length,
     greetingCount:document.querySelectorAll('.sags-festive-login-greet').length,
     headerHidden:getComputedStyle(document.querySelector('body>header')).display==='none',
     width:document.documentElement.scrollWidth
   }));
   if(preview.bannerCount||preview.greetingCount)problems.push('Preview contains duplicate greeting/banner');
   if(!preview.headerHidden)problems.push('Preview login header duplicated');
   if(preview.width>width+3)problems.push('Preview login overflow');
   await page.getByRole('button',{name:'TRANG CHỦ'}).click();
   const home=await page.evaluate(()=>({
     visible:getComputedStyle(document.getElementById('v300Root')).display!=='none',
     hero:getComputedStyle(document.querySelector('#v300Root .sags-premium-hero')).display,
     loginShown:getComputedStyle(document.querySelector('body>header')).display==='none',
     cardColor:getComputedStyle(document.querySelector('#v300Root .v300-main')).color,
     loginLayerHidden:getComputedStyle(document.querySelector('main.layout')).display==='none',
     oldAuthHidden:document.getElementById('authpanel').getClientRects().length===0,
     overflow:document.documentElement.scrollWidth-window.innerWidth
   }));
   if(!home.visible||home.hero==='none'||home.loginShown||!home.loginLayerHidden||!home.oldAuthHidden)
     problems.push('Home tab/hero/header/login layer collision '+JSON.stringify(home));
   if(home.overflow>3)problems.push('Home horizontal overflow '+home.overflow);
   await page.screenshot({path:path.join(dir,label+'-home.png'),fullPage:true});
   await page.getByRole('button',{name:'ẢNH XE GIAO CA'}).click();
   try{await page.waitForFunction(()=>document.getElementById('shuttleSample').naturalWidth>0,{timeout:18000});}
   catch(e){problems.push('Shuttle sample failed to render: '+await page.locator('#shuttleSample').getAttribute('alt'));}
   const bus=await page.evaluate(()=>({width:document.getElementById('shuttleSample').naturalWidth,
     height:document.getElementById('shuttleSample').naturalHeight,
     overflow:document.documentElement.scrollWidth-window.innerWidth}));
   if(bus.width!==1300)problems.push('Shuttle sample unexpected size: '+bus.width);
   if(bus.height<915)problems.push('Shuttle card height too small, possible overlapping status text: '+bus.height);
   if(bus.overflow>3)problems.push('Shuttle horizontal overflow '+bus.overflow);
   await page.screenshot({path:path.join(dir,label+'-shuttle.png'),fullPage:true});
   await page.getByRole('button',{name:'GIAO DIỆN THƯỜNG'}).click();
   const normal=await page.evaluate(()=>document.documentElement.hasAttribute('data-sags-season'));
   if(normal)problems.push('Normal mode did not clear festive CSS attribute');
   await page.getByRole('button',{name:'TẾT DƯƠNG LỊCH'}).click();
   if(await page.evaluate(()=>document.documentElement.getAttribute('data-sags-season'))!=='newyear')
    problems.push('New Year switch not applied');
   if(runtimeErrors.length)problems.push('Uncaught runtime errors: '+runtimeErrors.join(' | ').slice(0,700));
   results.push({label,width,height,real,simulated,home,bus,problems});
   if(problems.length)failures.push({label,problems});
   await context.close();
  }
  fs.writeFileSync(path.join(dir,'qa-results.json'),JSON.stringify(results,null,2));
  for(const x of results){
   process.stdout.write('UI '+x.label+': '+(x.problems.length?'FAIL '+x.problems.join('; '):'PASS')+'\n');
  }
  assert.deepEqual(failures,[],'Browser UI regression failure');
  console.log('PASS V3.39: actual Chromium login/home/shuttle for desktop/tablet/phone/smallphone; no overlap or runtime errors');
 }finally{if(browser)await browser.close();await new Promise(ok=>app.close(ok));}
})().catch(e=>{console.error(e);process.exitCode=1});


