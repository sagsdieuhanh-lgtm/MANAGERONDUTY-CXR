'use strict';
importScripts('targets.js');
const API=self.SagsFdsV51;
const MAX=24*1024*1024, BASE='https://web.sagscxr.vn/FDS/FileDoc/', AUTO_KEY='fds-auto-batch-v2';
let serial=Promise.resolve();
function exclusive(fn){const p=serial.then(fn,fn);serial=p.catch(()=>{});return p}
const getAuto=async()=>(await chrome.storage.session.get(AUTO_KEY))[AUTO_KEY];
const putAuto=x=>chrome.storage.session.set({[AUTO_KEY]:x});
const fresh=x=>x&&Date.now()-x.at<600000;
async function autoStart(ids){
 if(!ids.length)return {started:false,note:'Không có đích CHỜ đủ dữ liệu; kiểm tra chặng, ngày hoặc trạng thái đã gửi/đã xác minh.'};
 return exclusive(async()=>{
  let x=await getAuto();
  if(fresh(x)&&Date.now()-x.at<120000){try{await chrome.tabs.get(x.tab);x={...x,ids:[...new Set([...x.ids,...ids])],at:Date.now()};await putAuto(x);await chrome.tabs.update(x.tab,{active:true});return {started:true,queued:true}}catch{}}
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
  if(!fresh(x))return m.op==='autoContext'?{ok:true,job:null}:{ok:false,error:'Phiên tự động đã hết.'};
  const id=x.ids[x.index],j=await get('jobs',id);
  if(x.tab!==tab){
   // A popup is not an upload owner. Only an exact receipt page opened by the owned tab can signal a completed postback.
   const receipt=s.tab?.openerTabId===x.tab&&j?.state==='submitted'&&['detail','verify'].includes(x.phase)&&safeURL(s.url)===j.detailURL;
   if(m.op==='autoContext')return receipt?{ok:true,receiptOnly:true,target:j.target,id:j.id}:{ok:true,job:null};
   if(m.op!=='autoPopupReceipt'||!receipt||m.id!==id||!API.matchHeading(j.target,m.heading))throw Error('Không đúng tab FDS được giao.');
   if(x.phase==='detail'){
    await putAuto({...x,phase:'verify',steps:x.steps+1,at:Date.now()});
    try{await chrome.tabs.update(x.tab,{url:j.detailURL,active:true})}catch(e){await putAuto({...x,at:Date.now()});throw e}
   }else await chrome.tabs.update(x.tab,{active:true});
   // Close only this exact related popup, never another user tab. Verification is still performed by the original tab.
   try{const child=await chrome.tabs.get(tab);if(child.openerTabId===x.tab&&safeURL(child.url)===j.detailURL)await chrome.tabs.remove(tab)}catch{}
   return {ok:true,handled:true};
  }
  if(!j)return {ok:false,error:'Không còn tác vụ trong hàng đợi.'};
  if(m.op==='autoContext')return {ok:true,job:j,phase:x.phase};
  if(m.id!==id)throw Error('Tác vụ tự động đã thay đổi.');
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
   const uncertain=m.op==='autoUnconfirmed',skipped=m.op==='autoSkip';
   if(uncertain){
    if(j.state!=='submitted'||!['detail','verify'].includes(x.phase)||!safeURL(j.detailURL))throw Error('Không được bỏ qua đích chưa cấp file.');
    const updated=await mutate(id,k=>k.state==='submitted'?{...k,note:'Đã cấp PDF, chưa xác minh trên FDS. Không tự gửi lại. '+String(m.reason||'').slice(0,260)}:null);
    if(!updated.ok)throw Error(updated.error);
   }else if(skipped){
    if(j.state!=='pending'||!['match','detail','replace'].includes(x.phase))throw Error('Không được bỏ qua ngoài bước đối chiếu.');
    const updated=await mutate(id,k=>k.state==='pending'?{...k,note:'CHƯA UPLOAD: '+String(m.reason||'Không xác minh được hồ sơ').slice(0,420)}:null);if(!updated.ok)throw Error(updated.error);
   }else if(j.state!=='verified')throw Error('Chưa xác minh đích hiện tại.');
   const results=[...(x.results||[]),{kind:j.target.kind,flight:j.target.flight,date:j.target.date,state:skipped?'pending':uncertain?'submitted':'verified',note:skipped||uncertain?String(m.reason||'').slice(0,420):String(j.note||'').slice(0,600),regWarning:j.regWarning||''}];
   let index=x.index+1;
   // Only independently matched, pending destinations may receive a file. Do not re-claim a submitted or verified job.
   while(index<x.ids.length){const next=await get('jobs',x.ids[index]);if(next?.state==='pending')break;if(next)results.push({kind:next.target.kind,flight:next.target.flight,date:next.target.date,state:next.state,regWarning:next.regWarning||''});index++}
   if(index>=x.ids.length){await putAuto(null);return {ok:true,done:true,results}}
   await putAuto({...x,index,results,phase:'mode',at:Date.now(),steps:0});
   // Return to list in the owned tab, independent of whichever popup is foreground.
   try{await chrome.tabs.update(x.tab,{url:BASE,active:true});return {ok:true,done:false,results,navigated:true}}catch{return {ok:true,done:false,results,navigated:false}}
  }
  throw Error('Lệnh tự động không hỗ trợ.')
 })
}
const dbOpen=()=>new Promise((resolve,reject)=>{const q=indexedDB.open('sags-fds-queue-v1',1);q.onupgradeneeded=()=>{q.result.createObjectStore('pdfs');q.result.createObjectStore('jobs',{keyPath:'id'})};q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)});
async function txRun(stores,mode,fn){const db=await dbOpen();try{return await new Promise((resolve,reject)=>{const tx=db.transaction(stores,mode);let result;fn(tx,x=>result=x);tx.oncomplete=()=>resolve(result);tx.onerror=tx.onabort=()=>reject(tx.error||Error('Không lưu được hàng đợi'))})}finally{db.close()}}
const get=(store,id)=>txRun([store],'readonly',(tx,done)=>{const q=tx.objectStore(store).get(id);q.onsuccess=()=>done(q.result)});
const list=()=>txRun(['jobs'],'readonly',(tx,done)=>{const q=tx.objectStore('jobs').getAll();q.onsuccess=()=>done(q.result.sort((a,b)=>b.at.localeCompare(a.at)))});
async function mutate(id,fn){return txRun(['jobs'],'readwrite',(tx,done)=>{const st=tx.objectStore('jobs'),q=st.get(id);q.onsuccess=()=>{const old=q.result;if(!old){done({ok:false,error:'Không có công việc'});return}const next=fn(old);if(!next){done({ok:false,error:'Trạng thái đã thay đổi; không tự gửi lại'});return}st.put(next);done({ok:true,job:next})}})}
const safeURL=s=>{try{const u=new URL(s);return u.origin==='https://web.sagscxr.vn'&&u.pathname.toLowerCase()==='/fds/filedoc/displaypage.aspx'&&/^\d+$/.test(u.searchParams.get('id')||'')&&[...u.searchParams.keys()].length===1&&!u.hash?u.href:null}catch{return null}};
const isManager=s=>{try{const u=new URL(s);return u.origin==='https://sagsdieuhanh-lgtm.github.io'&&u.pathname.startsWith('/MANAGERONDUTY-CXR/')}catch{return false}};
const isFds=s=>{try{const u=new URL(s);return u.origin==='https://web.sagscxr.vn'&&u.pathname.toLowerCase().startsWith('/fds/filedoc/')}catch{return false}};
async function enqueue(p){
 if(!p||typeof p.base64!=='string'||p.base64.length>Math.ceil(MAX/3)*4+4||typeof p.filename!=='string'||!p.filename.toLowerCase().endsWith('.pdf')||p.filename.length>220)throw Error('PDF không hợp lệ hoặc quá 24 MB');
 const bytes=Uint8Array.from(atob(p.base64),c=>c.charCodeAt(0));if(bytes.length>MAX||new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')throw Error('Không phải PDF hợp lệ');
 const targets=API.targets(p.flight);if(!targets.length)throw Error('Chưa có số hiệu ARR/DEP');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 const jobs=targets.map(t=>({id:[hash,t.kind,t.flight,t.date,t.serviceDate,t.route,t.reg,p.filename].join('|'),hash,filename:p.filename,form:String(p.form||'').slice(0,80),target:t,state:t.ready?'pending':'blocked',note:t.reason||'',at:new Date().toISOString()}));
 const result=await txRun(['pdfs','jobs'],'readwrite',(tx,done)=>{const ps=tx.objectStore('pdfs'),js=tx.objectStore('jobs');ps.put(new Blob([bytes],{type:'application/pdf'}),hash);const resolved=[];jobs.forEach((j,i)=>{const q=js.get(j.id);q.onsuccess=()=>{const accept=old=>{const row=old||j;if(!old)js.put(j);resolved[i]=row};if(q.result){accept(q.result);return}const legacy=js.get(j.id.slice(0,-j.filename.length-1));legacy.onsuccess=()=>accept(legacy.result?.filename===j.filename?legacy.result:null)}});done(resolved)});
 let auto={started:false};if(p.auto===true){try{auto=await autoStart(result.filter(j=>j.state==='pending').map(j=>j.id))}catch(e){auto={started:false,note:'Không khởi động FDS: '+e.message}}}return {ok:true,count:jobs.length,targets:await Promise.all(result.map(async j=>{const stored=await get('jobs',j.id)||j;return {kind:stored.target.kind,flight:stored.target.flight,date:stored.target.date,state:stored.state,note:stored.note,regWarning:stored.regWarning||stored.target.regWarning||''}})),hash,auto}
}
async function handle(m,s){
 const manager=isManager(s.url),fds=isFds(s.url),internal=s.url?.startsWith(chrome.runtime.getURL('popup.html'));
 if(m.op==='ping'&&manager)return {ok:true,version:'2.0.7'};
 if(m.op==='enqueue'&&manager)return enqueue(m.payload);
 if(m.op==='list'&&(fds||internal))return {ok:true,jobs:await list()};
 if(!fds)throw Error('Không đúng trang FDS.');
 const tab=s.tab?.id;if(!Number.isInteger(tab))throw Error('Thiếu tab FDS');
 if(['autoContext','autoPhase','autoStop','autoVerify','autoNext','autoUnconfirmed','autoSkip','autoReloadReceipt','autoPopupReceipt','autoReplaceBegin','autoReplaceReady'].includes(m.op))return autoHandle(m,s,tab);
 if(m.op==='review'){
  const j=await get('jobs',m.id),url=safeURL(m.url);const active=await getAuto();if(fresh(active)&&active.tab===tab&&(active.ids[active.index]!==m.id||active.phase!=='match'))throw Error('Không đúng tác vụ đang đối chiếu.');
  const empty=API.missingCR(m.status)||(m.status===''&&m.upload===true),replacement=!empty&&m.replacement===true&&fresh(active)&&active.tab===tab&&active.ids[active.index]===m.id&&active.phase==='match';if(!j||j.state!=='pending'||!url||!API.matchTarget(j.target,m.row)||(!empty&&!replacement))throw Error('Chưa đối chiếu được đúng hồ sơ hoặc CR đã có file.');
  const regWarning=API.registrationWarning(j.target,m.row);const checked=await mutate(j.id,k=>k.state==='pending'?{...k,regWarning,fdsReg:API.reg(m.row.reg)}:null);if(!checked.ok)throw Error(checked.error);
  await chrome.storage.session.set({['intent:'+tab]:{id:j.id,url,at:Date.now(),replacement}});return {ok:true,url,regWarning,replacement}
 }
 if(m.op==='intent'){const k='intent:'+tab,entry=(await chrome.storage.session.get(k))[k];if(!entry||entry.url!==safeURL(s.url)||Date.now()-entry.at>600000)return {ok:true,job:null};return {ok:true,job:await get('jobs',entry.id)}}
 if(m.op==='claim'){
  const k='intent:'+tab,entry=(await chrome.storage.session.get(k))[k],j=entry&&await get('jobs',entry.id);const active=await getAuto();if(fresh(active)&&active.tab===tab&&(active.ids[active.index]!==m.id||active.phase!=='detail'))throw Error('Không đúng tác vụ đang cấp PDF.');
  if(!j||j.id!==m.id||entry.url!==safeURL(s.url)||Date.now()-entry.at>600000||!API.matchHeading(j.target,m.heading))throw Error('Không xác minh được trang chi tiết.');
  const blob=await get('pdfs',j.hash);if(!blob)throw Error('PDF không còn trong hàng đợi.');
  const bytes=new Uint8Array(await blob.arrayBuffer());let b='';for(let i=0;i<bytes.length;i+=8192)b+=String.fromCharCode(...bytes.subarray(i,i+8192));const base64=btoa(b);
  // Atomic claim: after this point do NOT automatically retry, even on navigation or unknown outcome.
  const result=await mutate(j.id,x=>x.state==='pending'?{...x,state:'submitted',note:'Đã cấp file cho FDS; chờ kiểm tra kết quả. Không tự gửi lại.',submittedAt:new Date().toISOString(),detailURL:entry.url}:null);
  if(!result.ok)return result;return {ok:true,base64,filename:j.filename}
 }
 if(m.op==='verify'){
  const j=await get('jobs',m.id);if(!j||j.state!=='submitted'||safeURL(s.url)!==j.detailURL||!API.matchHeading(j.target,m.heading)||m.confirmed!==true)throw Error('Chỉ xác nhận tại đúng hồ sơ đã gửi.');
  return mutate(j.id,x=>x.state==='submitted'?{...x,state:'verified',note:'Nhân viên đã đối chiếu file trên FDS.',verifiedAt:new Date().toISOString()}:null)
 }
 throw Error('Yêu cầu không được hỗ trợ.');
}
chrome.runtime.onMessage.addListener((m,s,reply)=>{handle(m||{},s).then(reply,e=>reply({ok:false,error:e.message||String(e)}));return true});