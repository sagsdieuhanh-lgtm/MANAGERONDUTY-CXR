'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright-core');
const executablePath=process.env.CHROME_BIN||['/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/opt/google/chrome/chrome'].find(fs.existsSync);
(async()=>{const browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox']});try{const page=await browser.newPage();await page.route('https://chat.zalo.me/**',route=>route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><meta charset=utf-8><div id="list"><div class="conv-item active" data-conversation-id="group123"><span>Nhóm thử AUTO ZALO</span></div></div><div id="chat-box-header"><span id="name">Nhóm thử AUTO ZALO</span><span>12 thành viên</span></div><div id="chat-input-contenteditable" contenteditable="true" style="width:300px;height:30px;border:1px solid"></div><div id="messages"></div>'}));await page.goto('https://chat.zalo.me/');
await page.evaluate(()=>{window.chrome={runtime:{id:'fixture-ext',onMessage:{addListener(f){window.listener=f}}}};window.call=m=>new Promise(resolve=>window.listener(m,{id:'fixture-ext'},resolve));window.sends=0;const c=document.getElementById('chat-input-contenteditable');c.addEventListener('paste',e=>{const f=e.clipboardData.files[0],d=document.createElement('dialog'),img=document.createElement('img'),t=document.createElement('textarea'),b=document.createElement('button');img.src=URL.createObjectURL(f);img.style.width='180px';b.textContent='Gửi';d.append(img,t,b);document.body.append(d);d.showModal();b.onclick=()=>{window.sends++;const n=document.createElement('article');n.className='msg-item is-me';n.append(document.createTextNode(t.value));const media=document.createElement('img');const canvas=document.createElement('canvas');canvas.width=180;canvas.height=180;media.src=canvas.toDataURL();n.append(media);document.getElementById('messages').append(n);d.remove()}})});
await page.addScriptTag({content:fs.readFileSync('zalo-extension/zalo.js','utf8').replace('async function exactPreview(', 'window.checkThumb=exactPreview;async function exactPreview(')});
const call=m=>page.evaluate(m=>window.call(m),m);
let p=await call({op:'pair',group:'Nhóm thử AUTO ZALO'});assert.ok(p.ok,p.error);const pair=p.pair;assert.equal(pair.group,'Nhóm thử AUTO ZALO');
assert.ok((await call({op:'diagnose',group:'Nhóm thử AUTO ZALO'})).diagnostic.groupEvidence);
await page.locator('#chat-box-header span').nth(1).evaluate(n=>n.textContent='12 người theo dõi');assert.equal((await call({op:'pair',group:'Nhóm thử AUTO ZALO'})).ok,false);await page.locator('#chat-box-header span').nth(1).evaluate(n=>n.textContent='12 thành viên');
const c=page.locator('#chat-input-contenteditable');await c.fill('Bản nháp đang viết');assert.equal((await call({op:'preflight',pair})).ok,false);await c.fill('');
await page.locator('#name').evaluate(n=>n.textContent='Nhóm khác');assert.equal((await call({op:'pair',group:'Nhóm thử AUTO ZALO'})).ok,false);await page.locator('#name').evaluate(n=>n.textContent='Nhóm thử AUTO ZALO');
assert.ok((await call({op:'preflight',pair})).ok);
const payload={filename:'SAGS_CXR_XE_GIAO_CA_20261218.png',caption:'TBĐH gửi lịch xe chạy ngày mai (18/12/2026)',base64:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jH2sAAAAASUVORK5CYII='};
let result=await call({op:'send',pair,payload});assert.ok(result.verified,result.error);assert.equal(await page.evaluate(()=>sends),1);
assert.equal((await call({op:'preflight',pair,caption:payload.caption})).ok,false);
assert.equal((await call({op:'send',pair,payload})).verified,false);assert.equal(await page.evaluate(()=>sends),1);
console.log('PASS simulated Zalo pair, wrong group and draft blocked, exact PNG preview, one send, matching outgoing receipt, duplicate blocked (not real Zalo)');

// DOM fixture derived from screenshots: custom title element, stable anim-data-id,
// nested selected .conv-item, NBSP name and an editor wrapping #input_line_0.
// Do not send a real message or collect chat content.
await page.evaluate(()=>{
 document.body.innerHTML='<div id="conversationListId"><div id="conversationList"><div class="msg-item" anim-data-id="g123456789"><div class="conv-item conv-rel selected"><div class="conv-item-title__name"><div class="truncate">Nhóm&nbsp;thử&nbsp;AUTO&nbsp;ZALO</div></div></div></div></div></div><div id="chatViewContainer"><header id="header"><div class="threadChat group"><div-b18 class="header-title">Nhóm&nbsp;thử&nbsp;AUTO&nbsp;ZALO</div-b18><div>33 thành viên</div></div></header><article id="chatView"><div id="chatInput"><div contenteditable="true" style="width:300px;height:30px;border:1px solid"><div id="input_line_0"><br></div></div></div></article></div>';
});
let modern=await call({op:'pair',group:'Nhóm thử AUTO ZALO'});
assert.ok(modern.ok,modern.error);assert.equal(modern.pair.attr,'anim-data-id');assert.equal(modern.pair.value,'g123456789');
await page.evaluate(()=>{
 const item=document.querySelector('.conv-item'),title=document.querySelector('.header-title');
 item.classList.remove('selected');title.textContent='Hội thoại khác';
 const input=document.querySelector('#chatInput > div');
 input.removeAttribute('contenteditable');input.firstChild.textContent='Nháp cần giữ';
 item.onclick=()=>{window.switchCount=(window.switchCount||0)+1;item.classList.add('selected');title.textContent='Nhóm thử AUTO ZALO';input.contentEditable='true'};
});
assert.equal((await call({op:'preflight',pair:modern.pair})).ok,false);
assert.equal(await page.evaluate(()=>window.switchCount||0),0);
await page.locator('#input_line_0').evaluate(n=>n.innerHTML='<br>');
assert.ok((await call({op:'preflight',pair:modern.pair})).ok);
assert.equal(await page.evaluate(()=>window.switchCount),1);
await page.locator('.conv-item').evaluate(n=>n.onclick=null);
let info=(await call({op:'diagnose',group:'Nhóm thử AUTO ZALO'})).diagnostic;
assert.ok(info.groupEvidence&&info.composerFound&&info.composerEmpty&&info.stableIdentity);
assert.equal(info.matchingRows,1);assert.equal(info.selectedRows,1);
assert.ok((await call({op:'preflight',pair:modern.pair})).ok);
await page.locator('#chatInput [contenteditable]').fill('Nội dung nháp');
assert.equal((await call({op:'preflight',pair:modern.pair})).ok,false);
await page.locator('#chatInput [contenteditable]').evaluate(n=>n.innerHTML='<div id="input_line_0"><br></div>');
await page.locator('.threadChat').evaluate(n=>n.classList.remove('group'));
assert.equal((await call({op:'pair',group:'Nhóm thử AUTO ZALO'})).ok,false);
await page.locator('.threadChat').evaluate(n=>n.classList.add('group'));
await page.locator('.conv-item').evaluate(n=>n.classList.remove('selected'));
assert.equal((await call({op:'pair',group:'Nhóm thử AUTO ZALO'})).ok,false);
await page.locator('.conv-item').evaluate(n=>n.classList.add('selected'));
await page.locator('.msg-item').evaluate(n=>n.setAttribute('anim-data-id','u123456789'));
assert.equal((await call({op:'pair',group:'Nhóm thử AUTO ZALO'})).ok,false);
await page.locator('.msg-item').evaluate(n=>n.setAttribute('anim-data-id','g123456789'));
assert.equal((await call({op:'preflight',pair:{...modern.pair,value:'g999'}})).ok,false);
await page.evaluate(()=>{
 const box=document.querySelector('#chatInput');
 box.innerHTML='<div id="input_line_0"><br></div>';box.setAttribute('contenteditable','');
 const row=document.querySelector('.conv-item');
 row.setAttribute('anim-data-id','g123456789');row.querySelector('.conv-item-title__name').textContent='Nhóm thử AUTO ZALO';
 document.querySelector('#conversationListId').replaceChildren(row);
});
assert.ok((await call({op:'preflight',pair:modern.pair})).ok);
await page.locator('#input_line_0').evaluate(n=>n.textContent='Nháp');
assert.equal((await call({op:'preflight',pair:modern.pair})).ok,false);
await page.locator('#input_line_0').evaluate(n=>n.innerHTML='<br>');
await page.evaluate(()=>{
 const box=document.querySelector('#chatInput');box.removeAttribute('contenteditable');
 box.querySelector('#input_line_0').onclick=()=>setTimeout(()=>box.setAttribute('contenteditable','true'),50);
});
assert.ok((await call({op:'preflight',pair:modern.pair})).ok);
await page.evaluate(()=>{
 const box=document.querySelector('#chatInput');box.removeAttribute('contenteditable');
 box.innerHTML='<div id="input_line_0"><br></div><textarea></textarea>';
});
assert.ok((await call({op:'preflight',pair:modern.pair})).ok);
await page.locator('#chatInput textarea').fill('Nháp');
assert.equal((await call({op:'preflight',pair:modern.pair})).ok,false);
await page.locator('#chatInput textarea').evaluate(n=>n.remove());
assert.equal((await call({op:'preflight',pair:modern.pair})).ok,false);
await page.evaluate(()=>{
 const box=document.querySelector('#chatInput'),area=document.createElement('section');
 box.before(area);area.append(box);box.setAttribute('contenteditable','true');
 box.onpaste=e=>{
  const img=document.createElement('div'),btn=document.createElement('button');
  img.style.cssText='width:70px;height:70px;background-image:url('+URL.createObjectURL(e.clipboardData.files[0])+')';
  btn.innerHTML='<i class="fa-send" style="display:block;width:16px;height:16px"></i>';
  const label=document.createElement('div');label.textContent='1 ảnh Xóa tất cả';area.append(label);btn.style.cssText='width:30px;height:30px';
  area.append(img,btn);
  box.removeAttribute('contenteditable');
  box.querySelector('#input_line_0').onclick=()=>box.setAttribute('contenteditable','true');
  box.addEventListener('input',()=>{
   const replacement=btn.cloneNode(true);
   replacement.querySelector('i').className='fa-Sent';
   replacement.onclick=btn.onclick;btn.replaceWith(replacement);
  },{once:true});
  btn.onclick=()=>{
   window.inlineSent=(window.inlineSent||0)+1;
   const n=document.createElement('article');n.className='msg-item is-me';
   const media=document.createElement('img');media.src=document.createElement('canvas').toDataURL();
   n.append(box.innerText,media);document.body.append(n);img.remove();btn.remove();label.remove();
  };
 };
});
const inlineResult=await call({op:'send',pair:modern.pair,payload:{...payload,caption:'Gửi thử nội tuyến'}});
assert.ok(inlineResult.verified,inlineResult.error);
assert.equal(await page.evaluate(()=>inlineSent),1);
const checks=await page.evaluate(async()=>{
 const a=document.createElement('canvas');a.width=800;a.height=300;
 const ctx=a.getContext('2d');ctx.fillStyle='navy';ctx.fillRect(0,0,800,300);ctx.fillStyle='white';ctx.font='36px Arial';ctx.fillText('Lịch xe 23/12',80,125);
 const bytes=Uint8Array.from(atob(a.toDataURL().split(',')[1]),c=>c.charCodeAt(0));
 const b=document.createElement('canvas');b.width=240;b.height=90;const t=b.getContext('2d');t.drawImage(a,0,0,240,90);
 const test=async mime=>{const img=new Image();img.src=b.toDataURL(mime,.8);return window.checkThumb(img,bytes)};
 const results=[await test('image/jpeg'),await test('image/webp')];
 t.fillStyle='red';t.fillRect(20,20,20,20);results.push(await test('image/jpeg'));
 b.width=90;t.drawImage(a,0,0,90,90);results.push(await test('image/jpeg'));return results;
});
assert.deepEqual(checks,[true,true,false,false]);
console.log('PASS JPEG/WebP thumbnail, changed image and wrong aspect rejected');
for(const file of ['v21-shuttle-model.js','v21-shuttle-export.js'])await page.addScriptTag({content:fs.readFileSync(file,'utf8')});
const shuttle=await page.evaluate(async sources=>{
 const [logo,art]=await Promise.all(sources.map(async src=>{const im=new Image();im.src=src;await im.decode();return im}));
 const api=window.SagsShuttleExport._test,date='2026-12-23',rows=api.normalize([],[],date);
 rows.filter(r=>r.direction==='CXR_NHA')[0].is_custom=true;
 const original=api.drawHoliday({rows,date},logo,'christmas',art);
 const png=original.toDataURL().split(',')[1],bytes=Uint8Array.from(atob(png),c=>c.charCodeAt(0));
 const b=document.createElement('canvas');b.width=1024;b.height=873;
 const t=b.getContext('2d'),div=document.createElement('div');document.body.append(div);
 const checks=[];
 for(const quality of ['low','high']){
  t.imageSmoothingQuality=quality;t.drawImage(original,0,0,1024,873);
  for(const q of [.83,.73]){
   div.style.backgroundImage='url('+b.toDataURL('image/jpeg',q)+')';
   checks.push(await window.checkThumb(div,bytes));
  }
 }
 window.shuttlePreview=b.toDataURL('image/jpeg',.83);
 t.fillStyle='black';t.font='bold 23px Arial';t.fillText('9',230,455);
 div.style.backgroundImage='url('+b.toDataURL('image/jpeg',.83)+')';
 checks.push(await window.checkThumb(div,bytes));div.remove();
 return {w:original.width,h:original.height,checks,png};
},['data:image/png;base64,'+fs.readFileSync('assets/logo-sags.png').toString('base64'),'data:image/webp;base64,'+fs.readFileSync('assets/holiday/tree-card-v356.webp').toString('base64')]);
assert.deepEqual([shuttle.w,shuttle.h,...shuttle.checks],[1300,1108,true,true,true,true,false]);
await page.evaluate(()=>{
 const box=document.querySelector('#chatInput');
 box.innerHTML='<div id="input_line_0"><br></div>';box.setAttribute('contenteditable','true');
 box.parentElement.querySelectorAll('button').forEach(n=>n.remove());
 window.shuttleClicks=0;
 box.onpaste=()=>{
  const label=document.createElement('div'),img=document.createElement('div'),btn=document.createElement('button');
  img.style.cssText='width:70px;height:70px;background-image:url('+window.shuttlePreview+')';
  label.textContent='1 ảnh Xóa tất cả';btn.style.cssText='width:30px;height:30px';
  btn.innerHTML='<i class="fa-send" style="display:block;width:16px;height:16px"></i>';
  box.after(label,img,btn);
  btn.onclick=()=>{
   window.shuttleClicks++;
   const n=document.createElement('article');n.className='msg-item is-me';
   const media=document.createElement('img');media.src=window.shuttlePreview;
   n.append(box.innerText,media);document.body.append(n);img.remove();btn.remove();label.remove();
  };
 };
});
const dispatch=await call({op:'send',pair:modern.pair,payload:{...payload,base64:shuttle.png,caption:'TBĐH gửi lịch xe chạy ngày mai (23/12/2026)'}});
assert.ok(dispatch.verified,dispatch.error);
assert.equal(await page.evaluate(()=>shuttleClicks),1);
console.log('PASS shuttle 1300x1108 to 1024x873 JPEG DIV, wrong digit blocked, exactly one simulated click and receipt');
const jpegDiv=await page.evaluate(async()=>{
 const a=document.createElement('canvas');a.width=800;a.height=300;
 const ctx=a.getContext('2d');
 function draw(day){
  ctx.fillStyle='#102848';ctx.fillRect(0,0,800,300);ctx.fillStyle='#65e1ca';ctx.font='bold 50px sans-serif';ctx.fillText('SAGS CXR · GỬI THỬ',100,125);
  ctx.fillStyle='white';ctx.font='30px sans-serif';ctx.fillText('Ảnh kiểm tra kết nối AUTO ZALO '+day,100,195);
 }
 draw('23');
 const bytes=Uint8Array.from(atob(a.toDataURL().split(',')[1]),c=>c.charCodeAt(0));
 const div=document.createElement('div');document.body.append(div);
 const test=q=>{div.style.backgroundImage='url('+a.toDataURL('image/jpeg',q)+')';return window.checkThumb(div,bytes)};
 const results=[await test(.83),await test(.67),await test(.95)];
 draw('28');results.push(await test(.83));div.remove();return results;
});
assert.deepEqual(jpegDiv,[true,true,true,false]);
console.log('PASS 800x300 JPEG DIV incl changed digit guard');
const sample=await page.evaluate(()=>{
 const box=document.querySelector('#chatInput');
 box.parentElement.querySelectorAll('button').forEach(n=>n.remove());
 box.innerHTML='<div id="input_line_0"><br></div>';
 const original=document.createElement('canvas');original.width=800;original.height=300;
 const ctx=original.getContext('2d');ctx.fillStyle='navy';ctx.fillRect(0,0,800,300);ctx.fillStyle='white';ctx.fillText('TEST',210,150);
 window.enterCount=0;
 box.onpaste=()=>{
  const label=document.createElement('div');label.textContent='1 ảnh Xoá tất cả';
  const thumb=document.createElement('canvas');thumb.width=240;thumb.height=90;
  thumb.getContext('2d').drawImage(original,0,0,240,90);box.after(label,thumb);
  box.onkeydown=e=>{
   if(e.key!=='Enter')return;
   window.enterCount++;e.preventDefault();
   const sent=document.createElement('article');sent.className='msg-item is-me';
   const media=document.createElement('img');media.src=original.toDataURL();
   sent.append(box.innerText,media);document.body.append(sent);thumb.remove();label.remove();
  };
 };
 return original.toDataURL().split(',')[1];
});
const enterResult=await call({op:'send',pair:modern.pair,payload:{...payload,base64:sample,caption:'Thử gửi bằng Enter'}});
assert.ok(enterResult.verified,enterResult.error);
assert.equal(await page.evaluate(()=>enterCount),1);
assert.equal(await page.evaluate(()=>inlineSent),1);
await page.evaluate(()=>{const box=document.querySelector('#chatInput');box.innerHTML='<div id="input_line_0"><br></div>';const label=document.createElement('div');label.textContent='1 ảnh Xóa tất cả';box.after(label)});
await page.evaluate(()=>document.querySelector('#chatInput').removeAttribute('contenteditable'));
const pending=(await call({op:'diagnose',group:modern.pair.group})).diagnostic;
assert.equal(pending.pendingTray,true);assert.equal(pending.composerFound,false);
assert.equal((await call({op:'preflight',pair:modern.pair})).ok,false);
await page.locator('.header-title').evaluate(n=>n.textContent='Nhóm sai');
assert.equal((await call({op:'pair',group:'Nhóm thử AUTO ZALO'})).ok,false);
assert.equal(await page.evaluate(()=>sends),1);
console.log('PASS current Zalo DOM fixture: exact name/group/ID, selected row, composer and draft guard; no real send');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
