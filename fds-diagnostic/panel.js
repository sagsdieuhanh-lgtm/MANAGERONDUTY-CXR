async function run(op){
 const r=await chrome.runtime.sendMessage(op);
 document.querySelector('#state').textContent=(r.active?'Đang ghi':'Đã dừng')+' · '+r.count+' sự kiện';
 if(op==='stop'){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(r.events,null,2)],{type:'application/json'}));
  a.download='FDS-log.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
 }
}
for(const b of document.querySelectorAll('button'))b.onclick=()=>run(b.id);
run('status');
