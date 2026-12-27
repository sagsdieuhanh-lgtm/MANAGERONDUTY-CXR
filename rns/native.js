'use strict';
// Native RNS view, sharing Manager's authenticated session. All DOM and CSS are scoped.
const API="https://ivixjhwghprfxdtaupxc.supabase.co",KEY="sb_publishable_St8XpAnKgrRm9ItpWmwQXQ_micQk6zm";
const esc=x=>String(x??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const fmt=x=>x?new Date(x).toLocaleString("vi-VN",{year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}):"Không có hạn";
const normal=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/gi,"d").toLowerCase();
const safeUrl=x=>{try{const y=new URL(x);return y.protocol==="https:"?y.href:"#";}catch{return "#";}};
const note=(text,kind="")=>'<div class="notice '+kind+'">'+esc(text)+'</div>';
export async function mount(host,uid,initial="library"){
 if(!host?.isConnected||!uid)return;
 host.classList.add("manager-rns");
 host.dataset.owner=uid;
 host.innerHTML='<p id="managerRnsAccess" class="rns-status" role="status">Đang kiểm tra quyền…</p><div class="rns-content"></div>';
 const status=host.querySelector(".rns-status"),content=host.querySelector(".rns-content");
 const active=()=>host.isConnected&&host.dataset.owner===uid&&content.isConnected;
 let user,member,screenRoot,current="",pending=0;
 const request=async(path,{method="GET",body,headers={},needAuth=true}={})=>{
  if(!active())throw Error("Đã đóng nghiệp vụ RnS.");
  if(!needAuth)throw Error("RnS chỉ sử dụng phiên Manager.");
  const s=await window.SagsManagerRnsSession();
  if(s.userId!==uid||!s.access_token||!active())throw Error("Phiên đăng nhập đã thay đổi.");
  const binary=body instanceof Uint8Array||body instanceof ArrayBuffer;
  const h={apikey:KEY,...headers,Authorization:"Bearer "+s.access_token};
  if(body!==undefined&&!binary)h["Content-Type"]="application/json";
  const write=method!=="GET"&&!(body&&["list","status"].includes(body.action));
  const finish=write&&typeof window.SagsManagerRnsWrite==="function"?window.SagsManagerRnsWrite():()=>{};
  if(write)pending++;
  try{
   const r=await fetch(API+path,{method,headers:h,body:body===undefined?undefined:binary?body:JSON.stringify(body),cache:"no-store"});
   const data=await r.json().catch(()=>({}));
   if(!r.ok)throw Error(data.message||data.msg||data.error_description||data.error||"Máy chủ trả về HTTP "+r.status);
   return data;
  }finally{if(write)pending--;finish();}
 };
 const edge=(name,action,data={},opt={})=>request("/functions/v1/sagscxr-rns-"+name+(name==="attachments"?"?action="+encodeURIComponent(action):""),{method:"POST",body:name==="attachments"?data:{action,...data},...opt});
 const rest=(table,params)=>request("/rest/v1/"+table+"?"+params);
 const admin=()=>member?.active===true&&member?.role==="admin";
 async function show(page){
  if(!active()||!member?.active||pending)return;
  if(page!=="library")return;
  const local=document.createElement("div");local.className="rns-screen";content.replaceChildren(local);screenRoot=local;current=page;
  local.innerHTML=note("Đang tải dữ liệu nghiệp vụ…");
  const el=id=>local.querySelector("#"+CSS.escape(id));
  const shell=(key,title,sub)=>{local.replaceChildren();const desc=document.createElement("p");desc.className="rns-description";desc.textContent=sub;local.append(desc);const node=document.createElement("div");node.id="rns-business-screen";local.append(node);return node;};
  const scopedRequest=(...args)=>{if(!local.isConnected||screenRoot!==local)throw Error("Đã chuyển nghiệp vụ.");return request(...args)};
  const scopedRest=(table,params)=>scopedRequest("/rest/v1/"+table+"?"+params);
  const scopedEdge=(name,action,data={},opt={})=>scopedRequest("/functions/v1/sagscxr-rns-"+name+(name==="attachments"?"?action="+encodeURIComponent(action):""),{method:"POST",body:name==="attachments"?data:{action,...data},...opt});
  const R={API,KEY,el,esc,fmt,normal,safeUrl,note,request:scopedRequest,rest:scopedRest,edge:scopedEdge,admin,shell,reload:()=>show(page),user,member};
  try{
   const mod=await import("./library.js?v=2.20");
   if(local.isConnected&&screenRoot===local)await mod.default(R);
  }catch(e){if(local.isConnected&&screenRoot===local)local.innerHTML=note(e.message||String(e),"fail");}
 }
 try{
  user=await request("/auth/v1/user");
  if(user?.id!==uid||user.app_metadata?.rns_must_change_password===true)throw Error("Phiên đăng nhập không hợp lệ hoặc cần đổi mật khẩu.");
  const rows=await rest("sags_docs_members","select=user_id,role,active,display_name&user_id=eq."+encodeURIComponent(uid)+"&limit=1");
  member=rows[0];
  if(!member?.active||!["viewer","editor","admin"].includes(member.role))throw Error("Tài khoản chưa được ADMIN cấp quyền tra cứu văn bản.");
  if(!active())return;
  status.textContent="";status.hidden=true;await show("library");
 }catch(e){if(active()){status.textContent=e.message||String(e);status.classList.add("bad");}}
}
