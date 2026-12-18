// Positions are observations, never operational landing times. No route guesses
// from nearby traffic: require a scheduled CXR leg, unique callsign and approach.
const prefixes={VN:'HVN',VJ:'VJC',VU:'VAG',QH:'BAV',BL:'PIC','9G':'SPQ',KE:'KAL',OZ:'AAR',TW:'TWB',BX:'ABL',LJ:'JNA',ZE:'ESR','7C':'JJA',JG:'JDL',LO:'LOT',SQ:'SIA',AK:'AXM',FD:'AIQ',VZ:'TVJ',TR:'TGW',SU:'AFL',N4:'NWS',MU:'CES',CZ:'CSN',BR:'EVA',KC:'KZR',DV:'VSV',HY:'UZB',B2:'BRU',AI:'AIC','3U':'CSC',UQ:'CUH',HU:'CHH',UO:'HKE',RF:'EOK'};
const clean=x=>String(x??'').toUpperCase().replace(/[^A-Z0-9]/g,'');
export function callsign(no){
 const m=clean(no).match(/^([A-Z]{3}|[A-Z0-9]{2})(\d{1,4}[A-Z]?)$/);
 if(!m)return '';
 const code=m[1].length===3?m[1]:prefixes[m[1]];
 return code?code+m[2].replace(/^0+(?=\d)/,''):'';
}
const rad=Math.PI/180;
export function estimate(f,aircraft,now){
 const key=callsign(f.arrival);
 if(!key||!Number.isInteger(f.sta_min)||!/^\w{3}-CXR$/.test(f.arrival_route)||f.arrival_route==='CXR-CXR')return null;
 const scheduled=Date.parse(f.service_date+'T00:00:00+07:00')+60000*f.sta_min;
 if(!Number.isFinite(scheduled)||scheduled-now>120*60000||now-scheduled>240*60000)return null;
 const candidates=aircraft.filter(a=>callsign(a.flight)===key);
 if(candidates.length!==1)return null;
 const a=candidates[0],reg=clean(f.aircraft_reg);
 if(reg.length>=4&&reg!==clean(a.r))return null;
 if(![a.lat,a.lon,a.track,a.gs,a.seen_pos].every(Number.isFinite)||a.seen_pos<0||a.seen_pos>60||
    a.alt_baro==='ground'||!((a.alt_baro??a.alt_geom)>250)||a.gs<90||a.gs>660)return null;
 const north=(11.9982-a.lat)*60,east=(109.219-a.lon)*60*Math.cos((11.9982+a.lat)*rad/2);
 const nm=Math.hypot(north,east),along=north*Math.cos(a.track*rad)+east*Math.sin(a.track*rad);
 if(nm<3||nm>270||along<.88*nm||Math.sqrt(Math.max(0,nm*nm-along*along))>38)return null;
 const eta=now-a.seen_pos*1000+nm/a.gs*3600000;
 if(eta<=now||eta-now>90*60000)return null;
 return {id:f.id,no:clean(f.arrival),route:f.arrival_route,sta:f.sta_min,eta:Math.round(eta/60000)*60000};
}
