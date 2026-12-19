// Local source ingestion. Files are text only. No module loader or remote requests.
function newId(){return globalThis.crypto?.randomUUID?.()||('src'+Date.now()+Math.random())}
const types={cs:'C#',js:'JavaScript',mjs:'JavaScript',cjs:'JavaScript',ts:'TypeScript',tsx:'TSX',jsx:'JSX',py:'Python',go:'Go',rs:'Rust',java:'Java',kt:'Kotlin',swift:'Swift',cpp:'C++',cc:'C++',c:'C',h:'C/C++',hpp:'C++',lua:'Lua',gd:'GDScript',rb:'Ruby',php:'PHP',shader:'Shader',hlsl:'HLSL',compute:'Compute',cginc:'CG',html:'HTML',css:'CSS',vue:'Vue',sql:'SQL',ps1:'PowerShell',sh:'Shell',txt:'文本'};
const ext=name=>name.split('.').pop().toLowerCase();
const ignored=new Set(['node_modules','library','builds','obj','bin','temp','logs','dist','build','out','coverage','__pycache__','venv','vendor','target']);
function included(path){return Object.hasOwn(types,ext(path))&&!path.split('/').some(n=>n.startsWith('.')||ignored.has(n.toLowerCase()))}
function customFile(path,text,stamp){
 text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 if(text.includes('\x00'))throw Error('请使用 UTF-8 源码文件。');
 if(text.length>4194304||new TextEncoder().encode(text).length>4194304)throw Error('单文件不能超过 4 MB。');
 const lang=Object.hasOwn(types,ext(path))?types[ext(path)]:'文本',members=[],lines=text.split('\n');
 if(lines.length>60000||lines.some(line=>line.length>12000))throw Error('文件太长或包含超长行，请分段导入或先格式化代码。');
 const end=lines.at(-1)===''?lines.length-1:lines.length;
 for(let i=0;i<lines.length;i++){
   const s=lines[i].trim();
   if(s.length>1200)continue;
   const match=s.match(/^(?:export\s+|default\s+|async\s+|static\s+)*(?:function|def|func|fn)\s+([\w$]+)\s*\(/)||
     s.match(/^(?:export\s+)?(?:const|let|var)\s+([\w$]+)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>/)||
     s.match(/^(?:(?:public|internal|private|protected|virtual|override|sealed|static|async|extern|abstract|final)\s+)*[\w<>,.?[\]]+\s+(\w+)\s*\([^;]*\)\s*(?:\{|=>|$)/);
   if(!match||/^(if|else|while|for|do|return|switch|throw|new)\b/.test(s))continue;
   members.push({a:i+1,b:end,name:match[1],kind:'method',owner:''})
 }
 for(let i=0;i<members.length;i++){
   const m=members[i];m.b=(members[i+1]?.a||end+1)-1;
   while(m.b>m.a&&!lines[m.b-1].trim())m.b--;
   if(['Python','GDScript'].includes(lang)){
     const indent=lines[m.a-1].search(/\S/);
     for(let j=m.a;j<m.b;j++){
       if(lines[j].trim()&&lines[j].search(/\S/)<=indent){m.b=j;break}
     }
     while(m.b>m.a&&!lines[m.b-1].trim())m.b--;
     continue;
   }
   let depth=0,seen=false;
   for(let n=m.a;n<=m.b;n++){
    const s=lines[n-1].replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/.*/g,'');
    depth+=(s.match(/{/g)||[]).length-(s.match(/}/g)||[]).length;
    if(s.includes('{'))seen=true;
    if((seen&&depth<=0)||(!seen&&s.trim().endsWith(';'))){m.b=n;break}
   }
 }
 return {path,text,lang,stamp,members}
}
async function readFiles(entries,old){
 if(entries.length>1200)throw Error('文件过多，请选取不超过 1,200 个文件的目录。');
 const files=[],seen=new Set(),prev=new Map((old?.files||[]).map(f=>[f.path,f]));
 let total=0;
 for(const [name,file] of entries){
   if(seen.has(name))throw Error('所选文件重名，请改为选择文件夹。');
   seen.add(name);total+=file.size;
   if(total>32*1024*1024||file.size>4*1024*1024)throw Error('本次未切换。请选择更小的源码目录（单文件 4 MB，合计 32 MB）。');
   const original=prev.get(name);
   if(original&&original.stamp===file.lastModified&&original.size===file.size)files.push(original);
   else files.push({...customFile(name,await file.text(),file.lastModified),size:file.size})
 }
 files.sort((a,b)=>a.path.localeCompare(b.path));
 if(old&&files.length===old.files.length&&files.every((f,i)=>old.files[i]===f))return old;
 return {rev:newId(),published:Date.now(),files}
}
async function fromHandles(handles,old){
 const entries=[];
 async function collect(handle,name,folder){
  if(handle.kind==='file'){
    if(!folder||included(name)){
      if(entries.length>=1200)throw Error('文件过多，请缩小目录范围。');
      entries.push([name,await handle.getFile()]);
    }
    return
  }
  for await(const child of handle.values()){
    if(child.name.startsWith('.')||ignored.has(child.name.toLowerCase()))continue;
    await collect(child,name+'/'+child.name,true)
  }
 }
 for(const h of handles)await collect(h,h.name,false);
 return readFiles(entries,old)
}

function buildLibrary(data,translate){
  const pages=Object.create(null),files=[],methods=[];
  for(const src of data.files){
    const lines=src.text.split('\n');
    if(lines.length>1&&!lines.at(-1))lines.pop();
    const file=src.path.split('/').pop();
    const f={...src,lines,file,at:new Map()};
    files.push(f);
    const full={id:'f:'+src.path,g:0,name:src.label||file,src:f,start:1,end:lines.length,lines};
    pages[full.id]=f.full=full;
    const used=new Set();
    for(const m of src.members){
      if(m.kind!=='method')continue;
      f.at.set(m.a,m);
      const base='m:'+src.path+'#'+m.name;
      let id=base,n=1;
      while(used.has(id))id=base+'@'+(++n);
      used.add(id);
      const page={id,g:1,name:translate(m.name)||m.name,file,src:f,member:m,
        start:m.a,end:m.b,lines:lines.slice(m.a-1,m.b)};
      pages[id]=page;
      methods.push(page);
    }
  }
  return {files,pages,methods,groups:['文件','函数']}
}

if(typeof module!=='undefined')module.exports={customFile,buildLibrary,included,readFiles};
