'use strict';
importScripts('targets.js');
const API=self.SagsFdsV51;
const MAX=24*1024*1024;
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
 const jobs=targets.map(t=>({id:[hash,t.kind,t.flight,t.date,t.serviceDate,t.route,t.reg].join('|'),hash,filename:p.filename,form:String(p.form||'').slice(0,80),target:t,state:t.ready?'pending':'blocked',note:t.reason||'',at:new Date().toISOString()}));
 const result=await txRun(['pdfs','jobs'],'readwrite',(tx,done)=>{const ps=tx.objectStore('pdfs'),js=tx.objectStore('jobs');ps.put(new Blob([bytes],{type:'application/pdf'}),hash);const ids=[];for(const j of jobs){const q=js.get(j.id);q.onsuccess=()=>{if(!q.result)js.put(j);ids.push(j.id)}}done(ids)});
 return {ok:true,count:jobs.length,targets:jobs.map(j=>({kind:j.target.kind,flight:j.target.flight,date:j.target.date,state:j.state})),hash}
}
async function handle(m,s){
 const manager=isManager(s.url),fds=isFds(s.url),internal=s.url?.startsWith(chrome.runtime.getURL('popup.html'));
 if(m.op==='ping'&&manager)return {ok:true,version:'1.0.0'};
 if(m.op==='enqueue'&&manager)return enqueue(m.payload);
 if(m.op==='list'&&(fds||internal))return {ok:true,jobs:await list()};
 if(!fds)throw Error('Không đúng trang FDS.');
 const tab=s.tab?.id;if(!Number.isInteger(tab))throw Error('Thiếu tab FDS');
 if(m.op==='review'){
  const j=await get('jobs',m.id),url=safeURL(m.url);
  if(!j||j.state!=='pending'||!url||!API.matchTarget(j.target,m.row)||!API.missingCR(m.status))throw Error('Chưa đối chiếu được đúng hồ sơ hoặc CR đã có file.');
  await chrome.storage.session.set({['intent:'+tab]:{id:j.id,url,at:Date.now()}});return {ok:true,url}
 }
 if(m.op==='intent'){const k='intent:'+tab,entry=(await chrome.storage.session.get(k))[k];if(!entry||entry.url!==safeURL(s.url)||Date.now()-entry.at>600000)return {ok:true,job:null};return {ok:true,job:await get('jobs',entry.id)}}
 if(m.op==='claim'){
  const k='intent:'+tab,entry=(await chrome.storage.session.get(k))[k],j=entry&&await get('jobs',entry.id);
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