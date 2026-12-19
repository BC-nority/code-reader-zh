// Replace the source model in place. Keep the user's page, relative line and local notes.
function accept(data,same=false){
 const old=pages?.[state.page],original=old?.src;
 let pin=0,offset=0,pos;
 if(same&&old&&scrollY>5){
  const row=$('#grid .line').find(el=>el.getClientRects().length&&el.getBoundingClientRect().bottom>100);
  if(row){
   pin=+row.dataset.no;offset=row.getBoundingClientRect().top;
   pos=info(original,pin,old.name)
  }
 }
 version=data;revision=data.rev;
 lang=language();lang.index(data.files);words=lang.words;
 lib=buildLibrary(data,lang.translate);pages=lib.pages;
 if(!pages[state.page]){
   const moved=original&&lib.files.find(f=>f.path===original.path||f.text===original.text);
   state.page=moved?.full.id||lib.files[0]?.full.id||'';
   state.offset=0
 }
 const p=pages[state.page];
 if(!same){
   previous='';tab=p?.member?'method':'file';$('#query').value='';closeTree();window.scrollTo(0,0)
 }
 $('#foot').hidden=$('#updated').hidden=!p;
 refreshMarks();tree(same);
 $('#projectName').textContent=source.name;
 $('#foot').textContent=source.name+'　/　'+lib.files.length+' 个文件　·　'+lib.files.reduce((n,f)=>n+f.lines.length,0).toLocaleString('zh-CN')+' 行';
 $('#updated').textContent=source.demo?'示例含人工注解':'本地规则释义';
 if(!same||!old||!p||old.id!==p.id||original.text!==p.src.text||original.path!==p.src.path){
   let line;
   if(pos&&p){
     line=locate(pos,p.src)||Math.min(p.end,Math.max(p.start,pin-old.start+p.start));
     state.offset=Math.max(0,Math.floor((line-p.start)/linesPerPage)*linesPerPage);
   }
   hidePop();render();
   if(line){
    const row=lineNodes.get(String(line))?.find(el=>el.getClientRects().length);
    if(row)window.scrollBy(0,row.getBoundingClientRect().top-offset);
   }
 }else counts();
 save();
 if(same&&old&&!p)say('原文件已移出来源。');
 if(same&&old&&p&&old.id!==p.id)say('当前片段已变动，已切换到可用源码。')
}
let pending=null;
function push(data){
 if(data.rev===revision)return;
 if(dragging||dialog.open){pending=data;return}
 pending=null;accept(data,true)
}
function applyPending(){
 if(pending&&!dragging&&!dialog.open)push(pending)
}
dialog.addEventListener('close',applyPending);
document.addEventListener('pointerup',applyPending);
document.addEventListener('pointercancel',applyPending);
function status(label,live=false){
 $('#sync').textContent=label;$('#sync').classList.toggle('live',live)
}
function statusPanel(){
 const help=source.demo?'示例供试读，点击「打开代码」换成自己的文件。':source.handles?'保持页面可见并授予读取权限后，原文件保存时会自动更新。若显示待授权，请重新选择当前来源。':'正在阅读导入时的副本。要查看更新，请重新导入或选择允许持续读取的文件。';
 const storage=source.temporary?'仅本次会话，刷新或关闭后不再保留。':'代码和阅读进度保存在当前浏览器。清除站点数据会移除记录。';
 openPanel('源码与同步','<p>'+escapeText(source.name)+' · '+escapeText($('#sync').textContent)+'</p><p>'+help+'</p><p class="muted">'+storage+'</p>'+
   '<p>中文代码根据本地词表生成，逐行解释使用文本规则。复杂语句请核对原文。</p>'+
   '<div class="flex"><b>'+lib.files.length+' 个文件 · '+lib.methods.length+' 个函数</b></div><div class="statusFiles">'+
   lib.files.slice().sort((a,b)=>b.stamp-a.stamp).slice(0,15).map(f=>'<button data-jump="'+escapeText(f.full.id)+'">'+escapeText(f.path)+'</button>').join('')+'</div>');
 $('.statusFiles').onclick=e=>{if(e.target.dataset.jump){dialog.close();go(e.target.dataset.jump)}};
}
$('#sync').onclick=statusPanel;

