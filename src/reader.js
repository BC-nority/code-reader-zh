const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const escapeText=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icons={tick:"M5 12l4 4L19 6",book:"M6 4h12v17l-6-4-6 4z",done:"M2 12l5 5L18 6M12 16l2 2 8-9",copy:"M9 9h11v11H9zM15 5V3H3v12h2"};
const svg=id=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[id]+'"/></svg>';

const namespace='code-reader-zh.v1';
let key,source,lib,pages,state,lang,words,marks,version,revision='',tab='file',previous='';
const narrow=()=>innerWidth<=1160;
const linesPerPage=240;
function readState(){
 key=namespace+'.project.'+source.id;
 state={known:[],page:'',offset:0,picks:[],notes:{},groups:[],anchors:{}};
 try{
   const old=source.temporary?source.session:JSON.parse(localStorage.getItem(key)||'null');
   if(old&&Array.isArray(old.known)&&Array.isArray(old.picks)&&Array.isArray(old.groups))Object.assign(state,old);
 }catch{$('#warning').hidden=false}
}
function save(){
 if(source.temporary){source.session=state;return}
 try{localStorage.setItem(key,JSON.stringify(state))}catch{$('#warning').hidden=false}
}
let timer;
function say(msg){$('#msg').textContent=msg;$('#msg').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('#msg').hidden=true,2000)}

function showWord(w,mix,languageName){
 const isComment=w.startsWith('/*')||(['Python','GDScript'].includes(languageName)?w.startsWith('#'):w.startsWith('//'));
 if(isComment||!Object.hasOwn(words,w)){
   const cls=isComment?'comment':/^(\d|\.\d)/.test(w)?'num':/^[$@]?["'`]/.test(w)?'literal':'';
   return cls?'<span class="'+cls+'">'+escapeText(w)+'</span>':escapeText(w)
 }
 const keep=mix&&state.known.includes(w);
 return '<span data-word="'+escapeText(w)+'" class="'+lang.kind(w)+(keep?' learned':'')+'">'+escapeText(mix&&!keep?words[w]:w)+'</span>'
}
const code=(s,mix,languageName)=>lang.split(s,languageName).map(w=>showWord(w,mix,languageName)).join('');
const fmtTime=stamp=>stamp?new Date(stamp).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}):'';
function info(f,n,name){
 return {name:name||f.file,loc:f.file+' L'+n,src:f.lines[n-1]?.trim()||'',note:lang.describe(f,n)[1],path:f.path,n,member:f.at.get(n)?.name||''}
}
function locate(anchor,f){
 if(!f)return 0;
 const same=n=>f.lines[n-1]?.trim()===anchor.src&&(!anchor.member||f.at.get(n)?.name===anchor.member);
 if(same(anchor.n))return anchor.n;
 let nearest=0;
 for(let n=1;n<=f.lines.length;n++)if(same(n)&&(!nearest||Math.abs(n-anchor.n)<Math.abs(nearest-anchor.n)))nearest=n;
 return nearest
}
function lineInfo(id){
 const a=state.anchors[id];
 if(!a)return {name:'旧书签',loc:id,src:'',note:'这段原文已不在当前索引内。'};
 const f=lib.files.find(f=>f.path===a.path),n=locate(a,f);
 return n?info(f,n,a.name):{...a,loc:a.loc+' · 旧版摘录'}
}
function refreshMarks(){
 marks=new Map();
 for(const id of new Set([...state.picks,...Object.keys(state.notes),...state.groups.flatMap(g=>g.ids)])){
  const a=state.anchors[id];if(!a)continue;
  const f=lib.files.find(v=>v.path===a.path),n=locate(a,f);
  if(n)marks.set(a.path+':'+n,id)
 }
}
function itemID(p,n){
 const known=marks.get(p.src.path+':'+n);if(known)return known;
 const id=p.src.full.id+'-'+n;
 return Object.hasOwn(state.anchors,id)?id+'@'+version.published:id
}
function counts(){
 $('#known').innerHTML=svg('done')+'已掌握 <span class="count">'+state.known.length+'</span>';
 $('#saved').innerHTML=svg('book')+'收藏 <span class="count">'+state.picks.length+'</span>';
 $$('[data-mark]').forEach(b=>{const on=state.picks.includes(b.dataset.mark);b.setAttribute('aria-pressed',on);b.title=on?'取消收藏':'收藏此行';b.setAttribute('aria-label',b.title+' 第 '+b.dataset.no+' 行')})
}

