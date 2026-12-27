'use strict';
(()=>{
// Extension isolated world: reinjection must not register a second receiver.
const marker=Symbol.for('sags.zalo.adapter.v135');if(globalThis[marker])return;

/* UI-only adapter. No Zalo cookies, network endpoints or message history extraction.
   Exact ID + name + group evidence, empty composer, unique image preview, explicit send.
   Unknown UI stops. Selectors are deliberately narrow; validate on real logged-in Zalo before enabling. */
let GROUP='Phối hợp phục vụ';const norm=s=>String(s??'').normalize('NFC').replace(/\s+/g,' ').trim();
const visible=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
const all=(s,root=document)=>[...root.querySelectorAll(s)].filter(visible);
const one=(s,root=document)=>{const a=all(s,root);return a.length===1?a[0]:null};
const wait=async(fn,ms=6000)=>{const end=Date.now()+ms;do{const v=fn();if(v)return v;await new Promise(r=>setTimeout(r,100))}while(Date.now()<end);throw Error('Không xác minh được giao diện Zalo Web.')};
// Current Zalo Web DOM observed in the user's DevTools. Keep legacy adapters
// separate; only a unique named row and its stable group ID can be selected.
const header=()=>one('#chatViewContainer > header#header')||one('#chat-box-header, #chat-header, .chat-box-header');
const editorSelector='[contenteditable="true" i],[contenteditable="plaintext-only" i],[contenteditable=""]';
function editors(box){
 return box?[box,...all(editorSelector,box)].filter(n=>n.matches(editorSelector)&&n.isContentEditable):[];
}
function composer(){
 const box=one('#chatInput');
 if(box){
  const line=one('#input_line_0',box), editing=editors(box);
  const native=all('textarea',box);
  if(native.length)return native.length===1&&!editing.length&&line&&!native[0].matches(':disabled,[readonly],[aria-disabled="true"]')?native[0]:null;
  return editing.length===1&&line?.isContentEditable&&line.closest(editorSelector)===editing[0]?editing[0]:null;
 }
 return one('#chat-input-contenteditable[contenteditable="true"]');
}
const newHeader=h=>h?.matches('#chatViewContainer > header#header');
const rowSelector=':is(#conversationListId,#conversationList) [anim-data-id]';
const newRow=n=>n.matches(rowSelector);
const conv=n=>n.matches('.conv-item')?n:one('.conv-item',n);
const leafName=(n)=>!!n&&visible(n)&&norm(n.textContent)===GROUP;
function exactName(h){
 if(!h)return false;
 if(newHeader(h))return leafName(one('.threadChat .header-title',h));
 return [...h.querySelectorAll('*')].some(n=>visible(n)&&n.children.length===0&&norm(n.textContent)===GROUP);
}
function groupHeader(h){
 if(!exactName(h))return false;
 if(newHeader(h)){
  const group=one('.threadChat.group',h);
  return !!group&&/\d+\s*(?:thành viên|members?)(?:\s|$)/iu.test(norm(group.innerText));
 }
 return [...h.querySelectorAll('*')].some(n=>visible(n)&&n.children.length===0&&/^\d+\s*(?:thành viên|members?)$/iu.test(norm(n.textContent)));
}
function rows(){
 if(newHeader(header())||document.querySelector('#conversationListId,#conversationList')){
  return all(rowSelector).filter(n=>{
   const item=conv(n);
   if(!item||!/^g\d{1,150}$/.test(n.getAttribute('anim-data-id')||''))return false;
   const title=one('.conv-item-title__name',item);
   return leafName(title)||leafName(title&&one('.truncate',title));
  });
 }
 return all('[data-conversation-id], [data-conv-id], .conv-item[id]').filter(n=>[...n.querySelectorAll('*')].some(x=>visible(x)&&x.children.length===0&&norm(x.textContent)===GROUP));
}
function idOf(n){
 if(newRow(n)){const v=n.getAttribute('anim-data-id');return /^g\d{1,150}$/.test(v||'')?{attr:'anim-data-id',value:v}:null}
 for(const a of ['data-conversation-id','data-conv-id','id']){const v=n.getAttribute(a);if(v&&v.length<=160&&/^[\w:.-]+$/.test(v))return {attr:a,value:v}}return null
}
function selected(n){
 if(newRow(n))return !!conv(n)?.matches('.selected,[aria-selected="true"]');
 return n.matches('.active,.selected,.is-active,[aria-selected="true"],[aria-current="true"],[data-selected="true"]')||!!n.querySelector('[aria-selected="true"],[aria-current="true"]')
}
function matches(pair){return rows().filter(n=>{const id=idOf(n);return id?.attr===pair.attr&&id.value===pair.value})}
function target(pair){const r=matches(pair);return r.length===1&&selected(r[0])&&groupHeader(header())}
function blank(c){
 if(!c)return false;
 const area=c.closest('#chatInput')||c;
 return !norm(area.innerText)&&!area.querySelector('img,[data-file],video,audio')&&
  ![...area.querySelectorAll('textarea')].some(n=>norm(n.value));
}
async function activate(pair,verified){
 if(composer()||!target(pair)||all('dialog[open],[role="dialog"]').length)return;
 const line=one('#chatInput #input_line_0');
 // Only allow the inert blank line to be activated in a nonempty composer
 // after this very attempt has verified the unique attachment.
 const safe=()=>{
  if(!verified)return blank(line);
  const live=preview(line);
  return !!live?.inline&&live.img===verified.img&&source(live.img)===verified.src&&
   !norm(line.innerText)&&!line.querySelector('img,video,canvas,[data-file],textarea,input');
 };
 if(!line||!safe()||line.closest('button,a,[role="button"],[aria-disabled="true"]')||line.querySelector('button,a,input,[role="button"]'))return;
 line.focus({preventScroll:true});
 if(!composer()&&target(pair)&&safe()&&line.isConnected)line.click();
 for(let i=0;i<10&&!composer()&&target(pair);i++)await new Promise(resolve=>setTimeout(resolve,80));
}
function ensureEmpty(c=composer()){if(!blank(c)||previews(composeArea(c)).length||tray(composeArea(c))||mediaIn(composeArea(c)).some(n=>!n.matches('img')||/^(blob:|data:image)/.test(n.src)||n.closest('[class*="preview"],[class*="attach"]')))throw Error('Ô soạn tin không trống hoặc không xác minh được.');if(all('dialog[open],[role="dialog"]').length)throw Error('Zalo đang mở hộp thoại.');return c}
async function choose(pair){if(!pair||!norm(pair.group)||norm(pair.group).length>120||!['data-conversation-id','data-conv-id','id','anim-data-id'].includes(pair.attr)||!pair.value)throw Error('Chưa ghim nhóm hợp lệ.');GROUP=norm(pair.group);
 if(!target(pair)){
  // A background chat may have a read-only placeholder until focused.
  // Never activate or paste into another conversation.
  if(header()&&!composer())await wait(()=>target(pair)||composer()||one('#chatInput #input_line_0'),1800).catch(()=>null);
 }
 if(!target(pair)){
  if(all('dialog[open],[role="dialog"]').length)throw Error('Zalo đang mở hộp thoại.');
  const current=composer(),box=one('#chatInput');
  if(current)ensureEmpty(current);
  else if(header()||box){
   const line=box&&one('#input_line_0',box);
   if(!line||editors(box).length||box.querySelector('input,textarea,[contenteditable="true"]')||line.isContentEditable)
    throw Error('Zalo chưa tải xong ô soạn. Mở lại nhóm đã ghim và kiểm tra.');
   ensureEmpty(line);
  }
  const r=matches(pair);if(r.length!==1)throw Error('Không thấy đúng ID nhóm đã ghim trong danh sách Zalo; hãy mở lại nhóm.');const clickTarget=newRow(r[0])?conv(r[0]):r[0];if(!clickTarget)throw Error('Không xác minh được dòng nhóm để mở.');clickTarget.click();await wait(()=>target(pair))}
 await new Promise(r=>setTimeout(r,350));if(!target(pair))throw Error('Nhóm chưa ổn định.');if(!composer())await wait(()=>!target(pair)||composer()||one('#chatInput #input_line_0'),2200).catch(()=>null);
 await activate(pair);if(!target(pair))throw Error('Nhóm đã thay đổi.');ensureEmpty();return true
}
function pair(group){GROUP=norm(group);if(!GROUP||GROUP.length>120)throw Error('Tên nhóm không hợp lệ.');const h=header(),r=rows().filter(selected);if(!groupHeader(h)||r.length!==1)throw Error('Hãy mở đúng nhóm đã cấu hình; cần xác minh tên, nhóm và dòng đang chọn.');const id=idOf(r[0]);if(!id)throw Error('Không xác minh được mã nhóm ổn định.');return {group:GROUP,...id}}
function tray(area){
 const text=norm(area?.innerText).replace(/(ảnh)(?=x[oó])/giu,'$1 ');
 return /(?:^| )\d+ ảnh(?: |$)/iu.test(text)&&/xoá tất cả|xóa tất cả/iu.test(text);
}
function source(n){
 if(n.matches('img'))return n.currentSrc||n.src;
 if(n.matches('canvas')){try{return n.toDataURL()}catch{return ''}}
 const css=getComputedStyle(n).backgroundImage;
 return css.match(/^url\(["']?((?:blob:|data:image\/)[^"')]+)["']?\)$/)?.[1]||'';
}
function composeArea(c){
 const box=(c?.isConnected&&c.closest('#chatInput'))||one('#chatInput');
 if(!box)return null;
 let attachmentArea=null;
 for(let a=box;a&&!a.matches('#chatView,#chatViewContainer,body');a=a.parentElement){
  if(a.querySelector('.msg-item,.message-list,[data-sender],#header'))break;
  if(tray(a))return a;
  // New UI may omit the localized tray label or place Send in a sibling
  // toolbar. Keep the search inside the composer, never message history.
  if(previews(a).length){
   attachmentArea=attachmentArea||a;
   if(sendControls(a).length===1)return a;
  }
 }
 const area=box.closest('#chatInputContainer,#chat-input-container,.chat-input-container,.chat-input-wrapper,.chat-input,footer')||box;
 return attachmentArea||(area.querySelector('.msg-item,.message-list,[data-sender],#header')?box:area);
}
const mediaIn=area=>area?all('img,video,canvas,[data-file]',area).filter(n=>!n.closest('.avatar,.emoji-picker,.sticker-picker')):[];
function sendControls(area){
 const selectors='[class~="fa-send" i],[class~="fa-sent" i],[class~="fa-paper-plane" i],[class~="chat-input-btn-send" i],[class~="send-message-btn" i],[data-id="btn-send" i],[data-id="btnSendMsg" i],[data-id="btnSend" i],[data-id="btnSendMessage" i],[data-translate-title="STR_SEND_MESSAGE" i],[data-tooltip="Gửi" i],[aria-label="Gửi" i]';
 const icons=all(selectors+',.fa-send,.fa-send-message,.icon-send,.send-icon,[data-icon="send"],[data-translate-title="STR_SEND"]',area);
 const iconButtons=icons.map(i=>i.closest('button,[role="button"],.btn-send,.send-btn,.z--btn,.chat-input-btn-send')||i).filter(n=>area.contains(n)&&!n.closest('[aria-disabled="true"],[disabled]'));
 const candidates=all('button,[role="button"],[data-id="btnSend"],[data-id="btnSendMessage"],.send-btn,.btn-send,[title="Gửi"],[aria-label="Gửi"]',area);
 const named=candidates.filter(n=>[n.innerText,n.getAttribute('aria-label'),n.title].some(v=>/^(gửi|send)(?: \(enter\))?$/iu.test(norm(v)))||n.matches('[data-id="btnSend"],[data-id="btnSendMessage"]'))
 .filter(n=>!candidates.some(a=>a!==n&&a.contains(n)&&a.matches('button,[role="button"]')));
 const hits=[...new Set([...named,...iconButtons])];
 return hits.filter(n=>!hits.some(a=>a!==n&&a.contains(n))&&!n.closest('a,[aria-disabled="true"],[disabled]'));
}
function previews(area){
 if(!area)return [];
 return [...new Set([...mediaIn(area).filter(n=>n.matches('canvas')||n.matches('img')&&/^(blob:|data:image\/)/.test(source(n))),...all('[style*="background"],[class*="thumbnail" i],[class*="preview" i]',area).filter(n=>!n.matches('img')&&source(n))])];
}
function preview(c){
 const dialogs=all('dialog[open],[role="dialog"]');
 if(dialogs.length>1)return null;
 const inline=!dialogs.length,dlg=dialogs[0]||composeArea(c);
 if(!dlg)return null;
 if(inline)c=composer()||one('#chatInput #input_line_0');
 if(inline&&(!c||!dlg.contains(c)))return null;
 const hasTray=inline&&tray(dlg);
 if(hasTray&&!/(?:^| )1 ảnh(?= |$|x[oó])/iu.test(norm(dlg.innerText)))return null;
 const imgs=previews(dlg);
 if(imgs.length!==1||mediaIn(dlg).some(n=>n!==imgs[0]&&!n.contains(imgs[0])&&(!n.matches('img')||n.closest('[class*="preview"],[class*="attach"]'))))return null;
 const inputs=inline?[c]:all('textarea,input[type="text"],'+editorSelector,dlg);
 const buttons=sendControls(dlg);
 if(!buttons.length&&all('[disabled],[aria-disabled="true"],[aria-busy="true"],.uploading',dlg).length)return null;
 return inputs.length===1&&(buttons.length===1||hasTray&&buttons.length===0)?{dlg,img:imgs[0],input:inputs[0],send:buttons[0],inline}:null;
}
const captionValue=el=>norm(el?.isContentEditable?(one('#input_line_0',el)||el).innerText:el?.value);
function setCaption(el,t){el.focus();if(el.isContentEditable){const line=one('#input_line_0',el);(line||el).textContent=t;el.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:'insertText',data:t}))}else{const proto=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(proto,'value').set.call(el,t);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))}if(captionValue(el)!==t)throw Error('Không xác minh được caption.')}
function ownWithCaption(text){return all('.msg-item.is-me,.msg-item.me,[data-is-self="true"],[data-sender="self"]').filter(n=>norm(n.innerText).includes(text))}
function outgoing(text){return ownWithCaption(text).filter(n=>[...n.querySelectorAll('img[src]')].some(i=>visible(i)&&i.naturalWidth>=100&&i.naturalHeight>=100&&!i.closest('.avatar,.msg-avatar,[data-avatar]'))&&!n.matches('[aria-busy="true"],.uploading,.sending,.failed,.send-error,[data-status="failed"],[data-status="sending"]')&&!n.querySelector('[aria-busy="true"],.uploading,.sending,.failed,.send-error,[data-status="failed"],[data-status="sending"]'))}
// Compare decoded, opaque, full-size JPEG only. Check local contrast as well as global error.
function jpegFrameMatch(original,shown){
 const w=original.width,h=original.height;
 if(w!==shown.width||h!==shown.height||Math.min(w,h)<64||w*h>6000000)return false;
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=128;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.globalCompositeOperation='copy';
 let total=0,min=255,max=0;
 for(let y=0;y<h;y+=128){
  const rows=Math.min(128,h-y);
  const read=b=>{ctx.drawImage(b,0,-y);return ctx.getImageData(0,0,w,rows).data};
  const a=read(original),b=read(shown);
  for(let j=0;j<rows;j+=8)for(let i=0;i<w;i+=8){
   let r=0,g=0,blue=0,luma=0,n=0,peaks=0;
   for(let yy=j;yy<Math.min(j+8,rows);yy++)for(let xx=i;xx<Math.min(i+8,w);xx++){
    const k=(yy*w+xx)*4;
    if(a[k+3]!==255||b[k+3]!==255)return false;
    const dr=a[k]-b[k],dg=a[k+1]-b[k+1],db=a[k+2]-b[k+2];
    const light=(77*a[k]+150*a[k+1]+29*a[k+2])/256;
    min=Math.min(min,light);max=Math.max(max,light);
    const d=Math.abs((77*dr+150*dg+29*db)/256);
    if(d>100||d>55&&++peaks>3)return false;
    luma+=d;r+=dr;g+=dg;blue+=db;n++;
    total+=Math.abs(dr)+Math.abs(dg)+Math.abs(db);
   }
   if(luma>n*16||Math.max(Math.abs(r),Math.abs(g),Math.abs(blue))>n*24)return false;
  }
 }
 return max-min>40&&total<=w*h*3*8;
}
let previewInfo='';
async function exactPreview(img,bytes){
 previewInfo='Không đọc được nguồn ảnh xem trước';
 const url=new URL(source(img),location.href);if(url.protocol!=='data:'&&(url.protocol!=='blob:'||url.origin!==location.origin))return false;if(url.protocol==='data:'&&!url.href.startsWith('data:image/'))return false;const previewBytes=new Uint8Array(await (await fetch(url.href,{cache:'no-store'})).arrayBuffer());if(previewBytes.length===bytes.length&&previewBytes.every((b,i)=>b===bytes[i]))return true;
 // PNG metadata and compression can change without changing pixels.
 let original,shown;
 try{
  original=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
  shown=await createImageBitmap(new Blob([previewBytes]));
  const w=shown.width,h=shown.height;
  const jpeg=previewBytes[0]===255&&previewBytes[1]===216;
  const webp=String.fromCharCode(...previewBytes.slice(8,12))==='WEBP';
  previewInfo=[original.width+'×'+original.height,'→',w+'×'+h,jpeg?'JPEG':webp?'WebP':previewBytes[0]===137?'PNG':'khác',img.tagName].join(' ');
  const scaled=original.width!==shown.width||original.height!==shown.height;
  if(scaled&&(Math.min(shown.width,shown.height)<64||shown.width>original.width||shown.height>original.height||Math.abs(original.width*shown.height-original.height*shown.width)>Math.max(original.width,original.height)))return false;
  // Reproduce a full-frame encoded thumbnail. Require exact bytes, never accept a crop or perceptual similarity.
  if(jpeg&&!scaled&&jpegFrameMatch(original,shown))return true;
  if((jpeg||webp)&&Math.min(w,h)>=64&&w*h<=1024*1024){
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
   const ctx=canvas.getContext('2d'),mime=jpeg?'image/jpeg':'image/webp';
   for(const quality of ['low','high','medium']){
    ctx.clearRect(0,0,w,h);ctx.imageSmoothingQuality=quality;ctx.drawImage(original,0,0,w,h);
    for(const q of [.8,.9,.92,.75,.85,.7,.6,1]){
     const blob=await new Promise(resolve=>canvas.toBlob(resolve,mime,q));
     if(blob?.size!==previewBytes.length)continue;
     const candidate=new Uint8Array(await blob.arrayBuffer());
     if(candidate.every((v,i)=>v===previewBytes[i]))return true;
    }
   }
  }
  if(scaled){
   // Accept only a pixel-exact, proportional browser resize, never a fuzzy match.
   const thumb=document.createElement('canvas');thumb.width=shown.width;thumb.height=shown.height;
   const t=thumb.getContext('2d',{willReadFrequently:true});
   t.drawImage(shown,0,0);const expected=t.getImageData(0,0,thumb.width,thumb.height).data;
   return ['low','medium','high'].some(quality=>{
    t.clearRect(0,0,thumb.width,thumb.height);t.imageSmoothingQuality=quality;
    t.drawImage(original,0,0,thumb.width,thumb.height);
    return t.getImageData(0,0,thumb.width,thumb.height).data.every((v,i)=>v===expected[i]);
   });
  }
  const canvas=document.createElement('canvas');canvas.width=original.width;canvas.height=128;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.globalCompositeOperation='copy';
  for(let y=0;y<original.height;y+=128){
   const pixels=b=>{ctx.drawImage(b,0,-y);return ctx.getImageData(0,0,canvas.width,Math.min(128,original.height-y)).data};
   const a=pixels(original),b=pixels(shown);if(!a.every((v,i)=>v===b[i]))return false;
  }
  return true;
 }catch{return false}finally{original?.close();shown?.close()}
}
function diagnose(){const h=header(),rs=rows(),s=rs.filter(selected),c=composer();return {groupName:GROUP,layout:newHeader(h)?'Zalo Web hiện tại':h?'Zalo Web cũ':'Chưa nhận diện',headerFound:!!h,exactName:exactName(h),groupEvidence:groupHeader(h),matchingRows:rs.length,selectedRows:s.length,stableIdentity:s.length===1&&!!idOf(s[0]),composerFound:!!c,composerEmpty:blank(c)&&!tray(composeArea(c)),nativeInputs:all('#chatInput textarea').length,lineTag:one('#chatInput #input_line_0')?.tagName,boxTag:one('#chatInput')?.tagName,version:'1.3.5',previewImages:previews(composeArea(c)).length,pendingTray:tray(composeArea(c)),inlineMedia:mediaIn(composeArea(c)).length,sendControls:composeArea(c)?sendControls(composeArea(c)).length:0,inputLineFound:!!one('#chatInput #input_line_0'),editableCandidates:editors(one('#chatInput')).length,visibleIdRows:all(rowSelector).length,groupIdRows:all(rowSelector).filter(n=>/^g\d+$/.test(n.getAttribute('anim-data-id'))).length,lineEditable:!!one('#chatInput #input_line_0')?.isContentEditable,openDialogs:all('dialog[open],[role="dialog"]').length}}
async function send(pair,p){await choose(pair);const c=ensureEmpty();if(!target(pair))throw Error('Nhóm đã thay đổi.');const old=new Set(outgoing(p.caption));if(ownWithCaption(p.caption).length)throw Error('Nhóm đã có tin đi cùng nội dung ngày mai. Kiểm tra thủ công, không gửi trùng.');const raw=atob(p.base64),bytes=Uint8Array.from(raw,x=>x.charCodeAt(0)),dt=new DataTransfer();dt.items.add(new File([bytes],p.filename,{type:'image/png'}));
 c.focus();if(!target(pair)||composer()!==c||!blank(c))throw Error('Nhóm hoặc ô nhập đã thay đổi.');
 c.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:dt}));
 let v=await wait(()=>preview(composer()||c),10000).catch(()=>{
  const area=one('dialog[open],[role="dialog"]')||composeArea(composer()||c);
  throw Error('Dừng sau khi dán · ảnh nhận diện '+previews(area).length+' · nút Gửi '+(area?sendControls(area).length:0)+' · khay '+(tray(area)?'có':'không')+'. Chưa bấm Gửi.');
 });const src=source(v.img);if(!await exactPreview(v.img,bytes).catch(()=>false))throw Error('Chưa xác minh ảnh · '+previewInfo+' · Không bấm gửi.');const same=preview(composer()||c);if(!target(pair)||!same||source(same.img)!==src)throw Error('Nhóm hoặc ảnh thay đổi sau khi dán. Không gửi.');v=same;
 if(v.inline){
  // Zalo may replace the composer with an inert input line after paste.
  if(!composer())await activate(pair,{img:v.img,src});
  const live=composer(), refreshed=preview(live);
  if(!target(pair)||!live||!refreshed?.inline||refreshed.input!==live||source(refreshed.img)!==src)
   throw Error('Ảnh đã dán nhưng ô nhập chưa hoạt động hoặc ảnh đã đổi. Chưa bấm Gửi.');
  v=refreshed;
 }
 if(captionValue(v.input))throw Error('Caption đã có dữ liệu; không ghi đè.');
 setCaption(v.input,p.caption);
 // Wait for the real attachment/caption and enabled Send to survive async upload and UI replacement.
 // Never accept a changed attachment, group, competing outgoing message or ambiguous preview.
 const started=Date.now();let stableAt=0,last=null,reason='Đang chờ ảnh và nút Gửi';
 const current=await wait(()=>{
  if(!target(pair)||ownWithCaption(p.caption).length)throw Error('Nhóm thay đổi hoặc đã có tin cùng nội dung');
  const live=preview(composer()||c);
  if(live&&source(live.img)!==src)throw Error('Ảnh xem trước thay đổi');
  if(live?.inline!==v.inline||!live||captionValue(live.input)!==p.caption||live.send?.disabled||live.send?.getAttribute('aria-disabled')==='true'){
   stableAt=0;last=null;reason='Chờ ảnh duy nhất, caption và nút Gửi sẵn sàng';return null;
  }
  if(!live.send&&(!live.inline||!tray(live.dlg)||composer()!==live.input||!live.input.contains(document.activeElement)||Date.now()-started<1000)){
   stableAt=0;last=null;reason='Chờ nút Gửi hoặc ô nhập nhận Enter';return null;
  }
  if(!last||last.img!==live.img||last.input!==live.input||last.send!==live.send||last.dlg!==live.dlg){last=live;stableAt=Date.now();return null}
  return Date.now()-stableAt>=300?live:null;
 },15000).catch(e=>{throw Error('Chưa bấm Gửi · '+reason+' · '+e.message+'. Không tự gửi lại.')});
 // Exactly one action. Never follow a click with Enter or retry an uncertain send.
 if(current.send){
  current.send.click();
 }else{
  const input=current.input;
  if(!current.inline||!tray(current.dlg)||composer()!==input||!input.contains(document.activeElement)||
     !target(pair)||outgoing(p.caption).length||all('dialog[open],[role="dialog"]',document).length)
   throw Error('Chưa bấm Gửi. Ô nhập chưa sẵn sàng hoặc nhóm đã thay đổi.');
  input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',keyCode:13,which:13,bubbles:true,cancelable:true,composed:true}));
 }
 await wait(()=>target(pair)&&(current.inline?!visible(current.img)&&!tray(composeArea(composer())):!current.dlg.isConnected)&&outgoing(p.caption).some(n=>!old.has(n)),12000).catch(()=>{throw Error((current.send?'Đã bấm Gửi':'Đã nhấn Enter')+(visible(current.img)?' · Ảnh vẫn trong khay. Không tự gửi lại.':' · Chưa thấy tin đi. Kiểm tra nhóm.'))});
 return {ok:true,verified:true,note:'Đã thấy tin đi kèm ảnh và caption trong đúng nhóm.'}
}
let sending=false;
chrome.runtime.onMessage.addListener((m,s,reply)=>{(async()=>{if(s.id!==chrome.runtime.id)throw Error('Nguồn không hợp lệ');if(m.op==='ping')return {ok:true,version:'1.3.5'};if(sending)throw Error('Đang gửi ảnh; không thao tác đồng thời.');if(m.op==='diagnose'){GROUP=norm(m.group)||GROUP;if(!tray(composeArea(null))&&groupHeader(header())&&rows().filter(selected).length===1)await activate(pair(GROUP));return {ok:true,diagnostic:diagnose()}}if(m.op==='pair')return {ok:true,pair:pair(m.group)};if(m.op==='preflight'){await choose(m.pair);if(m.caption&&ownWithCaption(m.caption).length)throw Error('Nhóm đã có tin đi cùng caption ngày mai; kiểm tra trực tiếp, không gửi trùng.');return {ok:true}}if(m.op==='send'){sending=true;try{return await send(m.pair,m.payload)}finally{sending=false}}throw Error('Thao tác không hợp lệ')})().then(reply,e=>reply({ok:false,error:e.message,verified:false}));return true});

globalThis[marker]=true;
})();
