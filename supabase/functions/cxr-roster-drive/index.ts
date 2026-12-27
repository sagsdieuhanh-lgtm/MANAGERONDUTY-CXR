import * as XLSX from "npm:@e965/xlsx@0.20.3";
import { parseRosterSheets } from "./roster-source.mjs";
function encodeJwt(data:unknown) {
  return btoa(JSON.stringify(data)).replaceAll("+","-").replaceAll("/","_").replaceAll("=","");
}
function pemToBytes(pem:string) {
  const b64=pem.replace(/-----BEGIN PRIVATE KEY-----/g,"").replace(/-----END PRIVATE KEY-----/g,"").replace(/\s/g,"");
  const decoded=atob(b64);
  return Uint8Array.from(decoded,c=>c.charCodeAt(0));
}
function readServiceAccount() {
  const str=Deno.env.get("GOOGLE_SERVICE_ACCOUNT_JSON");
  if(!str) throw new Error("Chưa cấu hình GOOGLE_SERVICE_ACCOUNT_JSON trong Supabase Edge Function Secrets");
  let sa:any;
  try {sa=JSON.parse(str);}catch {throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON không phải JSON hợp lệ");}
  if(!sa?.private_key || !sa?.client_email || !sa?.token_uri) throw new Error("Thiếu private_key, client_email hoặc token_uri trong Google Service Account JSON");
  return sa;
}
async function googleAccessToken(sa:any) {
  const now=Math.floor(Date.now()/1000);
  const claim={iss:sa.client_email,scope:"https://www.googleapis.com/auth/drive.readonly",aud:sa.token_uri,iat:now,exp:now+3500};
  const input=encodeJwt({alg:"RS256",typ:"JWT"})+"."+encodeJwt(claim);
  const key=await crypto.subtle.importKey("pkcs8",pemToBytes(sa.private_key),{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
  const signed=new Uint8Array(await crypto.subtle.sign({name:"RSASSA-PKCS1-v1_5"},key,new TextEncoder().encode(input)));
  let binary="";for(const b of signed)binary+=String.fromCharCode(b);
  const assertion=input+"."+btoa(binary).replaceAll("+","-").replaceAll("/","_").replaceAll("=","");
  const oauth=await requestJson(sa.token_uri,{
    method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},
    body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion}).toString()
  },"Google OAuth");
  if(!oauth?.access_token)throw new Error("Google không trả về access_token");
  return oauth.access_token as string;
}

