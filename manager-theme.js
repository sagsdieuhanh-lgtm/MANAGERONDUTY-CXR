'use strict';
(()=>{const key='sags-manager-theme-v1',html=document.documentElement;let value='light';try{value=localStorage.getItem(key)==='dark'?'dark':'light'}catch{}html.dataset.managerTheme=value;
const icons={light:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/></svg>',dark:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20 15.5A9 9 0 0 1 8.5 4 9 9 0 1 0 20 15.5Z"/></svg>'};
function paint(){const b=document.getElementById('managerThemeToggle');if(!b)return;b.innerHTML=icons[value]+'<span>'+(value==='dark'?'Tối':'Sáng')+'</span>';b.setAttribute('aria-pressed',String(value==='dark'));b.setAttribute('aria-label',value==='dark'?'Chuyển giao diện sáng':'Chuyển giao diện tối');b.title=value==='dark'?'Chuyển giao diện sáng':'Chuyển giao diện tối'}
function set(next){value=next==='dark'?'dark':'light';html.dataset.managerTheme=value;try{localStorage.setItem(key,value)}catch{}paint()}
function init(){const b=document.getElementById('managerThemeToggle');if(b){b.addEventListener('click',()=>set(value==='dark'?'light':'dark'));paint()}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
window.addEventListener('storage',e=>{if(e.key===key){value=e.newValue==='dark'?'dark':'light';html.dataset.managerTheme=value;paint()}});
})();