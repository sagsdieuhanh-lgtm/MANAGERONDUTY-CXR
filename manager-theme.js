'use strict';
(() => {
 const key='sags.manager.appearance';
 const root=document.documentElement;
 function apply(mode) {
   root.dataset.managerTheme=mode;
   const button=document.getElementById('sapphireAppearance');
   if(button)button.textContent=mode==='dark'?'Chuyển sang nền sáng':'Chuyển sang nền tối';
 }
 let mode='dark';
 try{if(localStorage.getItem(key)==='light')mode='light'}catch{}
 apply(mode);
 document.addEventListener('DOMContentLoaded',()=>{
   apply(root.dataset.managerTheme);
   document.getElementById('sapphireAppearance')?.addEventListener('click',()=>{
     const next=root.dataset.managerTheme==='dark'?'light':'dark';
     apply(next);
     try{localStorage.setItem(key,next)}catch{}
   });
 });
})();