let currentGeneration=0,busy=false;
async function poll(){
 if(busy||!source?.handles||document.hidden)return;
 busy=true;
 const gen=currentGeneration;
 try{
   for(const handle of source.handles){
     if(await handle.queryPermission({mode:'read'})!=='granted'){
       if(gen===currentGeneration)status('待授权');
       return;
     }
   }
   const next=await fromHandles(source.handles,source.data);
   if(gen!==currentGeneration)return;
   if(next!==source.data){source.data=next;push(next);await persist(source)}
   if(gen===currentGeneration)status('实时同步',true)
 }catch(e){if(gen===currentGeneration)status('读取重试中')}
 finally{busy=false}
}
function activate(s){
 currentGeneration++;
 source=s;pending=null;hidePop();if(dialog.open)dialog.close();
 readState();
 if(!s.temporary)try{localStorage.setItem(namespace+'.active',s.id)}catch{$('#warning').hidden=false}
 accept(s.data);
 status(s.demo?'离线可读':s.handles?'检查同步':s.temporary?'仅本次':'本地副本',s.demo);
 poll();
}
const demo=demoSource(),available=new Map();
let db;
async function access(op,record){
 if(!db)throw Error('No local database');
 return new Promise((resolve,reject)=>{
   const tx=db.transaction('sources',op==='getAll'?'readonly':'readwrite');
   const store=tx.objectStore('sources');
   const req=op==='getAll'?store.getAll():store[op](record);
   tx.oncomplete=()=>resolve(req.result);tx.onerror=tx.onabort=()=>reject(tx.error)
 })
}
async function persist(s){
 available.set(s.id,s);
 if(s.temporary)return;
 try{await access('put',s)}catch{s.temporary=true;$('#warning').hidden=false}
}
function report(msg){if($('#report'))$('#report').textContent=msg;else say(msg)}
// Tie every read to the particular dialog that initiated it. A cancelled
// picker or a slow folder must not replace a later selection.
let latestImport;
function beginImport(){
 const remember=$('#remember');
 return latestImport={remember,temporary:!remember.checked};
}
function current(job){
 return job===latestImport&&dialog.open&&job.remember.isConnected;
}
async function addSource(job,name,data,handles){
 if(!current(job))return;
 if(!data.files.length)throw Error('未找到可阅读的源码文件。');
 const s={name,id:newId(),data,handles,temporary:job.temporary||!job.remember.checked};
 await persist(s);
 if(current(job)){activate(s);return}
 available.delete(s.id);
 if(!s.temporary&&db)await access('delete',s.id)
}
async function selectLocal(folder){
 const job=beginImport();
 try{
  const picker=folder?window.showDirectoryPicker:window.showOpenFilePicker;
  if(!picker){$(folder?'#localFolder':'#localFiles').click();return}
  const handles=folder?[await window.showDirectoryPicker({mode:'read'})]:await window.showOpenFilePicker({multiple:true});
  if(!current(job))return;
  report('正在读取本地源码…');
  const data=await fromHandles(handles);
  await addSource(job,handles.map(h=>h.name).join('、'),data,handles)
 }catch(e){if(current(job)&&e.name!=='AbortError')report(e.message+' 可改用导入副本。')}
}
for(const id of ['localFiles','localFolder']){
 $('#'+id).onchange=async e=>{
  const job=beginImport();
  try{
   const folder=id==='localFolder',entries=Array.from(e.target.files,file=>[file.webkitRelativePath||file.name,file]).filter(([path])=>!folder||included(path));
   if(!entries.length)return report('未找到支持的源码文件。');
   await addSource(job,entries[0][0].split('/')[0]+(!folder&&entries.length>1?' 等 '+entries.length+' 个文件':''),await readFiles(entries))
  }catch(e){if(current(job))report(e.message)}finally{e.target.value=''}
 }
}
function showSources(){
 const list=[demo,...available.values()];
 const folderHint=typeof window.showDirectoryPicker==='function'
   ?'选择 Codex 的本地项目文件夹并授权读取。顶部显示「实时同步」后，文件保存时译读会自动更新。'
   :'可以导入 Codex 的本地项目。当前浏览器仅支持文件夹静态副本，文件改动后请重新导入。';
 openPanel('打开代码',
   '<div class="flex"><button class="primary" id="selectFiles">选择文件</button><button id="selectFolder">选择文件夹</button><button id="paste">粘贴代码</button></div>'+
   '<p class="muted" id="folderHint">'+folderHint+'</p>'+
   '<div id="pasteBox" hidden><div class="flex"><input id="pasteName" aria-label="文件名" value="snippet.js" maxlength="120"></div><textarea class="paste" aria-label="代码文本" placeholder="粘贴代码，文件名后缀用于识别语言" spellcheck="false"></textarea><div class="flex"><button class="primary" id="loadPaste">开始阅读</button></div></div>'+
   '<label class="preference"><input type="checkbox" id="remember" checked>在此浏览器记住新导入的代码和阅读进度</label>'+
   '<p class="fileHelp">关闭后仅保留到本次页面关闭或刷新。支持 UTF-8，单文件 4 MB，合计 32 MB。</p>'+
   '<details><summary>导入静态副本</summary><div class="flex"><button id="copyFiles">文件副本</button><button id="copyFolder">文件夹副本</button></div></details>'+
   '<p id="report" role="status" class="feedback"></p><h3>切换来源</h3>'+
   list.map(s=>'<div class="srcRow"><button class="srcName" data-source="'+escapeText(s.id)+'" aria-current="'+(s.id===source.id)+'">'+escapeText(s.name)+'<small>'+
   (s.demo?'内置示例':s.handles?'跟随文件更新':'本地副本')+(s.temporary?' · 仅本次':'')+' · '+s.data.files.length+' 个文件</small></button>'+
   (s.demo?'':'<button data-forget="'+escapeText(s.id)+'">移除</button>')+'</div>').join(''));
 $('#selectFiles').onclick=()=>selectLocal(false);$('#selectFolder').onclick=()=>selectLocal(true);
 $('#copyFiles').onclick=()=>$('#localFiles').click();$('#copyFolder').onclick=()=>$('#localFolder').click();
 $('#paste').onclick=()=>{$('#pasteBox').hidden=false;$('.paste').focus()};
 $('#loadPaste').onclick=async()=>{
   const name=$('#pasteName').value.trim()||'snippet.js',s=$('.paste').value;
   if(!s.trim())return report('请先粘贴代码。');
   try{
     const stamp=Date.now();
     await addSource(beginImport(),name,{rev:newId(),published:stamp,files:[customFile(name,s,stamp)]})
   }catch(e){report(e.message)}
 };
 $$('.srcName').forEach(btn=>btn.onclick=async()=>{
    const target=list.find(s=>s.id===btn.dataset.source);
    if(target.handles)for(const h of target.handles){
     try{if(await h.requestPermission({mode:'read'})!=='granted')break}catch{break}
    }
    activate(target)
 });
 $$('[data-forget]').forEach(btn=>btn.onclick=async()=>{
   const id=btn.dataset.forget;
   if(!confirm('移除本地副本及这份代码的阅读记录？原文件不会改变。'))return;
   try{
     if(!available.get(id).temporary){
       if(db)await access('delete',id);
       localStorage.removeItem(namespace+'.project.'+id);
     }
     available.delete(id);
     if(source.id===id)activate(demo);
     showSources()
   }catch(e){report('无法移除记录，请检查浏览器的存储权限。')}
 });
}
$('#switch').onclick=$('#open').onclick=showSources;
async function start(){
 let id;
 try{
  id=localStorage.getItem(namespace+'.active');
  db=await new Promise((resolve,reject)=>{
    const request=indexedDB.open(namespace+'.imports',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('sources',{keyPath:'id'});
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error)
  });
  for(const s of await access('getAll'))available.set(s.id,s)
 }catch{$('#warning').hidden=false}
 activate(available.get(id)||demo);
 setInterval(poll,1400);document.addEventListener('visibilitychange',poll)
}
start();
