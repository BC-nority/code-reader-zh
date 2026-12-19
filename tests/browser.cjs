// Optional integration checks. Uses an isolated browser profile and only test data.
'use strict';
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const root=path.resolve(__dirname,'..');
const file=process.env.READER_FILE||path.join(root,'index.html');
const url=pathToFileURL(file).href;

async function test(browser){
  const context=await browser.newContext({offline:true,viewport:{width:1440,height:900}});
  const page=await context.newPage();
  const errors=[],external=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('request',request=>{
    if(/^(?:http|ws)s?:/.test(request.url()))external.push(request.url());
  });
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
  page.setDefaultTimeout(3800);
  const el=selector=>page.locator(selector).first();
  const click=selector=>el(selector).click();
  const text=selector=>el(selector).innerText();
  const escape=()=>page.keyboard.press('Escape');
  const hover=async(selector,w)=>{
    await el(selector).hover();
    await el('#popup [data-toggle="'+w+'"]').waitFor({timeout:600});
  };
  const checkWidth=async()=>{
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  };
  const shot=async name=>{
    if(!process.argv.includes('--screenshots'))return;
    const dir=path.join(root,'docs');
    fs.mkdirSync(dir,{recursive:true});
    await page.screenshot({path:path.join(dir,name+'.png')});
  };
  await page.goto(url);
  await el('.original').waitFor();
  assert.equal(await text('#scope'),'3 个文件');
  assert.equal(await page.locator('.pane:visible').count(),3);
  assert.equal(await text('#known .count'),'0');
  assert.equal(await text('.mixed [data-word="return"]'),'返回');
  assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),'rgb(255, 241, 219)');
  await checkWidth();
  await hover('.original [data-no="7"] [data-word="isMember"]','isMember');
  assert.equal(await text('#popup strong'),'是否为会员');
  assert.equal(await page.locator('.line.hot').count(),3);
  await shot('reader');
  await hover('.mixed [data-word="return"]','return');
  await hover('.explain [data-word="fee"]','fee');
  const rect=await el('#popup .tick').boundingBox();
  await page.mouse.move(rect.x+14,rect.y+14,{steps:16});
  assert.equal(await el('#popup .tick').getAttribute('data-toggle'),'fee');
  await click('#popup .tick');
  assert.deepEqual(await page.locator('.mixed [data-word="fee"]').allTextContents(),['fee','fee','fee']);
  await page.reload();
  await el('.mixed .learned').waitFor();
  assert.equal(await text('.mixed [data-word="fee"]'),'fee');
  await click('#known');
  const downloading=page.waitForEvent('download');
  await click('#export');
  const saved=JSON.parse(fs.readFileSync(await (await downloading).path(),'utf8'));
  assert.deepEqual(saved,[['fee','费用']]);
  await el('#keyword').fill('fee');
  await click('dialog [data-toggle="fee"]');
  await escape();
  assert.equal(await text('.mixed [data-word="fee"]'),'费用');
  await click('.original [data-word="total"]');
  await page.mouse.move(4,4);
  assert.equal(await text('#popup strong'),'总额');
  await escape();
  const row=await el('.original [data-no="6"] .code').boundingBox();
  await page.mouse.move(row.x+1,row.y+10);
  await page.mouse.down();
  await page.mouse.move(row.x+row.width-1,row.y+10,{steps:10});
  await page.mouse.up();
  assert.match(await text('.phrase'),/费用 赋值为 8/);
  await escape();
  const example='.mixed [data-no="7"] .code';
  assert.equal(await text(example),'如果 (是否为会员) {');
  await click(example+' [data-word="if"]');
  await click('#popup .tick');
  assert.equal(await text(example),'if (是否为会员) {');
  await click(example+' [data-word="isMember"]');
  await click('#popup .tick');
  assert.equal(await text(example),'if (isMember) {');
  assert.equal(await text('.mixed [data-no="1"] [data-word="isMember"]'),'isMember');
  for(const word of ['if','isMember']){
    await click(example+' [data-word="'+word+'"]');
    await click('#popup .tick');
  }
  console.log('PASS preview, hover, pinned translation, selection and learned words');

  await click('[data-page="f:discount.py"]');
  assert.equal(await text('.mixed [data-word="//"]'),'整除');
  await click('[data-tab="method"]');
  await click('[data-page*="Points.cs#"]');
  assert.match(await text('#range'),/3–7/);
  await click('#whole');
  assert.equal(await page.locator('.dest').count(),3);
  await page.keyboard.press('Control+k');
  await el('#query').fill('missing-no-matches');
  assert.match(await text('#tree'),/没有匹配/);
  await el('#query').fill('计算运费');
  await click('#tree .item');
  assert.equal(await text('#topic'),'计算运费');
  await click('.mark[data-no="2"]');
  await click('.mark[data-no="8"]');
  await click('#saved');
  await el('[data-note]').fill('首个条件');
  await el('#find').fill('首个条件');
  await el('#groupName').fill('重点');
  await click('#group');
  await escape();
  await page.reload();
  await click('#saved');
  await click('[data-load]');
  assert.equal(await el('[data-note]').inputValue(),'首个条件');
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:null}));
  await click('#copy');
  const question=await el('#copyInfo textarea').inputValue();
  assert.match(question,/shipping\.js L2/);
  assert.match(question,/if \(total >= 99\)/);
  assert.match(question,/首个条件/);
  await click('[data-locate]');
  assert.equal(await page.locator('.dest[data-no="2"]').count(),3);
  await click('#copyCode');
  assert.match(await el('dialog textarea').inputValue(),/function shippingFee/);
  await escape();
  console.log('PASS search, function ranges, jump, saved notes, groups, clipboard fallback');

  await click('#open');
  assert.match(await text('#body'),/Codex/);
  await click('#paste');
  await click('#loadPaste');
  assert.match(await text('#report'),/粘贴/);
  await el('#pasteName').fill('temp.js');
  await el('#remember').uncheck();
  await el('.paste').fill('function readData() {\n return "<img src=x onerror=alert(1)>";\n}\n// </script><script>window.injected=true</script>');
  await click('#loadPaste');
  assert.equal(await text('#sync'),'仅本次');
  assert.equal(await page.locator('#grid img, #grid script').count(),0);
  assert.equal(await page.evaluate(()=>window.injected),undefined);
  await click('.mark');
  await click('#saved');await el('[data-note]').fill('temporary-note');await escape();
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage).includes('temporary-note')),false);
  await page.reload();
  await click('#open');
  assert.equal(await page.locator('[data-source]').count(),1);
  await escape();
  await click('#help');assert.match(await text('#body'),/悬停|移动鼠标/);await escape();
  await click('#open');
  const long=Array.from({length:520},(_,i)=>'const value'+i+' = '+i+';').join('\n');
  await page.locator('#localFiles').setInputFiles([{name:'long.js',mimeType:'text/plain',buffer:Buffer.from(long)}]);
  await page.waitForFunction(()=>document.querySelector('#topic').textContent==='long.js');
  assert.equal(await page.locator('.original .line').count(),240);
  await click('#nextPage');
  assert.equal(await text('#range'),'第 241–480 行');
  await el('#query').fill('value500');
  await click('[data-line="501"]');
  assert.equal(await page.locator('.dest[data-no="501"]').count(),3);
  await page.reload();
  await el('#prevPage').waitFor();
  assert.equal(await text('#range'),'第 481–520 行');
  await click('#prevPage');
  await click('#open');
  page.once('dialog',d=>d.accept());
  await click('[data-forget]');
  await page.waitForFunction(()=>document.querySelectorAll('[data-source]').length===1);
  await escape();
  await page.reload();
  await el('.original').waitFor();
  assert.equal(await text('#projectName'),'示例代码');
  console.log('PASS temporary import, literal HTML, long file, persistence and source removal');

  for(const width of [1280,768,390,320]){
    await page.setViewportSize({width,height:width===768?1024:844});
    await checkWidth();
    if(width<=700){
      await click('[data-mode="mixed"]');
      assert.ok(await el('.mixed').isVisible());
      assert.equal(await page.locator('.pane:visible').count(),1);
      await click('[data-mode="explain"]');
      assert.ok(await el('.explain').isVisible());
      await click('[data-mode="original"]');
    }
    await click('#saved');await checkWidth();await escape();
    if(width<1160){await click('#menu');await click('#railClose')}
    await click('#open');await checkWidth();await escape();
  }
  await page.setViewportSize({width:390,height:844});
  await click('[data-mode="mixed"]');await page.mouse.move(1,1);
  await shot('mobile');
  await click('#license');
  assert.match(await text('#body'),/Required Notice: Code Reader ZH/);
  await escape();
  const blocked=await context.newPage();
  await blocked.addInitScript(()=>{
    Object.defineProperty(window,'localStorage',{get(){throw Error('private mode')}});
  });
  await blocked.goto(url);
  await blocked.locator('#warning').waitFor({timeout:2200});
  await blocked.locator('.original').waitFor({timeout:2200});
  await blocked.close();
  assert.deepEqual(external,[]);
  assert.deepEqual(errors,[]);
  console.log('PASS responsive navigation, offline file, no external requests');

  // Mock only the picker. Exercise real browser file handles in a private directory.
  await page.route('https://reader.test/**',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync(file)}));
  await page.goto('https://reader.test/');
  await el('.original').waitFor();
  // Dismiss the import before the selected file finishes loading.
  await page.evaluate(()=>{
    window.showOpenFilePicker=async()=>[{
      name:'cancelled.js',kind:'file',
      getFile:()=>new Promise(resolve=>{
        window.finishReading=()=>resolve(new File(['return 7;'],'cancelled.js'));
      })
    }];
  });
  await click('#open');await click('#selectFiles');
  await page.waitForFunction(()=>!!window.finishReading);
  await escape();
  await page.evaluate(()=>window.finishReading());await page.waitForTimeout(150);
  assert.equal(await text('#projectName'),'示例代码','Cancelling a read must keep the previous source');
  await click('#open');
  assert.equal(await page.locator('[data-source]').count(),1,'A cancelled selection was retained');
  await escape();
  await page.reload();await el('.original').waitFor();
  await click('#open');
  assert.equal(await page.locator('[data-source]').count(),1,'A cancelled selection reached disk');
  await escape();
  console.log('PASS cancelled file is neither activated nor retained');
  await page.evaluate(async()=>{
    const storage=await navigator.storage.getDirectory();
    const folder=await storage.getDirectoryHandle('sample',{create:true});
    window.writeSample=async n=>{
      const h=await folder.getFileHandle('test.js',{create:true});
      const writer=await h.createWritable();
      await writer.write('function getTotal() { return '+n+'; }');await writer.close();
    };
    await window.writeSample(5);
    window.showDirectoryPicker=async options=>{
      if(options?.mode!=='read')throw Error('Project access must be read-only');
      return folder;
    };
  });
  await click('#open');
  assert.match(await text('#body'),/选择文件夹[\s\S]*Codex[\s\S]*实时同步/);
  await click('#selectFolder');
  await page.waitForFunction(()=>document.querySelector('#sync').textContent==='实时同步');
  assert.match(await text('.original'),/return 5/);
  await page.evaluate(()=>window.writeSample(99));
  await page.waitForFunction(()=>document.querySelector('.original').textContent.includes('return 99'));
  assert.match(await text('.mixed'),/返回 99/);
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('#sync').textContent==='实时同步');
  assert.match(await text('.original'),/return 99/);
  await page.evaluate(()=>{window.showDirectoryPicker=undefined});
  await click('#open');
  assert.match(await text('#folderHint'),/Codex[\s\S]*静态副本/);
  assert.doesNotMatch(await text('#folderHint'),/实时同步/);
  await escape();
  assert.deepEqual(errors,[]);
  console.log('PASS simulated directory selection, file change and reopen');
  await context.close();
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined,args:['--mute-audio']});
  try{await test(browser)}finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
