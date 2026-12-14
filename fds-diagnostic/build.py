"""Build the PC diagnostic variant without changing the production package."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json
here=Path(__file__).resolve().parent
root=here.parent
files={f.name:f.read_text() for f in (root/'fds-extension').iterdir() if f.is_file()}
def patch(name,old,new):
    assert files[name].count(old)==1, old
    files[name]=files[name].replace(old,new)
manifest=json.loads(files['manifest.json'])
manifest['name']='SAGS AUTO FDS · TEST PC · Ghi lỗi'
manifest['version_name']=manifest['version']+' TEST · chưa nghiệm thu'
manifest['permissions']+=['webRequest','downloads','alarms']
manifest['content_scripts'].append(dict(matches=['https://web.sagscxr.vn/FDS/FileDoc/*'],js=['observe.js'],run_at='document_start'))
files['manifest.json']=json.dumps(manifest,ensure_ascii=False,indent=2)
files['observe.js']=(here/'observe.js').read_text().replace('sendMessage(data)','sendMessage({op:"traceDOM",data})')
files['trace.js']=(here/'trace.js').read_text()
patch('worker.js',"importScripts('targets.js');","importScripts('targets.js','trace.js');")
patch('worker.js','const putAuto=x=>chrome.storage.session.set({[AUTO_KEY]:x});',
      'const putAuto=async x=>{await chrome.storage.session.set({[AUTO_KEY]:x});void trace.state(x)};')
patch('worker.js','x={tab:t.id,ids,index:0','void trace.start(t.id);x={tab:t.id,ids,index:0')
patch('worker.js','handle(m||{},s).then',"""if(isFds(s.url)&&m?.op==='traceDOM'){void trace.push(s.tab.id,{dom:m.data});reply(true);return false}
 if(isFds(s.url)&&/^(review|prepare|claim|auto[A-Za-z]+)$/.test(m?.op||'')){
  void trace.push(s.tab.id,{op:m.op});
 }
 handle(m||{},s).then""")
# Never offer deletion during a diagnostic run, including after a stale list read.
patch('fds.js','findList(t,true)','findList(t,false)')
a=files['fds.js'].index('   if(!vacant(scope)){')
b=files['fds.js'].index('   if(!scope||!vacant(scope))',a)
files['fds.js']=files['fds.js'][:a]+files['fds.js'][b:]
patch('fds.js','await warnRegistration(t,m.row);',"""if(A.registrationWarning(t,m.row))throw targetError('Đăng bạ chưa khớp. Bản thử không cấp PDF.');""")
a=files['worker.js'].index("  if(m.op==='autoReplaceBegin'){")
b=files['worker.js'].index("  if(m.op==='autoReloadReceipt'){",a)
files['worker.js']=files['worker.js'][:a]+files['worker.js'][b:]
with ZipFile(root/'AUTO-FDS-TEST-PC.zip','w',ZIP_DEFLATED) as z:
    for name,src in sorted(files.items()):
        z.writestr(name,src)
