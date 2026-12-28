// TEST only: Google ID token (not Drive token), pinned audience/account, no official upload.
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5.10.0";
const keys=createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const AUD=Deno.env.get("ALCOHOL_TEST_GOOGLE_AUDIENCE")||"";
const OWNER=Deno.env.get("ALCOHOL_TEST_OWNER_EMAIL")||"";
const response=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
async function rpc(name:string,body:unknown){
 const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!key)throw Error("SERVER_CONFIG");
 const r=await fetch(Deno.env.get("SUPABASE_URL")+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw Error("RPC_FAILED");
 return await r.json();
}
Deno.serve(async req=>{
 if(!AUD||!OWNER||req.method!=="POST")return response({error:"FORBIDDEN"},403);
 const auth=req.headers.get("Authorization")||"";
 if(!/^Bearer [A-Za-z0-9_.-]{100,6000}$/.test(auth))return response({error:"FORBIDDEN"},403);
 try{
  const {payload}=await jwtVerify(auth.slice(7),keys,{issuer:["https://accounts.google.com","accounts.google.com"],audience:AUD,algorithms:["RS256"],requiredClaims:["exp","iat","sub","email","email_verified"],maxTokenAge:"1h"});
  if(payload.email!==OWNER||payload.email_verified!==true||typeof payload.sub!=="string")return response({error:"FORBIDDEN"},403);
 }catch{return response({error:"FORBIDDEN"},403)}
 let p;try{const b=await req.text();if(b.length>1024)return response({error:"BAD_REQUEST"},400);p=JSON.parse(b)}catch{return response({error:"BAD_REQUEST"},400)}
 try{
  if(p?.action==="claim"&&Object.keys(p).length===1)return response({mode:"TEST_ONLY",jobs:await rpc("manager_alcohol_v224_claim_test",{})});
  if(p?.action==="ack"&&Object.keys(p).length===4&&["S","T"].includes(p.shift)&&/^[a-f0-9]{64}$/.test(p.sha256||"")&&/^[A-Za-z0-9_-]{10,150}$/.test(p.drive_id||"")){
   const ok=await rpc("manager_alcohol_v224_ack_test",{p_shift:p.shift,p_hash:p.sha256,p_id:p.drive_id});
   return response({mode:"TEST_ONLY",ok},ok?200:409);
  }
 }catch{return response({error:"SERVER_FAILED"},502)}
 return response({error:"BAD_REQUEST"},400);
});
