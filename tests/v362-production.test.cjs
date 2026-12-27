'use strict';
const assert=require('node:assert/strict');require('../v362-production.js');const api=globalThis.SagsProductionV362;
const p={arrival_count:1,departure_count:2,flights:[{arrival:'VJ1',departure:'VJ2',arrival_route:'HAN-CXR',departure_route:'CXR-ICN',aircraft_type:'A330',sta_min:300,std_min:480,arrival_raw_no:'VJ1',departure_raw_no:'##VJ2'},{departure:'9G3',departure_route:'CXR-SGN',aircraft_type:'A321',std_min:1500,departure_raw_no:'9G3',departure_pax:180}]};
const a=api.summarize(p);assert.deepEqual(a.totals,[1,1,0,1]);assert.equal(a.table.CHT[3],1);assert.equal(a.table.VJ[0],1);assert.equal(a.wideCounts[3],1);assert.equal(a.lastD.time,1500);assert.equal(a.paxAvg,180);assert.equal(api.dateshift('2026-12-10',-7),'2026-12-03');
const old=JSON.parse(JSON.stringify(p));delete old.flights[0].arrival_raw_no;assert.equal(api.summarize(old).table.VJ[0],null);
assert.throws(()=>api.summarize({...p,departure_count:3}),/không khớp/);
console.log('PASS production report per-leg route, charter, midnight, old unknown, exact dates and source reconciliation');

// V5.2: stable 21-day reference cycle and independent overrides.
const date='2026-12-10';
const seq=Array.from({length:21},(_,i)=>api.planningPax(api.dateshift(date,i)));
assert.equal(new Set(seq).size,21);assert.ok(seq.every(x=>x>=190&&x<=210));
const rates=Array.from({length:21},(_,i)=>api.planningBooking(api.dateshift(date,i)));
assert.equal(new Set(rates).size,21);assert.ok(rates.every(x=>x>=80&&x<=90));
assert.equal(api.planningPax(date),seq[0]);assert.notEqual(api.planningPax(api.dateshift(date,21)),seq[20]);
assert.equal(api.bookingMetrics(a,date).mean,180);assert.equal(api.bookingMetrics(a,date).estimated,false);
assert.ok(api.bookingText(a,date).includes('180 khách/chuyến'));assert.ok(!api.bookingText(a,date).includes('~180'));
const domesticFlight=(i,pax,type='')=>({departure:'VJ'+i,departure_route:'CXR-HAN',departure_raw_no:'VJ'+i,departure_pax:pax,departure_flight_type:type});
const missing=api.summarize({flights:[domesticFlight(1,null),domesticFlight(2,null),domesticFlight(3,null,'CGO'),domesticFlight(4,null,'FERRY')]});
const m=api.bookingMetrics(missing,date);assert.equal(m.count,2);assert.equal(m.missing,2);assert.equal(m.mean,seq[0]);assert.equal(m.total,2*seq[0]);assert.equal(m.load,rates[0]);assert.ok(m.estimated);
assert.equal(api.bookingText(missing,date),'- Booking các chuyến bay QN đi trung bình '+seq[0]+' khách/chuyến, tương ứng load khách khoảng '+String(rates[0]).replace('.',',')+'% config.');
assert.ok(!/tham chiếu|ước lượng|235 ghế|~/i.test(api.bookingText(missing,date)));
assert.equal(api.bookingNote(missing),'');
const mix=api.summarize({flights:[domesticFlight(1,150),domesticFlight(2,null)]});
assert.equal(api.bookingMetrics(mix,date).total,150+seq[0]);
assert.equal(api.bookingMetrics(mix,date,{pax:'201',load:'86.5'}).mean,201);
assert.equal(api.bookingMetrics(mix,date,{pax:'201',load:'86.5'}).load,86.5);
assert.equal(api.bookingMetrics(mix,date,{pax:'201',load:''}).load,85.5);
assert.equal(api.bookingMetrics(missing,date,{pax:'',load:'88'}).load,88);
assert.equal(api.bookingText(missing,date,{pax:'201',load:'86.5'}),'- Booking các chuyến bay QN đi trung bình 201 khách/chuyến, tương ứng load khách khoảng 86,5% config.');
assert.equal(api.bookingText(missing,date,{pax:'214',load:'93'}),'- Booking các chuyến bay QN đi trung bình 214 khách/chuyến, tương ứng load khách khoảng 93% config.');
assert.ok(api.bookingText(missing,date,{pax:'1000'}).endsWith('khoảng —% config.'));
assert.ok(!api.bookingText(missing,date,{pax:'201',load:'86.5'}).includes('~'));
assert.equal(api.bookingMetrics(missing,date,{pax:'0',load:'0'}).mean,0);
assert.throws(()=>api.bookingOverrides({pax:'-1'}));assert.throws(()=>api.bookingOverrides({load:'101'}));assert.throws(()=>api.planningBooking('2026-02-31'));
assert.ok(api.bookingText({...missing,domPassengerCount:0},date).includes('không có chuyến chở khách'));
assert.equal(api.bookingMetrics({...missing,domPassengerCount:null},date),null);
assert.equal(api.movementText({d:39},{d:26},'2026-12-09'),'- Tổng số chuyến bay tăng 13 chuyến so với hôm nay 08/12.');assert.equal(api.movementText({d:26},{d:39},'2026-12-09'),'- Tổng số chuyến bay giảm 13 chuyến so với hôm nay 08/12.');
console.log('PASS V5.2 automatic and manual Viber booking, independent fields, same-day stable planning, actual source precedence');
assert.equal(api.message('2026-12-12'),"BÁO CÁO BAN TỔNG GIÁM ĐỐC VÀ THỦ TRƯỞNG CÁC ĐƠN VỊ, TRỰC BAN ĐIỀU HÀNH SAGS CXR XIN GỬI LỊCH BAY DỰ KIẾN NGÀY MAI 12/12/2026 (THỨ BẢY), SO SÁNH VỚI HÔM NAY 11/12/2026 (THỨ SÁU) VÀ CÙNG KỲ TUẦN TRƯỚC NGÀY 05/12/2026 (THỨ BẢY):");assert.ok(api.message('2027-01-01').includes('31/12/2026 (THỨ NĂM)'));assert.ok(api.message('2027-01-01').endsWith('25/12/2026 (THỨ SÁU):'));assert.ok(api.message('2028-03-01').includes('29/02/2028 (THỨ BA)'));assert.ok(api.message('2028-03-01').endsWith('23/02/2028 (THỨ TƯ):'));assert.throws(()=>api.message('2026-02-31'));