function closeTree(){document.body.classList.remove('drawer')}
function openTree(){
 document.body.classList.remove('hideRail');
 if(narrow())document.body.classList.add('drawer');
}
$('#menu').onclick=()=>{if(narrow()){openTree();$('#query').focus()}else document.body.classList.toggle('hideRail')};
$('#railClose').onclick=$('#scrim').onclick=closeTree;
window.addEventListener('resize',()=>{if(!narrow())closeTree()});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')closeTree();
 if(!dialog.open&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openTree();$('#query').select()}
});
function item(p,title=p.name,desc='',n=0){
 return '<button class="item '+(p===p.src.full?'fileitem':'')+'" data-page="'+escapeText(p.id)+'" data-line="'+n+'" aria-current="'+(p.id===state.page&&!n)+'" title="'+escapeText(p.src.path+' · '+(n||p.start))+'">'+escapeText(title)+(desc?'<small>'+escapeText(desc)+'</small>':'')+'</button>'
}
function results(query){
 const matches=[],q=query.toLowerCase(),has=s=>s.toLowerCase().includes(q);
 for(const f of lib.files)if(has(f.path)||has(f.full.name))matches.push(item(f.full,f.full.name,f.path));
 for(const p of lib.methods)if(has(p.name+' '+p.member.name))matches.push(item(p,p.member.name,p.file+' · '+p.start));
 let hits=0;
 for(const f of lib.files){
  if(!f.lower)f.lower=f.lines.map(s=>s.toLowerCase());
  const chinese=/[\u4e00-\u9fff]/.test(q);
  if(chinese&&!f.chinese)f.chinese=f.lines.map(s=>s.replace(/[A-Za-z_]\w*/g,w=>words[w]||w).toLowerCase());
  for(let i=0;i<f.lower.length;i++)if(f.lower[i].includes(q)||(chinese&&f.chinese[i].includes(q))){
    hits++;
    if(hits<=150)matches.push(item(f.full,f.lines[i].trim().slice(0,86),f.file+' · '+(i+1),i+1))
  }
 }
 return '<div class="summary">'+(matches.length?matches.length-Math.min(hits,150)+' 个条目 · '+hits+' 行匹配'+(hits>150?'（列出前 150 行）':''):'没有匹配项')+'</div>'+matches.join('')
}
function tree(keep=false){
 const rail=$('#tree'),top=rail.scrollTop,q=$('#query').value.trim();
 $('#scope').textContent=lib.files.length+' 个文件';
 const opts=[['file','按文件'],['method','按函数']];
 $('#tabs').innerHTML=opts.map(([id,name])=>'<button data-tab="'+id+'" aria-pressed="'+(tab===id)+'">'+name+'</button>').join('');
 if(q)rail.innerHTML=results(q);
 else if(tab==='file')rail.innerHTML=lib.files.map(f=>{
   const suffix=ext(f.file);
   const badge={js:'JS',py:'PY',cs:'C#',ts:'TS'}[suffix]||suffix.slice(0,3).toUpperCase();
   const label=f.label||f.file;
   const desc=f.label?f.file:f.path.includes('/')?f.path.slice(0,f.path.lastIndexOf('/')):f.lang;
   return '<button class="item fileitem" data-page="'+escapeText(f.full.id)+'" aria-current="'+(pages[state.page]?.src===f)+'" title="'+escapeText(f.path)+'"><b class="'+escapeText(suffix)+'">'+escapeText(badge)+'</b><span>'+escapeText(label)+'<small>'+escapeText(desc)+'</small></span></button>';
 }).join('')||'<p class="muted">目录中暂无可读文件。</p>';
 else rail.innerHTML=lib.methods.map(p=>item(p,p.name===p.member.name?p.name:p.name+' · '+p.member.name,p.file+' · '+p.start)).join('')||'<div class="summary">没有识别到函数，可按文件浏览。</div>';
 if(keep)rail.scrollTop=top;
 else{
   rail.scrollTop=0;
   const sel=rail.querySelector('[aria-current=true]');
   if(sel&&sel.getBoundingClientRect().bottom>rail.getBoundingClientRect().bottom)rail.scrollTop=sel.getBoundingClientRect().top-rail.getBoundingClientRect().top-85
 }
}
$('#tabs').onclick=e=>{if(e.target.dataset.tab){tab=e.target.dataset.tab;$('#query').value='';tree()}};
$('#query').oninput=()=>tree();
$('#query').onkeydown=e=>{if(e.key==='Enter')$('#tree .item')?.click()};
$('#tree').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.page)go(b.dataset.page,Number(b.dataset.line)||0)
};
const grid=$('#grid');
let wordNodes=new Map(),lineNodes=new Map(),hotLines=[];
function indexNodes(selector,attribute){
 const groups=new Map();
 for(const el of grid.querySelectorAll(selector)){
  const key=el.getAttribute(attribute);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(el)
 }
 return groups
}
// Rebuild only when the displayed source changes, never on a pointer move.
function setGrid(html){
 grid.innerHTML=html;hotLines=[];
 wordNodes=indexNodes('[data-word]','data-word');
 lineNodes=indexNodes('.line','data-no');
 counts()
}
function jump(n){
 const lines=lineNodes.get(String(n));
 if(!lines)return;
 lines.find(el=>el.getClientRects().length)?.scrollIntoView({block:'start'});
 lines.forEach(el=>el.classList.add('dest'))
}
function go(id,n=0){
 const p=pages[id];if(!p)return;
 const old=pages[state.page];
 if(old&&old.src===p.src&&p===p.src.full&&old!==p)previous=old.id;
 else if(p!==p.src.full||old?.src!==p.src)previous='';
 state.page=id;
 state.offset=n?Math.max(0,Math.floor((n-p.start)/linesPerPage)*linesPerPage):0;
 if($('#query').value&&p===p.src.full)tab='file';
 $('#query').value='';
 closeTree();hidePop();save();tree();render();
 window.scrollTo(0,0);if(n)jump(n)
}
$('#whole').onclick=()=>{
 const p=pages[state.page];if(p!==p.src.full)go(p.src.full.id,p.start);else if(pages[previous])go(previous)
};
$('#symbols').onchange=e=>go(e.target.value);
function turnPage(delta){
 const p=pages[state.page];
 const offset=state.offset+delta*linesPerPage;
 if(!p||offset<0||offset>=p.lines.length)return;
 state.offset=offset;hidePop();render();save();window.scrollTo(0,0)
}
$('#prevPage').onclick=()=>turnPage(-1);
$('#nextPage').onclick=()=>turnPage(1);
$('#modes').onclick=e=>{
 const mode=e.target.dataset.mode;
 if(!mode)return;
 const visible=$$('#grid .line').find(el=>el.getClientRects().length&&el.getBoundingClientRect().bottom>100);
 const scroll=scrollY>100,top=visible?.getBoundingClientRect().top;
 hidePop();grid.dataset.mode=mode;
 for(const b of $$('#modes button'))b.setAttribute('aria-pressed',b.dataset.mode===mode);
 if(scroll&&visible){
   const row=lineNodes.get(visible.dataset.no).find(el=>el.getClientRects().length);
   if(row)window.scrollBy(0,row.getBoundingClientRect().top-top);
 }
};
$('#copyCode').onclick=async()=>{
 const p=pages[state.page],value=p===p.src.full?p.src.text:p.lines.join('\n');
 try{await navigator.clipboard.writeText(value);say('已复制原文')}
 catch{
   openPanel('复制原文','<textarea class="paste" aria-label="代码原文" readonly></textarea>');
   const field=$('#body textarea');field.value=value;field.select();
 }
};
function render(){
 const p=pages[state.page];
 $('#barActions').hidden=$('.source').hidden=$('#modes').hidden=!p;
 $('#pager').hidden=!p||p.lines.length<=linesPerPage;
 if(!p){
  $('#topic').textContent=source.name;
  setGrid('<div class="empty"><div><h2>未找到可读文件</h2><button class="primary" id="choose">打开代码</button></div></div>');
  $('#choose').onclick=showSources;return
 }
 const f=p.src,offset=state.offset=Math.max(0,Math.min(state.offset||0,Math.floor((p.lines.length-1)/linesPerPage)*linesPerPage));
 $('#topic').textContent=p.name;
 $('#file').textContent=p.name===f.file?'':f.file;
 $('#file').title=f.path;$('#lang').textContent=f.lang;
 $('#range').textContent='第 '+(p.start+offset)+'–'+Math.min(p.end,p.start+offset+linesPerPage-1)+' 行';
 $('#pageNo').textContent=(1+Math.floor(offset/linesPerPage))+' / '+Math.ceil(p.lines.length/linesPerPage);
 $('#prevPage').disabled=offset===0;$('#nextPage').disabled=offset+linesPerPage>=p.lines.length;
 $('#stamp').textContent=f.stamp?'本地更新 '+fmtTime(f.stamp):'';
 const methods=lib.methods.filter(a=>a.src===f);
 $('#symbols').hidden=!methods.length;
 $('#symbols').innerHTML='<option value="" disabled selected>跳到函数</option>'+methods.map(a=>'<option value="'+escapeText(a.id)+'">'+a.start+' · '+escapeText(a.member.name)+'</option>').join('');
 $('#whole').hidden=p===f.full&&!pages[previous];
 $('#whole').textContent=p===f.full?'返回片段':'查看全文';
 const indent=Math.min(24,...p.lines.filter(s=>s.trim()).slice(0,300).map(s=>s.search(/\S/)));
 let html='';
 {
   const data=p.lines.slice(offset,offset+linesPerPage).map((s,i)=>{
    const n=p.start+offset+i;
    return {s,n,text:s.trim(),note:lang.describe(f,n)}
   });
   html+='<div class="sheet" style="--rows:'+(data.length+1)+'">';
   html+=[['original','原始代码'],['mixed','中文代码'],['explain','逐行解释']].map(([type,label],j)=>{
    let out='<section class="pane '+type+'"><div class="title"><b>0'+(j+1)+'</b><h2>'+label+'</h2></div>';
    for(const {s,n,text,note:[short,note]} of data){
      out+='<div class="line '+(!text?'blank':!short?'edge':'')+'" data-no="'+n+'">';
      if(text&&j===2){
       out+='<div class="desc">'+(short?'<code>'+code(short,false,f.lang)+'</code>':'')+escapeText(note)+'</div><button class="mark" data-no="'+n+'" data-mark="'+escapeText(itemID(p,n))+'">'+svg('book')+'</button>';
      }else if(text){
       const depth=Math.max(0,(s.search(/\S/)-indent)/2);
       out+='<div class="code" style="--indent:'+depth+'">'+code(text,j===1,f.lang)+'</div>'
      }
      out+='</div>'
    }
    return out+'</section>'
   }).join('')+'</div>';
 }
 setGrid(html)
}
function updateMixed(w){
 const on=state.known.includes(w);
 for(const el of wordNodes.get(w)||[]){
  if(!el.closest('.mixed'))continue;
  el.classList.toggle('learned',on);el.textContent=on?w:words[w]
 }
 counts()
}
function toggle(w){
 const i=state.known.indexOf(w);
 if(i<0)state.known.push(w);else state.known.splice(i,1);
 save();updateMixed(w)
}
function entry(w,definition){
 const on=state.known.includes(w),action=(on?'恢复中文':'标为已掌握')+' '+w;
 return '<div class="translation"><code>'+escapeText(w)+'</code><span class="muted">→</span><strong>'+escapeText(typeof definition==='string'?definition:words[w])+'</strong><button class="tick" aria-label="'+escapeText(action)+'" title="'+escapeText(action)+'" aria-pressed="'+on+'" data-toggle="'+escapeText(w)+'">'+svg('tick')+'</button></div>'
}
const pop=$('#popup'),dialog=$('dialog');
let active=[],anchor,dragging=false,phrase='',glosses=new Map();
let hoverOwner=null,hoverCandidate=null,hoverTimer,leaveTimer,hoverX,hoverY;
const firstHoverMs=28,switchHoverMs=8,crossingMs=110;
function cancelHoverTimers(){
 clearTimeout(hoverTimer);clearTimeout(leaveTimer);hoverCandidate=null;leaveTimer=null
}
function markMatches(on){
 if(active.length===1)for(const el of wordNodes.get(active[0])||[])el.classList.toggle('match',on)
}
function hidePop(){
 cancelHoverTimers();hoverOwner=null;pop.hidden=true;markMatches(false);active=[]
}
function drawPop(){
 if(!active.length)return;
 pop.innerHTML=(phrase?'<div class="phrase">'+escapeText(phrase)+'</div>':'')+active.map(w=>entry(w,glosses.get(w))).join('');
 pop.hidden=false;
 const w=pop.offsetWidth,h=pop.offsetHeight;
 const left=hoverOwner?anchor.left+(anchor.width-w)/2:anchor.left-8;
 pop.style.left=Math.max(6,Math.min(innerWidth-w-6,left))+'px';
 const above=anchor.top-h-6;
 const top=above>=6&&(hoverOwner||anchor.bottom+h+12>innerHeight)?above:anchor.bottom+6;
 pop.style.top=Math.max(6,Math.min(innerHeight-h-6,top))+'px'
}
function lookup(nodes,rect,text='',owner=null){
 hidePop();hoverOwner=owner;glosses=new Map(nodes.map(el=>[el.dataset.word,words[el.dataset.word]]));active=[...glosses.keys()];phrase=text;anchor=rect;
 markMatches(true);
 drawPop()
}
// A deliberate click or selection owns the popup until dismissed. Only mouse previews expire.
function dismissHover(){
 cancelHoverTimers();if(hoverOwner)hidePop()
}
// A diagonal move to the checkmark can clip the word next to the current one.
function headingToTick(x,y){
 if(y===hoverY||x===hoverX)return false;
 const tick=pop.querySelector('.tick').getBoundingClientRect();
 const progress=(x-hoverX)/(tick.left+tick.width/2-hoverX);
 if(!(progress>0&&progress<1))return false;
 const rise=tick.top+tick.height/2-hoverY;
 return (y-hoverY)*rise>0&&Math.abs(y-hoverY-progress*rise)<5+progress*tick.height/2
}
document.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||e.buttons||dragging||dialog.open||(!pop.hidden&&!hoverOwner))return;
 if(pop.contains(e.target)){cancelHoverTimers();return}
 const el=e.target.closest('#grid [data-word]');
 const x=e.clientX,y=e.clientY;
 if(el&&el===hoverOwner){hoverX=x;hoverY=y}
 if(el===hoverCandidate&&(el||!hoverOwner||leaveTimer))return;
 cancelHoverTimers();
 if(el===hoverOwner)return;
 // Give the pointer time to cross the gap between a word and its checkmark.
 if(hoverOwner)leaveTimer=setTimeout(hidePop,300);
 if(!el||!getSelection().isCollapsed)return;
 hoverCandidate=el;
 const delay=!hoverOwner?firstHoverMs:headingToTick(x,y)?crossingMs:switchHoverMs;
 hoverTimer=setTimeout(()=>{
  if(!el.isConnected||!el.matches(':hover')||dragging||dialog.open||!getSelection().isCollapsed)return;
  const line=[...el.getClientRects()].find(r=>r.top<=y&&y<=r.bottom);
  hoverX=x;hoverY=y;
  lookup([el],line||el.getBoundingClientRect(),'',el)
 },delay)
});
document.documentElement.addEventListener('pointerleave',dismissHover);
window.addEventListener('blur',dismissHover);
function readSelection(){
 const sel=getSelection();if(!sel.rangeCount||sel.isCollapsed||dialog.open)return;
 const r=sel.getRangeAt(0),pane=r.startContainer.parentElement?.closest('.pane');
 if(!pane||!pane.contains(r.endContainer))return;
 const nodes=[...pane.querySelectorAll('[data-word]')].filter(el=>r.intersectsNode(el)&&
 !(r.startContainer===el.firstChild&&r.startOffset===el.textContent.length)&&!(r.endContainer===el.firstChild&&!r.endOffset));
 if(!nodes.length){hidePop();return}
 let text='';
 if(nodes.length>1||r.toString().trim().length>nodes[0].textContent.length){
 const frag=r.cloneContents();
 frag.querySelectorAll('[data-word]').forEach(el=>el.textContent=words[el.dataset.word]);
 frag.querySelectorAll('.code,.desc').forEach(el=>el.append('\n'));
 text=frag.textContent.trim();
 }
 lookup(nodes,r.getBoundingClientRect(),text)
}
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('#popup,dialog'))hidePop();
 dragging=!!e.target.closest('#grid');document.body.classList.toggle('dragging',dragging)
});
document.addEventListener('selectionchange',()=>{if(dragging||(!dialog.open&&getSelection().anchorNode?.parentElement?.closest('#grid')))readSelection()});
function finishDrag(){if(dragging)readSelection();dragging=false;document.body.classList.remove('dragging')}
document.addEventListener('pointerup',finishDrag);
document.addEventListener('pointercancel',finishDrag);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){hidePop();getSelection().removeAllRanges()}});
window.addEventListener('resize',hidePop);window.addEventListener('scroll',hidePop);
function highlightLines(lines){
 if(lines===hotLines)return;
 for(const el of hotLines)el.classList.remove('hot');
 hotLines=lines;
 for(const el of hotLines)el.classList.add('hot')
}
grid.addEventListener('pointerover',e=>{
 const row=e.target.closest('.line');
 if(row)highlightLines(lineNodes.get(row.dataset.no))
});
grid.addEventListener('pointerleave',()=>highlightLines([]));
grid.addEventListener('click',e=>{
 const el=e.target.closest('[data-word]'),mark=e.target.closest('[data-mark]');
 if(el&&getSelection().isCollapsed)lookup([el],el.getBoundingClientRect());
 if(mark){const p=pages[state.page],id=mark.dataset.mark;state.anchors[id]=info(p.src,+mark.dataset.no,p.name);pick(id)}
});
pop.addEventListener('mousedown',e=>e.preventDefault());
pop.addEventListener('click',e=>{
 const btn=e.target.closest('[data-toggle]');if(!btn)return;
 const w=btn.dataset.toggle;
 getSelection().removeAllRanges();toggle(w);
 if(active.length>1)drawPop();
 else{hidePop();say(w+(state.known.includes(w)?' 已掌握，保留原文':' 已恢复中文'))}
});

