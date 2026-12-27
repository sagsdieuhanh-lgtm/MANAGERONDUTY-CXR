'use strict';
if(location.origin==='https://sagsdieuhanh-lgtm.github.io'&&location.pathname.startsWith('/MANAGERONDUTY-CXR/'))window.addEventListener('message',async e=>{
 if(e.source!==window||e.origin!==location.origin||e.data?.channel!=='SAGS-ZALO-WEB-REQUEST'||typeof e.data.id!=='string'||!['status','preflight','provision'].includes(e.data.op))return;
 let response;try{response=await chrome.runtime.sendMessage({op:e.data.op,payload:e.data.payload})}catch(err){response={ok:false,error:err.message}}
 window.postMessage({channel:'SAGS-ZALO-WEB-RESPONSE',id:e.data.id,response},location.origin)
});

document.addEventListener('click',async e=>{
 const btn=e.target.closest?.('#zaloTestImage,#zaloTestShuttle');
 if(!e.isTrusted||!btn||btn.disabled||window!==window.top)return;
 const group=document.getElementById(location.protocol==='chrome-extension:'?'group':'shuttleZaloGroup')?.value.trim();
 const output=document.getElementById('zaloTestResult');
 if(!output||!group)return;
 if(!/(?:^|[^\p{L}\p{N}])(?:test|thử)(?:$|[^\p{L}\p{N}])/iu.test(group)){output.textContent='Chỉ thử ảnh tại nhóm TEST hoặc THỬ, không gửi vào nhóm nghiệp vụ.';return;}
 if(!confirm('Gửi thật 1 ảnh mẫu GỬI THỬ đến nhóm “'+group+'”?'))return;
 btn.disabled=true;output.textContent='Đang kiểm tra nhóm và gửi ảnh mẫu…';
 try{
  const r=await chrome.runtime.sendMessage({op:'testImage',group,confirmed:true,format:btn.id==='zaloTestShuttle'?'shuttle':'sample'});
  output.textContent=r?.verified?'Đã xác minh ảnh thử trong nhóm '+group:(r?.error||'Chưa xác minh được. Kiểm tra nhóm trước khi thử lại.');
 }catch{output.textContent='Kiểm tra Zalo Web và tải lại tiện ích.'}finally{btn.disabled=false}
});
