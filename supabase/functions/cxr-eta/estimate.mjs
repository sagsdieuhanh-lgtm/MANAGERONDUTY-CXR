// ADS-B-derived estimates are advisory, never confirmed landing times.
const prefixes={VN:'HVN',VJ:'VJC',VU:'VAG',QH:'BAV',BL:'PIC','9G':'SPQ',KE:'KAL',OZ:'AAR',TW:'TWB',BX:'ABL',LJ:'JNA',ZE:'ESR','7C':'JJA',JG:'JDL',LO:'LOT',SQ:'SIA',AK:'AXM',FD:'AIQ',VZ:'TVJ',TR:'TGW',SU:'AFL',N4:'NWS',MU:'CES',CZ:'CSN',BR:'EVA',KC:'KZR',DV:'VSV',HY:'UZB',B2:'BRU',AI:'AIC','3U':'CSC',UQ:'CUH',HU:'CHH',UO:'HKE',RF:'EOK'};
const clean=x=>String(x??'').toUpperCase().replace(/[^A-Z0-9]/g,'');
export function callsign(no){
 const m=clean(no).match(/^([A-Z]{3}|[A-Z0-9]{2})(\d{1,4}[A-Z]?)$/);
 if(!m)return '';
 const code=m[1].length===3?m[1]:prefixes[m[1]];
 return code?code+m[2].replace(/^0+(?=\d)/,''):'';
}
const rad=Math.PI/180, min=60000, hour=60*min, latCXR=11.9982, lonCXR=109.219;
export function scheduledArrival(f){
 if(!callsign(f.arrival)||!Number.isInteger(f.sta_min)||f.sta_min<0||f.sta_min>=2880||!/^([A-Z]{3})-CXR$/.test(f.arrival_route)||f.arrival_route==='CXR-CXR')return NaN;
 if(/(CANCEL|CNL|LANDED|SERVED|HỦY|ĐÃ PHỤC VỤ)/i.test([f.status,f.arrival_status].join(' '))||f.arrival_served===true)return NaN;
 return Date.parse(f.service_date+'T00:00:00+07:00')+min*f.sta_min;
}
export function eligible(f,now){
 const t=scheduledArrival(f);
 return Number.isFinite(t)&&t-now<=14*hour&&now-t<=4*hour;
}
// Lookup by flight number worldwide; the Free radius limit does not apply to
// callsign lookups. Up to 50 distinct flight numbers per request.
export function callsignBatches(rows,now){
 const keys=[...new Set(rows.filter(f=>eligible(f,now)).map(f=>callsign(f.arrival)))].sort();
 const batches=[];for(let i=0;i<keys.length;i+=50)batches.push(keys.slice(i,i+50));
 return batches;
}
function geometry(lat,lon){
 const p=lat*rad,q=latCXR*rad,d=(lonCXR-lon)*rad;
 const h=Math.sin((q-p)/2)**2+Math.cos(p)*Math.cos(q)*Math.sin(d/2)**2;
 const nm=3440.065*2*Math.asin(Math.sqrt(Math.min(1,h)));
 const bearing=Math.atan2(Math.sin(d)*Math.cos(q),Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(d))/rad;
 return {nm,bearing};
}
export function estimate(f,aircraft,now){
 const key=callsign(f.arrival),scheduled=scheduledArrival(f);
 if(!eligible(f,now))return null;
 const candidates=aircraft.filter(a=>callsign(a.flight)===key);
 if(candidates.length!==1)return null;
 const a=candidates[0],reg=clean(f.aircraft_reg);
 if(reg.length>=4&&reg!==clean(a.r))return null;
 if(![a.lat,a.lon,a.track,a.gs,a.seen_pos].every(Number.isFinite)||Math.abs(a.lat)>90||Math.abs(a.lon)>180||a.track<0||a.track>360||a.seen_pos<0||a.seen_pos>60||
    a.alt_baro==='ground'||!((a.alt_baro??a.alt_geom)>250)||a.gs<90||a.gs>660)return null;
 const {nm,bearing}=geometry(a.lat,a.lon),along=Math.cos((bearing-a.track)*rad),cross=nm*Math.sqrt(Math.max(0,1-along*along));
 if(nm<3||nm>6500)return null;
 // Close to CXR, keep original strict approach guard. Further away allow
 // en-route headings, but never a flight heading away or stale/ground data.
 if(nm<=270?(along<.88||cross>38):(along<.70||a.gs<180||(a.alt_baro??a.alt_geom)<1000))return null;
 const eta=now-a.seen_pos*1000+nm/a.gs*hour;
 if(eta<=now||eta-now>14*hour||eta<scheduled-3*hour||eta>scheduled+4*hour)return null;
 return {id:f.id,no:clean(f.arrival),route:f.arrival_route,sta:f.sta_min,eta:Math.round(eta/min)*min};
}
