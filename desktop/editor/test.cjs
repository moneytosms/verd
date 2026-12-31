// Run against a memory-only fake bridge. Only bundled files can load.
// Run with Playwright Core and CHROME, or SPARTICUZ=1 and @sparticuz/chromium.
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const path=require('node:path');
const fs=require('node:fs');
const dir=path.resolve(__dirname,'../frontend');

async function test() {
  const options={headless:true,executablePath:process.env.CHROME};
  if (process.env.SPARTICUZ) {
    const bundled=require('@sparticuz/chromium');
    bundled.setGraphicsMode=false;
    options.args=bundled.args.filter(x=>x!=='--disable-web-security');
    options.executablePath=await bundled.executablePath();
  }
  const browser=await chromium.launch(options);
  try {
    const page=await browser.newPage({viewport:{width:420,height:670}});
    page.setDefaultTimeout(5000);
    const errors=[],loaded=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if (url.origin!=='https://verd.invalid') {errors.push(url.href);return route.abort();}
      if(url.pathname==='/entry.js')return route.fulfill({contentType:'text/javascript',body:"import {mountEditor} from './editor.js'; window.mountEditor=mountEditor;"});
      if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:
        '<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'self\'; style-src \'self\' \'unsafe-inline\'">'+
        '<link rel="stylesheet" href="styles.css"><link rel="stylesheet" href="editor.css">'+
        '<body style="display:block;font-family:-apple-system,Inter,sans-serif;--sans:Arial,sans-serif"><div class="editorTab"></div><button id="after">After</button><script type="module" src="entry.js"></script></body>'});
      const asset=url.pathname.slice(1);
      if(!/^[\w-]+\.(js|css|woff2)$/.test(asset)||!fs.existsSync(path.join(dir,asset)))return route.abort();
      loaded.push(asset);
      return route.fulfill({path:path.join(dir,asset)});
    });
    await page.addInitScript(() => window.addEventListener("load",()=>{

      window.queries=[]; window.events=[]; window.pages=[];window.copies=[];
      window.runtime={
        EventsEmit:(event,dirty)=>events.push([event,dirty]),
        ClipboardSetText:text=>{copies.push(text);return true;}
      };
      const path='/fixture/1400/A/main.cpp';
      window.file={path,source:'int answer = 1;\r\n// second\r\n',revision:'a'.repeat(64)};
      window.app=mountEditor(document.querySelector('.editorTab'),{
        path,id:'1400A',url:'https://codeforces.com/contest/1400/problem/A',lang:'cpp',vim:false,
        request:async(action,args)=>{
          if(action==='intelligence'){
            const method=args[1];
            queries.push(method);
            if(method==='hover')return {text:'docs <img src=x>'};
            if(method==='completion')return {options:[{label:'add(int n)',apply:'add'}]};
            if(method==='definition')return {name:'main.cpp',line:0,column:0,local:true};
            if(method==='signatureHelp')return {text:'add(int n)'};
            return {};
          }
          if(action==='submitPage'){pages.push(args);return {};}
          if(args[0]!==path)throw Error('Unexpected path');
          if(action==='read')return {...file};
          if(action!=='save')throw Error('Unexpected action: '+action);
          if(args[1]!==file.revision)throw Error('File changed on disk');
          if(window.block)await new Promise(resolve=>window.unblock=resolve);
          file.revision='b'.repeat(64);
          file.source=args[2];
          return {...file};
        }
      });
    }));
    await page.goto('https://verd.invalid/');
    await page.waitForSelector('.cm-content[contenteditable=true]');
    assert.equal(loaded.some(f=>f.startsWith('cm-vim-')),false);
    assert.equal(await page.evaluate(()=>document.body.scrollWidth>innerWidth),false);
    assert.ok(await page.locator('.cm-lineNumbers').count());
    const press=key=>page.keyboard.press(key);
    await page.focus('.cm-content');
    await press('Control+Home');
    await page.keyboard.type('// A');
    assert.equal(await page.evaluate(()=>app.dirty()),true);
    await press('Control+s');
    await page.waitForFunction(()=>!app.dirty());
    assert.equal(await page.evaluate(()=>file.source),'// Aint answer = 1;\r\n// second\r\n');
    await page.evaluate(()=>{file.revision='d'.repeat(64);file.source='int value;\n// <img src=x>\n';});
    await page.keyboard.type('unsaved');
    await page.click('.ve-save');
    assert.match(await page.textContent('.ve-warning'),/changed/);
    assert.equal(await page.evaluate(()=>app.dirty()),true);
    await page.click('.ve-reload');
    await page.click('.ve-discard');
    await page.waitForFunction(()=>!app.dirty());
    assert.equal(await page.locator('.cm-content img').count(),0);
    // Resolves once Vim reports its mode.
    assert.equal(await page.evaluate(()=>new Promise(r=>{app.onMode(r);app.updateVim(true);})),'normal');
    await page.focus('.cm-content');
    await page.keyboard.type('gg0dw');
    await page.keyboard.type(':w');
    await press('Enter');
    await page.waitForFunction(()=>!app.dirty() && file.source.startsWith('value;'));
    await page.focus('.cm-content');
    await press('Escape');
    await press('Tab');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'after');
    await page.evaluate(()=>app.updateVim(false));
    await page.focus('.cm-content');
    await press('Control+Home');
    await page.keyboard.type('x');
    await page.evaluate(()=>{window.block=true;});
    await press('Control+s');
    await page.waitForFunction(()=>!!window.unblock);
    await page.keyboard.type('y');
    await page.evaluate(()=>{block=false;unblock()});
    await page.waitForSelector('.ve-save:enabled');
    assert.equal(await page.evaluate(()=>app.dirty()),true);
    await page.click('.ve-review');
    await page.waitForSelector('.ve-source');
    assert.equal(await page.locator('.ve-source img').count(),0);
    assert.equal(await page.textContent('.ve-source'),await page.evaluate(()=>file.source));
    assert.equal(await page.evaluate(()=>copies.length+pages.length),0);
    await page.click('.ve-copy');
    assert.deepEqual(await page.evaluate(()=>copies),[await page.evaluate(()=>file.source)]);
    assert.equal(await page.evaluate(()=>pages.length),0);
    await page.click('.ve-compact');
    await page.click('.ve-session input');
    await page.click('.ve-compact');
    await page.click('.ve-browser');
    const url='https://codeforces.com/contest/1400/problem/A';
    assert.deepEqual(await page.evaluate(()=>pages),[[url,'compact'],[url,'remember'],[url]]);
    await page.click('.ve-close');
    assert.deepEqual(await page.evaluate(()=>events.slice(-2)),[['verd:dirty',true],['verd:dirty',false]]);
    assert.equal(await page.evaluate(()=>queries.length),0);
    await page.evaluate(()=>app.updateIntelligence('manual'));
    await page.waitForSelector('.ve-intelligence');
    await page.selectOption('.ve-intelligence','hover');
    assert.equal(await page.textContent('.ve-docs'),'docs <img src=x>');
    assert.equal(await page.locator('.ve-docs img').count(),0);
    await press('Control+Shift+Space');
    assert.equal(await page.textContent('.ve-docs'),'add(int n)');
    await press('F12');
    await page.selectOption('.ve-intelligence','completion');
    await page.waitForSelector('.cm-tooltip-autocomplete');
    await press('Escape');
    assert.deepEqual(await page.evaluate(()=>queries),['hover','signatureHelp','definition','completion']);
    await page.evaluate(()=>app.updateIntelligence('auto'));
    await page.waitForSelector('.ve-intelligence');
    await page.focus('.cm-content');
    await page.keyboard.type('(');
    await page.waitForSelector('.ve-docs:has-text("add(int n)")');
    await page.evaluate(()=>app.updateIntelligence('off'));
    assert.equal(await page.isVisible('.ve-intelligence'),false);
    assert.equal(await page.evaluate(()=>queries.at(-1)),'stop');
    await page.evaluate(()=>app.dispose());
    assert.deepEqual(errors,[]);
    console.log('PASS: isolated editor, CRLF save, conflict/reload, Vim dw + :w, concurrent edits, explicit clipboard and URL-only judge handoff, on-demand and automatic code intelligence');
  } finally {await browser.close();}
}
test().catch(err=>{console.error(err);process.exitCode=1;});
