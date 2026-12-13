'use strict';
// Runs in the page MAIN world at document_start. Only informational alerts during a claimed AUTO CR upload.
(()=>{const KEY='sags-fds-auto-warning-v206';
 function isMissingWarning(value){
 const s=String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().replace(/\s+/g,' ').trim();
 if(!s||s.length>1000||/\b(?:xoa|delete|overwrite|ghi de|replace|thay the|mat du lieu|password|mat khau|confirm|xac nhan|are you sure)\b/.test(s))return false;
 return /\b(?:thieu|chua du|chua day du|khong du|missing|incomplete|insufficient)\b.{0,90}\b(?:du lieu|thong tin|chung tu|tai lieu|ho so|file|data|information|documents?|fields?)\b/.test(s)
 || /\b(?:du lieu|thong tin|chung tu|tai lieu|ho so|file|data|information|documents?|fields?)\b.{0,90}\b(?:thieu|chua du|chua day du|khong du|missing|incomplete|insufficient)\b/.test(s)
 || /\bthieu\s*:\s*(?:gd|ls|pm|cm|od|pnl|adl|cr|fl)\b/.test(s);
}
 const native=window.alert.bind(window);
 window.alert=function(value){
  try{
   const a=JSON.parse(sessionStorage.getItem(KEY)||'null');
   const u=new URL(location.href),list=/^\/fds\/filedoc\/(?:default\.aspx)?$/i.test(u.pathname);
   if(a&&typeof a.id==='string'&&Date.now()<a.until&&u.origin==='https://web.sagscxr.vn'&&(a.url===u.href||list)&&isMissingWarning(value)){
    const warning=String(value).slice(0,500);a.warnings=[...new Set([...(a.warnings||[]),warning])].slice(-5);
    sessionStorage.setItem(KEY,JSON.stringify(a));return;
   }
  }catch{}
  return native(value);
 };
})();
