'use strict';
/* Conservative FDS adapter: no upload unless list, row, detail URL and CR input
   agree. Real DOM must be validated on the PC. Unknown markup => stop. */
(()=>{
 const A=globalThis.SagsFdsV51;
 const send=async m=>{const r=await chrome.runtime.sendMessage(m);if(!r?.ok)throw Error(r?.error||'Tiện ích chưa sẵn sàng');return r};
 const trim=x=>String(x??'').trim().replace(/\s+/g,' ');
 const visible=x=>!!x&&x.getClientRects().length>0&&getComputedStyle(x).visibility!=='hidden';
 const E=(tag,text)=>{const n=document.createElement(tag);if(text)n.textContent=text;return n};
 const base='https://web.sagscxr.vn/FDS/FileDoc/';
 const detailURL=s=>{try{const u=new URL(s,location.href);return u.origin===location.origin&&u.pathname.toLowerCase()==='/fds/filedoc/displaypage.aspx'&&/^\d+$/.test(u.searchParams.get('id')||'')&&[...u.searchParams.keys()].length===1&&!u.hash?u.href:null}catch{return null}};
 const detail=detailURL(location.href);
 const host=E('aside');host.id='sags-fds-assistant';host.style.cssText='position:fixed;right:12px;bottom:12px;z-index:2147483647;background:#fff;color:#18384d;border:1px solid #a9c5d4;border-radius:12px;width:min(355px,calc(100vw - 24px));max-height:65vh;overflow:auto;padding:12px;box-sizing:border-box;box-shadow:0 5px 25px #0003;font:14px/1.4 Arial,sans-serif;text-align:left';
 const title=E('strong','SAGS · PDF FDS ARR / DEP'),msg=E('p','Đang đọc hàng đợi…'),body=E('div'),fold=E('button','–');fold.style.cssText='float:right;padding:2px 8px';fold.onclick=()=>{body.hidden=!body.hidden;msg.hidden=body.hidden;fold.textContent=body.hidden?'+':'–'};
 host.append(fold,title,msg,body);document.body.append(host);
 function action(t,fn,parent=body){const b=E('button',t);b.type='button';b.style.cssText='display:block;width:100%;margin:6px 0;padding:8px;border:1px solid #aac3d0;border-radius:7px;color:#123b50;background:#eef7fa;font:600 13px Arial;cursor:pointer';b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){msg.textContent=e.message||String(e)}finally{b.disabled=false}};parent.append(b);return b}
 function status(t){msg.textContent=t}
 const headNames={flight:['FLIGHT NO.','FLIGHT NO','FLIGHTNO'],route:['ROUTE'],reg:['REG.','REG','REGISTRATION'],file:['FILE'],status:['STATUS']};
 function findList(t){
  // Never infer a direction from a link target. Require the visible mode label
  // AND an explicit operator selection in this first-release adapter.
  const mode=t.kind==='ARR'?'ARRIVAL':'DEPARTURE';
  const labels=[...document.querySelectorAll('a,button,input[type=button],img,span,div')].filter(n=>!host.contains(n)&&visible(n)&&trim(n.tagName==='IMG'?n.alt:n.value||n.textContent).toUpperCase()===mode&&n.children.length<=1);
  if(!labels.length)throw Error('Không nhận diện được chế độ '+mode+'. Chọn đúng ARR/DEP trên FDS.');
  const dateInputs=[...document.querySelectorAll('input:not([type=hidden])')].filter(n=>!host.contains(n)&&visible(n)&&!n.disabled&&A.parseDate(n.value)===t.serviceDate);
  if(dateInputs.length!==1)throw Error('Chọn đúng Date '+A.dateLabel(t.serviceDate)+' (chỉ một ngày) trên FDS.');
  const matches=[];
  for(const table of document.querySelectorAll('table')){
   if(host.contains(table))continue;
   const rows=[...table.rows];let cols=null,header=-1;
   for(let i=0;i<rows.length;i++){const names=[...rows[i].cells].map(n=>trim(n.textContent).toUpperCase());const c={};for(const [k,aliases] of Object.entries(headNames))c[k]=names.findIndex(x=>aliases.includes(x));c.time=names.findIndex(x=>(t.kind==='ARR'?['C.ON','C.ON.','STA','ETA']:['C.OFF','C.OFF.','STD','ETD']).includes(x));if(Object.values(c).every(x=>x>=0)){cols=c;header=i;break}}
   if(!cols)continue;
   for(const row of rows.slice(header+1)){
    if(!visible(row))continue;const cells=[...row.cells];if(cells.length<=Math.max(...Object.values(cols)))continue;
    const val=k=>trim(cells[cols[k]].textContent),date=A.actualDate(t.serviceDate,val('time'));
    const data={kind:t.kind,flight:val('flight'),route:val('route'),reg:val('reg'),serviceDate:t.serviceDate,date};
    if(!A.matchTarget(t,data))continue;
    const links=[...cells[cols.file].querySelectorAll('a[href]')].map(a=>detailURL(a.getAttribute('href'))).filter(Boolean);
    matches.push({row:data,status:val('status'),urls:[...new Set(links)]});
   }
  }
  if(matches.length!==1)throw Error(matches.length?'Có nhiều dòng trùng hồ sơ. Dừng upload.':'Chưa tìm được đúng chuyến, chặng, đăng bạ và ngày. Lọc FlightNo rồi Refresh trên FDS.');
  const m=matches[0];if(!A.missingCR(m.status))throw Error('CR không được xác nhận đang thiếu. Không ghi đè hoặc gửi trùng.');
  if(m.urls.length!==1)throw Error('Chưa xác minh được liên kết PDF của dòng này. Không tự mở hồ sơ.');
  return {row:m.row,status:m.status,url:m.urls[0]}
 }
 function heading(t){const hs=[...document.querySelectorAll('h1,h2,h3,b,strong,center,td,div,span')].filter(n=>!host.contains(n)&&visible(n)&&n.children.length<=2&&A.matchHeading(t,trim(n.textContent)));const values=[...new Set(hs.map(n=>trim(n.textContent)))];return values.length===1?values[0]:null}
 function crInput(){
  const labels=[...document.querySelectorAll('td,div,span,b,strong,label,a')].filter(n=>!host.contains(n)&&visible(n)&&trim(n.textContent).toUpperCase()==='CR');
  const candidates=new Set();
  for(const label of labels){let n=label;for(let i=0;i<5&&n&&n!==document.body;i++,n=n.parentElement){
    // Read individual labels and controls: adjacent inline nodes can concatenate as CRUpLoad.
    const markers=[...n.querySelectorAll('td,div,span,b,strong,label,a')].map(x=>trim(x.textContent).toUpperCase());
    if(markers.some(x=>/^(GD|LS|PM|CM|OD|PNL|ADL|FL)$/.test(x)))break;
    const uploads=[...n.querySelectorAll('button,a,label,input[type=button],input[type=submit]')].filter(x=>visible(x)&&trim(x.value||x.textContent).toUpperCase()==='UPLOAD');
    if(uploads.length!==1)continue;
    const files=[...n.querySelectorAll('input[type=file]:not([disabled])')];
    if(files.length===1){candidates.add(files[0]);break}if(files.length>1)break;
    for(const l of n.querySelectorAll('label[for]')){if(!/UPLOAD/i.test(trim(l.textContent)))continue;const x=document.getElementById(l.htmlFor);if(x?.type==='file'&&!x.disabled)candidates.add(x)}
  }}
  return candidates.size===1?[...candidates][0]:null
 }
 async function showDetail(j){
  const h=heading(j.target);
  if(!h){status('Tiêu đề hồ sơ không khớp '+j.target.flight+' / '+j.target.date+'. Dừng.');return}
  body.append(E('p',j.target.kind+' · '+j.target.flight+' · '+j.target.date+' · '+j.target.route+' · '+j.target.reg),E('p','File: '+j.filename));
  if(j.state==='submitted'){
   status('Chưa xác minh file trên FDS. Không tự gửi lại.');
   action('TÔI ĐÃ ĐỐI CHIẾU FILE CR',async()=>{if(!confirm('Chỉ xác nhận nếu đã kiểm tra đúng tên/nội dung PDF trong CR. Xác nhận?'))return;await send({op:'verify',id:j.id,heading:h,confirmed:true});status('Đã ghi nhận xác nhận của nhân viên.');body.replaceChildren();action('VỀ DANH SÁCH FDS',()=>location.assign(base))});return
  }
  if(j.state!=='pending'){status('Hồ sơ không còn ở trạng thái chờ.');return}
  const input=crInput();if(!input){status('Chưa nhận diện duy nhất trường chọn file trong CR. Dừng tự động; kiểm tra DOM thật trước khi bật.');return}
  status('Đã khớp hồ sơ và tìm thấy trường CR. Kiểm tra trực quan trước khi gửi.');
  action('GỬI PDF VÀO CR',async()=>{
   if(heading(j.target)!==h||crInput()!==input||!input.isConnected)throw Error('Trang đã thay đổi.');
   if(!confirm('Upload '+j.filename+' vào CR · '+j.target.kind+' '+j.target.flight+' / '+j.target.date+'? Chỉ gửi nếu CR chưa có file.'))return;
   const r=await send({op:'claim',id:j.id,heading:h});
   const bytes=Uint8Array.from(atob(r.base64),c=>c.charCodeAt(0)),dt=new DataTransfer();dt.items.add(new File([bytes],r.filename,{type:'application/pdf'}));
   if(heading(j.target)!==h||crInput()!==input||!input.isConnected)throw Error('Trang đã thay đổi sau khi cấp file. Chưa xác minh; không tự thử lại.');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));
   status('Đã chuyển file vào CR. Kiểm tra kết quả trên FDS. Không tự thử lại.');
   body.replaceChildren();await showDetail({...j,state:'submitted'})
  })
 }
 async function render(){
  body.replaceChildren();const r=await send({op:'list'});const jobs=r.jobs;
  if(detail){
   const intent=await send({op:'intent'});const j=intent.job||jobs.find(x=>x.state==='submitted'&&x.detailURL===detail&&heading(x.target));
   if(j){await showDetail(j);return}status('Mở từ danh sách chuyến để đối chiếu ARR/DEP trước.');action('VỀ DANH SÁCH FDS',()=>location.assign(base));return
  }
  status('Chọn ARRIVAL hoặc DEPARTURE, Date và FlightNo trên FDS rồi Refresh. Chọn đúng tác vụ dưới đây. Không tự ghi đè CR.');
  action('LÀM MỚI HÀNG ĐỢI',render);
  for(const j of jobs.filter(x=>x.state!=='verified').slice(0,100)){
   const card=E('div');card.style.cssText='border-top:1px solid #d0dce5;padding:8px 0';body.append(card);
   card.append(E('b',j.target.kind+' · '+j.target.flight+' · '+(j.target.date||'Chưa rõ ngày')),E('p',j.filename+' | '+j.target.route+' | '+j.target.reg));
   if(j.state==='pending')action('ĐỐI CHIẾU '+j.target.kind+' → CR',async()=>{const m=findList(j.target);if(!confirm('Xác nhận danh sách đang ở '+j.target.kind+' và đúng hồ sơ '+j.target.flight+'?'))return;const q=await send({op:'review',id:j.id,...m});location.assign(q.url)},card);
   else if(j.state==='submitted'&&j.detailURL)action('KIỂM TRA CR ĐÃ GỬI',()=>location.assign(j.detailURL),card);
   else card.append(E('small',j.note||j.state));
  }
  if(!jobs.length)body.append(E('p','Chưa có PDF từ EREPORT.'));
 }
 render().catch(e=>status(e.message));
})();