// V3.69: image + message live exclusively in dedicated navigation panel.
{
 const fs=require('node:fs'), src=fs.readFileSync('v300-workspace.js','utf8');
 const main=src.slice(src.indexOf('async function renderReport(){'),src.indexOf('function renderViberReport(){'));
 const viber=src.slice(src.indexOf('function renderViberReport(){'),src.indexOf('async function loadReportHistory(){'));
 assert.ok(src.includes("['viber-report','Báo cáo Viber'"));
 assert.ok(!main.includes('production-image')&&!main.includes('copy-production-message'));
 assert.ok(main.includes('archive-report')&&main.includes('command="word"')&&main.includes('command="pdf"'));
 assert.ok(viber.includes('production-image')&&viber.includes('copy-production-message')&&viber.includes('api.message(day)'));
 assert.ok(src.includes("if(view==='viber-report'&&canOpen(view))return renderViberReport()"));
 console.log('PASS V3.69 separate Viber report navigation, same production source and retained TGĐ exports');
}

 // Regression: explicit ## charter counts survive unrelated non-charter carrier.
 const flight=(no,route,raw=no)=>({departure:no,departure_route:route,departure_raw_no:raw});
 const day11=api.summarize({flights:[flight('N43542','CXR-LED'),flight('VJ782','CXR-HAN')]});
 const day12=api.summarize({flights:[flight('N43530','CXR-KZN'),flight('JA525C','CXR-DMK','##JA525C'),flight('VJ782','CXR-HAN')]});
 assert.equal(day11.table.CHT[3],0);assert.equal(day12.table.CHT[3],1);
 assert.deepEqual(api.compareDepartures(day12,day11).filter(([k])=>k==='CHT:'),[['CHT:',0],['CHT:',1]]);
 assert.deepEqual(api.compareDepartures(day11,day12).filter(([k])=>k==='CHT:'),[['CHT:',0],['CHT:',-1]]);
 assert.deepEqual(api.compareDepartures(day12,null).filter(([k])=>k==='CHT:'),[['CHT:',null],['CHT:',null]]);
 assert.equal(api.summarize({flights:[{departure:'N43530',departure_route:'CXR-KZN'}]}).table.CHT[3],null);
 assert.equal(api.summarize({flights:[flight('JA525C','', '##JA525C')]}).table.CHT[3],null);
 assert.equal(api.summarize({flights:[flight('VJ123','CXR-SGN','##VJ123')]}).table.CHT[1],1);
 console.log('PASS CHT independent source counts and signed departure deltas');

 // Domestic means destination/origin in Vietnam, not the airport's international designation.
 for(const airport of 'HAN SGN HPH CXR VDO DLI DIN BMV THD PXU VII TBB VDH UIH HUI VCA DAD PQC VCL VKG VCS CAH LTH SQH VTG PHA'.split(' ')){
  if(airport==='CXR')continue;
  assert.equal(api.region('CXR-'+airport),'QN',airport);
  assert.equal(api.region(airport+'-CXR'),'QN',airport);
 }
 for(const airport of ['DMK','BKK','ICN','TQO','SIN','CRK'])assert.equal(api.region('CXR-'+airport),'QT');
 assert.equal(api.region(' CXR - HAN '),'QN');assert.equal(api.region('CXR-'),null);
 const mk=(no,route,flag=true)=>({departure:no,departure_route:route,departure_raw_no:no,departure_charter:flag});
 const previous=api.summarize({flights:[mk('TEST1','CXR-DMK'),mk('TEST2','CXR-ICN')]});
 const next=api.summarize({flights:[mk('TEST3','CXR-DMK')]});
 assert.deepEqual(api.compareDepartures(next,previous).filter(([k])=>k==='CHT:'),[['CHT:',0],['CHT:',-1]]);
 const domestic=api.summarize({flights:[mk('TEST4','CXR-HAN'),mk('TEST5','CXR-SGN')]});
 assert.deepEqual(api.compareDepartures(next,domestic).filter(([k])=>k==='CHT:'),[['CHT:',-2],['CHT:',1]]);
 assert.equal(api.summarize({flights:[{departure:'##TEST6',departure_route:'CXR-LTH'}]}).table.CHT[1],1);
 assert.equal(api.summarize({flights:[{departure:'TEST7',departure_route:'CXR-VTG',departure_raw_no:'TEST7'}],source_detail:{departures:[{flight:'TEST7',raw_no:'TEST7',charter:true,route:'CXR-VTG'}]}}).table.CHT[1],1);
 console.log('PASS verified Vietnam airports, independent per-leg charter classification and 2→1 regression');


