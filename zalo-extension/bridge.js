'use strict';
if(location.origin==='https://sagsdieuhanh-lgtm.github.io'&&location.pathname.startsWith('/MANAGERONDUTY-CXR/'))window.addEventListener('message',async e=>{
 if(e.source!==window||e.origin!==location.origin||e.data?.channel!=='SAGS-ZALO-WEB-REQUEST'||typeof e.data.id!=='string'||!['status','preflight','provision'].includes(e.data.op))return;
 let response;try{response=await chrome.runtime.sendMessage({op:e.data.op,payload:e.data.payload})}catch(err){response={ok:false,error:err.message}}
 window.postMessage({channel:'SAGS-ZALO-WEB-RESPONSE',id:e.data.id,response},location.origin)
});
