'use strict';
(function(root){
 const model=()=>root.SagsShuttleModel, $=id=>document.getElementById(id);
 const name=s=>s?s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4):'—';
 const when=s=>s?new Date(s).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'Chưa xác nhận';
 const navy='#15405F',blue='#116C93',ink='#233D51',border='#DDE9EF',muted='#6C8797',green='#16735B';
 const W=1490;
 const UNITS=['DH','PVHK','KTS','QA_IT'];
 const UNIT_LABELS=['ĐH','PVHK','PVSĐ','QA & IT'];
 const missingUnits=row=>UNIT_LABELS.filter((_,i)=>!row.units[i]);
 const isExtra=v=>!!(v.is_custom||Number(v.line_no||0)>0);
 function reasonLines(v){
   if(!isExtra(v))return [];
   const s='LÝ DO: '+(String(v.reason||'').trim()||'CHƯA GHI LÝ DO – CẦN BỔ SUNG');
   const lines=[];let current='';
   // Conservative character count for a 550px column at 16px.
   // Split even a single very long word, without dropping any characters.
   for(const word of s.replace(/\s+/g,' ').split(' ')){
     if(current&&current.length+word.length+1>48){lines.push(current);current='';}
     let rest=word;while(rest.length>48){lines.push(rest.slice(0,48));rest=rest.slice(48);}
     if(rest)current+=(current?' ':'')+rest;
   }
   if(current)lines.push(current);return lines;
 }
 function reasonExtra(v){const n=reasonLines(v).length;return n?20+n*21:0;}
 function stackHeight(rows,step){return rows.reduce((a,v)=>a+step+reasonExtra(v),0);}
 function drawStack(rows,x,top,step,card){let y=top;for(const v of rows){card(v,x,y);y+=step+reasonExtra(v);}}
 function normalize(data,children=[],date=''){
   data=model().qaItDefaults(date,data,children);
   const getkey=x=>x.direction+'|'+x.departure_min+'|'+Number(x.line_no||0);
   const keys=new Map(model().defaults.map(x=>[getkey({...x,line_no:0}),{...x,line_no:0,is_custom:false}]));
   for(const x of [...data,...children].filter(z=>!(z.direction==='CXR_NHA'&&Number(z.departure_min)===510))){
     const k=getkey(x);
     if(!keys.has(k))keys.set(k,{direction:x.direction,departure_min:x.departure_min,line_no:Number(x.line_no||0),is_custom:!model().isDefault(x.direction,x.departure_min)});
     const item=keys.get(k);
     if(x.reason) item.reason=x.reason;
     if(x.created_by)item.created_by=x.created_by;
     if(Number(x.line_no||0)>0){
       const primary=getkey({...x,line_no:0});
       if(!keys.has(primary))keys.set(primary,{direction:x.direction,departure_min:x.departure_min,line_no:0,is_custom:true});
     }
   }
   // Match the live input table: fixed + newly added departure times are
   // chronologically interleaved on both PNG and PDF outputs.
   const sorted=model().order([...keys.values()]);
   return sorted.map(x=>{
     const units=UNITS.map(u=>data.find(v=>v.unit===u&&getkey(v)===getkey(x))||null);
     return {...x,units,confirmed:units.filter(Boolean).length,
       total:units.reduce((sum,v)=>sum+(v?.quantity||0),0),
       note:x.reason||units.map(v=>v?.note||'').filter(Boolean).join('; '),
       missing:UNIT_LABELS.filter((_,i)=>!units[i])};
   });
 }
 async function fetchData(requestedDay){
   if(typeof sb==='undefined'||typeof me==='undefined'||!sb||!me)throw Error('Cần đăng nhập bằng tài khoản được cấp quyền Radar.');
   const day=requestedDay||root.SagsWorkspaceV300?.shuttleDay?.()||$('day')?.value;
   if(!/^\d{4}-\d{2}-\d{2}$/.test(day))throw Error('Chưa chọn ngày khai thác.');
   const [dataResult,rowsResult]=await Promise.all([
     sb.from('ops_shift_transport_v2').select('service_date,unit,direction,departure_min,line_no,quantity,is_custom,note,confirmed_at').eq('service_date',day),
     sb.from('ops_shift_transport_rows').select('direction,departure_min,line_no,reason,created_by').eq('service_date',day)
   ]);
   if(dataResult.error||rowsResult.error)throw Error((dataResult.error||rowsResult.error).message);
   return {date:day,rows:normalize(dataResult.data||[],rowsResult.data||[],day)};
 }

 const LOGO_PATH='./assets/logo-sags.png';
 let logoPromise=null;
 function loadLogo(){
   if(logoPromise)return logoPromise;
   logoPromise=new Promise((resolve,reject)=>{
     const image=new Image();
     image.onload=()=>{if(image.naturalWidth>0)resolve(image);else reject(Error('Logo SAGS không hợp lệ.'))};
     image.onerror=()=>reject(Error('Chưa tải được logo SAGS trong ứng dụng. Vui lòng tải lại trang.'));
     image.src=LOGO_PATH;
   }).catch(e=>{logoPromise=null;throw e});
   return logoPromise;
 }
 let premiumArtPromise=null;
 function loadPremiumArt(legacy=false){
   if(legacy)return new Promise(resolve=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>resolve(null);i.src='./assets/holiday/tree-card-v356.webp';});
   if(!premiumArtPromise){const load=path=>new Promise(resolve=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=path;});premiumArtPromise=Promise.all([load('./assets/holiday/tet-2027-header.webp?v=2.19'),load('./assets/holiday/tet-2027-footer.webp')]).then(([header,footer])=>({header,footer}));}
   return premiumArtPromise;
 }
 // V3.51 — Premium editorial holiday report. Operational text is always static.
 function drawHoliday(input,logo,season,art){
   const W=1300,M=40,G=24,CW=(W-M*2-G)/2,top=318,rowH=155,step=165;
   const rows=input.rows||[],go=rows.filter(x=>x.direction==='NHA_CXR'),back=rows.filter(x=>x.direction==='CXR_NHA');
   const max=Math.max(go.length,back.length);if(max>65)throw Error('Quá nhiều mốc xe cho một ảnh.');
   const bottom=top+Math.max(stackHeight(go,step),stackHeight(back,step)),H=bottom+89,canvas=document.createElement('canvas');
   canvas.width=W;canvas.height=H;const c=canvas.getContext('2d');
   if(!c)throw Error('Thiết bị không hỗ trợ xuất ảnh.');
   const P={paper:'#F5F3EE',white:'#FFFFFF',green:'#103E35',dark:'#10352F',ink:'#182D2A',muted:'#52665F',gold:'#C3A16B',lightGold:'#E9D8B5',line:'#D6DFD9',pale:'#E8F1EB',warm:'#FBF2E3',orange:'#965C24',red:'#A33B40'};
   function box(x,y,ww,hh,rr,fill,stroke){
     c.beginPath();c.moveTo(x+rr,y);c.lineTo(x+ww-rr,y);c.quadraticCurveTo(x+ww,y,x+ww,y+rr);
     c.lineTo(x+ww,y+hh-rr);c.quadraticCurveTo(x+ww,y+hh,x+ww-rr,y+hh);c.lineTo(x+rr,y+hh);
     c.quadraticCurveTo(x,y+hh,x,y+hh-rr);c.lineTo(x,y+rr);c.quadraticCurveTo(x,y,x+rr,y);c.closePath();
     if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=1.2;c.stroke();}
   }
   function text(value,x,y,size,color=P.ink,bold=false,align='left',maxWidth){
     c.font=(bold?'700 ':'400 ')+size+'px Arial, sans-serif';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
     if(maxWidth)c.fillText(String(value),x,y,maxWidth);else c.fillText(String(value),x,y);c.textAlign='left';
   }
   function line(x,y,x2,y2,color=P.line,width=1){c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();}
   const date=name(input.date);
   c.fillStyle=P.paper;c.fillRect(0,0,W,H);
   // Christmas-card header: approved photographic tree artwork + live text/logo.
   const gradient=c.createLinearGradient(20,20,1280,260);
   gradient.addColorStop(0,'#072B20');gradient.addColorStop(.52,'#104A32');gradient.addColorStop(1,'#06281F');
   box(20,20,W-40,242,17,gradient,'#BBA066');
   box(26,26,W-52,230,14,null,'#D2B678');
   // Warm, low-contrast bokeh keeps the title and date legible.
   if(typeof c.createRadialGradient==='function'){
     for(let j=0;j<30;j++){
       const x=45+(j*163)%1200,y=36+(j*67)%202,r=6+(j*7)%18;
       const glow=c.createRadialGradient(x,y,0,x,y,r);
       glow.addColorStop(0,'rgba(246,205,126,.17)');glow.addColorStop(1,'rgba(246,205,126,0)');
       c.fillStyle=glow;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
     }
   }
   box(44,68,102,102,12,P.white);
   const ratio=Math.min(84/logo.naturalWidth,84/logo.naturalHeight);
   c.drawImage(logo,95-logo.naturalWidth*ratio/2,119-logo.naturalHeight*ratio/2,logo.naturalWidth*ratio,logo.naturalHeight*ratio);
   text('SAGS CXR / GROUND SERVICES',170,65,20,'#E9D6AA',true);
   c.font='700 53px Georgia, Times New Roman, serif';c.fillStyle='#FFF8E7';c.textAlign='left';c.textBaseline='middle';
   c.fillText('XE GIAO CA',168,119,520);
   text(season==='newyear'?'HAPPY NEW YEAR 2027':'MERRY CHRISTMAS  •  HAPPY NEW YEAR 2027',170,173,21,'#EBD5A5',true,'left',510);
   // Gold light trail below the greeting; never crosses any operational text.
   for(let j=0;j<3;j++){
     c.beginPath();c.strokeStyle=['#A58B48','#D5B774','#F2D89A'][j];c.lineWidth=j===2?1:1.8;
     c.moveTo(43,232+j*3);c.bezierCurveTo(214,199+j*3,347,250-j*3,498,222+j*3);
     c.bezierCurveTo(606,205+j*3,653,215+j*3,731,238+j*3);c.stroke();
   }
   for(let j=0;j<19;j++){
     const x=48+j*35,y=228+8*Math.sin(j*.75);
     c.fillStyle=j%3===0?'#FFF1BE':'#BA9C61';c.beginPath();c.arc(x,y,j%4===0?2.5:1.2,0,Math.PI*2);c.fill();
   }
   function flake(x,y,r){
     for(let j=0;j<6;j++){const a=j*Math.PI/3;line(x,y,x+Math.cos(a)*r,y+Math.sin(a)*r,'#D6B978',1.4);}
   }
   flake(675,56,12);flake(56,43,7);flake(1243,229,9);
   // The real logo/date are never part of this illustration.
   if(art?.naturalWidth>0&&art?.naturalHeight>0){
     const tw=280,th=tw*art.naturalHeight/art.naturalWidth;
     c.drawImage(art,704,Math.max(30,249-th),tw,Math.min(219,th));
   }else{
     // Fallback only for a failed asset load; production uses the approved tree.
     for(let j=0;j<4;j++){const yy=56+j*34,ww=34+j*21;c.fillStyle=['#37754D','#2B6545','#1E5237','#15432E'][j];c.beginPath();c.moveTo(844,yy);c.lineTo(844-ww,yy+68);c.lineTo(844+ww,yy+68);c.closePath();c.fill();}
     for(let j=0;j<15;j++){c.fillStyle=j%2?'#D6B56C':'#B74335';c.beginPath();c.arc(844+Math.sin(j*2.4)*(15+j*4),91+j*9,4.5,0,Math.PI*2);c.fill();}
     flake(844,49,11);
   }
   box(998,71,250,132,13,'#092E23','#E0C28B');
   text('NGÀY KHAI THÁC',1123,101,17,'#EBD5A5',true,'center');
   text(date,1123,151,34,'#FFF8E7',true,'center');
   // Small gold bow beneath the date, with a holly sprig at the corner.
   c.strokeStyle='#D9B977';c.lineWidth=1.6;c.beginPath();c.moveTo(1123,181);c.bezierCurveTo(1102,162,1098,190,1123,181);c.bezierCurveTo(1148,190,1144,162,1123,181);c.stroke();
   line(1123,181,1114,193,'#D9B977',1.6);line(1123,181,1132,193,'#D9B977',1.6);
   for(let j=0;j<3;j++){c.fillStyle='#2D7548';c.beginPath();c.moveTo(1230,71);c.quadraticCurveTo(1205+j*12,43+j*4,1221+j*11,59);c.quadraticCurveTo(1238+j*2,60,1230,71);c.fill();}
   for(let j=0;j<3;j++){c.fillStyle='#B43F36';c.beginPath();c.arc(1228+j*5,70+j%2*6,4.5,0,Math.PI*2);c.fill();}
   line(40,274,1260,274,P.gold,1.5);
   function heading(x,title,sub,count){
     text(title,x,294,23,P.green,true,'left',CW-102);
     text(sub+'  /  '+count+' MỐC',x+CW,294,12,P.muted,true,'right',110);
   }
   heading(M,'NHA TRANG → CAM RANH','ĐI',go.length);
   heading(M+CW+G,'CAM RANH → NHA TRANG','VỀ',back.length);
   function card(v,x,y){
     const total=Number(v.total)||0,any=v.confirmed>0,complete=v.confirmed===UNITS.length,extra=!!(v.is_custom||Number(v.line_no||0)>0);
     box(x,y,CW,rowH+reasonExtra(v),10,extra?P.warm:P.white,P.line);
     box(x+12,y+12,5,43,2,extra?P.gold:P.green);
     text(model().clock(v.departure_min),x+28,y+35,37,P.ink,true);
     if(extra)text('BỔ SUNG',x+164,y+35,13,P.orange,true);
     text(any?String(total):'—',x+CW-24,y+31,39,P.green,true,'right');
     text(any?'NGƯỜI':'CHƯA NHẬP',x+CW-24,y+58,12,P.muted,true,'right');
     line(x+24,y+66,x+CW-24,y+66);
     const band=(CW-48)/4;
     for(let i=0;i<4;i++){
       const u=v.units[i],xx=x+24+i*band;
       text(UNIT_LABELS[i],xx,y+83,14,P.muted,true);
       text(u?String(u.quantity):'—',xx,y+108,26,u?P.ink:P.muted,true);
       if(u?.rule_default)text('MĐ',xx+43,y+108,11,P.muted,true);
     }
     const status=complete?(v.units.some(u=>u?.rule_default)?'ĐỦ 4/4 · CÓ MĐ':'ĐỦ 4/4 ĐƠN VỊ'):any?'TẠM TÍNH '+v.confirmed+'/4':'CHỜ 4 ĐƠN VỊ';
     text(status,x+24,y+140,12,complete?P.green:any?P.orange:P.red,true);
     const plan=any?model().suggestVehicles(total):null;
     if(plan)text('GỢI Ý XE: '+plan.label,x+CW-24,y+140,12,P.green,true,'right',CW-238);
     if(extra){line(x+24,y+155,x+CW-24,y+155);reasonLines(v).forEach((s,i)=>text(s,x+24,y+173+i*21,16,v.reason?.trim()?P.orange:P.red,true,'left',CW-48));}
   }
   drawStack(go,M,top,step,card);
   drawStack(back,M+CW+G,top,step,card);
   line(M,bottom+5,W-M,bottom+5,P.gold,1.5);
   const complete=rows.filter(x=>x.confirmed===UNITS.length).length;
   text(rows.length+' MỐC XE  /  '+complete+' ĐỦ SỐ LIỆU  /  '+(rows.length-complete)+' CHỜ XÁC NHẬN',M,bottom+28,15,P.green,true);
   text('MĐ: QA/IT mặc định • Gợi ý xe theo sức chứa; chưa xác nhận xe khả dụng.',M,bottom+55,14,P.muted);
   text('SAGS  /  CXR',W-M,bottom+55,13,P.muted,true,'right');
   return canvas;
 }
 // Date calculations are civil dates in Vietnam, including the service date
 // printed on the exported timetable. No hardcoded demonstration quantities.
 const vnDate=(now=Date.now())=>new Date(now+7*3600000).toISOString().slice(0,10);
 const tetDays=day=>Math.round((Date.parse('2027-02-06')-Date.parse(day))/86400000);
 function exportSeason(day=vnDate()){
   return day>='2026-12-27'&&day<='2027-02-14'?'tet2027':'';
 }
 function drawTet(input,logo,art){
   const W=1300,M=22,G=18,CW=(W-M*2-G)/2,top=485,step=148;
   const rows=input.rows||[],go=rows.filter(x=>x.direction==='NHA_CXR'),back=rows.filter(x=>x.direction==='CXR_NHA');
   if(Math.max(go.length,back.length)>65)throw Error('Quá nhiều mốc xe cho một ảnh.');
   const bottom=top+Math.max(stackHeight(go,step),stackHeight(back,step))+12,H=bottom+312;
   const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const c=canvas.getContext('2d');
   if(!c)throw Error('Thiết bị không hỗ trợ xuất ảnh.');
   const red='#A50914',dark='#710B12',gold='#FFD879',cream='#FFF8E7',light='#FFF2C9';
   const box=(x,y,w,h,r,fill,stroke)=>{c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}};
   const t=(value,x,y,size,color=dark,bold=true,align='left',max)=>{c.font=(bold?'700 ':'400 ')+size+'px Arial, Helvetica, Noto Sans, DejaVu Sans, sans-serif';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';if(max)c.fillText(String(value),x,y,max);else c.fillText(String(value),x,y);};
   const grad=(y,h,stops)=>{const g=c.createLinearGradient?.(0,y,0,y+h);if(!g?.addColorStop)return stops[0][1];for(const [at,color] of stops)g.addColorStop(at,color);return g;};
   c.fillStyle=grad(0,H,[[0,'#9B0714'],[.66,'#B71116'],[1,'#9C0912']]);c.fillRect(0,0,W,H);
   if(art?.header?.naturalWidth)c.drawImage(art.header,0,0,W,374);
   else{box(14,14,W-28,350,20,red,gold);c.drawImage(logo,36,32,90,90);t('SAI GON CAM RANH GROUND SERVICES',147,78,30,cream);t('XE GIAO CA',W/2,198,99,gold,true,'center');t('TẾT ĐINH MÙI 2027',W/2,302,62,cream,true,'center');}
   const weekday=new Intl.DateTimeFormat('vi-VN',{weekday:'long',timeZone:'UTC'}).format(new Date(input.date+'T00:00:00Z'));
   box(280,375,W-560,55,26,grad(375,55,[[0,'#FFFDEF'],[1,'#FFD981']]),gold);t('NGÀY '+name(input.date)+' · '+weekday.toUpperCase(),W/2,403,29,dark,true,'center',W-590);
   function route(x,title,items){
     box(x,442,CW,bottom-442,24,cream,gold);
     box(x+2,442,CW-4,43,20,grad(442,43,[[0,'#D21419'],[1,'#850612']]),gold);t(title,x+CW/2,463,27,'#FFF6DC',true,'center',CW-28);
     // Give the shorter side taller cards, matching the approved balanced layout.
     const spare=Math.max(0,bottom-12-top-stackHeight(items,step));
     const stretch=items.length?Math.min(80,spare/items.length):0;
     let y=top;for(const item of items){card(item,x+10,y,stretch);y+=step+stretch+reasonExtra(item);}
   }
   function card(v,x,y,stretch=0){
     const w=CW-20,th=130+stretch,shift=stretch/2,extra=reasonExtra(v),timeW=178,rx=x+timeW+12,rw=w-timeW-12;
     box(x,y+4,w,th+extra,16,'#FFFCF3','#EAC78F');
     box(x+6,y+10,timeW-3,th-12,16,grad(y+10,th-12,[[0,'#FFF9E7'],[1,'#FACE65']]),'#DDA34B');
     t(model().clock(v.departure_min),x+timeW/2,y+47+shift,48,red,true,'center',timeW-12);
     if(model().isNextDay(v.departure_min))t('NGÀY HÔM SAU',x+timeW/2,y+81+shift,14,dark,true,'center');
     if(isExtra(v))t(v.line_no?'XE '+(v.line_no+1):'GIỜ BỔ SUNG',x+timeW/2,y+105+shift,13,dark,true,'center');
     const any=v.confirmed>0,complete=v.confirmed===4;
     t('TỔNG: '+(any?(complete?'':'~')+v.total:'—')+' NGƯỜI',rx+5,y+23+shift,21,red,true,'left',rw-10);
     const cw=(rw-8)/4;
     for(let i=0;i<4;i++){const xx=rx+4+i*cw,u=v.units[i];box(xx+1,y+40+shift,cw-2,31,5,'#F9C7B9');t(UNIT_LABELS[i],xx+cw/2,y+55+shift,15,dark,true,'center',cw-5);t(u?String(u.quantity)+(u.rule_default?' MĐ':''):'—',xx+cw/2,y+90+shift,23,dark,true,'center',cw-6);}
     const plan=complete?model().suggestVehicles(v.total):null;
     t(complete?(plan?.label||'ĐỦ 4/4 PHÒNG'):'CHỜ '+(4-v.confirmed)+' ĐƠN VỊ',rx+5,y+115+shift,13,complete?'#176448':'#9C481C',true,'left',rw-10);
     reasonLines(v).forEach((line,i)=>t(line,x+12,y+th+13+i*21,17,dark,false,'left',w-24));
   }
   route(M,'NHA TRANG → CAM RANH',go);
   route(M+CW+G,'CAM RANH → NHA TRANG',back);
   const days=tetDays(input.date),count=days>0?String(days).padStart(2,'0'):days===0?'00':'TẾT';
   box(M,bottom+17,W-M*2,125,22,grad(bottom+17,125,[[0,'#C81016'],[1,'#7D0611']]),gold);
   t('ĐẾM NGƯỢC TẾT ÂM LỊCH 2027',M+22,bottom+48,23,cream,true,'left',395);
   t(days>0?'CÒN':days===0?'HÔM NAY':'CHÚC MỪNG',M+22,bottom+95,27,gold);
   box(452,bottom+30,194,98,13,grad(bottom+30,98,[[0,'#FFF7CB'],[1,'#FFCF51']]),'#FFF0BB');t(count,549,bottom+79,72,red,true,'center',175);
   t(days>0?'NGÀY ĐẾN TẾT':days===0?'MÙNG 1 TẾT':'NĂM MỚI',668,bottom+79,27,cream,true,'left',260);
   box(974,bottom+30,276,98,13,light,gold);t('MÙNG 1 TẾT',1112,bottom+53,22,red,true,'center');t('06/02/2027 · THỨ BẢY',1112,bottom+91,19,red,true,'center',254);
   t('MĐ: QA/IT mặc định · ~: Tổng tạm tính · Điều hành xác nhận phương án xe.',W/2,bottom+158,16,cream,false,'center',W-50);
   if(art?.footer?.naturalWidth)c.drawImage(art.footer,0,bottom+180,W,132);
   return canvas;
 }
 function draw(input,logo,overrideSeason,art){
   // V3.34: exactly the same event/window toggle as E-REPORT. Normal mode is intact.
   const season=overrideSeason===undefined?exportSeason(input.date):overrideSeason;
   const festive=season==='christmas'||season==='newyear';
   if(!logo||!logo.naturalWidth)throw Error('Chưa có logo SAGS để xuất bảng xe giao ca.');
   if(season==='tet2027')return drawTet(input,logo,art);
   if(festive)return drawHoliday(input,logo,season,art);
   const rows=input.rows||[];
   const go=rows.filter(x=>x.direction==='NHA_CXR');
   const back=rows.filter(x=>x.direction==='CXR_NHA');
   const max=Math.max(go.length,back.length);
   if(max>65)throw Error('Quá nhiều mốc xe cho một ảnh, vui lòng kiểm tra các giờ bổ sung.');
   // V3.33: one glance / one row. No duplicated top suggestions, five-metric
   // footer, 3-line legend, seat-surplus details or paragraph-long annotations.
   const W=1300,outer=28,gap=20,col=(W-outer*2-gap)/2;
   const top=194,cardH=155,step=165; // V3.38: reserve a distinct bottom status/suggestion row
   const bottom=top+Math.max(stackHeight(go,step),stackHeight(back,step)),H=bottom+61;
   const canvas=document.createElement('canvas');
   canvas.width=W;canvas.height=H;
   const c=canvas.getContext('2d');
   if(!c)throw Error('Thiết bị không hỗ trợ xuất ảnh.');
   const C={navy:'#143C55',blue:'#15698B',ink:'#213C50',muted:'#658192',
     line:'#CBDDE7',soft:'#EEF5F8',green:'#147458',red:'#A7333F',
     orange:'#AD6622',pale:'#FFF6E8',white:'#FFFFFF'};
   const shape=(x,y,w,h,r,fill,stroke)=>{
     c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);
     c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);
     c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);
     c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);
     c.quadraticCurveTo(x,y,x+r,y);c.closePath();
     if(fill){c.fillStyle=fill;c.fill();}
     if(stroke){c.lineWidth=1.3;c.strokeStyle=stroke;c.stroke();}
   };
   const t=(value,x,y,size=16,color=C.ink,bold=false,align='left',maxWidth)=>{
     c.font=(bold?'700 ':'400 ')+size+'px Arial, sans-serif';
     c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
     if(maxWidth)c.fillText(String(value??''),x,y,maxWidth);
     else c.fillText(String(value??''),x,y);
     c.textAlign='left';
   };
   const rule=(x,y,x2)=>{c.beginPath();c.strokeStyle=C.line;c.lineWidth=1;c.moveTo(x,y);c.lineTo(x2,y);c.stroke();};
   const day=input.date?input.date.slice(8,10)+'/'+input.date.slice(5,7)+'/'+input.date.slice(0,4):'—';
   c.fillStyle=festive?'#071528':'#F1F6F9';c.fillRect(0,0,W,H);
   shape(13,13,W-26,H-26,13,festive?'#0b1f36':C.white,festive?'#caa265':C.line);
   if(festive){
     // Premium E-REPORT V1.4 holiday apron artwork, copied from the source repo.
     shape(14,14,W-28,108,11,'#0A2138','#BE9B61');
     if(art?.naturalWidth>0&&art?.naturalHeight>0){
       c.save();c.beginPath();c.rect(15,15,W-30,106);c.clip();
       const dw=W-30,dh=106;
       const scale=Math.max(dw/art.naturalWidth,dh/art.naturalHeight);
       const sw=dw/scale,sh=dh/scale;
       const sx=(art.naturalWidth-sw)/2,sy=(art.naturalHeight-sh)/2;
       c.drawImage(art,sx,sy,sw,sh,15,15,dw,dh);
       c.restore();
       const gradient=c.createLinearGradient(15,0,W-15,0);
       gradient.addColorStop(0,'rgba(3,13,30,.72)');
       gradient.addColorStop(.54,'rgba(5,20,38,.55)');
       gradient.addColorStop(1,'rgba(7,24,44,.17)');
       c.fillStyle=gradient;c.fillRect(15,15,W-30,106);
     }
     c.fillStyle='#F4D895';
     for(let x=31;x<W-20;x+=65)c.fillRect(x,17,3,3);
     shape(outer,27,76,76,9,'#FFFFFF','#E2C185');
   }else shape(13,13,W-26,6,3,C.blue);
   const logoRatio=Math.min(74/logo.naturalWidth,74/logo.naturalHeight);
   c.drawImage(logo,outer+(74-logo.naturalWidth*logoRatio)/2,27+(74-logo.naturalHeight*logoRatio)/2,
     logo.naturalWidth*logoRatio,logo.naturalHeight*logoRatio);
   t('XE GIAO CA · SAGS CXR',outer+96,53,31,festive?'#FFE9BD':C.navy,true);
   t(festive?(season==='newyear'?'HAPPY NEW YEAR 2027 · SAGS CXR':'MERRY CHRISTMAS · HAPPY NEW YEAR 2027'):
     'Lịch xe và quân số các đơn vị',outer+96,92,16,festive?'#efd09a':C.muted,true);
   shape(W-outer-245,28,245,73,9,festive?'#193650':C.soft,festive?'#CEAA71':C.line);
   t('NGÀY KHAI THÁC',W-outer-122,49,13,festive?'#DCC89F':C.muted,true,'center');
   t(day,W-outer-122,78,25,festive?'#FFF0D0':C.navy,true,'center');
   if(festive){c.beginPath();c.strokeStyle='#D8B477';c.lineWidth=1;c.moveTo(outer,116);c.lineTo(W-outer,116);c.stroke();}
   else rule(outer,116,W-outer);
   const header=(x,title,sub,count)=>{
     shape(x,130,col,49,7,festive?'#132F49':C.soft,festive?'#BFA06C':C.line);
     shape(x,130,5,49,2,festive?'#E7C584':C.blue);
     t(title,x+18,147,19,festive?'#FFEDCA':C.navy,true);
     t(sub+' · '+count+' mốc',x+18,167,13,festive?'#E6D0A7':C.muted);
   };
   header(outer,'NHA TRANG → CAM RANH','XE ĐI LÀM',go.length);
   header(outer+col+gap,'CAM RANH → NHA TRANG','XE VỀ',back.length);
   function card(v,x,y){
     const total=Number(v.total)||0,any=v.confirmed>0,complete=v.confirmed===UNITS.length;
     const extra=!!(v.is_custom||Number(v.line_no||0)>0);
     shape(x,y,col,cardH+reasonExtra(v),8,festive?(extra?'#314259':'#263650'):(extra?C.pale:C.white),
       festive?'#d2ae75':extra?'#D8B17D':C.line);
     shape(x,y,5,cardH+reasonExtra(v),2,festive?(extra?'#E6B76F':complete?'#8CD9B5':'#c3944e'):
       extra?C.orange:complete?C.green:C.blue);
     // Biggest visual anchors: bus time and confirmed/partial headcount.
     t(model().clock(v.departure_min),x+18,y+31,31,festive?'#fff7e8':C.navy,true);
     if(extra)t('GIỜ BỔ SUNG',x+181,y+29,12,festive?'#efd09a':C.orange,true);
     t(any?String(total):'—',x+col-18,y+30,40,festive?(complete?'#fff6e8':'#f5ce8a'):
       complete?C.navy:any?C.orange:C.muted,true,'right');
     t(any?'NGƯỜI':'CHƯA NHẬP',x+col-18,y+59,12,festive?'#e6cca1':any?C.muted:C.red,true,'right');
     if(festive){c.beginPath();c.strokeStyle='#53657c';c.lineWidth=1;c.moveTo(x+16,y+67);c.lineTo(x+col-16,y+67);c.stroke();}
     else rule(x+16,y+67,x+col-16);
     // Four unit figures are operational inputs, not four separate paragraphs.
     const band=(col-32)/4;
     for(let i=0;i<4;i++){
       const unit=v.units[i],ux=x+16+i*band;
       t(UNIT_LABELS[i],ux,y+82,12,festive?'#f2d098':C.muted,true);
       t(unit?String(unit.quantity)+(unit.rule_default?' MĐ':''):'—',ux,y+108,unit?.rule_default?19:24,festive?(unit?'#fff6e8':'#aebed0'):
         unit?C.ink:C.muted,!!unit);
     }
     const status=complete?(v.units.some(u=>u?.rule_default)?'ĐỦ 4/4 · CÓ MĐ':'ĐỦ 4/4 ĐƠN VỊ'):any?'TẠM TÍNH '+v.confirmed+'/4':'CHỜ 4 ĐƠN VỊ';
     t(status,x+16,y+141,12,festive?(complete?'#8CD9B5':any?'#f5ce8a':'#f5b4b4'):
       complete?C.green:any?C.orange:C.red,true);
     if(any){
       const plan=model().suggestVehicles(total);
       if(plan){
         // The vehicle is a capacity suggestion, not proof that a coach is available.
         const label='GỢI Ý XE: '+plan.label;
         t(label,x+col-16,y+141,12,festive?'#f5d49d':C.blue,true,'right',col-210);
       }
     }
     if(extra){rule(x+16,y+155,x+col-16);reasonLines(v).forEach((s,i)=>t(s,x+16,y+173+i*21,16,v.reason?.trim()?C.orange:C.red,true,'left',col-32));}
   }
   drawStack(go,outer,top,step,card);
   drawStack(back,outer+col+gap,top,step,card);
   const confirmed=rows.filter(x=>x.confirmed===UNITS.length).length;
   if(festive){
     shape(outer,bottom+7,W-outer*2,41,7,'#142F49','#CFB47F');
   }else rule(outer,bottom+4,W-outer);
   t(rows.length+' MỐC XE  ·  '+confirmed+' ĐỦ SỐ LIỆU  ·  '+(rows.length-confirmed)+' CHỜ XÁC NHẬN',
     outer+(festive?11:0),bottom+29,14,festive?'#F4E2BC':C.muted,true);
   t(rows.some(x=>x.units.some(u=>u?.rule_default))?'MĐ: QA/IT mặc định · Gợi ý sức chứa':'Gợi ý sức chứa; chưa xác nhận xe khả dụng.',W-outer-(festive?11:0),bottom+29,13,
     festive?'#ECD4A7':C.muted,false,'right');
   return canvas;
 }
 // Standalone visual preview. Intentionally uses DEMO values, never live database data.
 async function previewSeasonalSample(){
   const [logo,art]=await Promise.all([loadLogo(),loadPremiumArt()]);
   const modelApi=model();
   if(!modelApi)throw Error('Chưa tải được mô hình giờ xe.');
   const base=modelApi.defaults.map(x=>({...x,line_no:0,units:[null,null,null,null],
     confirmed:0,total:0,is_custom:false}));
   const samples=[[2,7,5,1],[3,9,4,2],[1,6,3,1],[4,8,6,2],[2,9,5,2],[2,5,4,1],[1,4,3,1]];
   base.forEach((x,i)=>{
     const list=samples[i%samples.length];
     x.units=list.map((quantity,index)=>({unit:UNITS[index],quantity}));
     x.total=list.reduce((sum,value)=>sum+value,0);
     x.confirmed=4;
   });
   const day=new Date(Date.now()+7*60*60*1000).toISOString().slice(0,10);
   const theme=exportSeason()||'';
   const imageCanvas=draw({date:day,rows:base},logo,theme,art);
   // Prominent watermark prevents demo figures being mistaken for an actual report.
   const ctx=imageCanvas.getContext('2d');
   ctx.save();
   ctx.globalAlpha=.96;
   ctx.fillStyle='#FFF0CB';ctx.fillRect(375,3,540,23);
   ctx.fillStyle='#7C3D24';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font='700 15px Arial, sans-serif';
   ctx.fillText('BẢN XEM TRƯỚC · SỐ LIỆU MINH HỌA',650,14);
   ctx.restore();
   const old=document.getElementById('sagsFestiveDemoV334');
   if(old)old.remove();
   const screen=document.createElement('div');
   screen.id='sagsFestiveDemoV334';screen.className='sags-festive-preview-wrap';
   screen.setAttribute('role','dialog');screen.setAttribute('aria-modal','true');
   screen.setAttribute('aria-label','Bản xem trước ảnh xe giao ca Tết Đinh Mùi 2027');
   const panel=document.createElement('div');panel.className='sags-festive-preview-panel';
   const head=document.createElement('div');head.className='sags-festive-preview-head';
   const title=document.createElement('h2');title.textContent='🚌 XEM TRƯỚC · ẢNH XE GIAO CA TẾT ĐINH MÙI 2027';
   const close=document.createElement('button');close.type='button';close.textContent='ĐÓNG ✕';
   close.onclick=()=>screen.remove();
   head.append(title,close);panel.appendChild(head);
   const note=document.createElement('p');
   note.textContent='Ảnh minh họa giao diện Tết. Tất cả quân số trong ảnh là dữ liệu mẫu, KHÔNG lấy từ hệ thống.';
   panel.appendChild(note);
   const scroll=document.createElement('div');scroll.className='sags-festive-preview-scroll';
   const img=document.createElement('img');
   img.className='sags-festive-preview-image';img.alt='Ảnh xe giao ca Tết mẫu, không phải số liệu thực tế.';
   img.src=imageCanvas.toDataURL('image/png');
   scroll.appendChild(img);panel.appendChild(scroll);screen.appendChild(panel);
   screen.addEventListener('click',event=>{if(event.target===screen)screen.remove()});
   document.body.appendChild(screen);close.focus();
   return screen;
 }
 function download(url,filename){
   const a=document.createElement('a');a.href=url;a.download=filename;
   document.body.appendChild(a);a.click();a.remove();
 }
 let promise=null;
 async function pdfLib(){
   if(root.jspdf?.jsPDF)return root.jspdf.jsPDF;
   if(!promise)promise=new Promise((resolve,reject)=>{
     const s=document.createElement('script');
     s.src='https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js';
     s.onload=()=>root.jspdf?.jsPDF?resolve(root.jspdf.jsPDF):reject(Error('Không tạo được PDF.'));
     s.onerror=()=>reject(Error('Không tải được thư viện PDF; có thể xuất PNG.'));
     document.head.appendChild(s);
   });
   return promise;
 }
 // Download the full-resolution static PNG; no external send.
 function canvasPng(canvas){return new Promise((resolve,reject)=>{if(typeof canvas.toBlob!=='function')return reject(Error('Thiết bị không hỗ trợ ảnh PNG.'));canvas.toBlob(b=>b&&b.size&&b.type==='image/png'?resolve(b):reject(Error('Không tạo được PNG')),'image/png')});}
 function savePng(blob,filename){
   const url=URL.createObjectURL(blob);try{download(url,filename);}finally{setTimeout(()=>URL.revokeObjectURL(url),15000);}
 }
 let exporting=false;
 async function exportFile(type){
   if(typeof unit==='undefined'||!['DH','ADMIN'].includes(unit))throw new Error('Chỉ tài khoản ĐH/ADMIN được xuất bản báo cáo xe giao ca.');
   if(!['png','pdf'].includes(type))throw Error('Định dạng không hợp lệ.');
   if(exporting)return;exporting=true;
   const buttons=[...document.querySelectorAll('[data-v21-export]')];
   const status=document.getElementById('v21ShuttleExportStatus');
   buttons.forEach(b=>b.disabled=true);
   if(status)status.textContent='Đang tạo '+type.toUpperCase()+'…';
   try{
     const [data,logo,art]=await Promise.all([fetchData(),loadLogo(),loadPremiumArt()]);
     const img=draw(data,logo,exportSeason(data.date),art),base='SAGS_CXR_XE_GIAO_CA_'+data.date.replaceAll('-','');
     if(type==='png'){
       const blob=await canvasPng(img);
       if(data.date!==(root.SagsWorkspaceV300?.shuttleDay?.()||$('day')?.value))throw Error('Ngày khai thác đã thay đổi. Vui lòng tải lại ảnh.');
       savePng(blob,base+'.png');
       if(status)status.textContent='Đã tạo PNG xe giao ca ('+Math.round(blob.size/1024)+' KB). File: '+base+'.png';return;
     }
     if(type!=='pdf')throw Error('Định dạng không hợp lệ.');
     if(data.date!==(root.SagsWorkspaceV300?.shuttleDay?.()||$('day')?.value))throw Error('Ngày xe đã thay đổi.');
     if(root.SagsOfficeExportV29?.exportCanvasPdf){const result=root.SagsOfficeExportV29.exportCanvasPdf(img,base+'.pdf');if(status)status.textContent='Đã tạo PDF xe giao ca ('+Math.round(result.bytes/1024)+' KB, '+result.pages+' trang).';return;}
     const jsPDF=await pdfLib();
     const single=img.height<=2000;
     // For an ordinary day, preserve exactly the preview image's dimensions and aspect.
     const pageH=420*img.height/img.width;
     const pdf=new jsPDF({orientation:single?(pageH>420?'portrait':'landscape'):'landscape',unit:'mm',format:single?[420,pageH]:'a3',compress:true});
     const pw=pdf.internal.pageSize.getWidth(),ph=pdf.internal.pageSize.getHeight(),m=8;
     const availW=pw-m*2,availH=ph-m*2;
     if(single){
       pdf.addImage(img.toDataURL('image/png'),'PNG',0,0,pw,ph);
     }else{
       // Exceptional long custom schedule: preserve image layout on successive A3 pages.
       const capacity=Math.floor(availH*img.width/availW);
       const pages=Math.ceil(img.height/capacity);
       for(let i=0;i<pages;i++){
         if(i)pdf.addPage();
         const from=i*capacity,height=Math.min(capacity,img.height-from);
         const part=document.createElement('canvas');part.width=img.width;part.height=height;
         part.getContext('2d').drawImage(img,0,from,img.width,height,0,0,img.width,height);
         pdf.addImage(part.toDataURL('image/png'),'PNG',m,m,availW,height*availW/img.width);
         pdf.setFontSize(9);pdf.setTextColor(70,88,105);
         pdf.text('SAGS-CXR  ·  '+name(data.date)+'  ·  Trang '+(i+1)+'/'+pages,pw-m,ph-3,{align:'right'});
       }
     }
          pdf.save(base+'.pdf');
   }catch(e){if(status)status.textContent='CHƯA XUẤT ĐƯỢC: '+e.message;alert('Không xuất được '+type.toUpperCase()+': '+e.message);}
   finally{exporting=false;buttons.forEach(b=>b.disabled=false);}
 }

 function escapeHTML(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));}

 let previewSequence=0;
 async function renderPreview(){
   const seq=++previewSequence;
   const el=$('v21ShuttlePreview');if(!el)return;
   el.innerHTML='<p class="v21-report-loading">Đang tạo ảnh xem trước từ dữ liệu đã xác nhận…</p>';
   try{
     const [data,logo,art]=await Promise.all([fetchData(),loadLogo(),loadPremiumArt()]);
     const canvas=draw(data,logo,exportSeason(data.date),art);
     const image=document.createElement('img');
     image.alt='Bảng tổng hợp xe giao ca đúng bản xuất PNG/PDF, gồm ĐH, PVHK, PVSĐ, QA & IT.';
     const blob=await canvasPng(canvas);
     if(seq!==previewSequence||data.date!==(root.SagsWorkspaceV300?.shuttleDay?.()||$('day')?.value))return;
     const url=URL.createObjectURL(blob);image.src=url;
     image.onload=()=>URL.revokeObjectURL(url);
     image.onerror=()=>URL.revokeObjectURL(url);
     image.className='v23-preview-image';
     const wrap=document.createElement('div');wrap.className='v23-preview-container';wrap.appendChild(image);
     el.replaceChildren(wrap);
   }catch(e){
     if(seq!==previewSequence)return;
     const p=document.createElement('p');p.className='v21-report-loading';
     p.textContent='Không tạo được bản xem trước: '+e.message;el.replaceChildren(p);
   }
 }
 function bind(){
   document.querySelectorAll('[data-v21-export]').forEach(b=>{
     if(b.dataset.v21Bound)return;
     b.dataset.v21Bound='1';b.onclick=()=>exportFile(b.dataset.v21Export);
   });
 }
 async function buildAutoPng(data){const [logo,art]=await Promise.all([loadLogo(),loadPremiumArt()]);const canvas=draw(data,logo,exportSeason(data.date),art);return canvasPng(canvas)}
 root.SagsShuttleExport={exportFile,bind,renderPreview,previewSeasonalSample,fetchData,buildAutoPng,_test:{normalize,draw,drawHoliday,drawTet,tetDays,exportSeason,loadPremiumArt,reasonLines,reasonExtra}};
})(typeof window!=='undefined'?window:globalThis);
