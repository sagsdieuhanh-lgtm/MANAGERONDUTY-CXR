'use strict';
/* FDS automatic adapter: exact source/list/detail/CR match, one send only, verify after reload. Unknown real DOM => stop. */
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
  const labels=matchingControls(mode);
  if(!labels.length)throw Error('Không nhận diện được chế độ '+mode+'. Chọn đúng ARR/DEP trên FDS.');
  const dateInputs=[...document.querySelectorAll('input:not([type=hidden])')].filter(n=>!host.contains(n)&&visible(n)&&!n.disabled&&(A.validDate(n.value)?n.value:A.parseDate(n.value))===t.serviceDate);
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
    const fileCell=cells[cols.file], links=[...fileCell.querySelectorAll('a[href]')].filter(n=>visible(n)&&detailURL(n.getAttribute('href')));
    const uploads=matchingControls('UPLOAD',fileCell);
    const candidates=uploads.length?uploads.filter(n=>n.tagName==='A'&&detailURL(n.getAttribute('href'))):links;
    matches.push({row:data,status:val('status'),controls:candidates,upload:uploads.length===1&&candidates.length===1});
   }
  }
  if(matches.length!==1)throw Error(matches.length?'Có nhiều dòng trùng hồ sơ. Dừng upload.':'Chưa tìm được đúng chuyến, chặng, đăng bạ và ngày. Lọc FlightNo rồi Refresh trên FDS.');
  const m=matches[0];if(!A.missingCR(m.status)&&!(m.status===''&&m.upload))throw Error('CR không được xác nhận đang thiếu. Không ghi đè hoặc gửi trùng.');
  if(m.controls.length!==1)throw Error('Chưa xác minh được nút Upload trong đúng dòng chuyến bay. Không tự mở hồ sơ.');
  const control=m.controls[0],url=detailURL(control.getAttribute('href'));
  return {row:m.row,status:m.status,url,upload:m.upload,control}
 }
 function heading(t){const hs=[...document.querySelectorAll('h1,h2,h3,b,strong,center,td,div,span')].filter(n=>!host.contains(n)&&visible(n)&&n.children.length<=2&&A.matchHeading(t,trim(n.textContent)));const values=[...new Set(hs.map(n=>trim(n.textContent)))];return values.length===1?values[0]:null}
 function crScope(){
  const labels=[...document.querySelectorAll('td,div,span,b,strong,label,a')].filter(n=>!host.contains(n)&&visible(n)&&trim(n.textContent).toUpperCase()==='CR');
  const candidates=new Map();
  for(const label of labels){let n=label;for(let i=0;i<5&&n&&n!==document.body;i++,n=n.parentElement){
    // Read individual labels and controls: adjacent inline nodes can concatenate as CRUpLoad.
    const markers=[...n.querySelectorAll('td,div,span,b,strong,label,a')].map(x=>trim(x.textContent).toUpperCase());
    if(markers.some(x=>/^(GD|LS|PM|CM|OD|PNL|ADL|FL)$/.test(x)))break;
    const uploads=[...n.querySelectorAll('button,a,label,input[type=button],input[type=submit]')].filter(x=>visible(x)&&trim(x.value||x.textContent).toUpperCase()==='UPLOAD');
    if(uploads.length!==1)continue;
    const files=[...n.querySelectorAll('input[type=file]:not([disabled])')];
    if(files.length===1){candidates.set(files[0],n);break}if(files.length>1)break;
    for(const l of n.querySelectorAll('label[for]')){if(!/UPLOAD/i.test(trim(l.textContent)))continue;const x=document.getElementById(l.htmlFor);if(x?.type==='file'&&!x.disabled)candidates.set(x,n)}
  }}
  return candidates.size===1?(()=>{const [input,region]=[...candidates][0];return {input,region}})():null
 }
 const crInput=()=>crScope()?.input||null;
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
   if(j.state==='pending')action('ĐỐI CHIẾU '+j.target.kind+' → CR',async()=>{const m=findList(j.target);if(!confirm('Xác nhận danh sách đang ở '+j.target.kind+' và đúng hồ sơ '+j.target.flight+'?'))return;const {control,...evidence}=m;const q=await send({op:'review',id:j.id,...evidence});if(control.isConnected&&detailURL(control.getAttribute('href'))===q.url){control.target='_self';control.click()}else throw Error('Nút Upload đã thay đổi.')},card);
   else if(j.state==='submitted'&&j.detailURL)action('KIỂM TRA CR ĐÃ GỬI',()=>location.assign(j.detailURL),card);
   else card.append(E('small',j.note||j.state));
  }
  if(!jobs.length)body.append(E('p','Chưa có PDF từ EREPORT.'));
 }
 // Automated path is explicitly opted in from Manager; ordinary FDS tabs retain assisted controls.
 const pause=ms=>new Promise(r=>setTimeout(r,ms));
 async function until(fn,ms=16000){let last;const end=Date.now()+ms;do{try{const v=fn();if(v)return v}catch(e){last=e;if(/CR không được xác nhận|nhiều dòng trùng/.test(e.message))throw e}await pause(250)}while(Date.now()<end);throw last||Error('FDS không có kết quả xác minh trong thời gian cho phép.')}
 const norm=x=>trim(x).toUpperCase().replace(/[^A-Z0-9]/g,'');
 const controls=(root=document)=>[...root.querySelectorAll('button,a,input[type=button],input[type=submit],input[type=image],label,[role=button],img[onclick],img[usemap],[onclick]')].filter(n=>!host.contains(n)&&visible(n)&&!n.disabled);
 const controlText=n=>norm(n.value||n.textContent||n.getAttribute('aria-label')||n.title||n.alt);
 function semanticLabels(n){const images=[...(n.matches('img,input[type=image]')?[n]:[]),...n.querySelectorAll('img,input[type=image]')];const values=[n.value,n.textContent,n.getAttribute('aria-label'),n.title,n.id,n.name];for(const im of images){values.push(im.alt,im.title);try{const stem=new URL(im.getAttribute('src'),location.href).pathname.split('/').pop().replace(/\.[^.]+$/,'');const asset=stem.match(/^(?:btn[_-]?)?(arrival|departure|refresh|upload)(?:[_-]?(?:on|off|active|selected|hover|normal|[0-9]+))?$/i);if(asset)values.push(asset[1])}catch{}}return values.map(norm).filter(Boolean)}
 function matchingControls(wanted,root=document){const all=controls(root).filter(n=>semanticLabels(n).includes(wanted));return all.filter(n=>!all.some(p=>p!==n&&p.contains(n)))}
 function unique(xs,what){if(xs.length!==1)throw Error('Không nhận diện duy nhất '+what+'. Dừng tự động.');return xs[0]}
 function chooseMode(t){const wanted=t.kind==='ARR'?'ARRIVAL':'DEPARTURE';const n=unique(matchingControls(wanted),'nút '+wanted);n.click()}
 function fields(){
  const xs=[...document.querySelectorAll('input:not([type=hidden]):not([type=button]):not([type=submit]):not([type=file]):not([type=checkbox]):not([type=radio])')].filter(n=>!host.contains(n)&&visible(n)&&!n.disabled&&!n.readOnly);
  const hints=n=>[n.id,n.name,n.placeholder,n.getAttribute('aria-label'),...(n.labels?[...n.labels].map(l=>l.textContent):[])].map(norm);
  const ds=xs.filter(n=>n.type==='date'||hints(n).some(x=>/DATE$/.test(x))||A.parseDate(n.value)||A.validDate(n.value));
  const fs=xs.filter(n=>hints(n).some(x=>/(FLIGHTNO|FLIGHTNUMBER)$/.test(x)));
  return {date:unique(ds,'Date'),flight:unique(fs,'FlightNo'),refresh:unique(matchingControls('REFRESH'),'Refresh')}
 }
 function setField(n,value){if(n.value===value)return;const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')?.set;if(setter)setter.call(n,value);else n.value=value;n.dispatchEvent(new Event('input',{bubbles:true}));n.dispatchEvent(new Event('change',{bubbles:true}))}
 function crProof(filename){
  const labels=[...document.querySelectorAll('td,div,span,b,strong,label,a')].filter(n=>!host.contains(n)&&visible(n)&&trim(n.textContent).toUpperCase()==='CR');
  for(const label of labels){let n=label;for(let i=0;i<5&&n&&n!==document.body;i++,n=n.parentElement){
   const nodes=[...n.querySelectorAll('td,div,span,b,strong,label,a')];if(nodes.some(x=>/^(GD|LS|PM|CM|OD|PNL|ADL|FL)$/.test(trim(x.textContent).toUpperCase())))break;
   if(nodes.some(x=>visible(x)&&trim(x.textContent)===trim(filename)))return true
  }}return false
 }
 function vacant(scope){
  if(!scope||!scope.region.contains(scope.input)||scope.input.value)return false;
  if([...scope.region.querySelectorAll('a[href]')].some(x=>visible(x)&&controlText(x)!=='UPLOAD'))return false;
  return ![...scope.region.querySelectorAll('td,div,span,b,strong,label,a')].some(x=>visible(x)&&/\.pdf(?:\s|$)/i.test(trim(x.textContent)))
 }
 async function autoRun(a){
  const j=a.job,t=j.target;let phase=a.phase;
  const step=async to=>{await send({op:'autoPhase',id:j.id,from:phase,to});phase=to};
  body.replaceChildren();body.append(E('p',t.kind+' · '+t.flight+' · '+t.date+' · '+t.route+' · '+t.reg),E('p',j.filename));
  status('AUTO FDS · '+t.kind+' '+t.flight+' · '+phase);
  if(j.state==='verified'){const n=await send({op:'autoNext',id:j.id});if(n.done){status('AUTO FDS: đã xác minh toàn bộ đích.');return}location.assign(base);return}
  if(!detail){
   if(phase==='mode'){await step('filter');chooseMode(t);await pause(600)}
   if(phase==='filter'){
    const q=await until(fields);const date=q.date.type==='date'?t.serviceDate:A.dateLabel(t.serviceDate);
    setField(q.date,date);setField(q.flight,t.flight);
    if(!q.date.isConnected||!q.flight.isConnected||!q.refresh.isConnected||(A.validDate(q.date.value)?q.date.value:A.parseDate(q.date.value))!==t.serviceDate||A.flight(q.flight.value)!==t.flight)throw Error('Không xác nhận được Date/FlightNo vừa điền.');
    await step('match');q.refresh.click()
   }
   if(phase!=='match')throw Error('Trang FDS không đúng bước tự động.');
   const m=await until(()=>findList(t));const {control,...evidence}=m;const q=await send({op:'review',id:j.id,...evidence});await step('detail');if(!control.isConnected||detailURL(control.getAttribute('href'))!==q.url)throw Error('Nút Upload đã thay đổi.');control.target='_self';control.click();return
  }
  if(!['detail','verify'].includes(phase))throw Error('Trang chi tiết xuất hiện ngoài trình tự đã xác minh.');
  const h=await until(()=>heading(t),5000);
  if(j.state==='pending'){
   if(phase!=='detail')throw Error('Trạng thái gửi không khớp.');
   const scope=await until(crScope,5000);if(!vacant(scope))throw Error('CR có dấu hiệu đã có file hoặc không xác nhận được ô trống.');
   const r=await send({op:'claim',id:j.id,heading:h});
   const bytes=Uint8Array.from(atob(r.base64),c=>c.charCodeAt(0)),dt=new DataTransfer();dt.items.add(new File([bytes],r.filename,{type:'application/pdf'}));
   const current=crScope();if(heading(t)!==h||current?.input!==scope.input||!vacant(current)||!scope.input.isConnected)throw Error('Trang/CR đã thay đổi sau khi cấp file. Không gửi lại.');
   scope.input.files=dt.files;scope.input.dispatchEvent(new Event('change',{bubbles:true}));status('AUTO FDS: đã cấp PDF; đang kiểm tra kết quả CR.')
  }else if(j.state!=='submitted')throw Error('Tác vụ không còn ở trạng thái gửi.');
  await until(()=>heading(t)===h&&crProof(j.filename),20000);
  if(phase==='detail'){await step('verify');location.reload();return}
  await send({op:'autoVerify',id:j.id,heading:h,filename:j.filename});
  const n=await send({op:'autoNext',id:j.id});if(n.done){status('AUTO FDS: đã xác minh toàn bộ đích.');body.replaceChildren();return}location.assign(base)
 }
 async function start(){let a;try{a=await send({op:'autoContext'})}catch{}if(!a?.job){await render();return}
  try{await autoRun(a)}catch(e){status('AUTO FDS DỪNG: '+(e.message||e)+' · Không tự gửi lại.');try{await send({op:'autoStop',id:a.job.id,reason:String(e.message||e)})}catch{}action('MỞ HÀNG ĐỢI THỦ CÔNG',render)}
 }
 start().catch(e=>status(e.message));
})();