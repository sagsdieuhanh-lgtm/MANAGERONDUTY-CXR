'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
function build(dir,env=process.env){
 const p=x=>path.join(dir,x), html=fs.readFileSync(p('index.html'),'utf8'),version=html.match(/const APP_VERSION='(V\d+\.\d+(?:\.\d+)?)';/)?.[1];
 const commit=env.GITHUB_SHA,runId=env.GITHUB_RUN_ID,runNumber=env.GITHUB_RUN_NUMBER;if(!version||!/^[0-9a-f]{40}$/.test(commit||'')||!/^\d+$/.test(runId||'')||!/^\d+$/.test(runNumber||''))throw Error('Missing release metadata');
 const zip=p('SAGS-FDS-UPLOAD.zip'), manifest=JSON.parse(execFileSync('unzip',['-p',zip,'manifest.json'],{encoding:'utf8'})),fdsVersion=manifest.version;if(!/^\d+\.\d+\.\d+$/.test(fdsVersion))throw Error('Invalid packaged FDS version');
 const fdsZip='SAGS-FDS-UPLOAD-V'+fdsVersion+'.zip';fs.copyFileSync(zip,p(fdsZip));
 const m={version,commit,runId,runNumber,builtAt:new Date().toISOString(),fdsVersion,fdsZip,fdsSha256:crypto.createHash('sha256').update(fs.readFileSync(zip)).digest('hex')};
 if(!html.includes('</head>'))throw Error('No head in staged index');
 fs.writeFileSync(p('index.html'),html.replace('</head>','<meta name="manager-build-sha" content="'+commit+'"><meta name="manager-build-number" content="'+runNumber+'"></head>'));fs.writeFileSync(p('version.json'),JSON.stringify(m,null,2)+'\n');
 fs.writeFileSync(p('release.html'),'<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BẢN PHÁT HÀNH '+version+'</title><style>body{font:16px/1.6 system-ui;max-width:650px;margin:40px auto;padding:0 18px;color:#173047}a{color:#075768}code{overflow-wrap:anywhere}</style><h1>BÁO CÁO MANAGER · '+version+'</h1><p>Đây là bản phát hành đang được phục vụ trên GitHub Pages.</p><p>Build #'+runNumber+' · Commit <code>'+commit.slice(0,12)+'</code></p><p>Thời điểm tạo bản (UTC): '+m.builtAt+'</p><p>Tiện ích FDS V'+fdsVersion+' · <a download href="'+fdsZip+'">TẢI ZIP ĐÚNG PHIÊN BẢN</a></p><p>SHA-256 ZIP: <code>'+m.fdsSha256+'</code></p><p><a href="./">MỞ MANAGER</a> · <a href="https://github.com/sagsdieuhanh-lgtm/MANAGERONDUTY-CXR/actions/runs/'+runId+'">KIỂM TRA BUILD</a> · <a href="version.json">Metadata</a></p></html>');
 console.log('Staged release '+version+' / FDS '+fdsVersion+' / '+commit);return m
}
if(require.main===module)build(process.argv[2]||'_site');module.exports={build};