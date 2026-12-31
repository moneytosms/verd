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
        quit:()=>window.quits=(window.quits||0)+1,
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
    // Vim: visual block, leaving, and the user's own mappings.
    assert.equal(await page.evaluate(()=>new Promise(r=>{app.onMode((...m)=>{window.modes=m;r(m[0]);});app.updateVim(true);})),'normal');
    const code=()=>page.locator('.cm-line').allTextContents();
    const keys=async list=>{for(const k of list.split(' '))await press(k);};
    const start=async text=>{
      await page.focus('.cm-content');
      await keys('Escape Escape g g d Shift+G i');
      await page.keyboard.insertText(text);
      await keys('Escape g g 0');
    };
    // The real app's WebKit hands text over in beforeinput, so go the same road.
    const beforeinput=text=>page.evaluate(text=>{
      const box=document.querySelector('.cm-content');
      for(const data of text)if(box.dispatchEvent(new KeyboardEvent('keydown',{key:data,bubbles:true,cancelable:true})))
        box.dispatchEvent(new InputEvent('beforeinput',{inputType:'insertText',data,bubbles:true,cancelable:true}));
    },text);
    // The final line break is not a line, "ap" at the end takes the blank line before it,
    // and under \\v an escaped = is only a =.
    await start('aaa\n\nx = 1\n');
    await keys('Shift+G d a p');
    assert.deepEqual(await code(),['aaa','']);
    await start('x = 1\n');
    await page.keyboard.type(':s/\\v(\\w) \\= (\\d)/\\2 = \\1/');
    await keys('Enter');
    assert.deepEqual(await code(),['1 = x','']);
    // & is the match, \\& the character, and \\U changes case.
    await start('my_alpha beta\n');
    await page.keyboard.type(':s/\\v<my_(\\w+)/[&] \\U\\1\\E \\u\\1 \\&/');
    await keys('Enter');
    assert.deepEqual(await code(),['[my_alpha] ALPHA Alpha & beta','']);
    // Tab never edits outside insert mode, and Ctrl+W asks for another pane.
    await page.evaluate(()=>document.addEventListener('verd:pane',e=>window.asked=e.detail));
    await keys('Tab Shift+Tab Tab Control+w h');
    assert.deepEqual(await code(),['[my_alpha] ALPHA Alpha & beta','']);
    assert.equal(await page.evaluate(()=>window.asked),'h');
    await start('aaa\nbbb\nccc');
    await keys('v');
    assert.deepEqual(await page.evaluate(()=>[modes[0],modes[2]]),['visual','']);
    await keys('Shift+V');
    assert.equal(await page.evaluate(()=>modes[2]),'linewise');
    await keys('Escape Control+v 2 j l');
    assert.equal(await page.evaluate(()=>modes[2]),'blockwise');
    // A rectangle: two columns on each of three lines.
    // The selection is drawn on the next frame.
    await page.evaluate(()=>new Promise(requestAnimationFrame));
    const boxes=await page.evaluate(()=>[...document.querySelectorAll('.cm-selectionBackground')].map(n=>n.getBoundingClientRect()).map(r=>[r.x,r.y,r.width]));
    assert.equal(boxes.length,3);
    assert.equal(new Set(boxes.map(b=>b[0]+':'+b[2])).size,1);
    assert.equal(new Set(boxes.map(b=>b[1])).size,3);
    assert.equal(await page.evaluate(()=>[...document.querySelectorAll('.cm-activeLine')].every(n=>getComputedStyle(n).backgroundColor==='rgba(0, 0, 0, 0)')),true,'nothing paints over the rectangle');
    await keys('Escape g g 0 Control+v 2 j Shift+I');
    await page.keyboard.type('//');
    await press('Escape');
    assert.deepEqual(await code(),['//aaa','//bbb','//ccc']);
    // The cursor returns to the corner of the block, as in Vim.
    await press('x');
    assert.deepEqual(await code(),['/aaa','//bbb','//ccc']);
    await press('u');
    await press('u');
    assert.deepEqual(await code(),['aaa','bbb','ccc']);
    await press('Control+r');
    assert.deepEqual(await code(),['//aaa','//bbb','//ccc']);
    // A word taken back while typing leaves the yank alone.
    await start('aaa');
    await keys('y y o');
    await page.keyboard.type('foo bar');
    await keys('Control+w Escape p');
    assert.deepEqual(await code(),['aaa','foo ','aaa']);
    // "." after cgn stops with the matches, and changes nothing more.
    await start('n = n');
    await page.keyboard.type('gg*Ncgnnum');
    await press('Escape');
    await page.keyboard.type('.');
    assert.deepEqual(await code(),['num = num']);
    await page.keyboard.type('.');
    assert.deepEqual(await code(),['num = num']);
    // An empty line inside the block stays empty.
    await start('aaa\n\nccc');
    await keys('Control+v 2 j Shift+I');
    await page.keyboard.type('# ');
    await press('Escape');
    assert.deepEqual(await code(),['# aaa','','# ccc']);
    // Typing through beforeinput reaches every cursor, indentation included.
    await start('aaa\nbbb\nccc');
    await keys('Control+v 2 j Shift+I');
    await beforeinput('  x=');
    await press('Escape');
    assert.deepEqual(await code(),['  x=aaa','  x=bbb','  x=ccc']);
    await start('aaa\nbbb\nccc');
    await keys('l Control+v 2 j Shift+A');
    await beforeinput('-');
    await press('Escape');
    assert.deepEqual(await code(),['aa-a','bb-b','cc-c']);
    await start('a\nbbbb\ncc');
    await keys('Control+v 2 j $ Shift+A');
    await page.keyboard.type(';');
    await press('Escape');
    assert.deepEqual(await code(),['a;','bbbb;','cc;']);
    await start('aaa\nbbb\nccc');
    await keys('Control+v 2 j l c');
    await page.keyboard.type('X');
    await press('Escape');
    assert.deepEqual(await code(),['Xa','Xb','Xc']);
    await press('u');
    assert.deepEqual(await code(),['aaa','bbb','ccc']);
    await keys('g g 0 Control+v 2 j d');
    assert.deepEqual(await code(),['aa','bb','cc']);
    await keys('u g g 0 Control+v 2 j r z');
    assert.deepEqual(await code(),['zaa','zbb','zcc']);

    // "." and macros write what was typed, brackets the editor closed included.
    const again=async(before,first,then,after,brackets=true)=>{
      await page.evaluate(b=>app.updateLook({brackets:b}),brackets);
      await start(before);
      for(const part of first) { if(part.startsWith('+'))await keys(part.slice(1)); else await page.keyboard.type(part); }
      for(const part of then) { if(part.startsWith('+'))await keys(part.slice(1)); else await page.keyboard.type(part); }
      assert.deepEqual(await code(),after,first.join(' ')+' then '+then.join(' '));
    };
    await again('a',['o','x = v[f(1)];','+Escape'],['.'],['a','x = v[f(1)];','x = v[f(1)];']);
    await again('a',['o','g(a[0], "s")','+Escape'],['.'],['a','g(a[0], "s")','g(a[0], "s")']);
    await again('a',['o','x = v[f(1)];','+Escape'],['.'],['a','x = v[f(1)];','x = v[f(1)];'],false);
    await again('a',['qwo','f(h(1));','+Escape','q'],['2@w'],['a','f(h(1));','f(h(1));','f(h(1));']);
    await again('a',['o','f((','+Backspace','1);','+Escape'],['.'],['a','f(1);','f(1);']);
    await again('a',['o','foo bar','+Control+w','x(1);','+Escape'],['.'],['a','foo x(1);','foo x(1);']);
    await again('a',['3o','f(1);','+Escape'],[],['a','f(1);','f(1);','f(1);']);
    await again('a b',['cw','(x)','+Escape'],['w.'],['(x) (x)']);
    await again('a',['o','if (x) {','+Enter','y();','+Enter','}','+Escape'],['.'],['a','if (x) {','    y();','}','if (x) {','    y();','}']);
    await again('a\nb\nc\nd',['+Control+v j Shift+I','f(1)','+Escape'],['2j','.'],['f(1)a','f(1)b','f(1)c','f(1)d']);

    await again('ab cd',['yw','P'],['x'],['ab ab cd'.replace('ab ab','abab')]);

    // A mark outlives the word under it and goes with its line.
    const marked=()=>page.evaluate(()=>document.querySelector('.cm-activeLine').textContent);
    await start('one\ntwo words\nthree');
    await keys('j w m a c i w');
    await page.keyboard.type('X');
    await press('Escape');
    await keys('u g g ` a');
    assert.equal(await marked(),'two words');
    await keys('g g \' a d d \' a');
    assert.equal(await marked(),'three');

    // Own mappings. j on its own is still a letter.
    await page.evaluate(()=>app.updateVimrc('" mine\nlet mapleader = " "\ninoremap jk <Esc>\nnnoremap <leader>d dd\nnmap <Leader>w :w<cr>\nnnoremap H ^\nvnoremap L $\nimap <c-b> x\nset nu\nnnoremap :w dd'));
    await start('one\ntwo\nthree');
    await keys('Shift+A j');
    await page.waitForTimeout(1200);
    await page.keyboard.type('a');
    assert.equal((await code())[0],'oneja');
    await press('j');
    await press('k');
    assert.equal(await page.evaluate(()=>modes[0]),'normal');
    assert.equal((await code())[0],'oneja');
    await press('i');
    await beforeinput('qj');
    await press('k');
    assert.equal((await code())[0],'onejqa');
    assert.equal(await page.evaluate(()=>modes[0]),'normal');
    await keys('g g Space d');
    assert.deepEqual(await code(),['two','three']);
    await keys('Space w');
    await page.waitForFunction(()=>!app.dirty() && file.source.includes('two') && !file.source.includes('oneja'));
    await keys('A');
    await keys('Escape Shift+H i');
    await page.keyboard.type('^');
    await press('Escape');
    assert.equal((await code())[0],'^two');
    await again('a',['o','f(1);jk'],['.'],['a','f(1);','f(1);']);
    await again('a',['qwo','f(1);jk','q'],['@w'],['a','f(1);','f(1);']);
    // Taken away, a mapping is gone and the built-in keys and commands are back.
    await page.evaluate(()=>app.updateVimrc(''));
    await start('one\ntwo');
    await keys('Space');
    await press('x');
    assert.deepEqual(await code(),['oe','two']);
    await keys('Shift+A j k Escape');
    assert.deepEqual(await code(),['oejk','two']);

    // :w says Saved; :wq, :x and ZZ save and then leave; :q only leaves.
    const ex=async text=>{await page.keyboard.type(text);await press('Enter');};
    await ex(':w');
    await page.waitForSelector('.ve-status:text-is("File saved")');
    assert.equal(await page.evaluate(()=>window.quits||0),0);
    await ex(':q');
    await page.waitForFunction(()=>quits===1);
    for(const [i,how] of [':wq',':x','ZZ'].entries()) {
      await start('text '+i);
      if(how==='ZZ')await keys('Shift+Z Shift+Z'); else await ex(how);
      await page.waitForFunction(n=>quits===n,i+2);
      assert.equal(await page.evaluate(()=>file.source.replace(/\r/g,'')),'text '+i);
    }
    // A file closed with text selected opens without it, and a block typed as if it stood at the
    // left edge keeps the indentation of the braces around it.
    const inner=await page.evaluate(async()=>{
      const {createView}=await import('./cm-editor.js'), box=document.body.appendChild(document.createElement('div'));
      const make=left=>createView(box,{source:'void f() {\n    fors(i, n) {\n        \n    }\n}\n',path:'/tmp/a.cpp',onChange(){},left});
      const memory=JSON.parse(JSON.stringify(((v)=>{const m=v.leave();v.destroy();return m;})(make())));
      memory.state.selection={ranges:[{anchor:0,head:4}],main:0};
      const v=make(memory), after=v.leave().state.selection.ranges[0];
      v.destroy();
      const w=make();
      w.goto(3,9); window.typed=w;
      return after;
    });
    assert.deepEqual([inner.anchor,inner.head],[3,3]);
    await page.keyboard.type('    x = 1;');
    assert.equal(await page.evaluate(()=>typed.doc().line(3).text),'        x = 1;');
    await page.evaluate(()=>typed.destroy());
    // A save that fails keeps you in the file.
    await page.evaluate(()=>{file.revision='e'.repeat(64);});
    await start('mine');
    await ex(':wq');
    await page.waitForSelector('.ve-warning:has-text("changed")');
    assert.equal(await page.evaluate(()=>quits),4);
    await page.evaluate(()=>app.dispose());
    assert.deepEqual(errors,[]);
    console.log('PASS: isolated editor, CRLF save, conflict/reload, Vim dw + :w, visual block, own mappings, :q/:wq/:x/ZZ, concurrent edits, explicit clipboard and URL-only judge handoff, on-demand and automatic code intelligence');
  } finally {await browser.close();}
}
test().catch(err=>{console.error(err);process.exitCode=1;});
