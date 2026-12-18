// PlaneTrack's free widgets retain their own attribution, controls and data.
const map='https://planetrack.ai/embed/map?embed=1&lat=11.9982&lon=109.219&zoom=8';
const board='https://planetrack.ai/embed/airport/VVCR';
const clocks=['Asia/Ho_Chi_Minh','UTC'].map(timeZone=>new Intl.DateTimeFormat('en-GB',{timeZone,timeStyle:'medium'}));
class CxrTraffic extends HTMLElement {
 constructor(){
  super();
  const ui=this.attachShadow({mode:'open'});
  ui.innerHTML=`<style>
   :host{display:block;margin:14px 0;color:#f7fbff;font:500 15px/1.4 system-ui,sans-serif}
   section{padding:12px 16px;border-radius:18px;background:linear-gradient(112deg,#112950ea,#222356eb);border:1px solid #98c7ff70;box-shadow:inset 0 1px #ffffff23,0 8px 22px #0a10351a}
   header,footer,div{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
   header{gap:10px 20px}div{margin-right:auto}strong{font-size:17px}
   svg{color:#8de7ff}span,footer{color:#ccdef9;font-size:14px}
   time{font-size:16px;color:white;font-variant-numeric:tabular-nums;font-weight:650;margin-left:5px}
   button,a{font:inherit;cursor:pointer;color:inherit;border:none;border-radius:12px;padding:0 13px;min-height:42px;display:inline-flex;align-items:center;text-decoration:none;background:#ffffff17}
   #toggle{background:#b6edff;color:#102650;font-weight:700}
   :is(button,a):hover{box-shadow:inset 0 0 0 2px #8ce4ff;filter:brightness(1.12)}
   :focus-visible{outline:3px solid #ffdf94;outline-offset:2px}
   main{display:grid;grid-template-columns:minmax(0,1fr) clamp(315px,36%,490px);gap:10px;margin:12px 0;height:clamp(400px,53vh,640px)}
   iframe{border:0;border-radius:12px;width:100%;height:100%;background:#ecf4ff}
   footer span{margin-right:auto;flex:1 0 235px}footer a{color:white}
   section:fullscreen{overflow:auto;background:#101f41;border:0;border-radius:0}
   section:fullscreen main{height:calc(100vh - 160px)}
   [hidden]{display:none}
  </style>
  <section aria-label="Theo dõi chuyến bay tại Cam Ranh">
   <header><div><svg width="34" height="34" viewBox="0 0 36 36" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="18" cy="18" r="16"/><circle cx="18" cy="18" r="10"/><path d="M2 18H34M18 2V34" opacity=".4"/><path d="M18 18L29 7" stroke-width="2"/><circle cx="12" cy="14" r="2" fill="currentColor"/></svg><strong>Radar Cam Ranh</strong></div>
   <span>CXR <time></time></span><span>UTC <time></time></span>
   <button id="toggle" aria-expanded="false" aria-controls="traffic">Mở radar</button></header>
   <article id="traffic" hidden>
    <main></main>
    <footer><span>Chọn Arrivals để xem chuyến đến CXR. Bản đồ gồm cả chuyến bay ngang. Dữ liệu tham khảo, có thể trễ.</span>
    <a href="https://www.flightradar24.com/data/airports/cxr/arrivals" target="_blank" rel="noopener noreferrer">Chuyến đến CXR ↗</a>
    <button id="retry">Tải lại</button><button id="full">Toàn màn hình</button></footer>
   </article>
  </section>`;
  const find=s=>ui.querySelector(s);
  const main=find('main'),toggle=find('#toggle'),section=find('section'),full=find('#full');
  function load(){
   main.replaceChildren();
   for(const [src,title] of [[map,'Bản đồ khu vực Cam Ranh'],[board,'Chuyến đến và đi tại Cam Ranh']]){
    const frame=document.createElement('iframe');
    frame.title=title+' · PlaneTrack.ai';
    frame.referrerPolicy='strict-origin-when-cross-origin';
    frame.src=src;
    main.append(frame);
   }
  }
  toggle.onclick=()=>{
   const open=find('article').hidden;
   find('article').hidden=!open;
   toggle.textContent=open?'Đóng radar':'Mở radar';
   toggle.setAttribute('aria-expanded',String(open));
   if(open){load();this.scrollIntoView({block:'nearest'})}
   else{main.replaceChildren();if(ui.fullscreenElement)document.exitFullscreen()}
  };
  find('#retry').onclick=load;
  full.hidden=!document.fullscreenEnabled;
  full.onclick=async()=>{
   try{await (ui.fullscreenElement?document.exitFullscreen():section.requestFullscreen())}
   catch{full.textContent='Thử lại toàn màn hình'}
  };
  section.onfullscreenchange=()=>{full.textContent=ui.fullscreenElement?'Thu nhỏ':'Toàn màn hình'};
 }
 connectedCallback(){
  const times=this.shadowRoot.querySelectorAll('time');
  const tick=()=>{const now=new Date();times.forEach((el,i)=>el.textContent=clocks[i].format(now))};
  tick();
  this.timer=setInterval(tick,1000);
 }
 disconnectedCallback(){clearInterval(this.timer)}
}
customElements.define('cxr-traffic',CxrTraffic);
