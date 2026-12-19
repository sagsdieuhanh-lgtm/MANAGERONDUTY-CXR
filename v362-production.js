'use strict';
(function(root){
 const dateshift=(d,n)=>{const x=new Date(d+'T00:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
 const fmt=d=>d.split('-').reverse().join('/');
 function message(day){if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||dateshift(day,0)!==day)throw Error('Ngày khai thác không hợp lệ.');const weekdays=['CHỦ NHẬT','THỨ HAI','THỨ BA','THỨ TƯ','THỨ NĂM','THỨ SÁU','THỨ BẢY'];const weekday=d=>weekdays[new Date(d+'T00:00:00Z').getUTCDay()];const today=dateshift(day,-1),priorWeek=dateshift(day,-7);return 'BÁO CÁO BAN TỔNG GIÁM ĐỐC VÀ THỦ TRƯỞNG CÁC ĐƠN VỊ, TRỰC BAN ĐIỀU HÀNH SAGS CXR XIN GỬI LỊCH BAY DỰ KIẾN NGÀY MAI '+fmt(day)+' ('+weekday(day)+'), SO SÁNH VỚI HÔM NAY '+fmt(today)+' ('+weekday(today)+') VÀ CÙNG KỲ TUẦN TRƯỚC NGÀY '+fmt(priorWeek)+' ('+weekday(priorWeek)+'):';}
 const days=['CHỦ NHẬT','THỨ HAI','THỨ BA','THỨ TƯ','THỨ NĂM','THỨ SÁU','THỨ BẢY'];
 const INT=new Set('AK FD BX LJ TW KE DV 3U N4 EO WE RF HY TR VZ B2 KA C6 UQ LO'.split(' '));
 // 22 Vietnamese civil airports plus verified special-use / future airport codes; TQO is Tulum, Mexico.
 const VN=new Set('HAN SGN HPH CXR VDO DLI DIN BMV THD PXU VII TBB VDH UIH HUI VCA DAD PQC VCL VKG VCS CAH LTH SQH VTG PHA'.split(' '));
 const n=x=>Number.isInteger(x)&&x>=0;
 const known=x=>typeof x==='string'&&x.trim()!=='';
 const clean=x=>String(x??'').trim().toUpperCase();
 const sign=x=>x==null?'—':x>0?'+'+x:String(x);
 const diff=(a,b)=>n(a)&&n(b)?a-b:null;
 const sum=a=>a.every(n)?a.reduce((x,y)=>x+y,0):null;
 const region=route=>{const a=clean(route).split(/\s*[-–—]\s*/);return a.length===2&&a.includes('CXR')&&a.every(x=>/^[A-Z]{3}$/.test(x))?(a.every(x=>VN.has(x))?'QN':'QT'):null};
 function legs(p,side){
  const key=side==='a'?'arrival':'departure',field=side==='a'?'sta_min':'std_min';
  const raw=p.source_detail?.[side==='a'?'arrivals':'departures']||[],map=new Map(raw.map(x=>[clean(x.no||x.flight).replace(/^##/,''),x]));
  const out=[],seen=new Set();
  for(const f of p.flights||[]){
   const no=clean(f[key]);if(!no)continue;
   const id=no.replace(/^##/,'');if(seen.has(id))throw Error('Trùng chuyến '+id+' trong lịch đã lưu.');seen.add(id);
   const x=map.get(id)||{},rawNo=clean(x.raw_no||f[key+'_raw_no']||'');
   const charter=(rawNo.startsWith('##')||no.startsWith('##')||x.charter===true||f[key+'_charter']===true)?true:typeof x.charter==='boolean'?x.charter:typeof f[key+'_charter']==='boolean'?f[key+'_charter']:rawNo?false:null;
   const rt=clean(x.route||f[key+'_route']),type=clean(x.type||f[key+'_aircraft_type']||f.aircraft_type),nature=clean(x.flight_type||f[key+'_flight_type']),extra=clean(x.nature||f[key+'_nature'])+' '+clean(x.ssr||f[key+'_ssr']);
   const cargo=/^JG\d/.test(id)||/^(CGO|CARGO|FREIGHTER)$/.test(nature)||/\b(CARGO|FREIGHTER)\b/.test(extra);
   const ferry=/\bFERRY\b/.test(nature+' '+extra);
   const carrier=id.match(/^([A-Z0-9]{2})(?=\d)/)?.[1]||null;
   const pax=x.pax??f[key+'_pax'];const time=x.t??f[field];
   out.push({id,no:rawNo||no,carrier,route:rt,region:region(rt),type,charter,cargo,ferry,pax:n(pax)?pax:null,time:n(time)?time:null});
  }
  return out;
 }
 const categories=['PAXQT','VJ','9G','VU','QH','CHT','CGO'];
 const defaultCarriers=new Set([...INT,'VJ','9G','VU','QH','JG']);
 function airlineOverrides(raw=[]){
  if(!Array.isArray(raw)||raw.length>12)throw Error('Tối đa 12 hãng bổ sung.');
  const seen=new Set();return raw.map(v=>{const code=clean(v?.code),name=String(v?.name??'').trim().replace(/\s+/g,' '),group=v?.group;
   if(!/^(?=.*[A-Z])[A-Z0-9]{2}$/.test(code)||defaultCarriers.has(code)||seen.has(code))throw Error('Mã hãng không hợp lệ hoặc đã tồn tại: '+code);
   if(!name||name.length>60||/[\u0000-\u001f]/.test(name)||!['AIRLINE','PAXQT','CGO'].includes(group))throw Error('Nhập tên và nhóm hợp lệ cho '+code);
   seen.add(code);return {code,name,group};
  });
 }
 function category(x,extra=new Map()){
  if(x.cargo||extra.get(x.carrier)==='CGO')return 'CGO';
  if(x.charter===true)return 'CHT';
  if(x.charter===null||x.ferry)return null;
  if(['VJ','9G','VU','QH'].includes(x.carrier)||extra.get(x.carrier)==='AIRLINE')return x.carrier;
  if(x.region==='QT'&&(INT.has(x.carrier)||extra.get(x.carrier)==='PAXQT'||x.pax>0))return 'PAXQT';
  return null;
 }
 const wide=x=>/^(A330|B767|B777|B787|A33[0-9]|B76[0-9]|B77[0-9]|B78[0-9]|33[0-9]|76[0-9]|77[0-9]|78[0-9])/.test(x.type);
 // Reference model for the forward-looking production plan, not verified aircraft configuration.
 // Stable shuffled 21-day cycle: distinct 190–210 values, 80.9–89.4% of the reference.
 const referenceSeats=235;
 const planningPaxCycle=[198,190,207,195,209,193,202,200,204,191,210,196,206,192,201,194,208,199,205,197,203];
 function planningPax(day){
  const ms=Date.parse(day+'T00:00:00Z');if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==day)throw Error('Ngày khai thác không hợp lệ.');
  const k=Math.floor(ms/86400000);return planningPaxCycle[((k%planningPaxCycle.length)+planningPaxCycle.length)%planningPaxCycle.length];
 }
 function planningBooking(day){return Math.round(planningPax(day)/referenceSeats*1000)/10}
 function bookingOverrides(raw={}){
  const read=(value,max,integer)=>{if(value==null||String(value).trim()==='')return null;const x=Number(value);if(!Number.isFinite(x)||x<0||x>max||(integer&&!Number.isInteger(x)))throw Error(integer?'Số khách trung bình phải là số nguyên không âm.':'Load phải từ 0 đến 100%.');return x};
  return {pax:read(raw.pax,1000,true),load:read(raw.load,100,false)}
 }
 function bookingMetrics(stats,day,raw={}){
  const manual=bookingOverrides(raw),count=stats.domPassengerCount,knownCount=stats.domPaxKnownCount,knownTotal=stats.domPaxKnownTotal;
  if(!n(count)||!count||!n(knownCount)||knownCount>count||!n(knownTotal))return null;
  const missing=count-knownCount,sourceTotal=knownTotal+missing*planningPax(day),total=manual.pax===null?sourceTotal:manual.pax*count,mean=Math.round(total/count);
  const autoLoad=total<=count*referenceSeats?Math.round(total/(count*referenceSeats)*1000)/10:null;
  return {count,knownCount,missing,total,mean,load:manual.load??autoLoad,estimated:manual.pax===null&&missing>0,manualPax:manual.pax!==null,manualLoad:manual.load!==null,referenceSeats};
 }
 function bookingText(stats,day,raw={}){
  if(stats.domPassengerCount===0)return '- Booking các chuyến bay QN đi: không có chuyến chở khách.';
  const m=bookingMetrics(stats,day,raw);
  if(!m)return '- Booking các chuyến bay QN đi: chưa đủ dữ liệu.';
  const avg=m.mean;
  const load=m.load===null?'—':String(m.load).replace('.',',');
  return '- Booking các chuyến bay QN đi trung bình '+avg+' khách/chuyến, tương ứng load khách khoảng '+load+'% config.';
 }
 function bookingNote(){return ''}
 function movementText(now,prev,day){
  const delta=diff(now.d,prev?.d),prior=fmt(dateshift(day,-1)).slice(0,5);
  return delta===null?'- Chưa có dữ liệu ngày '+prior+' để so sánh.':delta===0?'- Tổng số chuyến bay không đổi so với hôm nay '+prior+'.':'- Tổng số chuyến bay '+(delta>0?'tăng ':'giảm ')+Math.abs(delta)+' chuyến so với hôm nay '+prior+'.';
 }
 function summarize(p,airlines=[]){
  const extraAirlines=airlineOverrides(airlines),extra=new Map(extraAirlines.map(x=>[x.code,x.group])),keys=[...categories,...extraAirlines.filter(x=>x.group==='AIRLINE').map(x=>x.code)];
  const classify=x=>category(x,extra);
  if(!p||!Array.isArray(p.flights)||!p.flights.length)return null;
  const a=legs(p,'a'),d=legs(p,'d'),cols=[a.filter(x=>x.region==='QN'),d.filter(x=>x.region==='QN'),a.filter(x=>x.region==='QT'),d.filter(x=>x.region==='QT')];
  const expected=[p.arrival_count??p.totals?.arrival_count,p.departure_count??p.totals?.departure_count];
  if(expected.some((x,i)=>n(x)&&x!==[a.length,d.length][i]))throw Error('Số chuyến chi tiết không khớp tổng nguồn; cần rà soát trước khi xuất.');
  const totals=[a.every(x=>x.region)?cols[0].length:null,d.every(x=>x.region)?cols[1].length:null,a.every(x=>x.region)?cols[2].length:null,d.every(x=>x.region)?cols[3].length:null];
  // Keep confirmed counts for each group. Unknown records affect only groups they could belong to.
  const candidates=x=>{
   if(x.cargo||extra.get(x.carrier)==='CGO')return ['CGO'];
   if(x.charter===true)return ['CHT'];
   if(x.ferry)return [];
   const own=['VJ','9G','VU','QH'].includes(x.carrier)||extra.get(x.carrier)==='AIRLINE'?x.carrier:x.region==='QT'||!x.region?'PAXQT':null;
   return [...(own?[own]:[]),...(x.charter===null?['CHT']:[])];
  };
  const unresolved=[...a.map(x=>({...x,side:'ĐẾN'})),...d.map(x=>({...x,side:'ĐI'}))].filter(x=>!x.region||classify(x)===null).map(x=>({no:x.no,route:x.route,side:x.side,reason:!x.region?'thiếu chặng':x.ferry?'FERRY':x.charter===null?'chưa rõ charter':'chưa rõ nhóm hãng'}));
  const partial=Object.fromEntries(keys.map(k=>[k,cols.map((xs,i)=>{
   const side=i%2===0?a:d;
   return xs.some(x=>classify(x)===null&&candidates(x).includes(k))||side.some(x=>!x.region&&candidates(x).includes(k)&&!(k==='PAXQT'&&i<2));
  })]));
  const confirmed=Object.fromEntries(keys.map(k=>[k,cols.map(xs=>xs.filter(x=>classify(x)===k).length)]));
  const table=Object.fromEntries(keys.map(k=>[k,confirmed[k].map((v,i)=>partial[k][i]&&v===0?null:v)]));
  // Cargo and charter stay independent of unknown passenger carriers.
  const cargoCounts=confirmed.CGO.map((v,i)=>partial.CGO[i]?null:v);
  const reconciled=cols.map((xs,i)=>Object.values(confirmed).reduce((t,counts)=>t+counts[i],0)+xs.filter(x=>classify(x)===null).length===xs.length);
  if(!reconciled.every(Boolean))throw Error('Các nhóm chuyến không khớp tổng nguồn.');
  const wideCounts=cols.map((xs,i)=>totals[i]!==null&&xs.every(x=>known(x.type))?xs.filter(wide).length:null);
  const extrema=xs=>xs.length&&xs.every(x=>x.time!==null)?[...xs].sort((a,b)=>a.time-b.time):[];
  const aa=extrema(a),dd=extrema(d),dom=cols[1].filter(x=>classify(x)!=='CGO'&&!x.ferry);
  const domPassengerCount=totals[1]!==null?dom.length:null,domPaxKnownCount=dom.filter(x=>x.pax!==null).length,domPaxKnownTotal=dom.reduce((t,x)=>t+(x.pax??0),0);
  const paxAvg=domPassengerCount&&domPaxKnownCount===domPassengerCount?Math.round(domPaxKnownTotal/domPassengerCount):null;
  return {a:a.length,d:d.length,totals,extraAirlines,table,cargoCounts,wideCounts,firstA:aa[0],lastA:aa.at(-1),firstD:dd[0],lastD:dd.at(-1),paxAvg,domPassengerCount,domPaxKnownCount,domPaxKnownTotal,unknown:unresolved.length>0,unresolved,partial,confirmed};
 }
 function manualLegs(rows=[]){
  if(!Array.isArray(rows)||rows.length>150)throw Error('Tối đa 150 chuyến bổ sung mỗi ngày.');
  const seen=new Set();
  return rows.map(r=>{
   const no=clean(r.no),side=r.side,airport=clean(r.airport),type=clean(r.type),time=String(r.time??''),nature=clean(r.nature||'PAX'),pax=r.pax==null||String(r.pax).trim()===''?null:Number(r.pax);
   if(!/^(?:##)?[A-Z0-9]{2}\d[A-Z0-9]{0,6}$/.test(no)||!['arrival','departure'].includes(side)||!/^[A-Z]{3}$/.test(airport)||airport==='CXR'||!/^[A-Z0-9]{2,5}$/.test(type)||!/^([01]\d|2[0-3]):[0-5]\d(\+)?$/.test(time)||!['PAX','CGO','FERRY'].includes(nature)||pax!==null&&(!n(pax)||pax>1000))throw Error('Kiểm tra số hiệu, chiều bay, sân bay, loại tàu, giờ HH:MM (hoặc HH:MM+) và số khách.');
   const key=side+no.replace(/^##/,'');if(seen.has(key))throw Error('Trùng chuyến bổ sung '+no);seen.add(key);
   return {no,side,airport,type,time,nature,pax};
  })
 }
 function withManual(p,rows=[]){
  if(!p||!Array.isArray(p.flights))return p;
  const valid=manualLegs(rows),flights=[...p.flights],seen=new Set();
  for(const f of flights)for(const k of ['arrival','departure'])if(f[k])seen.add(k+clean(f[k]).replace(/^##/,''));
  const count={arrival:0,departure:0};
  for(const r of valid){const k=r.side,id=r.no.replace(/^##/,'');if(seen.has(k+id))continue;
   const t=Number(r.time.slice(0,2))*60+Number(r.time.slice(3,5))+(r.time.endsWith('+')?1440:0);
   flights.push({[k]:id,[k+'_raw_no']:r.no,[k+'_route']:k==='arrival'?r.airport+'-CXR':'CXR-'+r.airport,[k+'_aircraft_type']:r.type,[k+'_flight_type']:r.nature,[k+'_pax']:r.pax,[k==='arrival'?'sta_min':'std_min']:t});
   seen.add(k+id);count[k]++;
  }
  const out={...p,flights};
  for(const k of ['arrival','departure']){const key=k+'_count',expected=p[key]??p.totals?.[key];if(n(expected))out[key]=expected+count[k]}
  return out;
 }
 async function load(db,day,airlines=[],manualByDay={}){
  const extraAirlines=airlineOverrides(airlines);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(Date.parse(day)))throw Error('Ngày khai thác không hợp lệ.');
  const dates=[dateshift(day,-7),dateshift(day,-1),day];
  const {data,error}=await db.from('ops_forecast_snapshots').select('service_date,revision,payload').in('service_date',dates);
  if(error)throw Error(error.message);
  const result=dates.map(date=>{
   const row=(data||[]).filter(x=>x.service_date===date&&[1,2].includes(x.revision)).sort((a,b)=>b.revision-a.revision)[0];
   return {date,revision:row?.revision??null,stats:summarize(withManual(row?.payload,manualByDay[date]||[]),extraAirlines)};
  });
  if(!result[2].stats)throw Error('Chưa có lịch bay đã lưu ngày '+fmt(day)+'. Nhập Excel trước khi xuất ảnh.');
  return {day,history:result,previous:result[1].stats,current:result[2].stats};
 }
 function compareDepartures(now,prev){
  // International departures reconcile to CGO + CHT + PAX. Use source route totals,
  // not the carrier whitelist (an unknown carrier can still be a passenger flight).
  const exact=(stats,k,i)=>stats?.partial?.[k]?.[i]?null:stats?.table?.[k]?.[i];
  const qt=diff(now.totals[3],prev?.totals[3]),cht=diff(exact(now,'CHT',3),exact(prev,'CHT',3));
  const cgo=diff(exact(now,'CGO',3),exact(prev,'CGO',3));
  const pax=[qt,cht,cgo].every(Number.isInteger)?qt-cht-cgo:null;
  return [['Quốc nội:',diff(now.totals[1],prev?.totals[1])],...['VJ','QH','VU','9G',...(now.extraAirlines||[]).filter(x=>x.group==='AIRLINE').map(x=>x.code),'CHT'].map(k=>[k+':',diff(exact(now,k,1),exact(prev,k,1))]),['Quốc tế:',qt],['CGO:',cgo],['PAX:',pax],['CHT:',cht]];
 }
 function draw(report){
  const added=airlineOverrides(report.current.extraAirlines||[]),separate=added.filter(x=>x.group==='AIRLINE'),international=added.filter(x=>x.group==='PAXQT');
  const intlLines=['DV, 3U, N4, EO, WE, RF, HY, TR, VZ, B2, KA, C6, UQ, LO'];for(const x of international){const last=intlLines.length-1;if(intlLines[last].length+4>62)intlLines.push(x.code);else intlLines[last]+=', '+x.code;}
  const compareExtra=Math.max(0,separate.length-2)*14,tableExtra=25*separate.length+20*(intlLines.length-1);
  const W=887,H=963+tableExtra+compareExtra,cv=document.createElement('canvas');cv.width=W*2;cv.height=H*2;
  const c=cv.getContext('2d');c.scale(2,2);
  const P={blue:'#5B9BD5',orange:'#ED7D31',green:'#92D050',yellow:'#FFFF00',gray:'#858585',line:'#000000',light:'#DDEBF7'};
  c.fillStyle='#fff';c.fillRect(0,0,W,H);
  function text(v,x,y,size=14,bold=false,align='left',color='#111',max=undefined){
   c.font=(bold?'bold ':'')+size+'px "Times New Roman",serif';c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
   if(max)c.fillText(String(v??'—'),x,y,max);else c.fillText(String(v??'—'),x,y);
  }
  function rect(x,y,w,h,fill,stroke='#000',lw=.8){
   if(fill){c.fillStyle=fill;c.fillRect(x,y,w,h);}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.strokeRect(x+.4,y+.4,w-.8,h-.8);}
  }
  function cell(v,x,y,w,h,fill,bold=false,align='center',size=14){
   rect(x,y,w,h,fill);text(v,align==='left'?x+3:x+w/2,y+h/2,size,bold,align,'#111',w-6);
  }
  const now=report.current,prev=report.previous,X=[0,451,553,656,759,887],width=i=>X[i+1]-X[i];
  cell('Kế hoạch sản lượng phục vụ bay tại CXR ngày '+fmt(report.day)+' ('+days[new Date(report.day+'T00:00:00Z').getUTCDay()]+')',0,0,W,25,'#fff',true,'center',18);
  cell('TÍNH CHẤT',0,25,451,68,'#fff',true,'center',17);
  ['Chuyến đến:',now.a,'Chuyến đi:',now.d].forEach((v,i)=>cell(v,X[i+1],25,width(i+1),21,i%2?P.yellow:'#fff',true));
  cell('QUỐC NỘI',451,46,205,22,P.blue,true);cell('QUỐC TẾ',656,46,231,22,P.orange,true);
  ['ĐẾN','ĐI','ĐẾN','ĐI'].forEach((v,i)=>cell(v,X[i+1],68,width(i+1),25,i%2?'#fff':P.green,true));
  const rows=[['Tổng số chuyến bay chở khách quốc tế: AK, FD, BX, LJ, TW, KE,','PAXQT',42+20*(intlLines.length-1)],['Tổng số chuyến bay VJ khai thác :','VJ',25],['Chuyến bay 9G:','9G',25],['Chuyến bay VU:','VU',25],['Tổng số chuyến bay QH khai thác :','QH',25],...separate.map(x=>['Chuyến bay '+x.code+' – '+x.name+':',x.code,25]),['CHT SVC:','CHT',25],['Freighter/Cargo: JG'+(added.filter(x=>x.group==='CGO').length?', '+added.filter(x=>x.group==='CGO').map(x=>x.code).join(', '):''),'CGO',25],['TỔNG CỘNG',null,26]];
  let y=93;
  for(const [label,key,hh] of rows){
   if(key==='PAXQT'){rect(0,y,451,hh,'#fff');text(label,3,y+11,14,true,'left','#111',445);intlLines.forEach((line,i)=>text(line,3,y+31+i*20,14,true,'left','#111',445));}
   else cell(label,0,y,451,hh,'#fff',true,key?'left':'center',15);
   for(let i=0;i<4;i++){const disabled=key==='PAXQT'&&i<2;const v=key?now.table[key][i]:now.totals[i],display=v;cell(disabled?'':display,X[i+1],y,width(i+1),hh,disabled?P.gray:key===null?(i%2?P.orange:P.green):key==='CGO'&&v===0?P.gray:'#fff',key===null);}
   y+=hh;
  }
  rect(0,y,W,24,'#fff');y+=24;
  cell('PHỤC VỤ TÀU BAY THÂN RỘNG',0,y,451,22,'#fff',true);cell('QUỐC NỘI',451,y,205,22,P.blue,true);cell('QUỐC TẾ',656,y,231,22,P.orange,true);y+=22;
  cell('Khai thác tàu bay thân rộng A330, B767, B777, B787',0,y,451,51,'#fff',true,'center',14);
  now.wideCounts.forEach((v,i)=>cell(v,X[i+1],y,width(i+1),51,'#fff'));y+=51;
  const chartY=y,chartH=260+compareExtra,plotL=30,plotR=756,plotTop=y+42,plotBottom=y+188;
  rect(0,y,W,chartH,'#fff','#bfc1c4',.7);
  text('CHUYẾN BAY ĐI',443,y+13,15,true,'center','#B77939');text('QUỐC NỘI + QUỐC TẾ',443,y+30,15,true,'center','#B77939');
  const values=report.history.filter(x=>x.stats).map(x=>x.stats.d),max=Math.max(10,Math.ceil(Math.max(...values)/10)*10+10);
  const yy=v=>plotBottom-v/max*(plotBottom-plotTop);
  for(let v=0;v<=max;v+=10)text(v,21,yy(v),12,false,'right','#666');
  c.strokeStyle='#dadada';c.lineWidth=.7;c.beginPath();c.moveTo(plotL,plotBottom);c.lineTo(plotR,plotBottom);c.stroke();
  const map=new Map(report.history.map(x=>[x.date,x.stats])),points=[];
  for(let i=0;i<8;i++){
   const day=dateshift(report.day,i-7),x=plotL+(i+.5)*(plotR-plotL)/8,st=map.get(day);
   const label=day.slice(8)+'-'+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+day.slice(5,7)-1];
   text(label,x,plotBottom+14,12,false,'center','#666');
   if(!st)continue;
   for(const [v,dx,col] of [[st.totals[1],-22,P.blue],[st.totals[3],2,P.orange]])if(n(v)){
    rect(x+dx,yy(v),20,plotBottom-yy(v),col,null);text(v,x+dx+10,yy(v)-9,14,false,'center','#333');
   }
   if(n(st.d))points.push([x,yy(st.d),st.d]);
  }
  c.strokeStyle='#999';c.lineWidth=2.7;c.beginPath();points.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();
  for(const [x,py,v] of points){c.fillStyle='#999';c.beginPath();c.arc(x,py,3.5,0,Math.PI*2);c.fill();text(v,x+5,py-14,14,false,'center','#333');}
  const comparisons=compareDepartures(now,prev);
  rect(766,y+12,119,176+separate.length*14,'#fff','#aaa',.7);comparisons.forEach(([k,v],i)=>text(k+' '+sign(v),776,y+24+i*14,12,false));
  [[299,P.blue,'QUỐC NỘI'],[403,P.orange,'QUỐC TẾ'],[510,'#999','TỔNG CỘNG']].forEach(([x,col,label],i)=>{rect(x,y+235+compareExtra,26,6,col,null);if(i===2){c.fillStyle=col;c.beginPath();c.arc(x+13,y+238+compareExtra,4,0,Math.PI*2);c.fill();}text(label,x+29,y+238+compareExtra,12,false,'left','#555');});
  y+=chartH+7;
  rect(0,y,W,H-y,P.light);
  text('Thuyết minh:',3,y+11,15,true);c.strokeStyle='#111';c.lineWidth=.8;c.beginPath();c.moveTo(3,y+19);c.lineTo(3+c.measureText('Thuyết minh:').width,y+19);c.stroke();text('Tổng chuyến bay đi QN + QT:',3,y+32,15,true);
  c.strokeStyle='#000';c.lineWidth=.8;c.beginPath();c.moveTo(0,y+42);c.lineTo(W,y+42);c.stroke();
  text('Ngày '+fmt(dateshift(report.day,-1)).slice(0,5)+' (Hôm nay)',3,y+55,15,true);text(': '+(prev?prev.d+' chuyến bay':'CHƯA CÓ DỮ LIỆU'),455,y+55,15,true);
  text('Ngày '+fmt(report.day).slice(0,5)+' (Ngày mai)',3,y+76,15,true);text(': '+now.d+' chuyến bay',455,y+76,15,true);
  const clock=t=>t==null?'—':String(Math.floor(t/60)%24).padStart(2,'0')+String(t%60).padStart(2,'0')+(t>=1440?'+':'');
  [['Chuyến bay đến đầu ngày :',now.firstA,'STA'],['Chuyến bay đến cuối ngày :',now.lastA,'STA'],['Chuyến bay đi đầu ngày:',now.firstD,'STD'],['Chuyến bay đi cuối ngày:',now.lastD,'STD']].forEach(([label,f,time],i)=>{
   const ty=y+98+i*21;text(label,3,ty,15,true);text(f?.no||'—',220,ty,15,true);text(f?.route||'—',306,ty,15,true);text(f?.type||'—',410,ty,15,true);text(time+' '+clock(f?.time),475,ty,15,true);
  });
  text('Như vậy lịch bay ngày '+fmt(report.day).slice(0,5),3,y+182,15,true);
  text(movementText(now,prev,report.day),3,y+204,15,true);
  text(bookingText(now,report.day,report.bookingOverrides),3,y+225,15,true,'left','#111',W-6);
  text('Các đơn vị sắp xếp nhân sự đảm bảo phục vụ bay.',3,y+246,15,true);
  const gaps=report.history.filter(x=>!x.stats).map(x=>fmt(x.date).slice(0,5));
  const notes=[now.unknown?'Số liệu đã xác nhận; —: chưa đủ căn cứ. Chưa phân loại: '+(now.unresolved||[]).map(x=>x.no+' '+x.side).join(', ')+'.':'',gaps.length?'Thiếu lịch sử: '+gaps.join(', ')+'.':''].filter(Boolean).join(' ');
  if(notes)text(notes,3,y+265,11,false,'left','#9C231C',W-6);
  return cv;
 }
 async function exportImage(db,day,stillCurrent=()=>true,overrides={}){
  const report=await load(db,day,overrides.airlines||[],overrides.manualByDay||{});report.bookingOverrides=bookingOverrides(overrides);if(!stillCurrent())throw Error('Ngày khai thác đã thay đổi. Vui lòng xuất lại.');
  const cv=draw(report),blob=await new Promise(resolve=>cv.toBlob(resolve,'image/png'));if(!blob)throw Error('Không tạo được ảnh PNG.');
  if(!stillCurrent())throw Error('Ngày khai thác đã thay đổi. Vui lòng xuất lại.');
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='KẾ HOẠCH SẢN LƯỢNG CXR NGÀY '+fmt(day).replaceAll('/','.')+'.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);
  return {filename:a.download,message:message(day),missing:report.history.filter(x=>!x.stats).map(x=>x.date),unknown:report.current.unknown,unresolved:report.current.unresolved};
 }
 root.SagsProductionV362={manualLegs,withManual,load,summarize,compareDepartures,region,draw,exportImage,airlineOverrides,dateshift,planningPax,planningBooking,bookingOverrides,bookingMetrics,bookingText,bookingNote,movementText,message};
})(typeof window!=='undefined'?window:globalThis);
