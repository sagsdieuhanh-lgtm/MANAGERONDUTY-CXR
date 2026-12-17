'use strict';
chrome.runtime.onMessage.addListener((m,s,reply)=>{if(m.target!=='render-v585'||s.id!==chrome.runtime.id||s.url&&s.url!==chrome.runtime.getURL('worker.js'))return false;
 (async()=>{const d=m.data;if(!d||!Array.isArray(d.rows)||!Array.isArray(d.extra)||!/^\d{4}-\d{2}-\d{2}$/.test(d.date))throw Error('Nguồn PNG không hợp lệ');
 const api=window.SagsShuttleExport,blob=await api.buildAutoPng({date:d.date,rows:api._test.normalize(d.rows,d.extra,d.date)});if(blob.type!=='image/png'||blob.size>10*1024*1024)throw Error('PNG không hợp lệ');const bytes=new Uint8Array(await blob.arrayBuffer());let raw='';for(let i=0;i<bytes.length;i+=16384)raw+=String.fromCharCode(...bytes.subarray(i,i+16384));return {ok:true,base64:btoa(raw)}
 })().then(reply,e=>reply({ok:false,error:e.message}));return true});