// International comparison uses residual departures, not the carrier whitelist.
// CHT keeps its existing independent count; CGO is deducted only once.
const intlDay=xs=>api.summarize({flights:xs.map((x,i)=>({departure:x[0]+(i+101),departure_raw_no:(x[1]==='CHT'?'##':'')+x[0]+(i+101),departure_route:'CXR-ICN',departure_flight_type:x[1]==='CGO'?'CGO':''}))});
const compareIntl=(a,b)=>Object.fromEntries(api.compareDepartures(a,b).slice(-4));
const before=intlDay([['N4','PAX'],['XX','PAX'],['JA','CHT']]);
const after=intlDay([['N4','PAX'],['XX','PAX'],['ZZ','PAX'],['JA','CHT'],['JJ','CHT']]);
assert.deepEqual(compareIntl(after,before),{'Quốc tế:':2,'CGO:':0,'PAX:':1,'CHT:':1});
assert.deepEqual(compareIntl(before,after),{'Quốc tế:':-2,'CGO:':0,'PAX:':-1,'CHT:':-1});
const swapped=intlDay([['N4','PAX'],['JA','CHT'],['JJ','CHT']]);
assert.deepEqual(compareIntl(swapped,before),{'Quốc tế:':0,'CGO:':0,'PAX:':-1,'CHT:':1});
const cargo=intlDay([['N4','PAX'],['XX','PAX'],['JA','CHT'],['CG','CGO']]);
assert.deepEqual(compareIntl(cargo,before),{'Quốc tế:':1,'CGO:':1,'PAX:':0,'CHT:':0});
assert.equal(compareIntl(after,null)['PAX:'],null);
assert.equal(compareIntl(api.summarize({flights:[{departure:'XX1',departure_route:'CXR-ICN'}]}),before)['PAX:'],null);
console.log('PASS international PAX signed residual, unknown carriers, charter and cargo reconciliation');

 // V5.55 regression: 16 Dec actual source included UQ2655/2656, N4 and VJ.
 const sampleLeg=(side,no,route,raw=no,pax=null,type='')=>({[side]:no,[side+'_route']:route,[side+'_raw_no']:raw,[side+'_pax']:pax,[side+'_flight_type']:type});
 const actual16=api.summarize({flights:[sampleLeg('arrival','UQ2655','LHW-CXR'),sampleLeg('departure','UQ2656','CXR-LHW'),sampleLeg('arrival','N43659','IKT-CXR','N43659',440),sampleLeg('departure','N43656','CXR-KJA','N43656',440),sampleLeg('arrival','VJ6779','SVX-CXR','VJ6779',376),sampleLeg('departure','VJ834','CXR-ICN','VJ834',200)]});
 assert.deepEqual(actual16.table.PAXQT,[0,0,2,2]);assert.deepEqual(actual16.table.VJ,[0,0,1,1]);assert.deepEqual(actual16.table.CGO,[0,0,0,0]);assert.equal(actual16.unknown,false);
 const unknown16=api.summarize({flights:[sampleLeg('departure','UQ2656','CXR-LHW'),sampleLeg('departure','VJ834','CXR-ICN'),sampleLeg('departure','ZZ999','CXR-ICN'),sampleLeg('departure','CG123','CXR-ICN','CG123',null,'CGO'),sampleLeg('departure','JA123','CXR-ICN','##JA123')]});
 assert.equal(unknown16.table.PAXQT[3],1);assert.equal(unknown16.partial.PAXQT[3],true);assert.equal(unknown16.table.VJ[3],1);assert.equal(unknown16.partial.VJ[3],false);assert.equal(unknown16.table.CGO[3],1);assert.equal(unknown16.table.CHT[3],1);assert.equal(unknown16.table['9G'][3],0);assert.deepEqual(unknown16.unresolved.map(x=>x.no),['ZZ999']);
 const unknownCharter=api.summarize({flights:[sampleLeg('departure','VJ1','CXR-ICN'),{departure:'VJ2',departure_route:'CXR-ICN'}]});assert.equal(unknownCharter.table.VJ[3],1);assert.equal(unknownCharter.partial.VJ[3],true);assert.equal(unknownCharter.table.CGO[3],0);assert.equal(unknownCharter.table.CHT[3],null);
 const paxEvidence=api.summarize({flights:[sampleLeg('arrival','ZZ123','ICN-CXR','ZZ123',100)]});assert.equal(paxEvidence.table.PAXQT[2],1);assert.equal(paxEvidence.unknown,false);
 console.log('PASS V5.55 UQ real flight regression, independent confirmed/partial groups, cargo and charter');

