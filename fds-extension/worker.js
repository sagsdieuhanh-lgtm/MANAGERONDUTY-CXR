'use strict';
importScripts('targets.js');
const API=self.SagsFdsV51;
const MAX=24*1024*1024, BASE='https://web.sagscxr.vn/FDS/FileDoc/', AUTO_KEY='fds-auto-batch-v2';
let serial=Promise.resolve();
function exclusive(fn){const p=serial.then(fn,fn);serial=p.catch(()=>{});return p}
const getAuto=async()=>(await chrome.storage.session.get(AUTO_KEY))[AUTO_KEY];
const putAuto=x=>chrome.storage.session.set({[AUTO_KEY]:x});
const fresh=x=>x&&Date.now()-x.at<600000;
// Track navigation targets even when FDS creates a new tab with noopener.
function receiptKind(url,j){try{const u=new URL(url);if(u.origin!==new URL(BASE).origin)return '';if(safeURL(url)===j.detailURL)return 'detail';if(/^\/fds\/filedoc\/(?:default\.aspx)?$/i.test(u.pathname)&&!u.search&&!u.hash)return 'list';return ''}catch{return ''}}
async function trackReceipt(source,child,url){
 if(!Number.isInteger(source)||!Number.isInteger(child)||source===child)return;
 return exclusive(async()=>{const x=await getAuto();if(!fresh(x)||x.tab!==source||!['detail','verify'].includes(x.phase))return;const j=await get('jobs',x.ids[x.index]);if(j?.state!=='submitted')return;if(url&&url!=='about:blank'&&!receiptKind(url,j))return;const receipts={...(x.receipts||{}),[child]:{job:j.id,source}};await putAuto({...x,receipts,at:Date.now()})})
}
chrome.webNavigation?.onCreatedNavigationTarget?.addListener(e=>{if(e.sourceFrameId===0)void trackReceipt(e.sourceTabId,e.tabId,e.url).catch(()=>{})});
chrome.tabs.onCreated?.addListener(t=>{if(Number.isInteger(t.openerTabId))void trackReceipt(t.openerTabId,t.id,t.pendingUrl||t.url).catch(()=>{})});
async function closeReceiptTabs(x,j,extra){
 const ids=new Set(Object.entries(x.receipts||{}).filter(([,r])=>r.job===j.id&&r.source===x.tab).map(([id])=>Number(id)));if(Number.isInteger(extra))ids.add(extra);
 for(const id of ids){if(id===x.tab)continue;try{const child=await chrome.tabs.get(id);if(receiptKind(child.url,j)&&(x.receipts?.[id]?.job===j.id||child.openerTabId===x.tab))await chrome.tabs.remove(id)}catch{}}
}
async function autoStart(ids){
 if(!ids.length)return {started:false,note:'Không có đích CHỜ đủ dữ liệu; kiểm tra chặng, ngày hoặc trạng thái đã gửi/đã xác minh.'};
 return exclusive(async()=>{
  let x=await getAuto();
  if(fresh(x)){try{await chrome.tabs.get(x.tab);x={...x,ids:[...new Set([...x.ids,...ids])],at:Date.now()};await putAuto(x);await chrome.tabs.update(x.tab,{active:true});return {started:true,queued:true}}catch{}}
  if(x?.tab!=null){await chrome.storage.session.set({['intent:'+x.tab]:null});await putAuto(null)}
  const t=await chrome.tabs.create({url:'about:blank',active:true});
  x={tab:t.id,ids,index:0,phase:'mode',at:Date.now(),steps:0};
  await putAuto(x);
  try{await chrome.tabs.update(t.id,{url:BASE});return {started:true}}catch(e){await putAuto(null);return {started:false,note:'Không mở được FDS: '+e.message}}
 })
}
async function autoHandle(m,s,tab){
 return exclusive(async()=>{
  const x=await getAuto();
  if(!fresh(x)){if(m.op==='autoContext'){const key='fds-summary:'+tab,summary=(await chrome.storage.session.get(key))[key];if(summary&&isListURL(s.url)){await chrome.storage.session.set({[key]:null});return {ok:true,job:null,summary}}return {ok:true,job:null}}return {ok:false,error:'Phiên tự động đã hết.'}}
  const id=x.ids[x.index],j=await get('jobs',id);
  if(x.tab!==tab){
   const kind=j&&receiptKind(s.url,j),tracked=x.receipts?.[tab]?.job===id&&x.receipts?.[tab]?.source===x.tab;
   const receipt=(tracked||s.tab?.openerTabId===x.tab)&&!!kind&&j?.state==='submitted'&&['detail','verify'].includes(x.phase);
   if(m.op==='autoContext')return receipt?{ok:true,receiptOnly:true,target:j.target,id:j.id,filename:j.filename,detailURL:j.detailURL,receiptKind:kind}:{ok:true,job:null};
   if(m.op!=='autoPopupReceipt'||!receipt||m.id!==id||(kind==='detail'&&!API.matchHeading(j.target,m.heading)))throw Error('Không đúng tab kết quả FDS.');
   // A verified receipt can finish the current destination directly. Never claim/upload from a child.
   if(kind==='detail'&&m.filename===j.filename){
    const verified=await mutate(id,k=>k.state==='submitted'?{...k,state:'verified',note:'Đã xác minh đúng tên PDF tại tab kết quả FDS.'+(m.warning?' Cảnh báo: '+String(m.warning).slice(0,500):''),verifiedAt:new Date().toISOString()}:null);
    if(!verified.ok)throw Error(verified.error);
    await closeReceiptTabs(x,j,tab);
    return advanceAuto(x,verified.job,{op:'autoNext'});
   }
   // No proof: return to the original tab and re-open the exact detail once. Do not treat a list popup as success.
   await closeReceiptTabs(x,j,tab);
   if(!x.receiptReloaded){
    await putAuto({...x,phase:'verify',receiptReloaded:true,steps:x.steps+1,at:Date.now()});
    await chrome.tabs.update(x.tab,{url:j.detailURL,active:true});
   }else await chrome.tabs.update(x.tab,{active:true});
   return {ok:true,handled:true};
  }
  if(!j)return {ok:false,error:'Không còn tác vụ trong hàng đợi.'};
  if(m.op==='autoContext')return {ok:true,job:j,phase:x.phase};
  if(m.id!==id)throw Error('Tác vụ tự động đã thay đổi.');
  if(m.op==='autoOpenDetail'){
   const key='intent:'+tab,entry=(await chrome.storage.session.get(key))[key];
   if(x.phase!=='detail'||j.state!=='pending'||x.popup||!isListURL(s.url)||entry?.id!==id||safeURL(m.url)!==entry.url)throw Error('Không xác minh được trang mở CR.');
   let win,child;
   try{
    win=await chrome.windows.create({url:'about:blank',type:'popup',width:700,height:700,focused:true});
    child=win.tabs?.[0]?.id;if(!Number.isInteger(child)||child===tab)throw Error('Không nhận diện được tab popup.');
    await chrome.storage.session.set({[key]:null,['intent:'+child]:entry});
    await putAuto({...x,tab:child,listTab:tab,popup:{tab:child,windowId:win.id,url:entry.url},at:Date.now()});
    await chrome.tabs.update(child,{url:entry.url});return {ok:true,opened:true}
   }catch(e){await chrome.storage.session.set({[key]:entry,...(Number.isInteger(child)?{['intent:'+child]:null}:{})});await putAuto(x);if(Number.isInteger(child)&&child!==tab){try{await chrome.tabs.remove(child)}catch{}}throw Error('Không mở được popup FDS: '+e.message)}
  }
  if(m.op==='autoStop'){
   await mutate(id,k=>({...k,note:String(m.reason||'Tạm dừng tự động').slice(0,500)}));await putAuto(null);return {ok:true}
  }
  if(m.op==='autoPhase'){
   const transitions={mode:'filter',filter:'match',match:'detail',detail:'verify'};
   if(x.phase!==m.from||transitions[x.phase]!==m.to)throw Error('Sai trình tự tự động.');
   if(x.steps>=8)throw Error('Quá số bước tự động.');
   await putAuto({...x,phase:m.to,steps:x.steps+1,at:Date.now()});return {ok:true}
  }
  if(m.op==='autoReplaceBegin'){
   const entry=(await chrome.storage.session.get('intent:'+tab))['intent:'+tab];
   if(x.phase!=='detail'||j.state!=='pending'||j.replaceAttempt||entry?.id!==id||safeURL(s.url)!==entry.url||!API.matchHeading(j.target,m.heading)||m.confirmed!==true||m.control!=='ctl22_ImageButton1')throw Error('Chưa xác minh quyền thay file CR hoặc đã yêu cầu xóa trước đó.');
   const oldFile=String(m.oldFile||'').slice(0,220);
   const changed=await mutate(id,k=>k.state==='pending'&&!k.replaceAttempt?{...k,replaceAttempt:{url:entry.url,oldFile,at:new Date().toISOString()},note:'Đã xác nhận xóa CR cũ; chờ kiểm tra CR trống.'}:null);
   if(!changed.ok)throw Error(changed.error);
   await putAuto({...x,phase:'replace',steps:x.steps+1,at:Date.now()});return {ok:true};
  }
  if(m.op==='autoReplaceReady'){
   if(x.phase!=='replace'||j.state!=='pending'||!j.replaceAttempt||safeURL(s.url)!==j.replaceAttempt.url||!API.matchHeading(j.target,m.heading)||m.vacant!==true)throw Error('Chưa xác minh CR trống sau khi xóa.');
   await putAuto({...x,phase:'detail',steps:x.steps+1,at:Date.now()});return {ok:true};
  }
  if(m.op==='autoReloadReceipt'){
   if(x.phase!=='detail'||j.state!=='submitted'||safeURL(s.url)!==j.detailURL||!API.matchHeading(j.target,m.heading))throw Error('Chưa xác minh được trang chờ kết quả.');
   await putAuto({...x,phase:'verify',steps:x.steps+1,at:Date.now()});
   try{await chrome.tabs.update(x.tab,{url:j.detailURL,active:true})}catch(e){await putAuto({...x,at:Date.now()});throw e}return {ok:true,navigated:true};
  }
  if(m.op==='autoVerify'){
   if(x.phase!=='verify'||j.state!=='submitted'||safeURL(s.url)!==j.detailURL||!API.matchHeading(j.target,m.heading)||m.filename!==j.filename)throw Error('Chưa xác minh đúng PDF tại CR.');
   return mutate(id,k=>k.state==='submitted'?{...k,state:'verified',note:'Đã kiểm tra tên PDF trong CR sau khi tải lại FDS.'+(m.warning?' Cảnh báo FDS: '+String(m.warning).slice(0,500):''),verifiedAt:new Date().toISOString()}:null)
  }
  if(m.op==='autoNext'||m.op==='autoUnconfirmed'||m.op==='autoSkip'){
   return advanceAuto(x,j,m);
  }
  throw Error('Lệnh tự động không hỗ trợ.')
 })
}
async function advanceAuto(x,j,m){const id=j.id;
   const uncertain=m.op==='autoUnconfirmed',skipped=m.op==='autoSkip';
   if(uncertain){
    if(j.state!=='submitted'||!['detail','verify'].includes(x.phase)||!safeURL(j.detailURL))throw Error('Không được bỏ qua đích chưa cấp file.');
    const updated=await mutate(id,k=>k.state==='submitted'?{...k,note:'Đã cấp PDF, chưa xác minh trên FDS. Không tự gửi lại. '+String(m.reason||'').slice(0,260)}:null);
    if(!updated.ok)throw Error(updated.error);
   }else if(skipped){
    if(j.state!=='pending'||!['filter','match','detail','replace'].includes(x.phase))throw Error('Không được bỏ qua ngoài bước đối chiếu.');
    const updated=await mutate(id,k=>k.state==='pending'?{...k,note:'CHƯA UPLOAD: '+String(m.reason||'Không xác minh được hồ sơ').slice(0,420)}:null);if(!updated.ok)throw Error(updated.error);
   }else if(j.state!=='verified')throw Error('Chưa xác minh đích hiện tại.');
   await closeReceiptTabs(x,j);
   const results=[...(x.results||[]),{kind:j.target.kind,flight:j.target.flight,date:j.target.date,state:skipped?'pending':uncertain?'submitted':'verified',note:skipped||uncertain?String(m.reason||'').slice(0,420):String(j.note||'').slice(0,600),regWarning:j.regWarning||''}];
   let index=x.index+1;
   // Only independently matched, pending destinations may receive a file. Do not re-claim a submitted or verified job.
   while(index<x.ids.length){const next=await get('jobs',x.ids[index]);if(next?.state==='pending')break;if(next)results.push({kind:next.target.kind,flight:next.target.flight,date:next.target.date,state:next.state,regWarning:next.regWarning||''});index++}
   if(x.popup&&Number.isInteger(x.listTab)){
    const dest=x.listTab,done=index>=x.ids.length;
    const listTab=await chrome.tabs.get(dest).catch(()=>null);
    if(!listTab||!isListURL(listTab.url)){
     await putAuto(null);
     return {ok:true,done:true,results,navigated:false,note:'Tab danh sách không còn ở FDS. Đã dừng.'};
    }
    await chrome.storage.session.set({['intent:'+x.tab]:null,['intent:'+dest]:null,...(done?{['fds-summary:'+dest]:{ok:true,done:true,results}}:{})});
    await putAuto(done?null:{...x,tab:dest,listTab:null,popup:null,index,results,phase:'mode',at:Date.now(),steps:0,receipts:{},receiptReloaded:false,closeChecked:false});
    try{await chrome.tabs.update(dest,{url:BASE,active:true})}catch(e){await putAuto(null);return {ok:true,done:true,results,navigated:false,note:'Tab danh sách đã đóng; kiểm tra hàng đợi.'}}
    try{const p=await chrome.tabs.get(x.popup.tab);if(p.windowId===x.popup.windowId&&(safeURL(p.url)===x.popup.url||isListURL(p.url)))await chrome.tabs.remove(x.popup.tab)}catch{}
    return {ok:true,done,results,navigated:true}
   }
   if(index>=x.ids.length){await chrome.storage.session.set({['intent:'+x.tab]:null});await putAuto(null);return {ok:true,done:true,results}}
   await chrome.storage.session.set({['intent:'+x.tab]:null});
   await putAuto({...x,index,results,phase:'mode',at:Date.now(),steps:0,receipts:{},receiptReloaded:false,closeChecked:false});
   // Return to list in the owned tab, independent of whichever popup is foreground.
   try{await chrome.tabs.update(x.tab,{url:BASE,active:true});return {ok:true,done:false,results,navigated:true}}catch{return {ok:true,done:false,results,navigated:false}}
}
// FDS may close its own document popup before its content script can report a result.
// The worker owns the next destination; never re-send a claimed ARR and never close the Manager tab.
chrome.tabs.onRemoved?.addListener(tab=>{void exclusive(async()=>{
 const x=await getAuto();if(!fresh(x))return;
 if(x.listTab===tab){await putAuto(null);return}
 if(x.tab!==tab)return;
 if(!x.popup||!Number.isInteger(x.listTab)){await putAuto(null);return}
 const j=await get('jobs',x.ids[x.index]);if(!j){await putAuto(null);return}
 // An unload can race the POST response. Open only the saved detail for a
 // read-only receipt check. Never transfer the upload intent to this tab.
 if(j.state==='submitted'&&!x.closeChecked&&safeURL(j.detailURL)&&j.detailURL===x.popup.url){
  let child;
  try{
   const win=await chrome.windows.create({url:'about:blank',type:'popup',width:700,height:700,focused:false});
   child=win.tabs?.[0]?.id;
   if(!Number.isInteger(child)||child===x.listTab||child===tab)throw Error('Popup không hợp lệ');
   await chrome.storage.session.set({['intent:'+tab]:null});
   await putAuto({...x,tab:child,popup:{tab:child,windowId:win.id,url:j.detailURL},
    closeChecked:true,phase:'verify',at:Date.now()});
   await chrome.tabs.update(child,{url:j.detailURL});
   return;
  }catch(e){
   await putAuto(x);
   if(Number.isInteger(child)&&child!==x.listTab&&child!==tab)await chrome.tabs.remove(child).catch(()=>{});
  }
 }
 const op=j.state==='verified'?'autoNext':j.state==='submitted'?'autoUnconfirmed':j.state==='pending'?'autoSkip':null;
 if(!op){await putAuto(null);return}
 await advanceAuto(x,j,{op,reason:j.state==='submitted'?'FDS tự đóng popup sau khi chuẩn bị gửi; chưa xác minh CR. Không gửi lại.':'Popup FDS đóng trước khi gửi PDF.'});
}).catch(e=>console.error('FDS popup recovery:',e.message))});
const dbOpen=()=>new Promise((resolve,reject)=>{const q=indexedDB.open('sags-fds-queue-v1',1);q.onupgradeneeded=()=>{q.result.createObjectStore('pdfs');q.result.createObjectStore('jobs',{keyPath:'id'})};q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)});
async function txRun(stores,mode,fn){const db=await dbOpen();try{return await new Promise((resolve,reject)=>{const tx=db.transaction(stores,mode);let result;fn(tx,x=>result=x);tx.oncomplete=()=>resolve(result);tx.onerror=tx.onabort=()=>reject(tx.error||Error('Không lưu được hàng đợi'))})}finally{db.close()}}
const get=(store,id)=>txRun([store],'readonly',(tx,done)=>{const q=tx.objectStore(store).get(id);q.onsuccess=()=>done(q.result)});
const list=()=>txRun(['jobs'],'readonly',(tx,done)=>{const q=tx.objectStore('jobs').getAll();q.onsuccess=()=>done(q.result.sort((a,b)=>b.at.localeCompare(a.at)))});
async function mutate(id,fn){return txRun(['jobs'],'readwrite',(tx,done)=>{const st=tx.objectStore('jobs'),q=st.get(id);q.onsuccess=()=>{const old=q.result;if(!old){done({ok:false,error:'Không có công việc'});return}const next=fn(old);if(!next){done({ok:false,error:'Trạng thái đã thay đổi; không tự gửi lại'});return}st.put(next);done({ok:true,job:next})}})}
const safeURL=s=>{try{const u=new URL(s);return u.origin==='https://web.sagscxr.vn'&&u.pathname.toLowerCase()==='/fds/filedoc/displaypage.aspx'&&/^\d+$/.test(u.searchParams.get('id')||'')&&[...u.searchParams.keys()].length===1&&!u.hash?u.href:null}catch{return null}};
const isManager=s=>{try{const u=new URL(s);return u.origin==='https://sagsdieuhanh-lgtm.github.io'&&u.pathname.startsWith('/MANAGERONDUTY-CXR/')}catch{return false}};
const isFds=s=>{try{const u=new URL(s);return u.origin==='https://web.sagscxr.vn'&&u.pathname.toLowerCase().startsWith('/fds/filedoc/')}catch{return false}};
function sameDocument(k,j){
 return k.hash===j.hash&&k.target.kind===j.target.kind&&k.target.flight===j.target.flight&&
  k.target.date===j.target.date&&k.target.route===j.target.route;
}
async function enqueue(p){
 if(!p||typeof p.base64!=='string'||p.base64.length>Math.ceil(MAX/3)*4+4||typeof p.filename!=='string'||!p.filename.toLowerCase().endsWith('.pdf')||p.filename.length>220)throw Error('PDF không hợp lệ hoặc quá 24 MB');
 const bytes=Uint8Array.from(atob(p.base64),c=>c.charCodeAt(0));if(bytes.length>MAX||new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')throw Error('Không phải PDF hợp lệ');
 const targets=API.targets(p.flight);if(!targets.length)throw Error('Chưa có số hiệu ARR/DEP');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 const jobs=targets.map(t=>({id:[hash,t.kind,t.flight,t.date,t.serviceDate,t.route,t.reg,p.filename].join('|'),hash,filename:p.filename,form:String(p.form||'').slice(0,80),target:t,state:t.ready?'pending':'blocked',note:t.reason||'',at:new Date().toISOString()}));
 const result=await txRun(['pdfs','jobs'],'readwrite',(tx,done)=>{const ps=tx.objectStore('pdfs'),js=tx.objectStore('jobs');ps.put(new Blob([bytes],{type:'application/pdf'}),hash);const resolved=[];
 // Same PDF and FDS leg, even if Manager changed the filename or registration.
 // Read and insert in one IndexedDB transaction to serialize concurrent exports.
 const prior=js.getAll();
 prior.onsuccess=()=>{
  for(const j of jobs){
   const matches=prior.result.filter(k=>sameDocument(k,j));
   const old=matches.find(k=>['submitted','verified'].includes(k.state))||matches.find(k=>k.id===j.id);
   if(!old)js.put(j);
   resolved.push(old||j);
  }
 };
 done(resolved)});
 let auto={started:false};if(p.auto===true){try{auto=await autoStart(result.filter(j=>j.state==='pending').map(j=>j.id))}catch(e){auto={started:false,note:'Không khởi động FDS: '+e.message}}}return {ok:true,count:jobs.length,targets:await Promise.all(result.map(async j=>{const stored=await get('jobs',j.id)||j;return {kind:stored.target.kind,flight:stored.target.flight,date:stored.target.date,state:stored.state,note:stored.note,regWarning:stored.regWarning||stored.target.regWarning||''}})),hash,auto}
}

function isListURL(raw){try{const u=new URL(raw);return u.origin===new URL(BASE).origin&&/^\/fds\/filedoc\/(?:default\.aspx)?$/i.test(u.pathname)&&!u.hash}catch{return false}}
async function detailDisposition(s,tab){
 let opener=null,popup=false;
 if(Number.isInteger(s.tab?.openerTabId)&&s.tab.openerTabId!==tab){try{const p=await chrome.tabs.get(s.tab.openerTabId);if(isListURL(p.url))opener=p}catch{}}
 if(Number.isInteger(s.tab?.windowId)){try{popup=(await chrome.windows.get(s.tab.windowId)).type==='popup'}catch{}}
 return {opener,popup}
}
async function closeDetail(m,s,tab){
 return exclusive(async()=>{
  const j=await get('jobs',m.id);
  if(!j||!['submitted','verified'].includes(j.state)||safeURL(s.url)!==j.detailURL||!API.matchHeading(j.target,m.heading)||m.confirmed!==true)throw Error('Chỉ đóng/tiếp tục từ đúng hồ sơ CR đã cấp PDF.');
  const active=await getAuto(),sameJob=fresh(active)&&active.ids[active.index]===j.id;
  const {opener,popup}=await detailDisposition(s,tab);
  let current=j;
  if(m.verified===true&&j.state==='submitted'){
   const r=await mutate(j.id,k=>k.state==='submitted'?{...k,state:'verified',note:'Nhân viên đã đối chiếu file CR trước khi đóng cửa sổ.',verifiedAt:new Date().toISOString()}:null);
   if(!r.ok)throw Error(r.error);current=r.job
  }
  // An explicit close may advance a distinct pending destination, never re-claim this PDF.
  if(sameJob){
   if(m.continue!==true){await putAuto(null);await chrome.storage.session.set({['intent:'+active.tab]:null})}
   else {
    const result=await advanceAuto(active,current,{op:current.state==='verified'?'autoNext':'autoUnconfirmed',reason:'Nhân viên đóng cửa sổ; CR chưa xác minh. Không gửi lại.'});
    if(tab!==active.tab){try{const t=await chrome.tabs.get(tab);if(safeURL(t.url)===j.detailURL)await chrome.tabs.remove(tab)}catch{}}
    else if(result.done){if(popup)await chrome.tabs.remove(tab);else await chrome.tabs.update(tab,{url:BASE})}
    return {ok:true,continued:!result.done,closed:tab!==active.tab||result.done&&popup}
   }
  }
  // A different live batch must not be replaced or redirected.
  const otherBatch=fresh(active)&&!sameJob;
  const pending=m.continue===true&&!otherBatch&&j.target.kind==='ARR'?(await list()).filter(k=>k.state==='pending'&&k.hash===j.hash&&k.filename===j.filename&&k.target.kind==='DEP'&&k.target.serviceDate===j.target.serviceDate):[];
  if(pending.length===1){
   let next=opener?.id;
   if(!Number.isInteger(next)&&!popup)next=tab;
   if(!Number.isInteger(next)){
    // Open a tab in a normal browser window without resizing or maximizing any window.
    let normal;try{normal=(await chrome.windows.getAll({windowTypes:['normal']})).find(w=>w.focused)||(await chrome.windows.getAll({windowTypes:['normal']}))[0]}catch{}
    if(!normal)throw Error('Không tìm thấy cửa sổ trình duyệt chính. Đóng popup rồi mở hàng đợi DEP.');
    next=(await chrome.tabs.create({windowId:normal.id,url:'about:blank',active:true})).id
   }
   await chrome.storage.session.set({['intent:'+next]:null});
   await putAuto({tab:next,ids:[pending[0].id],index:0,phase:'mode',at:Date.now(),steps:0});
   try{await chrome.tabs.update(next,{url:BASE,active:true})}catch(e){await putAuto(null);throw e}
   if(next!==tab)await chrome.tabs.remove(tab);
   return {ok:true,continued:true,closed:next!==tab}
  }
  if(popup||opener){await chrome.tabs.remove(tab);return {ok:true,closed:true,continued:false}}
  if(!otherBatch||active.tab!==tab){await chrome.tabs.update(tab,{url:BASE});return {ok:true,closed:false,continued:false}}
  throw Error('Tab đang thuộc tác vụ khác. Không đóng tự động.')
 })
}
async function handle(m,s){
 const manager=isManager(s.url),fds=isFds(s.url),internal=s.url?.startsWith(chrome.runtime.getURL('popup.html'));
 if(m.op==='ping'&&manager)return {ok:true,version:'2.0.10'};
 if(m.op==='enqueue'&&manager)return enqueue(m.payload);
 if(m.op==='list'&&(fds||internal))return {ok:true,jobs:await list()};
 if(!fds)throw Error('Không đúng trang FDS.');
 const tab=s.tab?.id;if(!Number.isInteger(tab))throw Error('Thiếu tab FDS');
 if(['autoContext','autoPhase','autoStop','autoVerify','autoNext','autoUnconfirmed','autoSkip','autoReloadReceipt','autoPopupReceipt','autoReplaceBegin','autoReplaceReady','autoOpenDetail'].includes(m.op))return autoHandle(m,s,tab);
 if(m.op==='review'){
  const j=await get('jobs',m.id),url=safeURL(m.url);const active=await getAuto();if(fresh(active)&&active.tab===tab&&(active.ids[active.index]!==m.id||active.phase!=='match'))throw Error('Không đúng tác vụ đang đối chiếu.');
  const empty=API.missingCR(m.status)||(m.status===''&&m.upload===true),replacement=!empty&&m.replacement===true&&fresh(active)&&active.tab===tab&&active.ids[active.index]===m.id&&active.phase==='match';if(!j||j.state!=='pending'||!url||!API.matchTarget(j.target,m.row)||(!empty&&!replacement))throw Error('Chưa đối chiếu được đúng hồ sơ hoặc CR đã có file.');
  const regWarning=API.registrationWarning(j.target,m.row);const checked=await mutate(j.id,k=>k.state==='pending'?{...k,regWarning,fdsReg:API.reg(m.row.reg)}:null);if(!checked.ok)throw Error(checked.error);
  await chrome.storage.session.set({['intent:'+tab]:{id:j.id,url,at:Date.now(),replacement}});return {ok:true,url,regWarning,replacement}
 }
 if(m.op==='intent'){const k='intent:'+tab,entry=(await chrome.storage.session.get(k))[k];if(!entry||entry.url!==safeURL(s.url)||Date.now()-entry.at>600000)return {ok:true,job:null};return {ok:true,job:await get('jobs',entry.id)}}
 if(m.op==='claim'||m.op==='prepare')return exclusive(async()=>{
  const k='intent:'+tab,entry=(await chrome.storage.session.get(k))[k],j=entry&&await get('jobs',entry.id);const active=await getAuto();if(fresh(active)&&active.tab===tab&&(active.ids[active.index]!==m.id||active.phase!=='detail'))throw Error('Không đúng tác vụ đang cấp PDF.');
  if(!j||j.id!==m.id||entry.url!==safeURL(s.url)||Date.now()-entry.at>600000||!API.matchHeading(j.target,m.heading))throw Error('Không xác minh được trang chi tiết.');
  if(j.state!=='pending')throw Error('Trạng thái đã thay đổi; không tự gửi lại');
  const automatic=fresh(active)&&active.tab===tab&&active.ids[active.index]===j.id&&active.phase==='detail';
  if(m.op==='prepare'&&!automatic)throw Error('Không đúng tác vụ AUTO đang chuẩn bị PDF.');
  if(m.prepared===true&&(!automatic||entry.preparedAt==null||Date.now()-entry.preparedAt>120000))throw Error('PDF chưa được chuẩn bị trong đúng popup.');
  const blob=await get('pdfs',j.hash);if(!blob)throw Error('PDF không còn trong hàng đợi.');
  let base64;if(m.op==='prepare'||m.prepared!==true){const bytes=new Uint8Array(await blob.arrayBuffer());let b='';for(let i=0;i<bytes.length;i+=8192)b+=String.fromCharCode(...bytes.subarray(i,i+8192));base64=btoa(b)}
  // Preparation does not claim or mark the file submitted. Only the dispatch-intent claim is atomic.
  if(m.op==='prepare'){await chrome.storage.session.set({[k]:{...entry,preparedAt:Date.now()}});return {ok:true,base64,filename:j.filename,size:blob.size}}
  // Claims are serialized, including jobs queued under different filenames before either claim.
  const duplicate=(await list()).some(k=>sameDocument(k,j)&&['submitted','verified'].includes(k.state));
  if(duplicate)throw Error('PDF này đã được cấp cho cùng chuyến. Không gửi lại.');
  const result=await mutate(j.id,x=>x.state==='pending'?{...x,state:'submitted',note:'Đã ghi nhận ý định gửi PDF vào CR; chưa xác minh FDS nhận file. Không tự gửi lại.',submittedAt:new Date().toISOString(),detailURL:entry.url}:null);
  if(!result.ok)return result;return {ok:true,...(base64===undefined?{}:{base64}),filename:j.filename}
 })
 if(m.op==='closeDetail')return closeDetail(m,s,tab);
 if(m.op==='verify'){
  const j=await get('jobs',m.id);if(!j||j.state!=='submitted'||safeURL(s.url)!==j.detailURL||!API.matchHeading(j.target,m.heading)||m.confirmed!==true)throw Error('Chỉ xác nhận tại đúng hồ sơ đã gửi.');
  return mutate(j.id,x=>x.state==='submitted'?{...x,state:'verified',note:'Nhân viên đã đối chiếu file trên FDS.',verifiedAt:new Date().toISOString()}:null)
 }
 throw Error('Yêu cầu không được hỗ trợ.');
}
chrome.runtime.onMessage.addListener((m,s,reply)=>{handle(m||{},s).then(reply,e=>reply({ok:false,error:e.message||String(e)}));return true});