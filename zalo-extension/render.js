'use strict';
chrome.runtime.onMessage.addListener((m,s,reply)=>{if(m.target!=='render-v585'||s.id!==chrome.runtime.id||s.url&&s.url!==chrome.runtime.getURL('worker.js'))return false;
 (async()=>{const d=m.data;if(!d||!Array.isArray(d.rows)||!Array.isArray(d.extra)||!/^\d{4}-\d{2}-\d{2}$/.test(d.date))throw Error('Nguồn PNG không hợp lệ');
 if(d.test===true&&(d.rows.length||d.extra.length))throw Error('TEST không sử dụng dữ liệu nghiệp vụ');
 const api=window.SagsShuttleExport;let blob=await api.buildAutoPng({date:d.date,rows:api._test.normalize(d.rows,d.extra,d.date)});
 if(d.test===true){
  const image=await createImageBitmap(blob);
  try{
   const canvas=new OffscreenCanvas(image.width,image.height),ctx=canvas.getContext('2d');
   ctx.drawImage(image,0,0);const h=Math.max(80,Math.floor(image.height*.12));
   ctx.fillStyle='#a71919';ctx.fillRect(0,0,image.width,h);
   ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.floor(h*.38)+'px sans-serif';
   ctx.fillText('GỬI THỬ – KHÔNG SỬ DỤNG NGHIỆP VỤ',image.width/2,h/2,image.width*.94);
   blob=await canvas.convertToBlob({type:'image/png'});
  }finally{image.close()}
 }
 if(blob.type!=='image/png'||blob.size>10*1024*1024)throw Error('PNG không hợp lệ');const bytes=new Uint8Array(await blob.arrayBuffer());let raw='';for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384));return {ok:true,base64:btoa(raw)}
 })().then(reply,e=>reply({ok:false,error:e.message}));return true});
