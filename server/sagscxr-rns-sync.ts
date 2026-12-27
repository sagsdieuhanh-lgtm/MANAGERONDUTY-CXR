import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const BASE = Deno.env.get("SUPABASE_URL") || "";
const PUB = Deno.env.get("SUPABASE_ANON_KEY") || JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}").default || "";
const ADMIN = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || "";
const ROOT = "1xqM9UWgjR-riL1cc_V4AjDkI2uygLuP5";
const CORS = {
  "Access-Control-Allow-Origin": "https://sagsdieuhanh-gif.github.io",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "authorization,apikey,content-type,x-client-info",
  "Vary": "Origin",
};
function response(payload: unknown, status=200) {
  return new Response(JSON.stringify(payload),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...CORS}});
}
async function requestJson(url: string, options: RequestInit, label: string) {
  const res=await fetch(url, options);
  const data=await res.json().catch(()=>null);
  if (!res.ok) throw new Error(label+" (HTTP "+res.status+"): "+String(data?.error_description||data?.error?.message||data?.error||data?.message||"request failed"));
  return data;
}
const serviceHeaders=()=>({
  apikey:ADMIN,
  ...(ADMIN.startsWith("eyJ")?{"Authorization":"Bearer "+ADMIN}:{}),
  "Content-Type":"application/json",
});
async function dbGet(table:string, query:string) {
  return requestJson(BASE+"/rest/v1/"+table+"?"+query,{headers:serviceHeaders()},"Supabase "+table);
}
async function dbWrite(table:string, data:unknown, method="POST", query="") {
  return requestJson(BASE+"/rest/v1/"+table+(query?"?"+query:""),{
    method,headers:{...serviceHeaders(),Prefer:"resolution=merge-duplicates,return=representation"},
    body:JSON.stringify(data)
  },"Supabase "+table);
}
function encodeJwt(data:unknown) {
  return btoa(JSON.stringify(data)).replaceAll("+","-").replaceAll("/","_").replaceAll("=","");
}
function pemToBytes(pem:string) {
  const b64=pem.replace(/-----BEGIN PRIVATE KEY-----/g,"").replace(/-----END PRIVATE KEY-----/g,"").replace(/\s/g,"");
  const decoded=atob(b64);
  return Uint8Array.from(decoded,c=>c.charCodeAt(0));
}
async function googleAccessToken() {
  const str=Deno.env.get("GOOGLE_SERVICE_ACCOUNT_JSON");
  if(!str) throw new Error("Chưa cấu hình GOOGLE_SERVICE_ACCOUNT_JSON trong Supabase Edge Function Secrets");
  let sa:any;
  try {sa=JSON.parse(str);}catch {throw new Error("GOOGLE_SERVICE_ACCOUNT_JSON không phải JSON hợp lệ");}
  if(!sa?.private_key || !sa?.client_email || !sa?.token_uri) throw new Error("Thiếu private_key, client_email hoặc token_uri trong Google Service Account JSON");
  const now=Math.floor(Date.now()/1000);
  const claim={iss:sa.client_email,scope:"https://www.googleapis.com/auth/drive.metadata.readonly",aud:sa.token_uri,iat:now,exp:now+3500};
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
async function listFolder(folderId:string,accessToken:string) {
  const files:any[]=[];let pageToken="";
  do {
    const args=new URLSearchParams({
      q:"'"+folderId+"' in parents and trashed = false",
      fields:"nextPageToken,files(id,name,mimeType,modifiedTime,webViewLink)",
      pageSize:"1000",
      supportsAllDrives:"true",
      includeItemsFromAllDrives:"true"
    });
    if(pageToken) args.set("pageToken",pageToken);
    const result=await requestJson("https://www.googleapis.com/drive/v3/files?"+args,{
      headers:{Authorization:"Bearer "+accessToken}
    },"Google Drive folder "+folderId);
    files.push(...(result.files||[]));
    pageToken=result.nextPageToken||"";
    if(files.length>20000) throw new Error("Quá 20.000 mục trong thư mục");
  } while(pageToken);
  return files;
}
async function crawl() {
  const token=await googleAccessToken();
  const queue=[{id:ROOT,path:"08. READ&SIGN",group:"GỐC",year:""}];
  const visited=new Set<string>();const output:any[]=[];
  while(queue.length){
    const batch=queue.splice(0,6).filter(f=>!visited.has(f.id));
    const groups=await Promise.all(batch.map(async folder=>({folder,children:await listFolder(folder.id,token)})));
    for(const {folder,children} of groups) {
      if(visited.has(folder.id))continue;
      visited.add(folder.id);
      for(const f of children){
        if(!f?.id||!f.name)throw new Error("Google Drive thiếu file id hoặc name");
        if(f.mimeType==="application/vnd.google-apps.folder"){
          if(!visited.has(f.id))queue.push({id:f.id,path:folder.path+" / "+f.name,group:folder.group==="GỐC"?f.name:folder.group,year:/^20\d\d$/.test(f.name)?f.name:folder.year});
        } else {
          output.push({
            drive_file_id:f.id,title:f.name,group_code:folder.group,folder_year:folder.year,
            folder_path:folder.path,drive_url:f.webViewLink||"https://drive.google.com/file/d/"+encodeURIComponent(f.id)+"/view",
            mime_type:f.mimeType||"",drive_modified_at:f.modifiedTime||null
          });
        }
      }
    }
    if(visited.size+queue.length>1500 || output.length>20000)throw new Error("Quá giới hạn quét an toàn");
  }
  const ids=new Set(output.map(x=>x.drive_file_id));
  if(ids.size!==output.length)throw new Error("Phát hiện mã Drive trùng nhau");
  return {documents:output,folders:visited.size};
}
async function readExisting(){
 const out:any[]=[];
 for(let offset=0;offset<100000;offset+=1000){
   const rows=await dbGet("sags_docs_documents","select=drive_file_id,title,group_code,folder_year,folder_path,drive_url,mime_type,drive_modified_at&limit=1000&offset="+offset);
   if(!Array.isArray(rows))throw new Error("Không thể tải metadata hiện tại");
   out.push(...rows);
   if(rows.length<1000)break;
 }
 return out;
}
function same(a:any,b:any){
  return ["title","group_code","folder_year","folder_path","drive_url","mime_type"].every(k=>String(a[k]||"")===String(b[k]||""))
    && (a.drive_modified_at||"").slice(0,19)===(b.drive_modified_at||"").slice(0,19);
}

// Two official application origins, no wildcard and no credential exposure.
function withManagerCors(handler:(req:Request)=>Response|Promise<Response>){
 const origins=new Set(["https://sagsdieuhanh-gif.github.io","https://sagsdieuhanh-lgtm.github.io"]);
 return async(req:Request)=>{
  const origin=req.headers.get("Origin");
  if(origin&&!origins.has(origin))return new Response("Origin not allowed",{status:403,headers:{"Vary":"Origin"}});
  const response=await handler(req);
  const headers=new Headers(response.headers);
  if(origin&&origins.has(origin))headers.set("Access-Control-Allow-Origin",origin);
  headers.set("Vary","Origin");
  const allowed=new Set((headers.get("Access-Control-Allow-Headers")||"authorization,apikey,content-type").split(",").map(s=>s.trim().toLowerCase()));
  for(const h of ["x-client-info","x-supabase-api-version"])allowed.add(h);
  headers.set("Access-Control-Allow-Headers",Array.from(allowed).join(","));
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
 };
}

let autoCrawl:ReturnType<typeof crawl>|null=null;
Deno.serve(withManagerCors(async(req:Request)=>{
 if(req.method==="OPTIONS") return new Response(null,{status:204,headers:CORS});
 if(!["GET","POST"].includes(req.method))return response({error:"method_not_allowed"},405);
 const auth=req.headers.get("authorization")||"";
 if(!/^Bearer\s+\S+/i.test(auth) || !ADMIN || !PUB || !BASE)return response({error:"not_authenticated"},401);
 try {
  const user=await requestJson(BASE+"/auth/v1/user",{headers:{apikey:PUB,authorization:auth}},"Supabase Auth");
  if(!user?.id)return response({error:"not_authenticated"},401);
  if(user.app_metadata?.rns_must_change_password===true)return response({error:"password_change_required"},403);
  const membership=await dbGet("sags_docs_members","select=role,active&user_id=eq."+encodeURIComponent(user.id)+"&limit=1");
  if(!membership?.[0]?.active || !["viewer","editor","admin"].includes(membership[0].role))return response({error:"membership_required"},403);
  // Authorized viewers may read current metadata, never write DB or alter Drive.
  if(req.method==="GET"&&new URL(req.url).searchParams.get("action")==="latest"){
   if(!autoCrawl)autoCrawl=crawl().finally(()=>{autoCrawl=null;});
   const {documents}=await autoCrawl;
   return response({documents,checked_at:new Date().toISOString()});
  }
  if(membership[0].role!=="admin")return response({error:"admin_required"},403);
  if(req.method==="GET")return response({configured:Boolean(Deno.env.get("GOOGLE_SERVICE_ACCOUNT_JSON")),folder_id:ROOT});
  if(!Deno.env.get("GOOGLE_SERVICE_ACCOUNT_JSON"))
    return response({error:"not_configured",message:"Cần thêm GOOGLE_SERVICE_ACCOUNT_JSON vào Supabase → Edge Functions → Secrets và cấp Viewer cho service account trên thư mục 08. READ&SIGN."},503);
  const running=await dbGet("sags_docs_sync_runs","select=id,started_at&status=eq.running&order=started_at.desc&limit=1");
  if(running.length && Date.now()-new Date(running[0].started_at).getTime()<10*60*1000)
    return response({error:"already_running",message:"Một lượt đồng bộ đang thực hiện, vui lòng thử sau."},409);
  const runRows=await dbWrite("sags_docs_sync_runs",[{
    source_folder_id:ROOT,status:"running",notes:"Đồng bộ thủ công từ website SAGSCXR-RNS"
  }]);
  const runId=runRows[0]?.id;
  try{
    const {documents,folders}=await crawl();
    const existing=await readExisting();
    const lookup=new Map(existing.map((row:any)=>[row.drive_file_id,row]));
    if(documents.length===0 && existing.length) throw new Error("Google Drive trả về 0 file trong khi cơ sở dữ liệu có tài liệu");
    let added=0,updated=0;
    for(const doc of documents){
      const old=lookup.get(doc.drive_file_id);
      if(!old)added++;
      else if(!same(old,doc))updated++;
    }
    const now=new Date().toISOString();
    for(let i=0;i<documents.length;i+=100){
      await dbWrite("sags_docs_documents",documents.slice(i,i+100).map(d=>({...d,last_seen_at:now})),"POST","on_conflict=drive_file_id");
    }
    const status=documents.length<existing.length?"partial":"completed";
    const note="Đồng bộ tay Google Drive: "+folders+" thư mục, "+documents.length+" file; mới "+added+", đổi metadata "+updated+(status==="partial"?". CẢNH BÁO: Ít file hơn cơ sở dữ liệu, không đánh dấu mất.":".");
    await dbWrite("sags_docs_sync_runs",{status,completed_at:new Date().toISOString(),scanned_documents:documents.length,inserted_documents:added,updated_documents:updated,notes:note},"PATCH","id=eq."+runId);
    return response({status,folders,scanned:documents.length,inserted:added,updated,note},status==="completed"?200:206);
  }catch(e){
    const msg=String(e instanceof Error?e.message:e).slice(0,900);
    if(runId)await dbWrite("sags_docs_sync_runs",{status:"failed",completed_at:new Date().toISOString(),notes:"Đồng bộ thủ công thất bại: "+msg},"PATCH","id=eq."+runId).catch(()=>{});
    return response({error:"sync_failed",message:msg},502);
  }
 }catch(e){
   return response({error:"sync_request_failed",message:String(e instanceof Error?e.message:e).slice(0,600)},500);
 }
}));
