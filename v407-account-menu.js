'use strict';
/* V4.7: account actions use the existing handlers; no changes to authentication. */
(function(root){
 const $=id=>document.getElementById(id);
 function open(){
   const d=$('managerAccountDialog');if(!d||!document.body.classList.contains('v300-ready')||d.open)return;
   $('managerAccountIdentity').textContent=$('sessionLabel')?.textContent||'';
   d.showModal();
 }
 function close(){const d=$('managerAccountDialog');if(d?.open)d.close()}
 function bind(){
   const d=$('managerAccountDialog');if(!d)return;
   $('managerAccountOpen').addEventListener('click',open);
   $('managerAccountClose').addEventListener('click',close);
   // Close the account dialog before existing Passkey / sign-out handlers run.
   for(const id of ['managerSecurity','signout'])$(id)?.addEventListener('click',close,true);
   d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
 }
 root.SagsAccountMenuV407={open,close};
 bind();
})(window);
