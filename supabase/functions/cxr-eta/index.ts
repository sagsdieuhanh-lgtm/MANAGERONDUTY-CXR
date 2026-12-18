import {createClient} from 'npm:@supabase/supabase-js@2.105.0';
import postgres from 'npm:postgres@3.4.7';
import {estimate,callsign} from './estimate.mjs';

const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type','Cache-Control':'no-store'};
const result=(data:unknown,status=200)=>Response.json(data,{status,headers:cors});
const period=1200000, bucket='cxr-eta-cache';
const env=(s:string)=>Deno.env.get(s)||'';
const url=env('SUPABASE_URL');
const db=postgres(env('SUPABASE_DB_URL'),{max:1,prepare:false,idle_timeout:5,connect_timeout:5});
async function key(){
 if(env('FLYITALYADSB_API_KEY'))return env('FLYITALYADSB_API_KEY');
 const [entry]=await db`select decrypted_secret as token from vault.decrypted_secrets where name='cxr_flyitalyadsb_free' limit 1`;
 return entry?.token;
}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{headers:cors});
 if(req.method!=='POST')return result({},405);
 const authorization=req.headers.get('Authorization')||'';
 if(!authorization.startsWith('Bearer '))return result({},401);
 try{
  const user=createClient(url,env('SUPABASE_ANON_KEY'),{global:{headers:{Authorization:authorization}},auth:{persistSession:false}});
  if(!(await user.auth.getUser(authorization.slice(7))).data.user)return result({},401);
  const now=Date.now(),slot=Math.floor(now/period),until=(slot+1)*period;
  const date=(d:number)=>new Date(now+7*3600000+d*86400000).toISOString().slice(0,10);
  // Enforce existing schedule RLS before accessing the shared, private cache.
  const days=[date(-1),date(0),date(1)];
  const roster=await user.from('ops_ereport_roster').select('service_date,assignments').in('service_date',days);
  if(roster.error)return result({state:'offline'},503);
  const rows=(roster.data||[]).flatMap(r=>(r.assignments||[]).filter((f:any)=>f.roster_only===true&&f.service_date===r.service_date&&f.id?.startsWith('roster-')&&f.arrival));
  const missing=days.filter(d=>!roster.data.some(r=>r.service_date===d));
  if(missing.length){
   const schedule=await user.from('ops_flights').select('id,service_date,arrival,arrival_route,sta_min,aircraft_reg,status').in('service_date',missing).not('arrival','is',null);
   if(schedule.error&&!rows.length)return result({state:'offline'},503);
   rows.push(...(schedule.data||[]));
  }
  if(!rows.length)return result({state:'empty',until,items:[]});
  const token=await key();
  if(!token)return result({state:'inactive',until,items:[]});
  const storage=createClient(url,env('SUPABASE_SERVICE_ROLE_KEY'),{auth:{persistSession:false}}).storage;
  const cache=storage.from(bucket);
  // Cache only observations. Match against the caller's current RLS-visible roster
  // on each read, so a different role or roster revision cannot poison the result.
  const project=(v:any)=>{
   const items=rows.filter(f=>!/(CANCEL|CNL|LANDED|SERVED|HỦY)/i.test(f.status||'')).map(f=>estimate(f,v.aircraft,v.checked)).filter(Boolean);
   return result({state:v.state,checked:v.checked,until,items:items.filter(x=>x.eta>Date.now()&&items.filter(y=>callsign(y.no)===callsign(x.no)).length===1)});
  };
  const read=async()=>{
   const {data}=await cache.download('current.json');
   if(!data)return null;
   const v=JSON.parse(await data.text());
   if(v.until!==until||!Array.isArray(v.aircraft))return null;
   return project(v);
  };
  const hit=await read();if(hit)return hit;
  const info=await storage.getBucket(bucket);
  if(info.data?.public)return result({state:'offline'},503);
  if(!info.data){
   const made=await storage.createBucket(bucket,{public:false,fileSizeLimit:131072,allowedMimeTypes:['application/json']});
   if(made.error)return result({state:'waiting'});
  }
  // Unique create across edge isolates. No per-device provider calls.
  const lock=await cache.upload('slot-'+slot+'.json','{}',{contentType:'application/json',upsert:false});
  if(lock.error)return (await read())||result({state:'waiting'});
  const stale=await cache.list('',{search:'slot-'});
  const old=(stale.data||[]).filter(x=>/^slot-\d+\.json$/.test(x.name)&&Number(x.name.slice(5,-5))<slot).map(x=>x.name);
  if(old.length)await cache.remove(old);
  let payload:{state:string,until:number,checked:number,aircraft:unknown[]}={state:'offline',until,checked:now,aircraft:[]};
  try{
   const r=await fetch('https://api.flyitalyadsb.com/v2/lat/11.9982/lon/109.219/dist/500?fields=light',{headers:{'X-Api-Key':token},signal:AbortSignal.timeout(10000),redirect:'error'});
   if(!r.ok)throw Error();
   const data=await r.json(),ts=data.now*1000;
   if(!Array.isArray(data.ac)||!Number.isFinite(ts)||Math.abs(ts-Date.now())>90000)throw Error();
   const aircraft=data.ac.filter((a:any)=>a.flight).map(({flight,r,lat,lon,gs,track,alt_baro,seen_pos}:any)=>({flight,r,lat,lon,gs,track,alt_baro,seen_pos}));
   payload={state:'ok',until,checked:ts,aircraft};
  }catch{/* No estimated data during source failures. */}
  if(Date.now()>=until)return result({state:'waiting'});
  const saved=await cache.upload('current.json',JSON.stringify(payload),{contentType:'application/json',upsert:true,cacheControl:'0'});
  if(saved.error)return result({state:'offline'},503);
  return project(payload);
 }catch{return result({state:'offline'},503)}
});
