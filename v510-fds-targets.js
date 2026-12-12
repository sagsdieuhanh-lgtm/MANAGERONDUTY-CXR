/* FDS V5.1: source-derived targets; pure functions shared with the PC extension. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SagsFdsV51=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const clean=x=>String(x??'').trim().toUpperCase();
 const flight=x=>clean(x).replace(/\s+/g,'');
 const reg=x=>clean(x).replace(/[\s-]/g,'');
 const route=x=>clean(x).replace(/\s+/g,'').replace(/[–—→−]/g,'-');
 const validDate=x=>/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x;
 const dayPlus=(d,n)=>{const t=new Date(d+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)};
 const validFlight=x=>/^[A-Z0-9]{2,3}\d{1,5}[A-Z]?$/.test(x);
 const validReg=x=>/^[A-Z0-9]{3,12}$/.test(x)&&!['TBA','NIL','UNKNOWN'].includes(x);
 const validRoute=(r,k)=>/^[A-Z]{3}-[A-Z]{3}$/.test(r)&&(k==='ARR'?r.endsWith('-CXR'):r.startsWith('CXR-'));
 function targets(f){if(!f||!validDate(f.service_date))return [];return [['ARR','arrival','arrival_route','sta_min'],['DEP','departure','departure_route','std_min']].flatMap(([kind,fn,rn,tn])=>{
  const number=flight(f[fn]),sector=route(f[rn]),registration=reg(f.aircraft_reg),mins=f[tn];
  if(!number)return [];
  const known=Number.isInteger(mins)&&mins>=0&&mins<2880;
  // Manual flight data does not encode a confirmed next-day departure; stop if chronology is ambiguous.
  const ambiguous=f.manual&&kind==='DEP'&&Number.isInteger(f.sta_min)&&known&&mins<f.sta_min;
  const date=known&&!ambiguous?dayPlus(f.service_date,Math.floor(mins/1440)):null;
  const problems=[];if(!validFlight(number))problems.push('Số hiệu chưa hợp lệ');if(!validRoute(sector,kind))problems.push('Thiếu/chưa đúng chặng');if(!date)problems.push('Ngày thực tế chưa xác định');
  return [{kind,flight:number,route:sector,reg:registration,serviceDate:f.service_date,date,minutes:known?mins:null,slot:'CR',ready:!problems.length,reason:problems.join('; '),regWarning:validReg(registration)?'':'Thiếu/chưa xác định đăng bạ EREPORT'}]
 })}
 function matchTarget(t,row){return !!t?.ready&&row?.kind===t.kind&&flight(row.flight)===t.flight&&route(row.route)===t.route&&row.serviceDate===t.serviceDate&&row.date===t.date}
 function registrationWarning(t,row){const expected=reg(t?.reg),actual=reg(row?.reg);if(validReg(expected)&&validReg(actual)&&expected===actual)return '';return 'ĐĂNG BẠ '+(!validReg(expected)||!validReg(actual)?'CHƯA XÁC ĐỊNH':'KHÔNG KHỚP')+' — EREPORT: '+(expected||'trống')+' / FDS: '+(actual||'trống')}
 const missingCR=s=>{const m=String(s??'').match(/(?:thiếu|missing)\s*:\s*([A-Z0-9, .]+)/i);return !!m&&m[1].toUpperCase().split(/[\s,.]+/).includes('CR')};
 const dateLabel=d=>{if(!validDate(d))return '';const [y,m,n]=d.split('-');return n+'-'+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m-1]+'-'+y};
 function parseDate(s){const m=String(s??'').trim().match(/^(\d{1,2})[-\s/]([A-Za-z]{3}|\d{1,2})[-\s/](\d{4})$/);if(!m)return null;const month=/^\d+$/.test(m[2])?+m[2]:['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'].indexOf(m[2].toUpperCase())+1;const d=m[3]+'-'+String(month).padStart(2,'0')+'-'+m[1].padStart(2,'0');return validDate(d)?d:null}
 function actualDate(d,time){if(!validDate(d))return null;const m=String(time??'').trim().match(/^(\d{2}):?(\d{2})(\+)?$/);return m&&+m[1]<24&&+m[2]<60?dayPlus(d,m[3]?1:0):null}
 function matchHeading(t,s){const m=String(s??'').trim().match(/^([A-Z0-9]+)\s*\/\s*(\d{1,2}[-\s][A-Za-z]{3}[-\s]\d{4})$/i);return !!m&&flight(m[1])===t.flight&&parseDate(m[2])===t.date}
 return {targets,matchTarget,registrationWarning,missingCR,dateLabel,parseDate,actualDate,matchHeading,flight,reg,route,validDate};
});
