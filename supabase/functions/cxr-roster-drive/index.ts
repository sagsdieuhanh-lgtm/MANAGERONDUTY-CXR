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
Deno.serve(async req=>{
 const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Cache-Control":"no-store"}
 if(req.method==="OPTIONS")return new Response("ok",{headers})
 try{
  const body=await req.json().catch(()=>({}));const leave=body?.source==="leave";
  const check=await fetch(Deno.env.get("SUPABASE_URL")+"/rest/v1/rpc/cxr_roster_api",{method:"POST",headers:{apikey:Deno.env.get("SUPABASE_ANON_KEY")!,Authorization:req.headers.get("Authorization")||"", "Content-Type":"application/json"},body:JSON.stringify({op:leave?"leave-drive-id":"check"})})
  if(req.method!=="POST"||!check.ok)return new Response("Forbidden",{headers,status:403})
  const allowed=await check.json();if(leave?!/^[A-Za-z0-9_-]{20,100}$/.test(typeof allowed==="string"?allowed:""):allowed!==true)return new Response("Forbidden",{headers,status:403})
  const res=await fetch("https://www.googleapis.com/drive/v3/files/"+(leave?allowed:"1HiGwd7SSObfSPTQaerp7ZeTJwJOioeGj")+"?alt=media&supportsAllDrives=true",{headers:{Authorization:"Bearer "+await googleAccessToken()}})
  if(!res.ok)return new Response("Drive unavailable",{headers,status:424})
  return new Response(res.body,{headers:{...headers,"Content-Type":"application/octet-stream"}})
 }catch{return new Response("Drive unavailable",{headers,status:502})}
})

