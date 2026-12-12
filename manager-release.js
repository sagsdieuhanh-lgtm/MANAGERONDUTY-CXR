'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports){module.exports=api;return}api.install(root)})(typeof window!=='undefined'?window:globalThis,function(){
 const validVersion=v=>typeof v==='string'&&/^V\d+\.\d+(?:\.\d+)?$/.test(v);
 const validFds=v=>typeof v==='string'&&/^\d+\.\d+\.\d+$/.test(v);
 const validSha=v=>typeof v==='string'&&/^[0-9a-f]{40}$/.test(v);
 function validate(m){return !!m&&validVersion(m.version)&&validSha(m.commit)&&validFds(m.fdsVersion)&&m.fdsZip==='SAGS-FDS-UPLOAD-V'+m.fdsVersion+'.zip'&&/^[0-9a-f]{64}$/.test(m.fdsSha256)&&/^\d+$/.test(String(m.runId))&&/^\d+$/.test(String(m.runNumber))&&Number.isFinite(Date.parse(m.builtAt))}
 function compare(local,sha,remote){if(!validate(remote))return 'unknown';if(local!==remote.version)return 'update';if(!validSha(sha))return 'unknown';return sha===remote.commit?'current':'update'}
 function install(win){
  const doc=win.document,$=id=>doc.getElementById(id),button=$('managerReleaseOpen'),dlg=$('managerReleaseDialog');if(!button||!dlg)return;
  const local=typeof APP_VERSION==='string'?APP_VERSION:'V5.8',sha=doc.querySelector('meta[name=manager-build-sha]')?.content||'';
  const set=(id,v)=>{$(id).textContent=v};
  let sequence=0;
  function ping(){return new Promise(resolve=>{if(!win.crypto?.randomUUID){resolve(null);return}const id=win.crypto.randomUUID(),origin=win.location.origin;let timer;const done=v=>{clearTimeout(timer);win.removeEventListener('message',receive);resolve(v)};function receive(e){if(e.source===win&&e.origin===origin&&e.data?.channel==='SAGS-FDS-RESPONSE'&&e.data.id===id)done(e.data.response?.ok?e.data.response.version:null)}win.addEventListener('message',receive);timer=setTimeout(()=>done(null),2200);win.postMessage({channel:'SAGS-FDS-REQUEST',id,op:'ping'},origin)})}
  async function check(){
   const seq=++sequence;button.dataset.state='unknown';button.textContent=local+' · …';set('managerReleaseLocal',local+(sha?' · '+sha.slice(0,7):''));set('managerReleaseStatus','Đang kiểm tra bản trên Pages…');set('managerReleaseFds','Đang kiểm tra…');$('managerReleaseZip').hidden=true;
   const fds=ping().then(v=>{if(seq===sequence)set('managerReleaseFds',validFds(v)?'V'+v:'Không phản hồi / chưa cài')});
   try{const url=new URL('version.json',doc.baseURI);url.searchParams.set('_',String(Date.now()));const r=await win.fetch(url,{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('HTTP '+r.status);const m=await r.json();if(!validate(m))throw Error('Dữ liệu phát hành không hợp lệ');if(seq!==sequence)return;
    const state=compare(local,sha,m);button.dataset.state=state;button.textContent=local+(state==='current'?' ✓':state==='update'?' ↑':' ?');
    set('managerReleaseLive',m.version);set('managerReleaseStatus',state==='current'?'ĐÃ PHÁT HÀNH · ĐANG CHẠY ĐÚNG BẢN':state==='update'?'Có bản phát hành khác · lưu và bấm CẬP NHẬT TRANG':'Đọc được bản phát hành nhưng chưa đối chiếu được commit máy');
    set('managerReleaseBuild','#'+m.runNumber+' · '+m.commit.slice(0,7));set('managerReleaseTime',new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'medium'}).format(new Date(m.builtAt)));set('managerReleaseFdsLive','V'+m.fdsVersion);
    const zip=$('managerReleaseZip');zip.href=new URL(m.fdsZip,doc.baseURI).href;zip.download=m.fdsZip;zip.textContent='TẢI FDS V'+m.fdsVersion;zip.hidden=false;$('managerReleaseRun').href='https://github.com/sagsdieuhanh-lgtm/MANAGERONDUTY-CXR/actions/runs/'+m.runId;
   }catch(e){if(seq!==sequence)return;button.dataset.state='unknown';button.textContent=local+' · ?';set('managerReleaseLive','Chưa xác minh');set('managerReleaseStatus','Không đọc được bản phát hành: '+e.message);set('managerReleaseBuild','—');set('managerReleaseTime','—');set('managerReleaseFdsLive','—')}
   await fds
  }
  button.onclick=()=>{if(!dlg.open)dlg.showModal();void check()};$('managerReleaseClose').onclick=()=>dlg.close();$('managerReleaseCheck').onclick=check;$('managerReleaseReload').onclick=()=>{if(win.confirm('Đã lưu hồ sơ đang thao tác? Tải lại để nhận bản mới?')){const url=new URL(win.location.href);url.searchParams.set('_release',String(Date.now()));win.location.assign(url.href)}};
  void check()
 }
 return {validate,compare,install}
});