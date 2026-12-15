'use strict';
const crypto=require('node:crypto'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const base='https://sagsdieuhanh-lgtm.github.io/MANAGERONDUTY-CXR/';
async function get(name){const url=new URL(name,base);url.searchParams.set('_verify',Date.now()+'-'+process.env.GITHUB_RUN_ID);const r=await fetch(url,{cache:'no-store',headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error(name+' HTTP '+r.status);return Buffer.from(await r.arrayBuffer())}
async function verify(){
 const m=JSON.parse((await get('version.json')).toString());const expected=fs.readFileSync('index.html','utf8').match(/const APP_VERSION='(V\d+\.\d+(?:\.\d+)?)';/)?.[1],ext=JSON.parse(fs.readFileSync('fds-extension/manifest.json','utf8')).version;
 if(m.commit!==process.env.GITHUB_SHA||m.version!==expected||m.fdsVersion!==ext||m.fdsZip!=='SAGS-FDS-UPLOAD-V'+ext+'.zip')throw Error('Pages still serves another build/version');
 const html=(await get('index.html')).toString();if(!html.includes('name="manager-build-sha" content="'+m.commit+'"')||!html.includes("const APP_VERSION='"+expected+"';"))throw Error('Live HTML does not match release');
 const zip=await get(m.fdsZip),hash=crypto.createHash('sha256').update(zip).digest('hex');if(hash!==m.fdsSha256)throw Error('Published ZIP checksum mismatch');
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'fds-live-'));try{const file=path.join(tmp,'fds.zip');fs.writeFileSync(file,zip);if(JSON.parse(execFileSync('unzip',['-p',file,'manifest.json'],{encoding:'utf8'})).version!==ext)throw Error('Live ZIP manifest version mismatch')}finally{fs.rmSync(tmp,{recursive:true,force:true})}
 const legacy=await get('SAGS-FDS-UPLOAD.zip');if(crypto.createHash('sha256').update(legacy).digest('hex')!==hash)throw Error('Legacy ZIP alias still stale');
 if(html.includes('night-report-engine.js?v=')){for(const name of ['night-report-engine.js','night-report.js','night-report.css','forms/night-report-template.docx']){const live=await get(name),local=fs.readFileSync(name);if(!live.equals(local))throw Error('Published night report asset mismatch: '+name)}console.log('VERIFIED LIVE: BÁO CÁO ĐÊM assets and exact DOCX template checksum')}
 const msg='VERIFIED LIVE: '+m.version+' · FDS '+ext+' · Build #'+m.runNumber+' · '+m.commit;console.log(msg);if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'## '+msg+'\n\n'+base+'release.html\n')
}
(async()=>{let last;for(let i=0;i<8;i++){try{await verify();return}catch(e){last=e;console.log('Verification attempt '+(i+1)+': '+e.message);if(i<7)await new Promise(r=>setTimeout(r,10000))}}throw last})().catch(e=>{console.error(e);process.exitCode=1});