// Cron-only diagnostics + temporary watermarked draft. NO official PDF, signing or Drive writes.
import { readRosterWorkbook } from "./roster-workbook.mjs";
import { parseRosterSheets } from "./roster-source.mjs";
import { candidateFor, monthFolder } from "./plan.mjs";
import { renderDraft } from "./draft.mjs";
const ROOT="1rhs7pALpsE94DrFuGQgS9pn1fK1oEA_B";
const ROSTER="1UbYPIdbINJs3r_GBh_fAczqSc60r2D8m";
const API="https://www.googleapis.com/drive/v3/files";
const b64=(s:string)=>btoa(s).replaceAll("+","-").replaceAll("/","_").replaceAll("=","");
async function googleToken(){
 const sa=JSON.parse(Deno.env.get("GOOGLE_SERVICE_ACCOUNT_JSON")||"{}");
 if(!sa.client_email||!sa.private_key||sa.token_uri!=="https://oauth2.googleapis.com/token")throw Error("ROSTER_CREDENTIALS");
 const now=Math.floor(Date.now()/1000);
 const input=b64(JSON.stringify({alg:"RS256",typ:"JWT"}))+"."+b64(JSON.stringify({iss:sa.client_email,scope:"https://www.googleapis.com/auth/drive.readonly",aud:sa.token_uri,iat:now,exp:now+3000}));
 const key=await crypto.subtle.importKey("pkcs8",Uint8Array.from(atob(sa.private_key.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,"")),c=>c.charCodeAt(0)),{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
 const signature=new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,new TextEncoder().encode(input)));
 const res=await fetch(sa.token_uri,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion:input+"."+b64(String.fromCharCode(...signature))}),signal:AbortSignal.timeout(10000)});
 if(!res.ok)throw Error("ROSTER_AUTH");const j=await res.json();if(!j.access_token)throw Error("ROSTER_AUTH");return j.access_token as string;
}
async function rpc(name:string,body:unknown){
 const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");if(!key)throw Error("SERVER_CREDENTIALS");
 const res=await fetch(Deno.env.get("SUPABASE_URL")+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(10000)});
 if(!res.ok)throw Error("SERVER_RPC");return await res.json();
}
async function drive(url:string,token:string){return fetch(url,{headers:{Authorization:"Bearer "+token},signal:AbortSignal.timeout(15000)})}
Deno.serve(async(req)=>{
 if(req.method!=="POST")return new Response("Forbidden",{status:403});
 let p:any;try{p=await req.json()}catch{return new Response("Forbidden",{status:403})}
 if(!p||typeof p.date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(p.date)||!["S","T"].includes(p.shift)||!Number.isInteger(p.slot)||p.slot<0||p.slot>3||typeof p.test!=="boolean"||typeof p.token!=="string"||!(/^[a-f0-9]{64}$/).test(p.token))return new Response("Forbidden",{status:403});
 const args={p_date:p.date,p_shift:p.shift,p_slot:p.slot,p_test:p.test};
 try{if(await rpc("manager_alcohol_v223_claim",{...args,p_token:p.token})!==true)return new Response("Forbidden",{status:403})}catch{return new Response("Forbidden",{status:403})}
 let rosterState="ROSTER_UNAVAILABLE",code=null,driveState="NOT_CHECKED";
 try{
  const token=await googleToken();
  const src=await drive(API+"/"+ROSTER+"?alt=media&supportsAllDrives=true",token);
  if(!src.ok)rosterState="ROSTER_ACCESS";
  else {
   const roster=parseRosterSheets(await readRosterWorkbook(await src.arrayBuffer()));
   const result=candidateFor(roster,p.date,p.shift);rosterState=result.state;code=result.code||null;
  }
  if(!p.date.startsWith("2027-"))driveState="YEAR_NOT_CONFIGURED";
  else{
   const url=API+"/"+ROOT+"?"+new URLSearchParams({fields:"id,name,mimeType,trashed,driveId,capabilities(canAddChildren)",supportsAllDrives:"true"});
   const root=await drive(url,token);
   if(!root.ok)driveState="DRIVE_ACCESS";
   else{
    const meta=await root.json();let children:any[]=[];let next="";
    for(let i=0;i<5;i++){
     const query=new URLSearchParams({q:"'"+ROOT+"' in parents and trashed=false and mimeType='application/vnd.google-apps.folder'",fields:"nextPageToken,files(id,name,mimeType,parents,trashed,capabilities(canAddChildren))",pageSize:"100",supportsAllDrives:"true",includeItemsFromAllDrives:"true"});
     if(next)query.set("pageToken",next);const response=await drive(API+"?"+query,token);if(!response.ok)throw Error("DRIVE_LIST");
     const page=await response.json();children.push(...page.files);next=page.nextPageToken||"";if(!next)break;
    }
    const folder=next?null:monthFolder(p.date,meta,children);
    // A read-only roster account never proves upload authorization. Dedicated writer required.
    driveState=folder?"MONTH_FOUND_WRITER_UNVERIFIED":"MONTH_UNAVAILABLE";
   }
  }
 }catch{if(driveState==="NOT_CHECKED")driveState="CHECK_FAILED"}
 if(rosterState==="CANDIDATE"&&code){
  let draftState="DRAFT_UNAVAILABLE",draftPdf=null;
  try{
   const source=await fetch("https://sagsdieuhanh-lgtm.github.io/MANAGERONDUTY-CXR/forms/alcohol-draft/"+p.shift+".pdf",{cache:"no-store",signal:AbortSignal.timeout(15000)});
   if(!source.ok)throw Error("TEMPLATE_UNAVAILABLE");
   const template=new Uint8Array(await source.arrayBuffer());if(template.length>1048576)throw Error("TEMPLATE_SIZE");
   const lib=await import("npm:pdf-lib@1.17.1");
   const bytes=await renderDraft(template,{date:p.date,shift:p.shift,code},lib);if(bytes.length>1048576)throw Error("DRAFT_SIZE");
   let raw="";for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384));
   draftPdf=btoa(raw);draftState="DRAFT_READY";
  }catch{}
  try{if(await rpc("manager_alcohol_v223_save_draft",{...args,p_code:code,p_state:draftState,p_pdf:draftPdf})!==true)throw Error("DRAFT_REJECTED")}catch{}
 }
 try{if(await rpc("manager_alcohol_v223_finish",{...args,p_roster:rosterState,p_code:code,p_drive:driveState})!==true)throw Error("FINISH_REJECTED")}catch{return new Response("Check failed",{status:502})}
 return Response.json({ok:true,mode:"READINESS_ONLY",official_enabled:false});
});
