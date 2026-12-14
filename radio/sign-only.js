'use strict';
// Dedicated Firebase custody session. Never read Manager auth, EREPORT drafts or Supabase data.
(()=>{
 const $=id=>document.getElementById(id),login=$('radioLogin'),actions=$('radioEntryActions'),out=$('radioEntryStatus');
 let auth,profile=null,gen=0,opened=false;
 const status=(s,bad=false)=>{out.textContent=s;out.dataset.error=bad?'1':'0'};
 const normalizeRole=x=>{const r=String(x||'').trim().toUpperCase();return r==='ĐH'?'DH':r==='ADMIN'?'AD':r};
 const allowed=new Set(['AD','DH','CBTT','PVHK','KH','VIEWER','RADIO_MANAGER']);
 function loginEmail(raw){const s=String(raw||'').trim();if(s.includes('@'))return s.toLowerCase();if(s.toUpperCase()==='AD')return '';const slug=s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[Đđ]/g,'D').toLowerCase().replace(/[^a-z0-9._-]+/g,'.').replace(/^\.+|\.+$/g,'').replace(/\.{2,}/g,'.');return slug?slug+'@ereport-sags.local':''}
 window.__sagsGetSession=()=>profile&&auth?.currentUser?.uid===profile.uid?{role:profile.role,profile}: {};
 function showLogin(){profile=null;login.hidden=false;actions.hidden=true;status('Đăng nhập bằng tài khoản ERP cũ. Không dùng mật khẩu MANAGER.')}
 function openSigning(){if(!profile||auth?.currentUser?.uid!==profile.uid)return;opened=true;try{Promise.resolve(window.SAGSRadioCustodyV1.open()).catch(e=>{opened=false;status(e.message||'Không mở được ký nhận.',true)})}catch(e){opened=false;status(e.message||'Không mở được ký nhận.',true)}}
 window.addEventListener('sags:ui-ready',()=>{opened=false});
 try{
 if(!window.firebase||!window.SAGS_FIREBASE_CONFIG||!window.SAGSRadioCustodyV1)throw Error('Không tải được mô-đun bộ đàm. Kiểm tra mạng và tải lại trang.');
 if(!firebase.apps.length)firebase.initializeApp(window.SAGS_FIREBASE_CONFIG);
 auth=firebase.auth();
 auth.onAuthStateChanged(async u=>{
  const g=++gen,prior=profile?.uid;
  if(opened&&(!u||u.uid!==prior)){location.reload();return}
  profile=null;login.hidden=true;actions.hidden=true;
  if(!u){showLogin();return}
  status('Đang xác minh hồ sơ và quyền Firebase…');
  try{
   await u.getIdToken();
   const snap=await firebase.firestore().collection('users').doc(u.uid).get({source:'server'});
   if(g!==gen||auth.currentUser?.uid!==u.uid)return;
   const d=snap.data()||{},role=normalizeRole(d.role);
   if(!snap.exists||snap.metadata.fromCache||d.active!==true||!allowed.has(role))throw Error('Tài khoản không có hồ sơ Firebase đang hoạt động hoặc chưa được cấp quyền.');
   if(d.mustChangePassword===true)throw Error('Tài khoản cần đổi mật khẩu trên ERP cũ trước khi ký nhận.');
   profile={...d,uid:u.uid,role,username:String(d.username||u.email?.split('@')[0]||''),name:String(d.name||d.fullName||d.username||u.email||'')};
   actions.hidden=false;status('Đã xác thực: '+profile.name);openSigning();
  }catch(e){if(g!==gen)return;const error=e.message||'Chưa xác minh được quyền Firebase.';await auth.signOut().catch(()=>{});status(error,true)}
 },e=>{showLogin();status(e.message||'Không xác thực được Firebase.',true)});
 login.onsubmit=async e=>{e.preventDefault();const email=loginEmail($('radioAccount').value),password=$('radioPassword').value;if(!email||!password){status('Nhập đúng tài khoản ERP cũ và mật khẩu.',true);return}const b=login.querySelector('button');b.disabled=true;status('Đang đăng nhập…');try{await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);await auth.signInWithEmailAndPassword(email,password);$('radioPassword').value=''}catch(e){$('radioPassword').value='';status('Không đăng nhập được Firebase. Kiểm tra tài khoản, mật khẩu hoặc quyền tên miền.',true)}finally{b.disabled=false}};
 $('radioOpen').onclick=openSigning;
 $('radioLogout').onclick=()=>{if(opened)return;void auth.signOut().catch(e=>status(e.message,true))};
 }catch(e){status(e.message,true)}
})();