function openPanel(name,body){
 hidePop();$('dialog h2').textContent=name;$('#body').innerHTML=body;dialog.showModal()
}
$('#close').onclick=()=>dialog.close();
dialog.onclick=e=>{
 if(e.target!==dialog)return;
 const b=dialog.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()
};
function exportFile(name,obj){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1200)
}
$('#known').onclick=()=>{
 openPanel('调整中文代码','<p class="muted">勾选后，所有片段的第二栏都保留该词原文。再次点击恢复中文。</p><div class="flex"><input id="keyword" aria-label="搜索词表" type="search" placeholder="搜索英文、中文或符号"><button id="filter">只看已掌握</button><button id="export">导出词表</button></div><div class="list"></div>');
 let only=false;
 function fill(){
 const term=$('#keyword').value.trim().toLowerCase();
 const filtered=Object.keys(words).filter(w=>(!only||state.known.includes(w))&&(w.toLowerCase().includes(term)||words[w].includes(term)));$('.list').innerHTML=filtered.slice(0,250).map(entry).join('')||'<p>没有匹配的词。</p>';if(filtered.length>250)$('.list').insertAdjacentHTML('beforeend','<p class="muted">显示前 250 条，可搜索全部 '+filtered.length+' 个词。</p>')
 }
 $('#keyword').oninput=fill;$('#filter').onclick=()=>{only=!only;$('#filter').textContent=only?'显示全部':'只看已掌握';fill()};
 $('#export').onclick=()=>exportFile('已掌握词表.json',state.known.map(w=>[w,words[w]]));
 $('.list').onclick=e=>{const b=e.target.closest('[data-toggle]');if(b){toggle(b.dataset.toggle);fill()}};
 fill()
};
function pick(id){const i=state.picks.indexOf(id);if(i===-1)state.picks.push(id);else state.picks.splice(i,1);refreshMarks();save();counts()}
function savedPanel(){
 openPanel('收藏的代码行','<div class="flex"><input type="search" aria-label="筛选收藏" id="find" placeholder="筛选代码、解释或备注"><button id="copy">'+svg('copy')+'复制清单</button></div><div id="copyInfo" class="muted"></div><div id="compare"></div><div class="flex"><input id="groupName" aria-label="分组名称" placeholder="分组名称" maxlength="50"><button id="group"></button></div><div class="muted" id="groupMsg"></div><div id="groups"></div>');
 const visible=()=>state.picks.filter(id=>[...Object.values(lineInfo(id)),state.notes[id]||''].join(' ').toLowerCase().includes($('#find').value.trim().toLowerCase()));
 function fill(){
 const ids=visible();$('#group').textContent='保存分组（'+ids.length+'）';$('#group').disabled=$('#copy').disabled=!ids.length;
 $('#compare').innerHTML=ids.map(id=>{
 const a=lineInfo(id);
 return '<div class="row"><div class="flex muted"><button data-locate="'+escapeText(id)+'">'+escapeText(a.name+' · '+a.loc)+'</button>'+'<button class="end" data-remove="'+escapeText(id)+'">取消收藏</button></div><code>'+escapeText(a.src)+'</code><p>'+escapeText(a.note)+'</p><input aria-label="添加备注" data-note="'+escapeText(id)+'" placeholder="添加备注" value="'+escapeText(state.notes[id]||'')+'"></div>'
 }).join('')||'<p class="muted">'+(state.picks.length?'没有匹配的代码行。':'点第三栏右侧的书签，收藏要对比的代码行。')+'</p>';
 $('#groups').innerHTML=state.groups.map((g,i)=>'<div class="flex row">'+escapeText(g.name)+'<button class="end" data-load="'+i+'">载入</button></div>').join('')
 }
 $('#find').oninput=fill;
 $('#compare').oninput=e=>{if(e.target.dataset.note){state.notes[e.target.dataset.note]=e.target.value;save()}};
 $('#compare').onclick=e=>{
   const id=e.target.dataset.locate;
   if(id){
    const a=state.anchors[id],file=lib.files.find(f=>f.path===a?.path),n=a&&locate(a,file);
    if(!n){$('#copyInfo').textContent='找不到原行，已保留收藏时的摘录。';return}
    dialog.close();go(file.full.id,n);return;
   }
   if(e.target.dataset.remove){pick(e.target.dataset.remove);fill()}};
 $('#group').onclick=()=>{
 const name=$('#groupName').value.trim(),ids=visible();
 if(!name||state.groups.some(g=>g.name===name)){$('#groupMsg').textContent='请填写未使用的组名。';return}
 state.groups.push({name,ids,notes:Object.fromEntries(ids.map(id=>[id,state.notes[id]||'']))});save();$('#groupName').value='';$('#groupMsg').textContent='已保存 '+name;fill()
 };
 $('#groups').onclick=e=>{
 const g=state.groups[e.target.dataset.load];if(!g)return;
 state.picks=g.ids.slice();Object.assign(state.notes,g.notes);$('#find').value='';refreshMarks();save();counts();fill();$('#groupMsg').textContent='已载入 '+g.name
 };
 $('#copy').onclick=async()=>{
 const value=visible().map(id=>{const a=lineInfo(id);return '['+id+'] '+a.name+' · '+a.loc+'\n'+a.src+'\n'+a.note+'\n备注　'+(state.notes[id]||'')}).join('\n\n');
 try{await navigator.clipboard.writeText(value);$('#copyInfo').textContent='清单已复制。'}catch{
 $('#copyInfo').innerHTML='剪贴板受限，请手动复制下方清单。<textarea readonly></textarea>';const box=$('#copyInfo textarea');box.value=value;box.select()
 }
 };
 fill()
}