async function requestJson(url:string, options:RequestInit,_label:string){
 const res=await fetch(url,options)
 if(!res.ok)throw Error('OAuth')
 return res.json()
}
class DriveFailure extends Error { constructor(public code:string,public upstream:number){super(code)} }
const retryable=(status:number)=>[429,500,502,503,504].includes(status);
async function downloadDriveFile(id:string,token:string){
 const url="https://www.googleapis.com/drive/v3/files/"+id+"?alt=media&supportsAllDrives=true";
 for(let attempt=0;attempt<2;attempt++){
  const res=await fetch(url,{headers:{Authorization:"Bearer "+token},signal:AbortSignal.timeout(15000)});
  if(res.ok)return res;
  let reason="";try{const json=await res.json();reason=json?.error?.errors?.[0]?.reason||"";}catch{}
  const transient=retryable(res.status)||["rateLimitExceeded","userRateLimitExceeded"].includes(reason);
  if(transient&&attempt===0){await new Promise(resolve=>setTimeout(resolve,500));continue;}
  const code=transient?"DRIVE_TEMPORARY":[401,403,404].includes(res.status)?"DRIVE_ACCESS":"DRIVE_DOWNLOAD";
  throw new DriveFailure(code,res.status);
 }
 throw new DriveFailure("DRIVE_TEMPORARY",503);
}
// The first official table ends at row 36 in both sheets. Do not materialize
// the hundreds of replicated/format-only rows below it (Edge memory limit).
function readScheduleWorkbook(bytes:ArrayBuffer){
 const specs=[["Lịch Làm 2026","2025-07-01","2026-12-31"],["Lịch Làm 2027","2027-01-01","2027-12-31"]];
 const wb=XLSX.read(bytes,{type:"array",cellDates:true,sheets:specs.map(s=>s[0]),sheetRows:40,dense:true,cellStyles:false,cellHTML:false,cellFormula:false});
 const sheets=specs.map(([name,start,end])=>{
  if(!wb.Sheets[name])throw Error("Thiếu trang "+name);
  const rows=XLSX.utils.sheet_to_json(wb.Sheets[name],{header:1,defval:"",raw:false,dateNF:"dd/mm/yyyy",range:{s:{r:0,c:0},e:{r:39,c:719}}}) as unknown[][];
  const split=rows.findIndex(r=>String(r[0]??"").trim().toUpperCase()==="HỌ VÀ TÊN");
  if(split<4||!rows.slice(2,split).some(r=>/^TỔNG/i.test(String(r[0]??"").trim()))||!rows.slice(split+2).some(r=>/^TỔNG/i.test(String(r[0]??"").trim())))throw Error("Bảng lịch chính vượt vùng đọc an toàn hoặc thiếu dòng tổng");
  return {rows,start,end};
 });
 return parseRosterSheets(sheets);
}
Deno.serve(async req=>{
 const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Cache-Control":"no-store"}
 if(req.method==="OPTIONS")return new Response("ok",{headers})
 let roster=false,admin=false,identity="";
 try{
  const body=await req.json().catch(()=>({}));const leave=body?.source==="leave";roster=body?.source==="schedule";
  const check=await fetch(Deno.env.get("SUPABASE_URL")+"/rest/v1/rpc/cxr_roster_api",{method:"POST",headers:{apikey:Deno.env.get("SUPABASE_ANON_KEY")!,Authorization:req.headers.get("Authorization")||"", "Content-Type":"application/json"},body:JSON.stringify({op:leave?"leave-drive-id":roster?"read":"check"})})
  if(req.method!=="POST"||!check.ok)return new Response("Forbidden",{headers,status:403})
  const allowed=await check.json();if(leave?!/^[A-Za-z0-9_-]{20,100}$/.test(typeof allowed==="string"?allowed:""):roster?!Array.isArray(allowed?.groups):allowed!==true)return new Response("Forbidden",{headers,status:403})
  admin=roster&&allowed?.leaveAdmin===true;
  const sa=readServiceAccount();
  if(admin&&typeof sa.client_email==="string"&&/^[a-z0-9._+-]+@[a-z0-9.-]+\.gserviceaccount\.com$/i.test(sa.client_email))identity=sa.client_email;
  const token=await googleAccessToken(sa);
  const res=await downloadDriveFile(leave?allowed:"1UbYPIdbINJs3r_GBh_fAczqSc60r2D8m",token);
  if(roster){
   return Response.json({...readScheduleWorkbook(await res.arrayBuffer()),checked_at:new Date().toISOString()},{headers});
  }
  return new Response(res.body,{headers:{...headers,"Content-Type":"application/octet-stream"}})
 }catch(err){
  if(err instanceof DriveFailure){
   console.warn("cxr-roster-drive upstream failure",err.code,err.upstream);
   if(admin&&identity&&err.code==="DRIVE_ACCESS")console.info("cxr-roster-drive restricted ADMIN diagnosis; Viewer identity:",identity);
   if(roster)return Response.json({code:err.code,upstream_status:err.upstream,...(admin&&identity&&err.code==="DRIVE_ACCESS"?{service_account:identity}:{})},{headers,status:424});
   return new Response("Drive unavailable",{headers,status:424});
  }
  console.warn("cxr-roster-drive processing failed");
  return roster?Response.json({code:"DRIVE_PROCESSING"},{headers,status:502}):new Response("Drive unavailable",{headers,status:502});
 }
})

