import * as XLSX from "npm:@e965/xlsx@0.20.3";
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

const iso=d=>d.toISOString().slice(0,10), add=(d,n)=>iso(new Date(Date.parse(d)+86400000*n)), md=d=>d.slice(8)+'/'+d.slice(5,7);
const today=()=>iso(new Date(Date.now()+7*3600000));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function normalize(v){
 const s=String(v??'').trim().toUpperCase().replace(/\s*\/\s*/g,'/').replace(/\s+/g,' ');
 if(['O','OM','ỐM'].includes(s))return 'ỐM';
 if(['LỄ','LE'].includes(s))return 'LE';
 if(s==='FDB')return 'FĐB';
 if(/^(S|C)\/COOR$/.test(s))return s;
 if(/^(ĐT|HO|HỌP|HỌC|GB|CT).*\/[SC]$/.test(s))return s.split(/[ /]/)[0]+'/'+s.slice(-1);
 if(/^[SC]\//.test(s)&&s!=='S/C')return s[0];
 if(/^(ĐT|HỌC|HO|CT|GB|HỌP|AUDIT|TC)[ /]/.test(s))return s.split(/[ /]/)[0];
 return s.slice(0,32);
}
function parse(a){
 const split=a.findIndex(r=>String(r[0]).trim().toUpperCase()==='HỌ VÀ TÊN');
 if(split<4||a[1]?.[1]!=='01/07'||a[0]?.[1]!=='THỨ 3')throw Error('Kiểm tra mẫu Lịch trực New bắt đầu 01/07/2025.');
 const names=new Set(),warnings=[];
 const groups=[0,split].map((h,g)=>{
  const dates=[],cols=[],rows=[];
  let expected='2025-07-01';
  a[h].forEach((x,i)=>{
   if(!i||!String(x||'').trim()||/TOTAL/i.test(x))return;
   const value=String(a[h+1][i]||'').trim();
   const day=new Date(expected).getUTCDay();
   if(![day?'THỨ '+(1+day):'CN',day?'THỨ '+(1+day):'CHỦ NHẬT'].includes(String(x).trim()))throw Error('Thứ không khớp ngày '+expected);
   if(value===md(expected)){dates.push(expected);cols.push(i)}
   else warnings.push((g?'NV ':'CB ')+value+' ('+expected+')');
   expected=add(expected,1);
  });
  for(let i=h+2;i<a.length;i++){
   const name=String(a[i][0]||'').trim().toUpperCase();
   if(/^TỔNG/.test(name))break;
   if(!name)continue;
   if(!/^[\p{L}0-9 _.-]{2,40}$/u.test(name)||names.has(name))throw Error('Kiểm tra mã '+name);
   names.add(name);
   rows.push([name,cols.map(j=>normalize(a[i][j]))]);
  }
  if(!rows.length||!dates.length)throw Error('Thiếu dữ liệu nhóm');
  return {dates,rows};
 });
 return {groups,warnings};
}


Deno.serve(async req=>{
 const ticket=req.headers.get('x-roster-ticket');
 if(req.method!=='POST'||!ticket||ticket.length!==36)return new Response(null,{status:403});
 const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
 async function call(payload:any){
  const r=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/cxr_drive_job',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({ticket,payload})});
  if(!r.ok)throw Error('db');
  return r.json()
 }
 let step='auth';
 try{
  const state=await call({});
  if(!state)return new Response(null,{status:403});
  step='oauth';
  const headers={Authorization:'Bearer '+await googleAccessToken()};
  const url='https://www.googleapis.com/drive/v3/files/'+Deno.env.get('ROSTER_FILE_ID')+'?supportsAllDrives=true&';
  step='metadata';
  const meta=await requestJson(url+'fields=version,modifiedTime,trashed,size',{headers},'metadata');
  if(meta.trashed||!meta.version||!(+meta.size<10000000))throw Error();
  const payload:any={rev:state.rev,version:meta.version,modified:meta.modifiedTime};
  if(meta.version!==state.version){
   step='download';
   const r=await fetch(url+'alt=media',{headers});
   if(!r.ok)throw Error();
   step='workbook';
   const sheet=XLSX.read(await r.arrayBuffer(),{type:'array',sheets:['Lịch trực New']}).Sheets['Lịch trực New'];
   if(!sheet)throw Error();
   step='format';
   const parsed=parse(XLSX.utils.sheet_to_json(sheet,{header:1,defval:'',blankrows:true}));
   payload.groups=parsed.groups;
   payload.warnings=parsed.warnings.length;
   step='changed';
   if((await requestJson(url+'fields=version',{headers},'version')).version!==meta.version)throw Error();
  }
  step='save';
  await call(payload);
  return new Response('ok');
 }catch{
  if(step!=='auth')await call({error:step}).catch(()=>{});
  return new Response(step,{status:502});
 }
});