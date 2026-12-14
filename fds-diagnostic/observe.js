(()=>{
 const send=data=>{try{chrome.runtime.sendMessage(data).catch(()=>{})}catch{}};
 const features=el=>{
  const code=el?.getAttribute('onchange')||'';
  const form=el?.form||el?.closest('form');
  return {inline:!!code,handler:typeof el?.onchange==='function',postback:/__doPostBack|WebForm_DoPostBack/i.test(code),
   submit:/submit/i.test(code),popup:/window.open/i.test(code),method:form?.method,
   multipart:form?.enctype==='multipart/form-data',newWindow:!!form?.target&&form.target!=='_self'};
 };
 function snapshot(event){
  const inputs=[...document.querySelectorAll('input[type=file]')];
  const cr=document.getElementById('ctl22_FileUploadControl');
  send({event,width:outerWidth,height:outerHeight,files:inputs.length,cr:!!cr,disabled:cr?.disabled,
   deleteButton:!!document.getElementById('ctl22_ImageButton1'),flight:!!document.getElementById('txtFlightNo'),
   date:!!document.getElementById('GMDatePicker1'),...features(cr)});
 }
 for(const event of ['change','submit','invalid','click']){
  document.addEventListener(event,e=>{
   const el=e.target;
   if(!(el instanceof Element))return;
   const role=el.id==='ctl22_FileUploadControl'?'CR':el.id==='txtFlightNo'?'flight':
    el.id==='GMDatePicker1'?'date':el.type==='file'?'other-file':el.tagName==='FORM'?'form':
    el.matches('button,input[type=image],input[type=submit],a,[onclick]')?'control':null;
   if(role)send({event,role,trusted:e.isTrusted,count:el.files?.length,...features(el)});
  },true);
 }
 document.addEventListener('DOMContentLoaded',()=>snapshot('ready'));
 window.addEventListener('pageshow',()=>snapshot('show'));
 window.addEventListener('pagehide',()=>send({event:'hide'}));
 window.addEventListener('error',e=>{if(e instanceof ErrorEvent)send({event:'script-error',line:e.lineno})});
})();