// Reproduce the verified 16 Dec 2026 aggregate with independent fixture legs (not live PAX records).
const aggregate16=[['arrival','QN','VJ',8],['arrival','QN','9G',5],['arrival','QN','VU',1],['departure','QN','VJ',10],['departure','QN','9G',5],['departure','QN','VU',1],['arrival','QT','VJ',9],['departure','QT','VJ',5]];for(const side of ['arrival','departure'])for(const [carrier,count] of [['BX',2],['FD',1],['KE',1],['LJ',1],['N4',1],['RF',1],['TR',1],['TW',4],['UQ',1],['VZ',1],['WE',1]])aggregate16.push([side,'QT',carrier,count]);let fixtureNo=1000;const fixture16=api.summarize({arrival_count:38,departure_count:36,flights:aggregate16.flatMap(([side,region,carrier,count])=>Array.from({length:count},()=>sampleLeg(side,carrier+(fixtureNo++),side==='arrival'?(region==='QN'?'HAN-CXR':'ICN-CXR'):(region==='QN'?'CXR-HAN':'CXR-ICN'))))});assert.deepEqual(fixture16.totals,[14,16,24,20]);assert.deepEqual(fixture16.table.VJ,[8,10,9,5]);assert.deepEqual(fixture16.table.PAXQT,[0,0,15,15]);assert.equal(fixture16.unknown,false);console.log('PASS verified 38 arrivals / 36 departures aggregate, all four columns reconcile');

