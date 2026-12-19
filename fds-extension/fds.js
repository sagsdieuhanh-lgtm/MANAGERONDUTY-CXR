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
 // A form with method GET starts a fresh retrieval even if the current document
 // resulted from an ASP.NET POST. Never refresh a POST result as a fallback.
 function freshGet(url){
  if(url!==base&&!detailURL(url))throw Error('Không xác minh được URL GET FDS.');
  const u=new URL(url),form=document.createElement('form');form.method='GET';form.action=u.origin+u.pathname;
  for(const [name,value] of u.searchParams){const input=document.createElement('input');input.type='hidden';input.name=name;input.value=value;form.append(input)}
  document.body.append(form);HTMLFormElement.prototype.submit.call(form);
 }
 const WARNING_KEY='sags-fds-auto-warning-v206';
 function isMissingWarning(value){
 const s=String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().replace(/\s+/g,' ').trim();
 if(!s||s.length>1000||/\b(?:xoa|delete|overwrite|ghi de|replace|thay the|mat du lieu|password|mat khau|confirm|xac nhan|are you sure)\b/.test(s))return false;
 return /\b(?:thieu|chua du|chua day du|khong du|missing|incomplete|insufficient)\b.{0,90}\b(?:du lieu|thong tin|chung tu|tai lieu|ho so|file|data|information|documents?|fields?)\b/.test(s)
 || /\b(?:du lieu|thong tin|chung tu|tai lieu|ho so|file|data|information|documents?|fields?)\b.{0,90}\b(?:thieu|chua du|chua day du|khong du|missing|incomplete|insufficient)\b/.test(s)
 || /\bthieu\s*:\s*(?:gd|ls|pm|cm|od|pnl|adl|cr|fl)\b/.test(s);
}
 function warningState(){try{return JSON.parse(sessionStorage.getItem(WARNING_KEY)||'null')}catch{return null}}
 function armWarning(j){try{sessionStorage.setItem(WARNING_KEY,JSON.stringify({id:j.id,url:detail,until:Date.now()+90000,warnings:[]}))}catch{}}
 function clearWarning(){try{sessionStorage.removeItem(WARNING_KEY)}catch{}}
 function warnings(j){const a=warningState();return a?.id===j.id?(a.warnings||[]).join(' | ').slice(0,500):''}
 // Only a visible information-only modal with a single affirmative dismissal; no confirmation or submit controls.
 function dismissMissingModal(j){
  const a=warningState();if(a?.id!==j.id||Date.now()>=a.until||a.url!==detail)return;
  const dialogs=[...document.querySelectorAll('dialog[open],[role=alertdialog],[role=dialog],.modal.show,.modal.in,.swal2-popup,.sweet-alert.showSweetAlert,.ui-dialog')].filter(n=>!host.contains(n)&&visible(n)&&isMissingWarning(trim(n.innerText||n.textContent)));
  const unique=dialogs.filter(n=>!dialogs.some(p=>p!==n&&n.contains(p)));if(unique.length!==1)return;
  const d=unique[0],buttons=[...d.querySelectorAll('button,input[type=button],[role=button]')].filter(n=>visible(n)&&!n.disabled);
  if(buttons.length!==1||buttons[0].type==='submit'||!/^(?:OK|ĐÓNG|ĐÃ BIẾT|CLOSE)$/i.test(trim(buttons[0].value||buttons[0].textContent)))return;
  const message=trim(d.innerText||d.textContent).slice(0,500);a.warnings=[...new Set([...(a.warnings||[]),message])].slice(-5);try{sessionStorage.setItem(WARNING_KEY,JSON.stringify(a))}catch{return}buttons[0].click();
 }
 const host=E('aside');host.id='sags-fds-assistant';
 const panelStyle='position:fixed;right:12px;bottom:12px;z-index:2147483647;background:#fff;color:#18384d;border:1px solid #a9c5d4;border-radius:12px;width:min(355px,calc(100vw - 24px));max-height:65vh;overflow:auto;padding:12px;box-sizing:border-box;box-shadow:0 5px 25px #0003;font:14px/1.4 Arial,sans-serif;text-align:left';
 const miniStyle='position:fixed;right:12px;bottom:12px;z-index:2147483647;display:inline-flex;max-width:calc(100vw - 24px);border-radius:8px;box-shadow:0 2px 8px #0003;font:12px/1.4 Arial,sans-serif';
 const title=E('strong','SAGS · PDF FDS ARR / DEP · V2.0.15'),msg=E('p','Đang đọc hàng đợi…'),body=E('div'),fold=E('button');fold.type='button';fold.id='sags-fds-toggle';fold.setAttribute('aria-controls','sags-fds-details');body.id='sags-fds-details';
 const foldState=expanded=>{host.style.cssText=expanded?panelStyle:miniStyle;title.hidden=msg.hidden=body.hidden=!expanded;fold.setAttribute('aria-expanded',String(expanded));fold.setAttribute('aria-label',expanded?'Thu gọn FDS':'Mở FDS');fold.textContent=expanded?'−':'FDS +';fold.style.cssText=expanded?'float:right;padding:2px 8px':'padding:6px 10px;border:1px solid #9bb8c8;border-radius:8px;background:#fff;color:#18384d;font:600 12px Arial;cursor:pointer';refreshBadge()};
 function refreshBadge(){const attention=/DỪNG|Chưa xác minh|chưa hoàn tất|Không xác minh|không khớp|Không xác nhận/i.test(msg.textContent);fold.title=msg.textContent;if(fold.getAttribute('aria-expanded')==='false'){fold.textContent=attention?'FDS !':'FDS +';fold.style.color=attention?'#9a3412':'#18384d';fold.style.background=attention?'#fff7e6':'#fff'}}
 fold.onclick=()=>foldState(fold.getAttribute('aria-expanded')!=='true');
 host.append(fold,title,msg,body);document.body.append(host);foldState(false);
 function action(t,fn,parent=body){const b=E('button',t);b.type='button';b.style.cssText='display:block;width:100%;margin:6px 0;padding:8px;border:1px solid #aac3d0;border-radius:7px;color:#123b50;background:#eef7fa;font:600 13px Arial;cursor:pointer';b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){status(e.message||String(e))}finally{b.disabled=false}};parent.append(b);return b}
 function status(t){msg.textContent=t;refreshBadge()}
 const headNames={flight:['FLIGHT NO.','FLIGHT NO','FLIGHTNO'],route:['ROUTE'],reg:['REG.','REG','REGISTRATION'],file:['FILE'],status:['STATUS']};
 function findList(t,allowReplacement=false){
  // Never infer a direction from a link target. Require the visible mode label
  // AND an explicit operator selection in this first-release adapter.
  const mode=t.kind==='ARR'?'ARRIVAL':'DEPARTURE';
  if(listMode()!==t.kind)throw Error('Danh sách FDS chưa đúng '+mode+' (C.ON/C.OFF). Dừng để tránh nhầm chuyến.');
  const realDates=[...document.querySelectorAll('input#GMDatePicker1[name="GMDatePicker1$ctl00"]')];const dateInputs=(realDates.length?realDates:[...document.querySelectorAll('input:not([type=hidden])')]).filter(n=>!host.contains(n)&&visible(n)&&!n.disabled&&(A.validDate(n.value)?n.value:A.parseDate(n.value))===t.serviceDate);
  if(dateInputs.length!==1)throw Error('Chọn đúng Date '+A.dateLabel(t.serviceDate)+' (chỉ một ngày) trên FDS.');
  const matches=[],near=[];
  for(const table of document.querySelectorAll('table')){
   if(host.contains(table))continue;
   const rows=[...table.rows];let cols=null,header=-1;
   for(let i=0;i<rows.length;i++){const names=[...rows[i].cells].map(n=>trim(n.textContent).toUpperCase());const c={};for(const [k,aliases] of Object.entries(headNames))c[k]=names.findIndex(x=>aliases.includes(x));c.time=names.findIndex(x=>(t.kind==='ARR'?['C.ON','C.ON.','STA']:['C.OFF','C.OFF.','STD']).includes(x));if(Object.values(c).every(x=>x>=0)){cols=c;header=i;break}}
   if(!cols)continue;
   for(const row of rows.slice(header+1)){
    if(!visible(row))continue;const cells=[...row.cells];if(cells.length<=Math.max(...Object.values(cols)))continue;
    const val=k=>trim(cells[cols[k]].textContent),date=A.actualDate(t.serviceDate,val('time'));
    const data={kind:t.kind,flight:val('flight'),route:val('route'),reg:val('reg'),serviceDate:t.serviceDate,date};
    if(A.flight(data.flight)===t.flight)near.push(data);
    if(!A.matchTarget(t,data))continue;
    const fileCell=cells[cols.file], imageUploads=[...fileCell.querySelectorAll('img[onclick]')].filter(n=>visible(n)&&assetName(n)==='selection_up.png');
    const links=[...fileCell.querySelectorAll('a[href]')].filter(n=>visible(n)&&uploadURL(n));
    const uploads=imageUploads.length?imageUploads:matchingControls('UPLOAD',fileCell);
    const pdfIcons=[...fileCell.querySelectorAll('img[onclick]')].filter(n=>visible(n)&&assetName(n)==='icon-pdf.gif'&&uploadURL(n,true));
    const candidates=uploads.length?uploads.filter(n=>uploadURL(n)):links.length?links:(A.missingCR(val('status'))||allowReplacement)?pdfIcons:[];
    matches.push({row:data,status:val('status'),controls:candidates,upload:uploads.length===1&&candidates.length===1});
   }
  }
  if(matches.length!==1){
   if(matches.length>1)throw targetError('Có nhiều dòng trùng hồ sơ. Không upload.');
   if(near.length){const differences=near.slice(0,4).map(r=>[A.route(r.route)!==t.route?'CHẶNG EREPORT '+t.route+' / FDS '+r.route:'',r.date!==t.date?'NGÀY EREPORT '+t.date+' / FDS '+(r.date||'chưa rõ'):''].filter(Boolean).join('; ')).filter(Boolean);throw targetError('FLT '+t.flight+' không khớp: '+(differences.join(' | ')||'Không xác minh được dòng duy nhất.'))}
   throw targetError('Không tìm thấy '+t.kind+' '+t.flight+' ngày '+t.date+' sau Refresh.');
  }
  const m=matches[0],replacement=!A.missingCR(m.status)&&!(m.status===''&&m.upload);if(replacement&&!allowReplacement)throw targetError('CR không được xác nhận đang thiếu. Không ghi đè hoặc gửi trùng.');
  if(m.controls.length!==1)throw targetError('Chưa xác minh được nút Upload trong đúng dòng chuyến bay. Không tự mở hồ sơ.');
  const control=m.controls[0],url=uploadURL(control,true);if(!url)throw targetError('Không xác minh được liên kết mở hồ sơ FDS.');
  return {row:m.row,status:m.status,url,upload:m.upload,replacement,control}
 }
 async function warnRegistration(t,row){
  const warning=A.registrationWarning(t,row);if(!warning)return;
  const overlay=E('div');overlay.id='sags-fds-registration-warning';overlay.setAttribute('role','alert');overlay.style.cssText='position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:#0007;padding:20px;box-sizing:border-box;pointer-events:none;font:18px/1.5 Arial,sans-serif';
  const panel=E('section');panel.style.cssText='width:min(600px,100%);box-sizing:border-box;background:#fff7f5;border:4px solid #b91c1c;border-radius:16px;padding:28px;color:#8b1111;text-align:center;box-shadow:0 16px 50px #0007';
  const title=E('h2','CẢNH BÁO ĐĂNG BẠ');title.style.cssText='font:900 28px/1.2 Arial;margin:0 0 20px;color:#b91c1c';
  const detail=E('p',t.kind+' '+t.flight+' · '+t.date+' · '+t.route);detail.style.cssText='font-weight:bold';
  const expected=E('p','EREPORT: '+(t.reg||'CHƯA CÓ')),actual=E('p','FDS: '+(A.reg(row.reg)||'CHƯA CÓ'));expected.style.cssText=actual.style.cssText='font-size:25px;font-weight:800;margin:12px 0';
  panel.append(title,detail,expected,actual,E('p','Đã khớp chuyến bay. AUTO FDS vẫn tiếp tục; kiểm tra lại đăng bạ khi cần.'),E('small','Tự đóng sau 4 giây · Không thay đổi dữ liệu đăng bạ'));
  overlay.append(panel);document.body.append(overlay);await pause(4000);overlay.remove()
 }
 function assetName(n){try{return new URL(n.getAttribute('src'),location.href).pathname.split('/').pop().toLowerCase()}catch{return ''}}
 function uploadURL(n,allowExisting=false){if(n.tagName==='A')return detailURL(n.getAttribute('href'));if(n.tagName!=='IMG'||!(assetName(n)==='selection_up.png'||allowExisting&&assetName(n)==='icon-pdf.gif'))return null;const m=String(n.getAttribute('onclick')||'').match(/^\s*(?:javascript:\s*)?openWin\(\s*(['"])(DisplayPage\.aspx\?id=\d+)\1\s*,\s*(['"])\d+\3\s*,\s*(['"])\d+\4\s*\)\s*;?\s*$/i);return m?detailURL(m[2]):null}
 function openMatchedUpload(control,url,replacement=false){if(!control.isConnected||!visible(control)||uploadURL(control,true)!==url)throw Error('Nút Upload đã thay đổi.');location.assign(url)}
 function listMode(){const kinds=new Set();for(const table of document.querySelectorAll('table'))for(const row of table.rows){const names=[...row.cells].map(n=>trim(n.textContent).toUpperCase());if(!headNames.flight.some(x=>names.includes(x))||!names.includes('ROUTE')||!names.includes('FILE'))continue;const on=names.some(x=>['C.ON','C.ON.'].includes(x)),off=names.some(x=>['C.OFF','C.OFF.'].includes(x));if(on&&!off)kinds.add('ARR');else if(off&&!on)kinds.add('DEP');else if(!on&&!off){const sta=names.includes('STA'),std=names.includes('STD');if(sta!==std)kinds.add(sta?'ARR':'DEP')}}return kinds.size===1?[...kinds][0]:null}
 function heading(t){const hs=[...document.querySelectorAll('h1,h2,h3,b,strong,center,td,div,span')].filter(n=>!host.contains(n)&&visible(n)&&n.children.length<=2&&A.matchHeading(t,trim(n.textContent)));const values=[...new Set(hs.map(n=>trim(n.textContent)))];return values.length===1?values[0]:null}
 function crScope(){
  const labels=[...document.querySelectorAll('td,div,span,b,strong,label,a')].filter(n=>!host.contains(n)&&visible(n)&&trim(n.textContent).toUpperCase()==='CR');
  const candidates=new Map();
  for(const label of labels){let n=label;for(let i=0;i<5&&n&&n!==document.body;i++,n=n.parentElement){
    // Read individual labels and controls: adjacent inline nodes can concatenate as CRUpLoad.
    const markers=[...n.querySelectorAll('td,div,span,b,strong,label,a')].map(x=>trim(x.textContent).toUpperCase());
    if(markers.some(x=>/^(GD|LS|PM|CM|OD|PNL|ADL|FL)$/.test(x)))break;
    const uploads=[...n.querySelectorAll('button,a,label,td[onclick],input[type=button],input[type=submit]')].filter(x=>visible(x)&&trim(x.value||x.textContent).toUpperCase()==='UPLOAD');
    if(uploads.length!==1)continue;
    const trigger=uploads[0],call=String(trigger.getAttribute('onclick')||'').match(/^\s*\$\(\s*(['"])#(ctl\d+_FileUploadControl)\1\s*\)\.click\(\s*\)\s*;?\s*$/);
    if(trigger.matches('td[onclick]')){if(!call)break;const inputs=[...document.querySelectorAll('input[type=file]')].filter(x=>x.id===call[2]&&!x.disabled);if(inputs.length===1){candidates.set(inputs[0],{region:n,trigger,linked:true});break}break}
    const files=[...n.querySelectorAll('input[type=file]:not([disabled])')];
    if(files.length===1){candidates.set(files[0],{region:n,trigger,linked:false});break}if(files.length>1)break;
    for(const l of n.querySelectorAll('label[for]')){if(!/UPLOAD/i.test(trim(l.textContent)))continue;const x=document.getElementById(l.htmlFor);if(x?.type==='file'&&!x.disabled)candidates.set(x,{region:n,trigger:l,linked:true})}
  }}
  return candidates.size===1?(()=>{const [input,evidence]=[...candidates][0];return {input,...evidence}})():null
 }
 const crInput=()=>crScope()?.input||null;
 async function showDetail(j){
  const h=heading(j.target);
  if(!h){status('Tiêu đề hồ sơ không khớp '+j.target.flight+' / '+j.target.date+'. Dừng.');return}
  body.append(E('p',j.target.kind+' · '+j.target.flight+' · '+j.target.date+' · '+j.target.route+' · '+j.target.reg),E('p','File: '+j.filename));
  if(j.state==='submitted'){
   status('Chưa xác minh file trên FDS. Không tự gửi lại.');
   const finish=async(verified,cont)=>{if(heading(j.target)!==h||detail!==detailURL(j.detailURL))throw Error('Trang CR đã thay đổi.');if(!confirm(verified?'Xác nhận đã kiểm tra đúng PDF trong CR, đóng cửa sổ và tiếp tục đích còn chờ?':cont?'Đóng cửa sổ và tiếp tục DEP nếu còn chờ? ARR vẫn CHƯA XÁC MINH, không gửi lại.':'Đóng cửa sổ này? Giữ nguyên trạng thái CR chưa xác minh.'))return;await send({op:'closeDetail',id:j.id,heading:h,confirmed:true,verified,continue:cont})};
   action('TÔI ĐÃ ĐỐI CHIẾU FILE CR',async()=>{if(!confirm('Chỉ xác nhận nếu đã kiểm tra đúng tên/nội dung PDF trong CR. Xác nhận?'))return;await send({op:'verify',id:j.id,heading:h,confirmed:true});status('Đã ghi nhận xác nhận của nhân viên.');body.replaceChildren();action('ĐÓNG CỬA SỔ · TIẾP CHUYẾN',()=>finish(true,true));action('VỀ DANH SÁCH FDS',()=>finish(true,false))});
   action('XÁC NHẬN CR & ĐÓNG · TIẾP CHUYẾN',()=>finish(true,true));
   action('ĐÓNG · TIẾP CHUYẾN (CHƯA XÁC MINH)',()=>finish(false,true));
   action('CHỈ ĐÓNG CỬA SỔ',()=>finish(false,false));return
  }
  if(j.state!=='pending'){status('Hồ sơ không còn ở trạng thái chờ.');return}
  const scope=crScope(),input=scope?.input;if(!input||!vacant(scope)){status('Không xác nhận được CR trống và trường chọn file duy nhất. Không gửi.');return}
  status('Đã khớp hồ sơ và tìm thấy trường CR. Kiểm tra trực quan trước khi gửi.');
  action('GỬI PDF VÀO CR',async()=>{
   if(heading(j.target)!==h||crInput()!==input||!input.isConnected||!vacant(crScope()))throw Error('Trang/CR đã thay đổi.');
   if(!confirm('Upload '+j.filename+' vào CR · '+j.target.kind+' '+j.target.flight+' / '+j.target.date+'? Chỉ gửi nếu CR chưa có file.'))return;
   const r=await send({op:'claim',id:j.id,heading:h});
   const bytes=Uint8Array.from(atob(r.base64),c=>c.charCodeAt(0)),dt=new DataTransfer();dt.items.add(new File([bytes],r.filename,{type:'application/pdf'}));
   if(heading(j.target)!==h||crInput()!==input||!input.isConnected||!vacant(crScope()))throw Error('Trang đã thay đổi sau khi cấp file. Chưa xác minh; không tự thử lại.');input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));
   status('Đã chuyển file vào CR. Kiểm tra kết quả trên FDS. Không tự thử lại.');
   body.replaceChildren();await showDetail({...j,state:'submitted',detailURL:detail})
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
   card.append(E('b',j.target.kind+' · '+j.target.flight+' · '+(j.target.date||'Chưa rõ ngày')),E('p',j.filename+' | '+j.target.route+' | '+j.target.reg+(j.regWarning?' · ⚠ '+j.regWarning:'')));
   if(j.state==='pending')action('ĐỐI CHIẾU '+j.target.kind+' → CR',async()=>{const m=findList(j.target);if(!confirm('Xác nhận danh sách đang ở '+j.target.kind+' và đúng hồ sơ '+j.target.flight+'?'))return;const {control,...evidence}=m;const q=await send({op:'review',id:j.id,...evidence});await warnRegistration(j.target,m.row);openMatchedUpload(control,q.url)},card);
   else if(j.state==='submitted'&&j.detailURL)action('KIỂM TRA CR ĐÃ GỬI',()=>location.assign(j.detailURL),card);
   else card.append(E('small',j.note||j.state));
  }
  if(!jobs.length)body.append(E('p','Chưa có PDF từ EREPORT.'));
 }
 // Automated path is explicitly opted in from Manager; ordinary FDS tabs retain assisted controls.
 const targetError=message=>Object.assign(Error(message),{targetOnly:true});
 const pause=ms=>new Promise(r=>setTimeout(r,ms));
 async function until(fn,ms=16000){let last;const end=Date.now()+ms;do{try{const v=fn();if(v)return v}catch(e){last=e;if(/CR không được xác nhận|nhiều dòng trùng|CHẶNG EREPORT|NGÀY EREPORT/.test(e.message))throw e}await pause(250)}while(Date.now()<end);throw last||Error('FDS không có kết quả xác minh trong thời gian cho phép.')}
 const norm=x=>trim(x).toUpperCase().replace(/[^A-Z0-9]/g,'');
 const controls=(root=document)=>[...root.querySelectorAll('button,a,input[type=button],input[type=submit],input[type=image],label,[role=button],img[onclick],img[usemap],[onclick]')].filter(n=>!host.contains(n)&&visible(n)&&!n.disabled);
 const controlText=n=>norm(n.value||n.textContent||n.getAttribute('aria-label')||n.title||n.alt);
 function semanticLabels(n){const images=[...(n.matches('img,input[type=image]')?[n]:[]),...n.querySelectorAll('img,input[type=image]')];const values=[n.value,n.textContent,n.getAttribute('aria-label'),n.title,n.id,n.name];for(const im of images){values.push(im.alt,im.title);try{const stem=new URL(im.getAttribute('src'),location.href).pathname.split('/').pop().replace(/\.[^.]+$/,'');const asset=stem.match(/^(?:btn[_-]?)?(arrival|departure|refresh|upload)(?:[_-]?(?:on|off|active|selected|hover|normal|[0-9]+))?$/i);if(asset)values.push(asset[1])}catch{}}return values.map(norm).filter(Boolean)}
 function matchingControls(wanted,root=document){const all=controls(root).filter(n=>semanticLabels(n).includes(wanted));return all.filter(n=>!all.some(p=>p!==n&&p.contains(n)))}
 function unique(xs,what){if(xs.length!==1)throw Error('Không nhận diện duy nhất '+what+'. Dừng tự động.');return xs[0]}
 function chooseMode(t){const wanted=t.kind==='ARR'?'ARRIVAL':'DEPARTURE';if(listMode()===t.kind)return;const real=[...document.querySelectorAll('input[type=image][id="ImageButton1"][name="ImageButton1"]')].filter(n=>visible(n)&&!n.disabled&&['arr.png','dep.png'].includes(assetName(n)));const expected=t.kind==='ARR'?'arr.png':'dep.png';const match=real.filter(n=>assetName(n)===expected);const n=unique(real.length?(match.length?match:real.length===1&&listMode()&&listMode()!==t.kind?real:[]):matchingControls(wanted),'nút '+wanted);n.click()}
 function fields(){
  const xs=[...document.querySelectorAll('input:not([type=hidden]):not([type=button]):not([type=submit]):not([type=file]):not([type=checkbox]):not([type=radio])')].filter(n=>!host.contains(n)&&visible(n)&&!n.disabled&&!n.readOnly);
  const hints=n=>[n.id,n.name,n.placeholder,n.getAttribute('aria-label'),...(n.labels?[...n.labels].map(l=>l.textContent):[])].map(norm);
  const realDates=xs.filter(n=>n.id==='GMDatePicker1'&&n.name==='GMDatePicker1$ctl00'),realFlights=xs.filter(n=>n.id==='txtFlightNo'&&n.name==='txtFlightNo'),realRefresh=controls().filter(n=>n.id==='Button1'&&n.name==='Button1'&&n.type==='submit'&&controlText(n)==='REFRESH');
  const ds=realDates.length?realDates:xs.filter(n=>n.type==='date'||hints(n).some(x=>/DATE$/.test(x))||A.parseDate(n.value)||A.validDate(n.value));
  const fs=realFlights.length?realFlights:xs.filter(n=>hints(n).some(x=>/(FLIGHTNO|FLIGHTNUMBER)$/.test(x)));
  const actual=realDates.length===1&&realFlights.length===1&&realRefresh.length===1;
  return {date:unique(ds,'Date'),flight:unique(fs,'FlightNo'),refresh:unique(realRefresh.length?realRefresh:matchingControls('REFRESH'),'Refresh'),actual}
 }
 function setField(n,value,notify=true){if(n.value===value)return;const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')?.set;if(setter)setter.call(n,value);else n.value=value;if(notify){n.dispatchEvent(new Event('input',{bubbles:true}));n.dispatchEvent(new Event('change',{bubbles:true}))}}
 function resultPopup(results){
  if(!results.length||document.getElementById('sags-fds-result-popup'))return;
  const received=x=>x.state==='verified'||(x.state==='submitted'&&x.receipt==='occupied');
  const allReceived=results.every(received),exact=results.every(x=>x.state==='verified');
  const dlg=E('dialog');dlg.id='sags-fds-result-popup';dlg.setAttribute('aria-labelledby','sags-fds-result-heading');
  dlg.style.cssText='box-sizing:border-box;width:min(580px,calc(100vw - 32px));max-height:90vh;overflow:auto;border:1px solid #d1dce5;border-radius:20px;padding:24px;background:white;color:#15324b;box-shadow:0 20px 75px #08243b50;font:16px/1.5 "Segoe UI",system-ui,Arial,sans-serif;text-align:left';
  const accent=allReceived?'#087445':'#a15c07';
  const mark=E('div',allReceived?'✓':'!');mark.style.cssText='display:grid;place-items:center;width:56px;height:56px;margin:0 auto 14px;border-radius:50%;background:'+(allReceived?'#e9f7ee':'#fff4de')+';color:'+accent+';font-size:32px;font-weight:750';
  const h=E('h2',exact?'UPLOAD HOÀN THÀNH':allReceived?'ĐÃ CÓ FILE CR':'UPLOAD CẦN KIỂM TRA');h.id='sags-fds-result-heading';h.style.cssText='margin:0;text-align:center;font-size:clamp(21px,4vw,27px);line-height:1.25;color:'+accent;
  const sub=E('p',exact?'Đã xác minh PDF trong CR của tất cả đầu chuyến.':allReceived?'CR đã có tài liệu trên FDS. Một số tên PDF chưa hiển thị để đối chiếu chính xác.':'Có đầu chuyến chưa upload hoặc chưa xác minh được CR.');sub.style.cssText='margin:10px 0 18px;color:#536b7d;text-align:center;font-size:15px';
  const list=E('div');list.style.cssText='display:grid;gap:10px';
  for(const x of results){const ok=received(x),row=E('div');row.style.cssText='border:1px solid #dce5ed;border-radius:12px;padding:12px 14px;background:#f6f8fa;overflow-wrap:anywhere';
   const flight=E('strong',x.kind+' · '+x.flight);flight.style.cssText='display:block;font-size:20px;line-height:1.3';
   const date=E('div',x.date||'');date.style.cssText='font-size:14px;color:#536b7d';
   const line=E('div',x.state==='verified'?'✓ ĐÃ UPLOAD · ĐÃ XÁC MINH':ok?'✓ ĐÃ UPLOAD · CR CÓ TÀI LIỆU':x.state==='submitted'?'CHƯA XÁC MINH UPLOAD':'CHƯA UPLOAD');line.style.cssText='font-weight:700;color:'+(ok?'#087445':'#a15c07')+';margin-top:5px;font-size:15px';
   row.append(flight,date,line);if(ok&&x.state!=='verified'){const hint=E('small','FDS không hiển thị tên PDF để xác minh chính xác.');hint.style.cssText='display:block;font-size:13px;color:#536b7d';row.append(hint)}else if(!ok&&x.note){const hint=E('small',x.note);hint.style.cssText='display:block;font-size:13px;color:#536b7d';row.append(hint)}if(x.regWarning){const hint=E('small',x.regWarning);hint.style.cssText='display:block;font-size:13px;color:#a15c07';row.append(hint)}list.append(row)
  }
  const close=E('button','ĐÃ BIẾT');close.type='button';close.style.cssText='width:100%;min-height:48px;border:0;border-radius:12px;background:#153b50;color:white;font:700 16px "Segoe UI",system-ui,Arial,sans-serif;margin-top:18px;cursor:pointer';
  close.onclick=()=>dlg.close();dlg.addEventListener('close',()=>dlg.remove(),{once:true});dlg.append(mark,h,sub,list,close);document.body.append(dlg);dlg.showModal();close.focus();
 }
 function showBatch(n){
  clearWarning();
  if(!n.done){status('AUTO FDS: chuyển sang đầu chuyến tiếp theo…');if(!n.navigated)freshGet(base);return}
  body.replaceChildren();
  const results=n.results||[];
  if(results.length&&results.some(x=>x.state!=='verified'))status('AUTO FDS: đã xử lý hàng đợi; có đầu chuyến chưa hoàn tất. Không tự gửi lại.');
  else status('AUTO FDS: đã xác minh toàn bộ đích.');
  for(const x of results)body.append(E('p',x.kind+' · '+x.flight+' · '+x.date+' — '+(x.state==='verified'?'ĐÃ XÁC MINH':x.state==='submitted'?'ĐÃ CẤP PDF / CHƯA XÁC MINH':x.state==='pending'?'CHƯA UPLOAD':x.state)+(x.note?' · '+x.note:'')+(x.regWarning?' · ⚠ '+x.regWarning:'')));
  if(results.some(x=>x.state!=='verified'))action('MỞ HÀNG ĐỢI KIỂM TRA',render);
  resultPopup(results)
 }
 function crProof(filename){
  const labels=[...document.querySelectorAll('td,div,span,b,strong,label,a')].filter(n=>!host.contains(n)&&visible(n)&&trim(n.textContent).toUpperCase()==='CR');
  for(const label of labels){let n=label;for(let i=0;i<5&&n&&n!==document.body;i++,n=n.parentElement){
   const nodes=[...n.querySelectorAll('td,div,span,b,strong,label,a')];if(nodes.some(x=>/^(GD|LS|PM|CM|OD|PNL|ADL|FL)$/.test(trim(x.textContent).toUpperCase())))break;
   if(nodes.some(x=>visible(x)&&(trim(x.textContent)===trim(filename)||trim(x.getAttribute('title'))===trim(filename)||trim(x.getAttribute('aria-label'))===trim(filename))))return true;
   for(const link of n.querySelectorAll('a[href]')){if(!visible(link))continue;try{const u=new URL(link.getAttribute('href'),location.href);if(u.origin===location.origin&&decodeURIComponent(u.pathname.split('/').pop())===filename)return true}catch{}}
  }}return false
 }
 // CR delete control as supplied by operator; scope to the CR-only region and never select by global ID.
 function crDelete(){
  const labels=[...document.querySelectorAll('td,div,span,b,strong,label,a')].filter(n=>!host.contains(n)&&visible(n)&&trim(n.textContent).toUpperCase()==='CR'),found=new Map();
  for(const label of labels){for(let n=label,i=0;i<5&&n&&n!==document.body;i++,n=n.parentElement){
   const nodes=[...n.querySelectorAll('td,div,span,b,strong,label,a')];if(nodes.some(x=>/^(GD|LS|PM|CM|OD|PNL|ADL|FL)$/.test(trim(x.textContent).toUpperCase())))break;
   const deletes=[...n.querySelectorAll('input[type=image]')].filter(x=>visible(x)&&!x.disabled&&x.id==='ctl22_ImageButton1'&&x.name==='ctl22$ImageButton1'&&assetName(x)==='del.gif'&&/^(?:delele|delete)$/i.test(x.title||''));
   if(deletes.length>1)return null;if(deletes.length!==1)continue;
   const control=deletes[0],files=[...new Set(nodes.flatMap(x=>[trim(x.textContent),trim(x.getAttribute('title'))]).filter(x=>/^[^<>\\/]{1,220}\.pdf$/i.test(x)))];
   if(files.length>1)return null;found.set(control,{control,region:n,oldFile:files[0]||''});break;
  }}return found.size===1?[...found.values()][0]:null;
 }
 // Actual FDS renders a CR tile as Download with a delete icon, not a visible filename.
 // This is evidence of occupancy only; never claim exact-file verification from it.
 function crOccupied(){
  const saved=crDelete();if(!saved?.region)return false;
  for(let n=saved.region,i=0;n&&n!==document.body&&i<4;n=n.parentElement,i++){
   if([...n.querySelectorAll('td,div,span,b,strong,label,a')].some(x=>/^(GD|LS|PM|CM|OD|PNL|ADL|FL)$/.test(trim(x.textContent).toUpperCase())))break;
   const matches=[...n.querySelectorAll('td,a,button,span,div,input[type=button],input[type=submit],[onclick]')].filter(x=>visible(x)&&norm(x.value||x.textContent||x.title)==='DOWNLOAD');
   const unique=matches.filter(x=>!matches.some(y=>y!==x&&x.contains(y)));if(unique.length===1)return true;if(unique.length>1)return false;
  }return false;
 }
 function receiptProof(filename){return crProof(filename)?'filename':crOccupied()?'occupied':''}
 function vacant(scope){
  if(!scope||!scope.input.isConnected||(!scope.linked&&!scope.region.contains(scope.input))||scope.input.value)return false;
  if(scope.linked&&(!scope.trigger?.isConnected||!scope.region.contains(scope.trigger)))return false;
  if([...scope.region.querySelectorAll('input[type=image]')].some(x=>visible(x)&&assetName(x)==='del.gif'))return false;
  if([...scope.region.querySelectorAll('img[onclick],td[onclick],button[onclick],a[onclick]')].some(x=>visible(x)&&x!==scope.trigger&&trim(x.textContent).toUpperCase()!=='UPLOAD'))return false;
  if([...scope.region.querySelectorAll('a[href]')].some(x=>visible(x)&&controlText(x)!=='UPLOAD'))return false;
  return ![...scope.region.querySelectorAll('td,div,span,b,strong,label,a')].some(x=>visible(x)&&/\.pdf(?:\s|$)/i.test(trim(x.textContent)))
 }
 async function autoRun(a){
  const j=a.job,t=j.target;let phase=a.phase;
  const step=async to=>{await send({op:'autoPhase',id:j.id,from:phase,to});phase=to};
  body.replaceChildren();body.append(E('p',t.kind+' · '+t.flight+' · '+t.date+' · '+t.route+' · '+t.reg),E('p',j.filename));
  status('AUTO FDS · '+t.kind+' '+t.flight+' · '+phase);if(j.state==='pending'&&phase==='mode')clearWarning();
  if(j.state==='verified'){showBatch(await send({op:'autoNext',id:j.id}));return}
  // A successful ASP.NET file change can redirect back to the list. Recover the exact saved detail once for verification, never re-submit.
  if(j.state==='submitted'&&!detail&&['detail','verify'].includes(phase)){
   const expected=detailURL(j.detailURL);if(!expected)throw Error('Thiếu URL hồ sơ đã cấp PDF.');
   if(phase==='detail'){await step('verify');location.assign(expected);return}
   showBatch(await send({op:'autoUnconfirmed',id:j.id,reason:'FDS quay về danh sách sau lần kiểm tra.'+(warnings(j)?' Cảnh báo FDS: '+warnings(j):'')}));return
  }
  if(!detail&&phase==='replace'&&j.state==='pending'){const u=detailURL(j.replaceAttempt?.url);if(!u)throw targetError('Thiếu trang CR đã xác nhận xóa.');location.assign(u);return}
  if(!detail){
   if(phase==='mode'){await step('filter');chooseMode(t);await pause(600)}
   if(phase==='filter'){
    await until(()=>listMode()===t.kind,16000);const q=await until(fields);const date=q.date.type==='date'?t.serviceDate:A.dateLabel(t.serviceDate);
    // The real ASP.NET FlightNo field posts back on change. Set both values without change and use Refresh as a single submit.
    const filter=q.actual?(t.flight.match(/\d{1,5}[A-Z]?$/)?.[0]||t.flight):t.flight;
    setField(q.date,date,!q.actual);setField(q.flight,filter,!q.actual);
    if(!q.date.isConnected||!q.flight.isConnected||!q.refresh.isConnected||(A.validDate(q.date.value)?q.date.value:A.parseDate(q.date.value))!==t.serviceDate||A.flight(q.flight.value)!==filter)throw Error('Không xác nhận được Date/FlightNo vừa điền.');
    await step('match');q.refresh.click();
    if(q.actual){await pause(15000);throw Error('Refresh FDS không tải lại danh sách. Dừng, không dùng bảng cũ.')}
   }
   if(phase!=='match')throw Error('Trang FDS không đúng bước tự động.');
   const m=await until(()=>findList(t,true));status('AUTO FDS · '+t.kind+' '+t.flight+' · đã khớp hồ sơ '+(assetName(m.control)==='icon-pdf.gif'?'biểu tượng PDF':'Upload'));const {control,...evidence}=m;const q=await send({op:'review',id:j.id,...evidence});await warnRegistration(t,m.row);await step('detail');if(!control.isConnected||!visible(control)||uploadURL(control,true)!==q.url)throw Error('Nút mở hồ sơ FDS đã thay đổi.');await send({op:'autoOpenDetail',id:j.id,url:q.url});return
  }
  if(!['detail','verify','replace'].includes(phase))throw Error('Trang chi tiết xuất hiện ngoài trình tự đã xác minh.');
  let h;try{h=await until(()=>heading(t),5000)}catch{throw targetError('Tiêu đề hồ sơ không khớp '+t.flight+' / '+t.date+'. Không cấp PDF.');}
  if(j.state==='pending'){
   if(phase==='replace'){
    if(detail!==detailURL(j.replaceAttempt?.url))throw targetError('Trang CR thay đổi sau xóa; không gửi.');
    try{await until(()=>!crDelete()&&vacant(crScope()),12000)}catch{throw targetError('CR chưa trống sau yêu cầu xóa. Không tự xóa lần nữa; kiểm tra trên FDS.')}
    await send({op:'autoReplaceReady',id:j.id,heading:h,vacant:true});phase='detail';
   }
   if(phase!=='detail')throw Error('Trạng thái gửi không khớp.');
   let scope;try{await until(()=>{const s=crScope();if(vacant(s)){scope=s;return true}return !!crDelete()},5000)}catch{}scope=scope||crScope();
   if(!vacant(scope)){
    if(j.replaceAttempt)throw targetError('Đã yêu cầu xóa CR trước đó; không tự xóa lại.');
    let old;try{old=await until(crDelete,5000)}catch{throw targetError('CR đã có file hoặc không xác định được đúng nút xóa CR. Giữ nguyên file cũ.')}
    if(crProof(j.filename))throw targetError('CR đã có đúng tên PDF này. Không xóa hoặc gửi trùng.');
    if(!confirm('THAY FILE CR '+t.kind+' · '+t.flight+' · '+t.date+' · '+t.route+'?\nFile cũ: '+(old.oldFile||'file hiện có trong CR (FDS không hiện tên)')+'\nFile mới: '+j.filename+'\nXác nhận xóa file CR cũ và upload PDF mới?'))throw targetError('Nhân viên không đồng ý thay file CR.');
    const again=crDelete();if(heading(t)!==h||again?.control!==old.control||again.oldFile!==old.oldFile)throw targetError('CR hoặc file cũ đã thay đổi. Không xóa.');
    await send({op:'autoReplaceBegin',id:j.id,heading:h,confirmed:true,control:'ctl22_ImageButton1',oldFile:old.oldFile});
    const current=crDelete();if(heading(t)!==h||current?.control!==old.control||current.oldFile!==old.oldFile)throw Error('CR thay đổi sau xác nhận. Không xóa.');
    status('AUTO FDS: xóa CR cũ theo xác nhận; chờ kiểm tra lại.');
    if(old.control.form)old.control.form.target='_self';
    old.control.click();
    await pause(2500);const a=await send({op:'autoContext'});if(a.job?.id===j.id&&a.phase==='replace'){const next=await send({op:'autoReplaceRefresh',id:j.id,heading:h});if(!next.navigated)throw targetError('Chưa mở lại được hồ sơ CR bằng GET.')}return;
   }
   if(!scope||!vacant(scope))throw targetError('Không xác minh được CR trống.');
   const r=await send({op:'claim',id:j.id,heading:h});
   const bytes=Uint8Array.from(atob(r.base64),c=>c.charCodeAt(0)),dt=new DataTransfer();dt.items.add(new File([bytes],r.filename,{type:'application/pdf'}));
   const current=crScope();if(heading(t)!==h||current?.input!==scope.input||!vacant(current)||!scope.input.isConnected)throw Error('Trang/CR đã thay đổi sau khi cấp file. Không gửi lại.');
   // Native form postback should stay in the owned tab; script-generated receipt popups are handled separately by the worker.
   if(scope.input.form)scope.input.form.target='_self';armWarning(j);scope.input.files=dt.files;scope.input.dispatchEvent(new Event('change',{bubbles:true}));status('AUTO FDS: đã cấp PDF; đang kiểm tra kết quả CR.')
  }else if(j.state!=='submitted')throw Error('Tác vụ không còn ở trạng thái gửi.');
  // Verify from a fresh server page, even when the initial page displays no filename or uses a renamed receipt.
  if(phase==='detail'){
   try{await until(()=>{dismissMissingModal(j);return heading(t)===h&&receiptProof(j.filename)},20000)}catch{}
   const active=await send({op:'autoContext'});if(active.job?.id!==j.id||active.phase!=='detail')return;
   const receipt=await send({op:'autoReloadReceipt',id:j.id,heading:h});if(!receipt.navigated)freshGet(j.detailURL||detail);return
  }
  let proof;try{proof=await until(()=>{dismissMissingModal(j);return heading(t)===h&&receiptProof(j.filename)},8000)}
  catch(e){showBatch(await send({op:'autoUnconfirmed',id:j.id,reason:'Không thấy tên PDF hoặc trạng thái Download của CR sau tải lại.'+(warnings(j)?' Cảnh báo FDS: '+warnings(j):'')}));return}
  status('AUTO FDS: CR đã có tài liệu; đóng popup và chuyển đầu chuyến tiếp theo…');
  showBatch(await send({op:'autoFinishReceipt',id:j.id,heading:h,proof,filename:proof==='filename'?j.filename:'',warning:warnings(j)}))
 }
 async function start(){let a;try{a=await send({op:'autoContext'})}catch{}if(a?.receiptOnly){body.replaceChildren();status('Tab kết quả FDS · đang xác minh, không cấp lại PDF.');
 if(a.receiptKind==='list'){await send({op:'autoPopupReceipt',id:a.id});return}
 let h;try{h=await until(()=>heading(a.target),12000)}catch{status('Tab kết quả chưa khớp tiêu đề; không tự đóng khi chưa xác minh.');return}
 const j={id:a.id};if(!warningState()&&detail===a.detailURL)armWarning(j);
 let proof=false;try{await until(()=>{dismissMissingModal(j);return heading(a.target)===h&&crProof(a.filename)},8000);proof=true}catch{}
 try{await send({op:'autoPopupReceipt',id:a.id,heading:h,filename:proof?a.filename:'',warning:warnings(j)})}catch{status('Tác vụ đã chuyển sang bước khác; không tự gửi lại.')}return}if(!a?.job){clearWarning();if(a?.summary){showBatch(a.summary);return}await render();return}
  try{await autoRun(a)}catch(e){
   // If a claim was persisted before a navigation/error, keep it unverified and allow the distinct remaining destination.
   try{const current=await send({op:'autoContext'});if(current?.job?.id!==a.job.id)return;if(current?.job?.id===a.job.id){if(current.job.state==='submitted'&&['detail','verify'].includes(current.phase)){showBatch(await send({op:'autoUnconfirmed',id:a.job.id,reason:String(e.message||e)}));return}if(e.targetOnly&&current.job.state==='pending'&&['match','detail','replace'].includes(current.phase)){showBatch(await send({op:'autoSkip',id:a.job.id,reason:String(e.message||e)}));return}}}catch{}
   status('AUTO FDS DỪNG: '+(e.message||e)+' · Không tự gửi lại.');try{await send({op:'autoStop',id:a.job.id,reason:String(e.message||e)})}catch{}action('MỞ HÀNG ĐỢI THỦ CÔNG',render)
  }
 }
 start().catch(e=>status(e.message));
})();