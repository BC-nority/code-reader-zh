'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {customFile,buildLibrary,included,readFiles}=require('../src/library.js');
const language=require('../src/language.js');
const read=filename=>fs.readFileSync(path.join(__dirname,'..',filename),'utf8');
function setup(file,text){
  const src=customFile(file,text,0);
  const lang=language();
  lang.index([src]);
  const library=buildLibrary({files:[src]},lang.translate);
  return {lang,library,f:library.files[0]};
}
test('Chinese names, JavaScript equality and original text',()=>{
  const {lang,library,f}=setup('price.js','function getPrice(itemCount) {\n  if (itemCount === 0) {\n    return "free";\n  }\n  return itemCount * 2;\n}');
  assert.equal(lang.translate('itemCount'),'物品数量');
  assert.equal(lang.translate('unknownQXZ'),'unknownQXZ');
  assert.ok(lang.split(f.lines[1],f.lang).includes('==='));
  assert.equal(lang.translate('!=='),'严格不等于');
  assert.equal(library.methods.length,1);
  assert.match(lang.describe(f,2)[1],/物品数量 严格等于 0/);
  for(const line of f.lines)assert.equal(lang.split(line,f.lang).join(''),line);
});
test('Comments, strings, integer division and Python method boundaries',()=>{
  const {f,lang,library}=setup('half.py','def get_half(total):\n    # return False\n    return total // 2\n\nprint(get_half(8))');
  assert.equal(library.methods[0].end,3);
  assert.match(lang.describe(f,2)[1],/注释/);
  assert.match(lang.describe(f,3)[1],/整除/);
  assert.deepEqual(lang.split('"return #" # if True','Python'),['"return #"',' ','# if True']);
  assert.deepEqual(lang.split('//'+' return false','JavaScript'),['// return false']);
});
test('C# overloads, strings, labels and duplicate file names',()=>{
  const {library,f}=setup('src/Price.cs','public int GetPrice() { return 4; }\npublic int GetPrice(int n) { return n * 4; }');
  assert.equal(new Set(library.methods.map(m=>m.id)).size,2);
  assert.equal(f.lang,'C#');
  assert.equal(library.methods[1].start,2);
});
test('Folders skip dependencies, dotfiles, build output and unrelated files',()=>{
  for(const name of ['lib/.env','foo/node_modules/a.js','foo/.git/b.ts','foo/dist/app.js','a.png','test/.private.cs']) assert.equal(included(name),false);
  for(const name of ['lib/a.ts','hello.cs','app.py','demo.js'])assert.ok(included(name));
});
test('A saved source is replaced only on change, and invalid inputs are rejected',async()=>{
  const file=(name,contents,t=1)=>[name,{size:Buffer.byteLength(contents),lastModified:t,text:async()=>contents}];
  const a=file('x.js','return true;');
  const prev=await readFiles([a]);
  assert.equal(await readFiles([a],prev),prev);
  assert.notEqual(await readFiles([file('x.js','return false;',2)],prev),prev);
  await assert.rejects(readFiles([a,a]),/重名/);
  await assert.rejects(readFiles([file('x.js','\u0000')]),/UTF-8/);
  await assert.rejects(readFiles([['big.cs',{size:4194305}]]),/4 MB/);
});
test('The offline page is self-contained and matches the sources',()=>{
  const html=read('index.html');
  assert.equal(html,require('../scripts/build.cjs').build());
  assert.doesNotMatch(html,/<script[^>]*\bsrc=|<link[^>]*\brel="stylesheet"|<iframe\b|\beval\s*\(|\bnew Function\s*\(/i);
  assert.match(html,/connect-src 'none'/);
  assert.ok(html.includes(read('LICENSE').trim()));
  assert.equal(JSON.parse(read('package.json')).license,'PolyForm-Noncommercial-1.0.0');
  const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const sum=require('node:crypto').createHash('sha256').update(script).digest('base64');
  assert.ok(html.includes("script-src 'sha256-"+sum+"'"));
});