// V5.62: explicit airline configuration, source-only counts and no star markers in PNG.
const extra=[{code:'ZZ',name:'New international',group:'PAXQT'},{code:'XY',name:'New domestic',group:'AIRLINE'}];
const source={flights:[flight('ZZ101','CXR-ICN'),flight('XY102','CXR-HAN'),flight('XY103','CXR-ICN'),flight('ZZ104','CXR-ICN','##ZZ104'),sampleLeg('departure','ZZ105','CXR-ICN','ZZ105',null,'CGO')]};
const configured=api.summarize(source,extra);assert.deepEqual(configured.table.PAXQT,[0,0,0,1]);assert.deepEqual(configured.table.XY,[0,1,0,1]);assert.equal(configured.table.CHT[3],1);assert.equal(configured.table.CGO[3],1);assert.equal(configured.d,5);assert.equal(configured.unknown,false);assert.equal(api.summarize(source).unknown,true);assert.throws(()=>api.airlineOverrides([{code:'UQ',name:'duplicate',group:'PAXQT'}]));assert.throws(()=>api.airlineOverrides([...extra,extra[0]]));assert.throws(()=>api.airlineOverrides([{code:'ABC',name:'invalid',group:'AIRLINE'}]));assert.equal(api.compareDepartures(configured,configured).find(x=>x[0]==='XY:')[1],0);
const texts=[],noop=()=>{};globalThis.document={createElement:()=>({getContext:()=>({scale:noop,fillRect:noop,strokeRect:noop,fillText:v=>texts.push(v),beginPath:noop,moveTo:noop,lineTo:noop,stroke:noop,arc:noop,fill:noop,measureText:v=>({width:v.length*6})})})};const cv=api.draw({day:date,current:configured,previous:configured,history:[{date,stats:configured}]});assert.ok(cv.height>1876);assert.ok(!texts.some(x=>x.includes('Tổng số chuyến bay QH khai thác')));assert.ok(texts.some(x=>x.includes('XY – New domestic')));assert.ok(texts.some(x=>x.includes('LO, ZZ')||x==='ZZ'));assert.ok(texts.every(x=>!x.includes('*')));texts.length=0;api.draw({day:date,current:unknown16,previous:null,history:[{date,stats:unknown16}]});assert.ok(texts.every(x=>!x.includes('*')));assert.ok(texts.some(x=>x.includes('Chưa phân loại: ZZ999')));delete globalThis.document;console.log('PASS V5.62 configured airline reconciliation, dynamic rows, no stars, uncertainty retained');

// V5.63 actual source detail for the LO pair on 17 Dec (PAX TBA).
const lo17=api.summarize({arrival_count:1,departure_count:1,flights:[{arrival:'LO6107',departure:'LO6108',arrival_route:'WAW-CXR',departure_route:'CXR-WAW',aircraft_type:'B788'}],source_detail:{arrivals:[{flight:'LO6107',raw_no:'LO6107',charter:false,route:'WAW-CXR',type:'B788',t:510}],departures:[{flight:'LO6108',raw_no:'LO6108',charter:false,route:'CXR-WAW',type:'B788',t:630}]}});assert.deepEqual(lo17.table.PAXQT,[0,0,1,1]);assert.deepEqual(lo17.wideCounts,[0,0,1,1]);assert.equal(lo17.unknown,false);assert.throws(()=>api.airlineOverrides([{code:'LO',name:'LOT',group:'PAXQT'}]));console.log('PASS LO actual source classification, no duplicate additions');

// V1.2 cargo inference, manual additions and dedupe on subsequent roster refresh.
const jg=api.summarize({flights:[sampleLeg('arrival','JG1234','CGO-CXR'),sampleLeg('departure','JG1235','CXR-CGO','##JG1235',200)]});assert.deepEqual(jg.table.CGO,[0,0,1,1]);assert.deepEqual(jg.table.CHT,[0,0,0,0]);assert.equal(jg.unknown,false);
assert.throws(()=>api.airlineOverrides([{code:'JG',name:'Jiangsu Jingdong Cargo Airlines',group:'PAXQT'}]));
const customCargo=[{code:'XY',name:'New cargo carrier',group:'CGO'}];assert.equal(api.summarize({flights:[flight('XY123','CXR-CGO')]},customCargo).table.CGO[3],1);
const mr=[{no:'JG1234',side:'arrival',airport:'CGO',type:'B738',time:'08:40',nature:'CGO'},{no:'JG1235',side:'departure',airport:'CGO',type:'B738',time:'12:00',nature:'CGO'}];
const base={arrival_count:1,departure_count:0,flights:[sampleLeg('arrival','JG1234','CGO-CXR')]};const merged=api.withManual(base,mr);assert.equal(merged.arrival_count,1);assert.equal(merged.departure_count,1);assert.deepEqual(api.summarize(merged).table.CGO,[0,0,1,1]);assert.equal(base.flights.length,1);assert.throws(()=>api.manualLegs([mr[0],mr[0]]));assert.throws(()=>api.manualLegs([{...mr[0],airport:'CXR'}]));
console.log('PASS V1.2 JG freighter, manual supplemental flight and roster dedupe');
