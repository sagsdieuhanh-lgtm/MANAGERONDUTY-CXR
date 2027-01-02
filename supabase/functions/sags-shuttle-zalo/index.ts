import { createClient } from "npm:@supabase/supabase-js@2.50.0";
const ORIGINS=new Set(["https://sagsdieuhanh-lgtm.github.io","https://sagsdieuhanh-gif.github.io"]);
const corsBase={"Access-Control-Allow-Headers":"authorization,apikey,content-type,x-client-info,x-supabase-api-version","Access-Control-Allow-Methods":"POST,OPTIONS","Content-Type":"application/json","Vary":"Origin","Cache-Control":"no-store"};
const hash=async(bytes:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))).map(x=>x.toString(16).padStart(2,"0")).join("");
const validDate=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+"T00:00:00Z"))&&new Date(d+"T00:00:00Z").toISOString().slice(0,10)===d;
const max=10*1024*1024;
Deno.serve(async(req)=>{
 const origin=req.headers.get("origin");
 const cors={...corsBase,...(origin&&ORIGINS.has(origin)?{"Access-Control-Allow-Origin":origin}:{})};
 const reply=(body:Record<string,unknown>,status=200)=>new Response(JSON.stringify(body),{status,headers:cors});
 if(origin&&!ORIGINS.has(origin))return reply({ok:false,error:"ORIGIN_NOT_ALLOWED"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return reply({ok:false,error:"METHOD_NOT_ALLOWED"},405);
 try{
  const token=req.headers.get("authorization")?.match(/^Bearer (.+)$/i)?.[1];if(!token)return reply({ok:false,error:"UNAUTHORIZED"},401);
  const url=Deno.env.get("SUPABASE_URL")||"",key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default||"";
  if(!url||!key)return reply({ok:false,error:"SERVER_NOT_READY"},503);
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:u,error:authError}=await db.auth.getUser(token);
  if(authError||!u.user||u.user.app_metadata?.rns_must_change_password===true)return reply({ok:false,error:"UNAUTHORIZED"},401);
  const {data:member,error:meError}=await db.from("ops_members").select("unit,active").eq("user_id",u.user.id).maybeSingle();
  if(meError||!member?.active||!["DH","ADMIN"].includes(member.unit))return reply({ok:false,error:"ONLY_DH_ADMIN"},403);
  const bot=Deno.env.get("SHUTTLE_ZALO_BOT_TOKEN")||Deno.env.get("SAGS_ZALO_BOT_TOKEN")||Deno.env.get("ZALO_BOT_TOKEN")||"";
  const group=(Deno.env.get("SHUTTLE_ZALO_GROUP_CHAT_ID")||"").trim();
  const label=(Deno.env.get("SHUTTLE_ZALO_GROUP_NAME")||"").trim();
  const ready=Deno.env.get("SHUTTLE_ZALO_ENABLED")==="true"&&!!bot&&!!group&&!!label;
  const type=req.headers.get("content-type")||"";
  // Before external send or service-role writes, verify module rights with the
  // caller JWT. Never trust the service client to enforce user RLS.
  const publicKey=Deno.env.get("SUPABASE_ANON_KEY")||"";
  if(!publicKey)return reply({ok:false,error:"PERMISSION_SERVICE_NOT_READY"},503);
  const scoped=createClient(url,publicKey,{global:{headers:{Authorization:"Bearer "+token}},auth:{persistSession:false,autoRefreshToken:false}});
  if(type.includes("application/json")){
   const b=await req.json();if(b?.action!=="status")return reply({ok:false,error:"INVALID_ACTION"},400);
   const snapshot=await scoped.rpc("manager_permission_snapshot_v407");
   if(snapshot.error)return reply({ok:false,error:"PERMISSION_SERVICE_UNAVAILABLE"},503);
   const p=snapshot.data;
   if(!p||p.unit!==member.unit||!Array.isArray(p.permissions)||!p.caps||typeof p.caps!=="object"||Array.isArray(p.caps)||!p.permissions.includes("shuttle")||p.caps.shuttle==="none"||p.caps.shuttle!==undefined&&!["view","manage","admin"].includes(p.caps.shuttle))return reply({ok:false,error:"SHUTTLE_READ_DENIED"},403);
   return reply({ok:true,ready,group_name:ready?label:null});
  }
  if(!type.includes("multipart/form-data"))return reply({ok:false,error:"INVALID_FORMAT"},400);
  const permit=await scoped.rpc("manager_module_authorize_write",{p_key:"shuttle"});
  if(permit.error)return reply({ok:false,error:"PERMISSION_SERVICE_UNAVAILABLE"},503);
  if(permit.data!==true)return reply({ok:false,error:"SHUTTLE_WRITE_DENIED"},403);
  if(!ready)return reply({ok:false,error:"ZALO_NOT_CONFIGURED",message:"Chưa xác nhận nhóm Zalo xe giao ca."},409);
  const declared=Number(req.headers.get("content-length")||0);if(declared>max+65536)return reply({ok:false,error:"FILE_TOO_LARGE"},413);
  const form=await req.formData(),date=String(form.get("service_date")||""),file=form.get("file");
  if(!validDate(date)||form.get("action")!=="send"||form.get("confirm_group")!==label||!(file instanceof File)||file.size<32||file.size>max)return reply({ok:false,error:"INVALID_REQUEST"},400);
  const bytes=new Uint8Array(await file.arrayBuffer());
  if(!["GIF87a","GIF89a"].includes(new TextDecoder().decode(bytes.slice(0,6)))||bytes[bytes.length-1]!==59)return reply({ok:false,error:"INVALID_GIF"},400);
  const targetHash=await hash(new TextEncoder().encode(group)),fileHash=await hash(bytes);
  const identity={service_date:date,target_hash:targetHash,file_hash:fileHash};
  const stamp=new Date().toISOString();
  const {data:claim,error:claimError}=await db.from("ops_shuttle_zalo_delivery").insert({...identity,status:"SENDING",sent_by:u.user.id}).select("id").single();
  let id=claim?.id;
  if(claimError){
   if(claimError.code!=="23505")return reply({ok:false,error:"DELIVERY_LOG_UNAVAILABLE"},503);
   const {data:old,error:readError}=await db.from("ops_shuttle_zalo_delivery").select("id,status,message_id").match(identity).maybeSingle();
   if(readError||!old)return reply({ok:false,error:"DELIVERY_LOG_UNAVAILABLE"},503);
   if(old.status==="SENT")return reply({ok:true,duplicate:true,message_id:old.message_id});
   if(old.status!=="REJECTED")return reply({ok:false,error:"DELIVERY_UNKNOWN",message:"Đã có lần gửi chưa rõ kết quả. Kiểm tra nhóm Zalo, không gửi lại tự động."},409);
   const {data:retry,error:retryError}=await db.from("ops_shuttle_zalo_delivery").update({status:"SENDING",sent_by:u.user.id,updated_at:stamp}).eq("id",old.id).eq("status","REJECTED").select("id").maybeSingle();
   if(retryError||!retry)return reply({ok:false,error:"DELIVERY_BUSY"},409);id=retry.id;
  }
  const mark=async(status:string,message_id:string|null=null)=>{const {error}=await db.from("ops_shuttle_zalo_delivery").update({status,message_id,updated_at:new Date().toISOString()}).eq("id",id);return !error;};
  const filename="SAGS_CXR_XE_GIAO_CA_"+date.replaceAll("-","")+".gif";
  const outgoing=new FormData();outgoing.append("chat_id",group);outgoing.append("file",new Blob([bytes],{type:"image/gif"}),filename);outgoing.append("file_name",filename);outgoing.append("caption","SAGS CXR | XE GIAO CA NGÀY "+date.split("-").reverse().join("/"));
  try{
   const response=await fetch("https://bot-api.zaloplatforms.com/bot"+bot+"/sendFile",{method:"POST",body:outgoing,signal:AbortSignal.timeout(25000),redirect:"error"});
   let result;try{result=await response.json();}catch{await mark("DELIVERY_UNKNOWN");return reply({ok:false,error:"DELIVERY_UNKNOWN"},502);}
   if(response.ok&&result?.ok===true&&result.result?.message_id){const msg=String(result.result.message_id);if(!await mark("SENT",msg))return reply({ok:false,error:"DELIVERY_UNKNOWN"},502);return reply({ok:true,message_id:msg});}
   if(response.status<500&&result?.ok===false){await mark("REJECTED");return reply({ok:false,error:"ZALO_REJECTED",code:Number(result.error_code)||null},502);}
   await mark("DELIVERY_UNKNOWN");return reply({ok:false,error:"DELIVERY_UNKNOWN"},502);
  }catch{await mark("DELIVERY_UNKNOWN");return reply({ok:false,error:"DELIVERY_UNKNOWN"},502);}
 }catch{return reply({ok:false,error:"REQUEST_FAILED"},500);}
});
