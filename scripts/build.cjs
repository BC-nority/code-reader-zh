'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {version}=require('../package.json');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,'src',file),'utf8').replace(/\r\n/g,'\n');

function build(){
  const license=fs.readFileSync(path.join(root,'LICENSE'),'utf8').replace(/\r\n/g,'\n').trim();
  if(license.includes('-->'))throw Error('Invalid HTML comment in LICENSE');
  const modules=['library.js','language.js','demo.js','reader.js','sources.js'];
  const code=modules.map(read).join('\n').replace(/<\/script/gi,'<\\/script');
  const script="\n(()=>{\n'use strict';\n"+code+"\n})();\n";
  const hash=createHash('sha256').update(script).digest('base64');
  return read('page.html')
    .replace('<!--LICENSE-->',()=>'<!--\n'+license+'\n-->')
    .replace('<!--STYLES-->',()=>'<style>\n'+read('style.css')+'</style>')
    .replace('<!--SCRIPT-->',()=>'<script>'+script+'</script>')
    .replace('SCRIPT_HASH',hash)
    .replaceAll('APP_VERSION',version);
}

if(require.main===module){
  const out=path.join(root,'index.html'),html=build();
  if(process.argv.includes('--check')){
    if(!fs.existsSync(out)||fs.readFileSync(out,'utf8').replace(/\r\n/g,'\n')!==html){
      throw Error('index.html is out of date. Run node scripts/build.cjs');
    }
    console.log('index.html matches src/');
  }else{
    fs.writeFileSync(out,html);
    console.log('Built index.html v'+version+' ('+Buffer.byteLength(html)+' bytes)');
  }
}
module.exports={build};