$('#saved').onclick=savedPanel;


$('#license').onclick=()=>openPanel('译读 · 非商业许可',
 '<p>本工具采用 PolyForm Noncommercial License 1.0.0，允许为非商业目的使用、修改和分享。超出许可范围的用途需另行授权。</p>'+
 '<p>分享时请附上许可条款或下方网址，并保留下列声明。该许可不改变你所导入代码的权利归属。</p>'+
 '<p lang="en">Required Notice: Code Reader ZH (译读) · PolyForm Noncommercial License 1.0.0</p>'+
 '<a href="https://polyformproject.org/licenses/noncommercial/1.0.0" target="_blank" rel="noopener noreferrer">https://polyformproject.org/licenses/noncommercial/1.0.0</a>');
$('#help').onclick=()=>openPanel('使用帮助',
 '<h3>对照阅读</h3><p>移动鼠标查看词义。点击单词或框选同一栏中的一段文字可固定译文，按 Esc 收起。手机上点按单词查词，用顶部标签切换三栏。</p>'+
 '<h3>学会一个词</h3><p>点击绿色对号，中文栏会保留这个词的原文。在「已掌握」中可以恢复中文或导出词表。</p>'+
 '<h3>查找和收藏</h3><p>按 Ctrl / ⌘ + K 搜索文件、函数和代码。点击第三栏的书签，随后在「收藏」里记笔记、分组或回到原行。</p>'+
 '<h3>跟读自己的 Codex 项目</h3><p>点「打开代码 → 选择文件夹」，选中 Codex 正在修改的本地目录。显示「实时同步」后，保持页面可见即可跟读已保存的改动。粘贴的代码和静态副本不会自动更新。</p>'+
 '<p>有疑问时，在「收藏」中写下备注并复制清单，检查内容后再粘贴给 Codex。译读不会自动发送代码。</p>');
