'use strict';
const managerPath='/MANAGERONDUTY-CXR/';
if(location.origin==='https://sagsdieuhanh-lgtm.github.io'&&location.pathname.startsWith(managerPath)){
 window.addEventListener('message',async e=>{
  if(e.source!==window||e.origin!==location.origin||e.data?.channel!=='SAGS-FDS-REQUEST'||typeof e.data?.id!=='string')return;
  const {id,op,payload}=e.data;
  if(!['ping','enqueue'].includes(op))return;
  let response;try{response=await chrome.runtime.sendMessage({op,payload})}catch(err){response={ok:false,error:String(err.message||err)}}
  window.postMessage({channel:'SAGS-FDS-RESPONSE',id,response},location.origin)
 });
}